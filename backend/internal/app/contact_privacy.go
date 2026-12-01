package app

import (
	"context"
	"slices"

	"github.com/google/uuid"
)

// getVisibleProfile returns a stored profile with contacts allowed for currentUser.
// Self can see their contacts; shared-ride permission is checked through tx.
// Guests receive no contacts. A failed permission check returns no profile and
// the lookup error. The stored record is unchanged.
func getVisibleProfile(ctx context.Context, tx Transaction, currentUser CurrentUser, record UserRecord) (User, error) {
	if currentUser.ID == uuid.Nil {
		return buildUserResult(record, false), nil
	}
	if currentUser.ID == record.ID {
		return buildUserResult(record, true), nil
	}
	visibleIDs, err := tx.UsersRepo().ListContactVisibleUserIDs(ctx, currentUser.ID, []uuid.UUID{record.ID})
	if err != nil {
		return User{}, err
	}
	return buildUserResult(record, slices.Contains(visibleIDs, record.ID)), nil
}

// buildUserResult is the internal copying step used by the privacy helpers.
// They decide contact permission before calling it. It does not query storage.
func buildUserResult(record UserRecord, includeContact bool) User {
	user := User{ID: record.ID, FirstName: record.FirstName, LastName: record.LastName}
	// Names stay visible even when contact details do not.
	if !includeContact {
		return user
	}
	user.Email = record.Email
	user.Phone = record.Phone
	return user
}

// buildRidesForViewer builds ride results with the fields viewerID may receive.
// Guests receive trip facts without people or notes. Signed-in viewers receive
// names and notes, with contacts only on rides they own or have joined.
// It preserves ride order and leaves the stored data unchanged.
func buildRidesForViewer(viewerID uuid.UUID, rides []LoadedRide) []Ride {
	result := make([]Ride, len(rides))
	// Build trip facts for everyone; add personal fields only for a verified viewer.
	for i, loaded := range rides {
		result[i] = Ride{
			ID:                loaded.ID,
			DepartureTime:     loaded.DepartureTime,
			DepartureLocation: loaded.Departure,
			ArrivalLocation:   loaded.Arrival,
			Capacity:          loaded.Capacity,
			OccupiedSeats:     int32(len(loaded.Riders)),
			Status:            loaded.Status,
		}
		if viewerID == uuid.Nil {
			continue
		}
		isMember := loaded.Owner.ID == viewerID
		for _, rider := range loaded.Riders {
			if rider.ID == viewerID {
				isMember = true
				break
			}
		}
		riders := make([]User, len(loaded.Riders))
		for j, rider := range loaded.Riders {
			riders[j] = buildUserResult(rider, isMember)
		}
		result[i].Owner = buildUserResult(loaded.Owner, isMember)
		result[i].Riders = riders
		result[i].Notes = loaded.Notes
	}
	return result
}
