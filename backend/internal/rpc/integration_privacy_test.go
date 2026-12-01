package rpc_test

import (
	"testing"

	"connectrpc.com/connect"
	"github.com/google/uuid"

	"github.com/rice-apps/carpool4/backend/internal/gen/carpool/v1"
)

// A past shared ride still grants profile access, but each ride response requires
// membership in that ride, including immediately after joining or leaving.
func TestRideContactsRequireMembershipDespitePastSharedRide(t *testing.T) {
	f := newDBMutationFixture(t)
	f.request.Capacity = 3
	id := f.create(t)
	if _, err := f.server.JoinRide(dbCaller(f.first), connect.NewRequest(&carpoolv1.JoinRideRequest{RideId: id})); err != nil {
		t.Fatal(err)
	}
	owner := f.owner.String()
	before, err := f.server.GetUser(dbCaller(f.second), connect.NewRequest(&carpoolv1.GetUserRequest{UserId: &owner}))
	if err != nil {
		t.Fatal(err)
	}
	assertRPCContactRedacted(t, before.Msg.User, f.owner)
	past := uuid.New()
	if _, err := f.db.Exec(`INSERT INTO rides (id, departure_time, departure_location_id, arrival_location_id, owner_id, capacity, status) VALUES ($1, now() - interval '1 year', $2, $3, $4, 2, 'cancelled')`, past, f.request.DepartureLocationId, f.request.ArrivalLocationId, f.owner); err != nil {
		t.Fatal(err)
	}
	if _, err := f.db.Exec(`INSERT INTO ride_occupants (ride_id, user_id) VALUES ($1, $2), ($1, $3)`, past, f.owner, f.second); err != nil {
		t.Fatal(err)
	}
	user, err := f.server.GetUser(dbCaller(f.second), connect.NewRequest(&carpoolv1.GetUserRequest{UserId: &owner}))
	if err != nil {
		t.Fatalf("GetUser() error = %v", err)
	}
	if user.Msg.User.Email == "" || user.Msg.User.Phone == "" {
		t.Errorf("contacts = email %q phone %q, want both visible after a past shared ride",
			user.Msg.User.Email, user.Msg.User.Phone)
	}
	ride, err := f.server.GetRide(dbCaller(f.second), connect.NewRequest(&carpoolv1.GetRideRequest{Id: id}))
	if err != nil {
		t.Fatal(err)
	}
	assertRPCRideContactVisibility(t, ride.Msg.Ride, false)
	listed, err := f.server.ListRides(dbCaller(f.second), connect.NewRequest(&carpoolv1.ListRidesRequest{}))
	if err != nil {
		t.Fatalf("ListRides() error = %v", err)
	}
	if len(listed.Msg.Rides) != 1 || listed.Msg.Rides[0].Id != id {
		t.Fatalf("discovery did not return the current ride: %v", listed.Msg.Rides)
	}
	assertRPCRideContactVisibility(t, listed.Msg.Rides[0], false)
	mine, err := f.server.ListMyRides(dbCaller(f.first), connect.NewRequest(&carpoolv1.ListMyRidesRequest{}))
	if err != nil {
		t.Fatalf("ListMyRides() error = %v", err)
	}
	if len(mine.Msg.Rides) != 1 {
		t.Fatalf("participant history = %d rides, want 1", len(mine.Msg.Rides))
	}
	assertRPCRideContactVisibility(t, mine.Msg.Rides[0], true)
	participant, err := f.server.GetRide(dbCaller(f.first), connect.NewRequest(&carpoolv1.GetRideRequest{Id: id}))
	if err != nil {
		t.Fatalf("GetRide() error = %v", err)
	}
	assertRPCRideContactVisibility(t, participant.Msg.Ride, true)
	owned, err := f.server.GetRide(dbCaller(f.owner), connect.NewRequest(&carpoolv1.GetRideRequest{Id: id}))
	if err != nil {
		t.Fatalf("owner GetRide() error = %v", err)
	}
	assertRPCRideContactVisibility(t, owned.Msg.Ride, true)
	joined, err := f.server.JoinRide(dbCaller(f.second), connect.NewRequest(&carpoolv1.JoinRideRequest{RideId: id}))
	if err != nil {
		t.Fatalf("JoinRide() error = %v", err)
	}
	assertRPCRideContactVisibility(t, joined.Msg.Ride, true)
	left, err := f.server.LeaveRide(dbCaller(f.second), connect.NewRequest(&carpoolv1.LeaveRideRequest{RideId: id}))
	if err != nil {
		t.Fatalf("LeaveRide() error = %v", err)
	}
	assertRPCRideContactVisibility(t, left.Msg.Ride, false)
	after, err := f.server.GetRide(dbCaller(f.second), connect.NewRequest(&carpoolv1.GetRideRequest{Id: id}))
	if err != nil {
		t.Fatalf("GetRide() after leaving error = %v", err)
	}
	assertRPCRideContactVisibility(t, after.Msg.Ride, false)
}

func assertRPCRideContactVisibility(t *testing.T, ride *carpoolv1.Ride, wantVisible bool) {
	t.Helper()
	if ride == nil || ride.Owner == nil || len(ride.Riders) == 0 {
		t.Fatal("ride must include its owner and riders")
	}
	people := append([]*carpoolv1.User{ride.Owner}, ride.Riders...)
	for _, person := range people {
		if (person.Email != "") != wantVisible || (person.Phone != "") != wantVisible {
			t.Errorf("ride %s user %s contact visibility: email present = %v, phone present = %v, want %v",
				ride.Id, person.Id, person.Email != "", person.Phone != "", wantVisible)
		}
	}
}
