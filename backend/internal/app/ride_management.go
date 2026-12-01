package app

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"
)

// rideChangeWindow is how long after departure a ride can still be joined,
// left, edited or cancelled.
const rideChangeWindow = time.Hour

// acceptsChanges reports whether a ride leaving at departure is still open to
// changes.
func acceptsChanges(departure time.Time) bool {
	return !departure.Before(time.Now().Add(-rideChangeWindow))
}

// CreateRide creates a ride owned by currentUser and returns it with contacts the
// caller may see.
//
// Inputs:
//   - ctx (context.Context): passes the request's timeout or cancellation
//     to the database calls.
//   - currentUser (CurrentUser): identifies the ride's owner.
//   - input (RideWriteParams): supplies the departure time, locations,
//     capacity, and optional notes.
//
// The owner must have a profile with a phone number and counts as an occupant.
// The departure must be in the future, locations must differ, and capacity
// must be at least one. Invalid input, a missing phone, or a storage failure
// returns an empty Ride and an error.
func (s *Service) CreateRide(ctx context.Context, currentUser CurrentUser, input RideWriteParams) (Ride, error) {
	tx, err := s.database.BeginTx(ctx)
	if err != nil {
		return Ride{}, err
	}
	defer tx.Rollback()

	// Riders need a phone number to contact the owner; a missing profile has none.
	owner, err := tx.UsersRepo().FindUser(ctx, currentUser.ID)
	if errors.Is(err, ErrUserNotFound) || (err == nil && strings.TrimSpace(owner.Phone) == "") {
		return Ride{}, ErrPhoneRequired
	}
	if err != nil {
		return Ride{}, err
	}

	if err := validateRideWrite(input); err != nil {
		return Ride{}, err
	}

	ride, err := tx.RidesRepo().CreateRide(ctx, currentUser.ID, input)
	if err != nil {
		return Ride{}, err
	}

	err = tx.RidesRepo().AddRideOccupant(ctx, ride, currentUser.ID)
	if err != nil {
		return Ride{}, err
	}

	rideObject, err := getUserViewableRide(ctx, tx, currentUser.ID, ride)
	if err != nil {
		return Ride{}, err
	}

	err = tx.Commit()
	if err != nil {
		return Ride{}, err
	}

	return rideObject, nil
}

// validateRideWrite returns ErrInvalidArgument unless input has a future
// departure, two distinct locations, capacity of at least one, and notes of
// at most 500 characters.
func validateRideWrite(input RideWriteParams) error {
	switch {
	case input.DepartureTime.Before(time.Now()):
		return fmt.Errorf("departure %w is in the past", ErrInvalidArgument)
	case input.ArrivalLocationID == input.DepartureLocationID:
		return fmt.Errorf("arrival and departure locations must differ: %w", ErrInvalidArgument)
	case input.ArrivalLocationID == uuid.Nil:
		return fmt.Errorf("arrival location is required: %w", ErrInvalidArgument)
	case input.DepartureLocationID == uuid.Nil:
		return fmt.Errorf("departure location is required: %w", ErrInvalidArgument)
	case input.Capacity < 1:
		return fmt.Errorf("capacity must be at least 1: %w", ErrInvalidArgument)
	case utf8.RuneCountInString(input.Notes) > 500:
		return fmt.Errorf("notes must be below 500 characters: %w", ErrInvalidArgument)
	default:
		return nil
	}
}

// UpdateRide replaces the editable fields of id and returns the updated Ride
// with contacts currentUser may see.
//
// Inputs:
//   - ctx (context.Context): passes the request's timeout or cancellation
//     to the database calls.
//   - currentUser (CurrentUser): identifies the caller who must own the ride.
//   - id (uuid.UUID): identifies the ride to update.
//   - input (RideWriteParams): supplies replacement departure, locations,
//     capacity, and notes.
//
// The ride must be active, input must be valid, and capacity must fit current
// occupants. A missing ride, denied owner, cancelled ride, invalid
// input, or storage failure returns an empty Ride and an error.

func (s *Service) UpdateRide(ctx context.Context, currentUser CurrentUser, id uuid.UUID, input RideWriteParams) (Ride, error) {
	if id == uuid.Nil {
		return Ride{}, fmt.Errorf("%w: ride ID", ErrInvalidArgument)
	}

	tx, err := s.database.BeginTx(ctx) // starts a transaction to ensure consistency
	if err != nil {
		return Ride{}, err
	}
	defer tx.Rollback()
	rideRepo := tx.RidesRepo()

	ride, err := rideRepo.GetRide(ctx, id) // calls GetRide for current ride.
	if err != nil {
		return Ride{}, err
	}

	rideOwner := ride.Owner
	currentUserID := currentUser.ID
	rideOwnerID := rideOwner.ID
	if currentUserID != rideOwnerID { // checks to ensure the person updating the ride is the owner; permission check.
		return Ride{}, ErrPermissionDenied
	}

	if ride.Status == RideStatusCancelled { // checks to ensure the Ride Status is not Cancelled (ensures ride is active)
		return Ride{}, ErrRideCancelled
	}

	if !acceptsChanges(ride.DepartureTime) {
		return Ride{}, ErrRideDeparted
	}

	if err := validateRideWrite(input); err != nil {
		return Ride{}, err
	}

	if input.Capacity < int32(len(ride.Riders)) { // checks to ensure new capacity is at least the current occupied seats
		return Ride{}, ErrCapacityBelowOccupancy
	}

	err = rideRepo.UpdateRide(ctx, ride.ID, input) // calls DB layer and check for errors in updating
	if err != nil {
		return Ride{}, err
	}

	newRide, updated, err := loadRideForViewer(ctx, tx, currentUserID, ride.ID)
	if err != nil {
		return Ride{}, err
	}

	err = tx.Commit()
	if err != nil {
		return Ride{}, err
	}

	if rideDetailsChanged(ride, updated) {
		s.notifier.RideChanged(updated)
	}
	return newRide, nil
}

// rideDetailsChanged reports whether the departure time or either location
// differs between before and after.
func rideDetailsChanged(before, after LoadedRide) bool {
	return !before.DepartureTime.Equal(after.DepartureTime) ||
		before.Departure.ID != after.Departure.ID ||
		before.Arrival.ID != after.Arrival.ID
}

// CancelRide cancels a ride and returns it with contacts currentUser may see.
//
// Inputs:
//   - ctx (context.Context): passes the request's timeout or cancellation
//     to the database calls.
//   - currentUser (CurrentUser): identifies the caller who must own the ride.
//   - id (uuid.UUID): identifies the ride to cancel.
//
// A missing ride, denied owner, or storage failure returns an empty
// Ride and an error.
func (s *Service) CancelRide(ctx context.Context, currentUser CurrentUser, id uuid.UUID) (Ride, error) {
	// checking to see if it is a missing ride
	if id == uuid.Nil {
		return Ride{}, fmt.Errorf("%w: ride ID", ErrInvalidArgument)
	}
	// create a transaction and check storage failure
	tx, err := s.database.BeginTx(ctx)
	if err != nil {
		return Ride{}, err
	}
	defer tx.Rollback()
	// get the rides repository for tx
	ridesRepo := tx.RidesRepo()
	// checking to make sure that currentUser != Owner
	ride, err := getUserViewableRide(ctx, tx, currentUser.ID, id)
	if err != nil {
		return Ride{}, err
	}
	// checking to see if the currentUser is the ride owner, if not, they can't cancel the ride
	if ride.Owner.ID != currentUser.ID {
		return Ride{}, ErrPermissionDenied
	}

	// Cancelling an already cancelled ride is a no-op, so a repeated request
	// does not notify riders again.
	if ride.Status == RideStatusCancelled {
		return ride, nil
	}

	if !acceptsChanges(ride.DepartureTime) {
		return Ride{}, ErrRideDeparted
	}

	err = ridesRepo.CancelRide(ctx, id)
	if err != nil {
		return Ride{}, err
	}
	// get contacts of canceled ride
	rideInfo, cancelled, err := loadRideForViewer(ctx, tx, currentUser.ID, id)
	if err != nil {
		return Ride{}, err
	}

	// commiting transaction
	err = tx.Commit()
	if err != nil {
		return Ride{}, err
	}
	s.notifier.RideCancelled(cancelled)
	return rideInfo, nil
}
