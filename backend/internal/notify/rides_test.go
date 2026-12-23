package notify

import (
	"bytes"
	"context"
	"fmt"
	"log/slog"
	"maps"
	"slices"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/rice-apps/carpool4/backend/internal/app"
)

type slowMailer struct{ sent atomic.Bool }

func (m *slowMailer) Send(context.Context, Message) error {
	time.Sleep(50 * time.Millisecond)
	m.sent.Store(true)
	return nil
}

func TestCloseWaitsForSends(t *testing.T) {
	ride := sampleRide()
	mailer := &slowMailer{}
	rides := NewRides(mailer, slog.New(slog.DiscardHandler), "https://example.com")

	rides.RideCancelled(ride)
	rides.Close()

	if !mailer.sent.Load() {
		t.Error("Close returned before the email was sent")
	}
}

type failingMailer struct{}

func (failingMailer) Send(_ context.Context, m Message) error {
	return fmt.Errorf("delivery rejected for %s", m.To)
}

func TestFailedDeliveryKeepsPersonalDetailsOutOfLogs(t *testing.T) {
	var logs bytes.Buffer
	rides := NewRides(failingMailer{}, slog.New(slog.NewTextHandler(&logs, nil)), "https://example.com")
	ride := sampleRide()
	rides.RideJoined(ride, cara.ID)
	rides.Close()

	output := logs.String()
	for _, private := range []string{cara.FirstName, "@rice.edu", ride.Arrival.Title, "Dec 5"} {
		if strings.Contains(output, private) {
			t.Errorf("delivery log contains %q", private)
		}
	}
	if !strings.Contains(output, "notification not sent") || !strings.Contains(output, "template=joined") {
		t.Errorf("expected a delivery failure with the notification type, got %s", output)
	}
}

type chanMailer chan Message

func (c chanMailer) Send(_ context.Context, m Message) error {
	c <- m
	return nil
}

// sent returns every message notify sends, keyed by recipient.
func sent(t *testing.T, notify func(*Rides)) map[string]Message {
	t.Helper()
	mailer := make(chanMailer, 10)
	rides := NewRides(mailer, slog.New(slog.DiscardHandler), "https://example.com/")
	notify(rides)
	rides.Close()
	close(mailer)

	messages := map[string]Message{}
	for m := range mailer {
		messages[m.To] = m
	}
	return messages
}

var (
	alice = app.UserRecord{ID: uuid.New(), FirstName: "Alice", LastName: "Driver", Email: "alice@rice.edu"}
	bob   = app.UserRecord{ID: uuid.New(), FirstName: "Bob", LastName: "Rider", Email: "bob@rice.edu"}
	cara  = app.UserRecord{ID: uuid.New(), FirstName: "Cara", LastName: "New", Email: "cara@rice.edu"}
)

// sampleRide is Alice's ride with Bob and Cara aboard.
func sampleRide() app.LoadedRide {
	return app.LoadedRide{
		ID:            uuid.MustParse("ca4d0002-0000-4000-8000-000000000013"),
		DepartureTime: time.Date(2099, 12, 5, 18, 30, 0, 0, time.UTC),
		Owner:         alice,
		Departure:     app.LocationRecord{ID: uuid.New(), Title: "Rice University"},
		Arrival:       app.LocationRecord{ID: uuid.New(), Title: "Hobby Airport (HOU)"},
		Riders:        []app.UserRecord{alice, bob, cara},
		Capacity:      4,
	}
}

func recipients(messages map[string]Message) []string {
	return slices.Sorted(maps.Keys(messages))
}

func TestRideJoined(t *testing.T) {
	ride := sampleRide()
	ride.Riders = append(ride.Riders, app.UserRecord{ID: uuid.New(), FirstName: "No", LastName: "Email"})

	messages := sent(t, func(r *Rides) { r.RideJoined(ride, cara.ID) })

	if got, want := recipients(messages), []string{"alice@rice.edu", "bob@rice.edu", "cara@rice.edu"}; !slices.Equal(got, want) {
		t.Fatalf("recipients = %v, want %v", got, want)
	}
	if got, want := messages["cara@rice.edu"].Subject, "You're in! Ride to Hobby Airport (HOU) on Saturday, Dec 5"; got != want {
		t.Errorf("joiner subject = %q, want %q", got, want)
	}
	if body := messages["cara@rice.edu"].HTML; !strings.Contains(body, "Riders: Alice Driver, Bob Rider, Cara New, No Email</div>") {
		t.Errorf("welcome email does not list the riders:\n%s", body)
	}

	member := messages["bob@rice.edu"]
	if want := "Cara New joined your ride to Hobby Airport (HOU) on Saturday, Dec 5"; member.Subject != want {
		t.Errorf("member subject = %q, want %q", member.Subject, want)
	}
	for _, want := range []string{
		"<p>Hi Bob,</p>",
		"<p>Cara New just joined your ride.</p>",
		`Rice University <span style="font-weight:400;">to</span> Hobby Airport (HOU)`,
		"Saturday, Dec 5 at 12:30 PM",
		">4 riders (full)</div>",
		`<a href="https://example.com/rides/yk0AAgAAQACAAAAAAAAAEw"`,
		">View ride →</a>",
	} {
		if !strings.Contains(member.HTML, want) {
			t.Errorf("member email is missing %q:\n%s", want, member.HTML)
		}
	}
}

func TestEmailEscaping(t *testing.T) {
	ride := sampleRide()
	ride.Arrival.Title = "O'Hare & Midway"
	ride.Owner.FirstName = "<b>Alice</b>"

	messages := sent(t, func(r *Rides) { r.RideCancelled(ride) })

	got := messages["bob@rice.edu"]
	if want := "Your ride to O'Hare & Midway on Saturday, Dec 5 has been canceled"; got.Subject != want {
		t.Errorf("subject = %q, want %q", got.Subject, want)
	}
	if !strings.Contains(got.HTML, "&lt;b&gt;Alice&lt;/b&gt; Driver canceled your ride.") {
		t.Errorf("owner name is not escaped in the body:\n%s", got.HTML)
	}
}

func TestRideLeft(t *testing.T) {
	ride := sampleRide()
	ride.Riders = []app.UserRecord{alice, bob}

	messages := sent(t, func(r *Rides) { r.RideLeft(ride, cara) })

	if got, want := recipients(messages), []string{"alice@rice.edu", "bob@rice.edu"}; !slices.Equal(got, want) {
		t.Fatalf("recipients = %v, want %v", got, want)
	}
	if body := messages["alice@rice.edu"].HTML; !strings.Contains(body, "2 riders (2 seats open)") {
		t.Errorf("body = %q, want the remaining riders and open seats", body)
	}
}

func TestRideLeftCanceledRide(t *testing.T) {
	ride := sampleRide()
	ride.Riders = []app.UserRecord{alice, bob}
	ride.Status = app.RideStatusCancelled

	if messages := sent(t, func(r *Rides) { r.RideLeft(ride, cara) }); len(messages) != 0 {
		t.Errorf("sent %d emails about a canceled ride, want none", len(messages))
	}
}

func TestRideChanged(t *testing.T) {
	tests := []struct {
		name   string
		modify func(*app.LoadedRide)
		want   []string
	}{
		{"departure time", func(r *app.LoadedRide) { r.DepartureTime = r.DepartureTime.Add(time.Hour) },
			[]string{"Departure time: 12:30 PM → 1:30 PM"}},
		{"seats only", func(r *app.LoadedRide) { r.Capacity = 5 }, nil},
		{"departure and arrival locations", func(r *app.LoadedRide) {
			r.Departure.Title, r.Arrival.Title = "Duncan College", "IAH"
		}, []string{"Destination: Hobby Airport (HOU) → IAH", "Departure location: Rice University → Duncan College"}},
		{"notes only", func(r *app.LoadedRide) { r.Notes = "Bring snacks" }, nil},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			before, after := sampleRide(), sampleRide()
			tt.modify(&after)

			messages := sent(t, func(r *Rides) { r.RideChanged(before, after) })

			if tt.want == nil {
				if len(messages) != 0 {
					t.Errorf("sent %d emails, want none", len(messages))
				}
				return
			}
			if got, want := recipients(messages), []string{"bob@rice.edu", "cara@rice.edu"}; !slices.Equal(got, want) {
				t.Fatalf("recipients = %v, want %v", got, want)
			}
			body := messages["bob@rice.edu"].HTML
			for _, line := range tt.want {
				if !strings.Contains(body, "<li>"+line+"</li>") {
					t.Errorf("body = %q, want line %q", body, line)
				}
			}
		})
	}
}

func TestRideCancelled(t *testing.T) {
	messages := sent(t, func(r *Rides) { r.RideCancelled(sampleRide()) })

	if got, want := recipients(messages), []string{"bob@rice.edu", "cara@rice.edu"}; !slices.Equal(got, want) {
		t.Fatalf("recipients = %v, want %v", got, want)
	}
	if body := messages["bob@rice.edu"].HTML; !strings.Contains(body, "Alice Driver canceled your ride.") {
		t.Errorf("body = %q, want it to name the owner", body)
	}
	if body := messages["bob@rice.edu"].HTML; strings.Contains(body, "riders (") {
		t.Errorf("canceled email shows a rider line:\n%s", body)
	}
}

func TestRiderCount(t *testing.T) {
	for n, want := range map[int]string{1: "1 rider", 2: "2 riders"} {
		if got := riderCount(n); got != want {
			t.Errorf("riderCount(%d) = %q, want %q", n, got, want)
		}
	}
}

func TestOpenSeats(t *testing.T) {
	for n, want := range map[int]string{-1: "full", 0: "full", 1: "1 seat open", 3: "3 seats open"} {
		if got := openSeats(n); got != want {
			t.Errorf("openSeats(%d) = %q, want %q", n, got, want)
		}
	}
}
