package notify

import (
	"context"
	"encoding/base64"
	"fmt"
	"log/slog"
	"slices"
	"strings"
	"sync"
	"time"
	_ "time/tzdata" // the container image has no zoneinfo

	"github.com/google/uuid"

	"github.com/rice-apps/carpool4/backend/internal/app"
)

// houston is the time zone used to display departure times.
var houston = mustLoadLocation("America/Chicago")

func mustLoadLocation(name string) *time.Location {
	loc, err := time.LoadLocation(name)
	if err != nil {
		panic(err)
	}
	return loc
}

// Rides is an app.Notifier that emails a ride's owner and riders. The user who
// made the change is not emailed.
type Rides struct {
	mailer  Mailer
	logger  *slog.Logger
	appURL  string
	pending sync.WaitGroup
}

// NewRides returns a Rides that sends through mailer and logs failures to
// logger. If appURL is set, each email links to the ride.
func NewRides(mailer Mailer, logger *slog.Logger, appURL string) *Rides {
	return &Rides{mailer: mailer, logger: logger, appURL: strings.TrimSuffix(appURL, "/")}
}

func (r *Rides) RideJoined(ride app.LoadedRide, joinerID uuid.UUID) {
	var joiner app.UserRecord
	if i := slices.IndexFunc(ride.Riders, func(u app.UserRecord) bool { return u.ID == joinerID }); i >= 0 {
		joiner = ride.Riders[i]
	}
	who := displayName(joiner)
	openSeats := max(int(ride.Capacity)-len(ride.Riders), 0)

	r.send(ride, joinerID,
		fmt.Sprintf("%s joined your ride to %s", who, ride.Arrival.Title),
		fmt.Sprintf("%s joined your ride from %s on %s.\n\nThat leaves %d of %d seats open.",
			who, route(ride), departure(ride), openSeats, ride.Capacity))
}

func (r *Rides) RideChanged(ride app.LoadedRide) {
	r.send(ride, ride.Owner.ID,
		fmt.Sprintf("Your ride to %s has changed", ride.Arrival.Title),
		fmt.Sprintf("%s changed the ride you are on.\n\nIt now leaves %s, %s.",
			displayName(ride.Owner), route(ride), departure(ride)))
}

func (r *Rides) RideCancelled(ride app.LoadedRide) {
	r.send(ride, ride.Owner.ID,
		fmt.Sprintf("Your ride to %s was cancelled", ride.Arrival.Title),
		fmt.Sprintf("%s cancelled the ride from %s on %s.\n\nYou will need another way there.",
			displayName(ride.Owner), route(ride), departure(ride)))
}

func (r *Rides) send(ride app.LoadedRide, actorID uuid.UUID, subject, body string) {
	if r.appURL != "" {
		body += fmt.Sprintf("\n\nSee the ride: %s/rides/%s\n", r.appURL, rideCode(ride.ID))
	}
	message := Message{To: recipients(ride, actorID), Subject: subject, Body: body}

	// The caller's context may end before the send does.
	r.pending.Go(func() {
		ctx, cancel := context.WithTimeout(context.Background(), sendTimeout)
		defer cancel()
		if err := r.mailer.Send(ctx, message); err != nil {
			r.logger.Error("notification not sent",
				slog.String("subject", message.Subject),
				slog.Int("recipients", len(message.To)),
				slog.String("error", err.Error()))
		}
	})
}

// Close waits for pending emails to be sent or fail. Notifications must not
// start once Close is called, so call it after the server stops handling
// requests. If shutdown times out with requests still running, one of them can
// start a notification late and its email may be lost.
func (r *Rides) Close() error {
	r.pending.Wait()
	return nil
}

// recipients returns the distinct email addresses of the ride's owner and
// riders, except excluded. The owner is not guaranteed to be among the riders.
func recipients(ride app.LoadedRide, excluded uuid.UUID) []string {
	var to []string
	for _, u := range append([]app.UserRecord{ride.Owner}, ride.Riders...) {
		if u.ID != excluded && u.Email != "" && !slices.Contains(to, u.Email) {
			to = append(to, u.Email)
		}
	}
	return to
}

func route(ride app.LoadedRide) string {
	return ride.Departure.Title + " to " + ride.Arrival.Title
}

func departure(ride app.LoadedRide) string {
	return ride.DepartureTime.In(houston).Format("Mon, Jan 2 at 3:04 PM MST")
}

func displayName(u app.UserRecord) string {
	if name := strings.TrimSpace(u.FirstName + " " + u.LastName); name != "" {
		return name
	}
	return u.Email
}

// rideCode returns the ride ID as it appears in ride URLs: the 16 bytes of the
// UUID in unpadded URL-safe base64.
func rideCode(id uuid.UUID) string {
	return base64.RawURLEncoding.EncodeToString(id[:])
}
