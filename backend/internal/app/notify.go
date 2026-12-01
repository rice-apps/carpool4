package app

import "github.com/google/uuid"

// Notifier informs ride members of committed changes to a ride. Methods must
// not block and handle their own errors. Close waits for pending notifications.
//
// Methods receive a LoadedRide rather than a Ride so that contact details are
// not filtered by the acting user's visibility rules. RideChanged is called
// for every update; the Notifier decides which changes are worth telling
// riders about.
type Notifier interface {
	RideJoined(ride LoadedRide, joinerID uuid.UUID)
	RideLeft(ride LoadedRide, rider UserRecord)
	RideChanged(before, after LoadedRide)
	RideCancelled(ride LoadedRide)
	Close() error
}

// NoNotifications is a Notifier that does nothing.
var NoNotifications Notifier = noNotifier{}

type noNotifier struct{}

func (noNotifier) RideJoined(LoadedRide, uuid.UUID)   {}
func (noNotifier) RideLeft(LoadedRide, UserRecord)    {}
func (noNotifier) RideChanged(LoadedRide, LoadedRide) {}
func (noNotifier) RideCancelled(LoadedRide)           {}
func (noNotifier) Close() error                       { return nil }
