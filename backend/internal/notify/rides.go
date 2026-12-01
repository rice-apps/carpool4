package notify

import (
	"context"
	"embed"
	"encoding/base64"
	"fmt"
	"log/slog"
	"slices"
	"strings"
	"sync"
	"text/template"
	"time"
	_ "time/tzdata" // the container image has no zoneinfo

	"github.com/google/uuid"

	"github.com/rice-apps/carpool4/backend/internal/app"
)

// Each template renders the subject on its first line, then a blank line,
// then the body.
//
//go:embed templates/*.txt
var templateFiles embed.FS

var templates = template.Must(template.ParseFS(templateFiles, "templates/*.txt"))

const sendTimeout = 10 * time.Second

// houston is the time zone used to display departure times.
var houston = mustLoadLocation("America/Chicago")

func mustLoadLocation(name string) *time.Location {
	loc, err := time.LoadLocation(name)
	if err != nil {
		panic(err)
	}
	return loc
}

// email holds the values a template can use.
type email struct {
	RecipientName     string
	RiderName         string
	OwnerName         string
	ArrivalLocation   string
	DepartureLocation string
	DepartureDate     string
	DepartureTime     string
	OccupiedSeats     int
	OpenSeats         string
	RiderNames        string
	RideLink          string
	SiteLink          string
	Changes           []change
}

type change struct {
	Field, Old, New string
}

// Rides is an app.Notifier that emails each member of a ride separately.
type Rides struct {
	mailer  Mailer
	logger  *slog.Logger
	siteURL string
	pending sync.WaitGroup
}

// NewRides returns a Rides that sends through mailer, links to rides under
// siteURL, and logs failures to logger.
func NewRides(mailer Mailer, logger *slog.Logger, siteURL string) *Rides {
	return &Rides{mailer: mailer, logger: logger, siteURL: strings.TrimSuffix(siteURL, "/")}
}

// RideJoined welcomes the new rider and tells everyone else on the ride.
func (r *Rides) RideJoined(ride app.LoadedRide, joinerID uuid.UUID) {
	joiner := findUser(ride.Riders, joinerID)
	e := r.details(ride)
	r.send("welcome.txt", joiner, e)

	e.RiderName = displayName(joiner)
	r.sendAll("joined.txt", ride, joinerID, e)
}

// RideLeft tells the owner and remaining riders that rider left, unless the
// ride is already canceled.
func (r *Rides) RideLeft(ride app.LoadedRide, rider app.UserRecord) {
	if ride.Status == app.RideStatusCancelled {
		return
	}
	e := r.details(ride)
	e.RiderName = displayName(rider)
	r.sendAll("left.txt", ride, rider.ID, e)
}

// RideChanged tells the riders what the owner changed. Edits that change
// none of the details shown in the email, such as the notes, send nothing.
func (r *Rides) RideChanged(before, after app.LoadedRide) {
	e := r.details(after)
	e.Changes = changes(before, after)
	if len(e.Changes) == 0 {
		return
	}
	r.sendAll("changed.txt", after, after.Owner.ID, e)
}

// RideCancelled tells the riders that the owner cancelled the ride.
func (r *Rides) RideCancelled(ride app.LoadedRide) {
	r.sendAll("cancelled.txt", ride, ride.Owner.ID, r.details(ride))
}

// Close waits for pending emails to be sent or fail. Notifications must not
// start once Close is called, so call it after the server stops handling
// requests. If shutdown times out with requests still running, one of them can
// start a notification late and its email may be lost.
func (r *Rides) Close() error {
	r.pending.Wait()
	return nil
}

func (r *Rides) details(ride app.LoadedRide) email {
	people := members(ride)
	names := make([]string, len(people))
	for i, u := range people {
		names[i] = displayName(u)
	}
	return email{
		OwnerName:         displayName(ride.Owner),
		ArrivalLocation:   ride.Arrival.Title,
		DepartureLocation: ride.Departure.Title,
		DepartureDate:     departureDate(ride.DepartureTime),
		DepartureTime:     departureTime(ride.DepartureTime),
		OccupiedSeats:     len(people),
		OpenSeats:         openSeats(int(ride.Capacity) - len(people)),
		RiderNames:        strings.Join(names, ", "),
		RideLink:          r.siteURL + "/rides/" + rideCode(ride.ID),
		SiteLink:          r.siteURL,
	}
}

// sendAll emails every member of the ride except the one with ID excluded.
func (r *Rides) sendAll(name string, ride app.LoadedRide, excluded uuid.UUID, e email) {
	for _, u := range members(ride) {
		if u.ID != excluded {
			r.send(name, u, e)
		}
	}
}

func (r *Rides) send(name string, to app.UserRecord, e email) {
	if to.Email == "" {
		return
	}
	e.RecipientName = to.FirstName
	if e.RecipientName == "" {
		e.RecipientName = "there"
	}

	var text strings.Builder
	if err := templates.ExecuteTemplate(&text, name, e); err != nil {
		r.logger.Error("notification not rendered",
			slog.String("template", name),
			slog.String("error", err.Error()))
		return
	}
	subject, body, _ := strings.Cut(text.String(), "\n\n")
	message := Message{To: to.Email, Subject: subject, Body: body}

	// The caller's context may end before the send does.
	r.pending.Go(func() {
		ctx, cancel := context.WithTimeout(context.Background(), sendTimeout)
		defer cancel()
		if err := r.mailer.Send(ctx, message); err != nil {
			r.logger.Error("notification not sent",
				slog.String("subject", message.Subject),
				slog.String("error", err.Error()))
		}
	})
}

// members returns the ride's owner followed by its other riders. The owner is
// not guaranteed to be among the riders.
func members(ride app.LoadedRide) []app.UserRecord {
	people := []app.UserRecord{ride.Owner}
	for _, u := range ride.Riders {
		if u.ID != ride.Owner.ID {
			people = append(people, u)
		}
	}
	return people
}

func changes(before, after app.LoadedRide) []change {
	var list []change
	add := func(field, old, new string) {
		if old != new {
			list = append(list, change{field, old, new})
		}
	}
	add("Destination", before.Arrival.Title, after.Arrival.Title)
	add("Date", departureDate(before.DepartureTime), departureDate(after.DepartureTime))
	add("Departure time", departureTime(before.DepartureTime), departureTime(after.DepartureTime))
	add("Departure location", before.Departure.Title, after.Departure.Title)
	return list
}

func findUser(users []app.UserRecord, id uuid.UUID) app.UserRecord {
	if i := slices.IndexFunc(users, func(u app.UserRecord) bool { return u.ID == id }); i >= 0 {
		return users[i]
	}
	return app.UserRecord{}
}

func openSeats(n int) string {
	switch {
	case n <= 0:
		return "full"
	case n == 1:
		return "1 seat open"
	default:
		return fmt.Sprintf("%d seats open", n)
	}
}

func departureDate(t time.Time) string {
	return t.In(houston).Format("Monday, Jan 2")
}

func departureTime(t time.Time) string {
	return t.In(houston).Format("3:04 PM")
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
