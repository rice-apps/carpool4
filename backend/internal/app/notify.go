package app

import "github.com/google/uuid"

// Notifier informs ride members of changes to a ride. Service calls it only
// after the change is committed. Methods must not block, and implementations
// are responsible for handling their own errors.
//
// Methods receive a LoadedRide rather than a Ride so that contact details are
// not filtered by the acting user's visibility rules.
type Notifier interface {
	RideJoined(ride LoadedRide, joinerID uuid.UUID)
	RideChanged(ride LoadedRide)
	RideCancelled(ride LoadedRide)
}

// NoNotifications is a Notifier that does nothing.
var NoNotifications Notifier = noNotifier{}

type noNotifier struct{}

func (noNotifier) RideJoined(LoadedRide, uuid.UUID) {}
func (noNotifier) RideChanged(LoadedRide)           {}
func (noNotifier) RideCancelled(LoadedRide)         {}
