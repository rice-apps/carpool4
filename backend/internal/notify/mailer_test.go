package notify

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"slices"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/rice-apps/carpool4/backend/internal/app"
)

func TestResendSend(t *testing.T) {
	var (
		calls   int
		auth    string
		payload struct {
			From    string   `json:"from"`
			To      []string `json:"to"`
			Subject string   `json:"subject"`
			Text    string   `json:"text"`
		}
	)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		auth = r.Header.Get("Authorization")
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			t.Errorf("decode request: %v", err)
		}
		w.Write([]byte(`{"id":"stub"}`))
	}))
	defer server.Close()

	mailer := NewResend("key_123", "rides@example.edu")
	mailer.client.BaseURL, _ = url.Parse(server.URL)

	if err := mailer.Send(t.Context(), Message{Subject: "nobody"}); err != nil || calls != 0 {
		t.Fatalf("empty recipients: err = %v, calls = %d; want nil, 0", err, calls)
	}

	message := Message{To: []string{"a@rice.edu", "b@rice.edu"}, Subject: "Your ride", Body: "It leaves soon."}
	if err := mailer.Send(t.Context(), message); err != nil {
		t.Fatalf("Send: %v", err)
	}
	if auth != "Bearer key_123" {
		t.Errorf("Authorization = %q", auth)
	}
	if payload.From != "rides@example.edu" || !slices.Equal(payload.To, message.To) ||
		payload.Subject != message.Subject || payload.Text != message.Body {
		t.Errorf("payload = %+v, want %+v", payload, message)
	}
}

func TestResendSendRetries(t *testing.T) {
	tests := []struct {
		name     string
		statuses []int
		wantErr  bool
	}{
		{"rate limited then sent", []int{http.StatusTooManyRequests, http.StatusOK}, false},
		{"rate limited every time", []int{http.StatusTooManyRequests, http.StatusTooManyRequests, http.StatusTooManyRequests}, true},
		{"invalid request", []int{http.StatusUnprocessableEntity}, true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var keys []string
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				keys = append(keys, r.Header.Get("Idempotency-Key"))
				w.Header().Set("Retry-After", "0")
				w.WriteHeader(tt.statuses[min(len(keys), len(tt.statuses))-1])
				w.Write([]byte(`{"id":"stub"}`))
			}))
			defer server.Close()

			mailer := NewResend("key_123", "rides@example.edu")
			mailer.client.BaseURL, _ = url.Parse(server.URL)

			err := mailer.Send(t.Context(), Message{To: []string{"a@rice.edu"}, Subject: "x", Body: "y"})
			if (err != nil) != tt.wantErr {
				t.Fatalf("Send error = %v, want error: %t", err, tt.wantErr)
			}
			if len(keys) != len(tt.statuses) {
				t.Errorf("got %d requests, want %d", len(keys), len(tt.statuses))
			}
			if keys[0] == "" || slices.ContainsFunc(keys, func(k string) bool { return k != keys[0] }) {
				t.Errorf("idempotency keys = %q, want one non-empty key on every attempt", keys)
			}
		})
	}
}

type slowMailer struct{ sent atomic.Bool }

func (m *slowMailer) Send(context.Context, Message) error {
	time.Sleep(50 * time.Millisecond)
	m.sent.Store(true)
	return nil
}

func TestCloseWaitsForSends(t *testing.T) {
	ride, _, _ := sampleRide()
	mailer := &slowMailer{}
	rides := NewRides(mailer, slog.New(slog.DiscardHandler), "")

	rides.RideChanged(ride)
	rides.Close()

	if !mailer.sent.Load() {
		t.Error("Close returned before the email was sent")
	}
}

type chanMailer chan Message

func (c chanMailer) Send(_ context.Context, m Message) error {
	c <- m
	return nil
}

func receive(t *testing.T, notify func(*Rides), appURL string) Message {
	t.Helper()
	mailer := make(chanMailer, 1)
	notify(NewRides(mailer, slog.New(slog.DiscardHandler), appURL))
	select {
	case m := <-mailer:
		return m
	case <-time.After(2 * time.Second):
		t.Fatal("no message sent")
		return Message{}
	}
}

func sampleRide() (ride app.LoadedRide, rider, joiner app.UserRecord) {
	owner := app.UserRecord{ID: uuid.New(), FirstName: "Alice", LastName: "Driver", Email: "alice@rice.edu"}
	rider = app.UserRecord{ID: uuid.New(), FirstName: "Bob", LastName: "Rider", Email: "bob@rice.edu"}
	joiner = app.UserRecord{ID: uuid.New(), FirstName: "Cara", LastName: "New", Email: "cara@rice.edu"}
	ride = app.LoadedRide{
		ID:            uuid.MustParse("ca4d0002-0000-4000-8000-000000000013"),
		DepartureTime: time.Date(2099, 12, 5, 18, 30, 0, 0, time.UTC),
		Owner:         owner,
		Departure:     app.LocationRecord{Title: "Rice University"},
		Arrival:       app.LocationRecord{Title: "Hobby Airport (HOU)"},
		Riders:        []app.UserRecord{owner, rider, joiner},
		Capacity:      4,
	}
	return ride, rider, joiner
}

func TestRideJoined(t *testing.T) {
	ride, _, joiner := sampleRide()
	ride.Riders = append(ride.Riders, app.UserRecord{ID: uuid.New(), FirstName: "No", LastName: "Email"})

	m := receive(t, func(r *Rides) { r.RideJoined(ride, joiner.ID) }, "")

	if want := []string{"alice@rice.edu", "bob@rice.edu"}; !slices.Equal(m.To, want) {
		t.Errorf("To = %v, want %v", m.To, want)
	}
	if want := "Cara New joined your ride to Hobby Airport (HOU)"; m.Subject != want {
		t.Errorf("Subject = %q, want %q", m.Subject, want)
	}
	if !strings.Contains(m.Body, "That leaves 0 of 4 seats open.") {
		t.Errorf("Body = %q, want open seat count", m.Body)
	}
}

func TestOwnerActionsSkipOwner(t *testing.T) {
	ride, _, _ := sampleRide()
	for name, notify := range map[string]func(*Rides){
		"changed":   func(r *Rides) { r.RideChanged(ride) },
		"cancelled": func(r *Rides) { r.RideCancelled(ride) },
	} {
		t.Run(name, func(t *testing.T) {
			m := receive(t, notify, "")
			if want := []string{"bob@rice.edu", "cara@rice.edu"}; !slices.Equal(m.To, want) {
				t.Errorf("To = %v, want %v", m.To, want)
			}
		})
	}
}

func TestBody(t *testing.T) {
	ride, _, _ := sampleRide()
	m := receive(t, func(r *Rides) { r.RideChanged(ride) }, "https://example.com/")

	for _, want := range []string{"12:30 PM CST", "https://example.com/rides/yk0AAgAAQACAAAAAAAAAEw"} {
		if !strings.Contains(m.Body, want) {
			t.Errorf("Body = %q, want it to contain %q", m.Body, want)
		}
	}
}
