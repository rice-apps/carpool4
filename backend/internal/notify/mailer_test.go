package notify

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"slices"
	"testing"
)

func TestResendSend(t *testing.T) {
	var (
		calls   int
		auth    string
		payload struct {
			From    string   `json:"from"`
			To      []string `json:"to"`
			Subject string   `json:"subject"`
			HTML    string   `json:"html"`
			Text    *string  `json:"text"`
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

	message := Message{To: "a@rice.edu", Subject: "Your ride", HTML: "<p>It leaves soon.</p>"}
	if err := mailer.Send(t.Context(), message); err != nil {
		t.Fatalf("Send: %v", err)
	}
	if auth != "Bearer key_123" {
		t.Errorf("Authorization = %q", auth)
	}
	if calls != 1 {
		t.Errorf("got %d requests, want 1", calls)
	}
	if payload.From != "rides@example.edu" || !slices.Equal(payload.To, []string{message.To}) ||
		payload.Subject != message.Subject || payload.HTML != message.HTML || payload.Text != nil {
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

			err := mailer.Send(t.Context(), Message{To: "a@rice.edu", Subject: "x", HTML: "y"})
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
