package main

import (
	"encoding/json"
	"net/http"

	"github.com/rice-apps/carpool4/backend/internal/config"
)

func notificationSettingsHandler(cfg *config.Config) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		json.NewEncoder(w).Encode(struct {
			EmailNotificationsEnabled bool `json:"emailNotificationsEnabled"`
		}{EmailNotificationsEnabled: cfg.EmailNotificationsEnabled()})
	})
}
