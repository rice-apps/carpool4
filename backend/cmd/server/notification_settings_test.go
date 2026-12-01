package main

import (
	"io"
	"log/slog"
	"net/http/httptest"
	"testing"

	"github.com/rice-apps/carpool4/backend/internal/app"
	"github.com/rice-apps/carpool4/backend/internal/config"
)

func TestNotificationSettingsMatchSender(t *testing.T) {
	for _, tc := range []struct {
		name    string
		key     string
		from    string
		appURL  string
		enabled bool
	}{
		{name: "none set"},
		{name: "key only", key: "secret-key"},
		{name: "sender only", from: "rides@rice.edu"},
		{name: "no app URL", key: "secret-key", from: "rides@rice.edu"},
		{name: "blank key", key: " \t", from: "rides@rice.edu", appURL: "https://example.com"},
		{name: "blank sender", key: "secret-key", from: " \t", appURL: "https://example.com"},
		{name: "blank app URL", key: "secret-key", from: "rides@rice.edu", appURL: " \t"},
		{name: "all set", key: "secret-key", from: "rides@rice.edu", appURL: "https://example.com", enabled: true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			cfg := &config.Config{ResendAPIKey: tc.key, ResendFrom: tc.from, AppURL: tc.appURL}
			response := httptest.NewRecorder()
			notificationSettingsHandler(cfg).ServeHTTP(response, httptest.NewRequest("GET", "/notification-settings", nil))
			want := "{\"emailNotificationsEnabled\":false}\n"
			if tc.enabled {
				want = "{\"emailNotificationsEnabled\":true}\n"
			}
			if response.Code != 200 || response.Body.String() != want {
				t.Fatalf("response = %d %s, want 200 %s", response.Code, response.Body, want)
			}
			if got := response.Header().Get("Content-Type"); got != "application/json" {
				t.Errorf("Content-Type = %q, want application/json", got)
			}
			if got := response.Header().Get("Cache-Control"); got != "no-store" {
				t.Errorf("Cache-Control = %q, want no-store", got)
			}
			notifier := rideNotifier(cfg, slog.New(slog.NewTextHandler(io.Discard, nil)))
			defer notifier.Close()
			if enabled := notifier != app.NoNotifications; enabled != tc.enabled {
				t.Errorf("sender enabled = %v, want %v", enabled, tc.enabled)
			}
		})
	}
}
