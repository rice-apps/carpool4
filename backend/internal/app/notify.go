package app

import "github.com/google/uuid"

// Notifier informs ride members of committed changes to a ride. Methods must
// not block and handle their own errors. Close waits for pending notifications.
//
// Methods receive a LoadedRide rather than a Ride so that contact details are
// not filtered by the acting user's visibility rules.
type Notifier interface {
	RideJoined(ride LoadedRide, joinerID uuid.UUID)
	RideChanged(ride LoadedRide)
	RideCancelled(ride LoadedRide)
	Close() error
}

// NoNotifications is a Notifier that does nothing.
var NoNotifications Notifier = noNotifier{}

type noNotifier struct{}

func (noNotifier) RideJoined(LoadedRide, uuid.UUID) {}
func (noNotifier) RideChanged(LoadedRide)           {}
func (noNotifier) RideCancelled(LoadedRide)         {}
func (noNotifier) Close() error                     { return nil }
