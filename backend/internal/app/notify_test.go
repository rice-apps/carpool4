package app

import (
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"
)

type recordingNotifier struct {
	joined    []LoadedRide
	left      []UserRecord
	changed   [][2]LoadedRide
	cancelled []LoadedRide
}

func (n *recordingNotifier) RideJoined(ride LoadedRide, _ uuid.UUID) {
	n.joined = append(n.joined, ride)
}
func (n *recordingNotifier) RideLeft(_ LoadedRide, rider UserRecord) { n.left = append(n.left, rider) }
func (n *recordingNotifier) RideChanged(before, after LoadedRide) {
	n.changed = append(n.changed, [2]LoadedRide{before, after})
}
func (n *recordingNotifier) RideCancelled(ride LoadedRide) { n.cancelled = append(n.cancelled, ride) }
func (n *recordingNotifier) Close() error                  { return nil }

func (n *recordingNotifier) count() int {
	return len(n.joined) + len(n.left) + len(n.changed) + len(n.cancelled)
}

func notifyFixture() (*fakeDatabase, LoadedRide, UserRecord) {
	owner := UserRecord{ID: uuid.New(), FirstName: "Alice", Email: "alice@rice.edu"}
	rider := UserRecord{ID: uuid.New(), FirstName: "Bob", Email: "bob@rice.edu"}
	joiner := UserRecord{ID: uuid.New(), FirstName: "Cara", Email: "cara@rice.edu"}
	ride := LoadedRide{
		ID:            uuid.New(),
		DepartureTime: time.Now().Add(48 * time.Hour),
		Owner:         owner,
		Departure:     LocationRecord{ID: uuid.New(), Title: "Rice"},
		Arrival:       LocationRecord{ID: uuid.New(), Title: "IAH"},
		Riders:        []UserRecord{owner, rider},
		Capacity:      4,
		Status:        RideStatusActive,
	}
	return newFakeDatabase([]UserRecord{owner, rider, joiner}, ride), ride, joiner
}

func writeParams(ride LoadedRide) RideWriteParams {
	return RideWriteParams{
		DepartureTime:       ride.DepartureTime,
		DepartureLocationID: ride.Departure.ID,
		ArrivalLocationID:   ride.Arrival.ID,
		Capacity:            ride.Capacity,
	}
}

func TestJoinRideNotifies(t *testing.T) {
	fake, ride, joiner := notifyFixture()
	notifier := &recordingNotifier{}

	if _, err := NewService(fake, notifier).JoinRide(t.Context(), CurrentUser{ID: joiner.ID}, ride.ID); err != nil {
		t.Fatalf("JoinRide: %v", err)
	}
	if len(notifier.joined) != 1 {
		t.Fatalf("got %d notifications, want 1", len(notifier.joined))
	}
	if got := len(notifier.joined[0].Riders); got != 3 {
		t.Errorf("got %d riders, want 3 including the joiner", got)
	}
}

func TestLeaveRideNotifies(t *testing.T) {
	fake, ride, _ := notifyFixture()
	rider := ride.Riders[1]
	notifier := &recordingNotifier{}

	if _, err := NewService(fake, notifier).LeaveRide(t.Context(), CurrentUser{ID: rider.ID}, ride.ID); err != nil {
		t.Fatalf("LeaveRide: %v", err)
	}
	if len(notifier.left) != 1 {
		t.Fatalf("got %d notifications, want 1", len(notifier.left))
	}
	if got := notifier.left[0]; got.ID != rider.ID || got.Email == "" {
		t.Errorf("left rider = %+v, want %s with their email", got, rider.FirstName)
	}
}

func TestUpdateRideNotifiesWithBeforeAndAfter(t *testing.T) {
	fake, ride, _ := notifyFixture()
	notifier := &recordingNotifier{}
	params := writeParams(ride)
	params.DepartureTime = params.DepartureTime.Add(time.Hour)

	if _, err := NewService(fake, notifier).UpdateRide(t.Context(), CurrentUser{ID: ride.Owner.ID}, ride.ID, params); err != nil {
		t.Fatalf("UpdateRide: %v", err)
	}
	if len(notifier.changed) != 1 {
		t.Fatalf("got %d notifications, want 1", len(notifier.changed))
	}
	before, after := notifier.changed[0][0], notifier.changed[0][1]
	if !before.DepartureTime.Equal(ride.DepartureTime) || !after.DepartureTime.Equal(params.DepartureTime) {
		t.Errorf("departure before = %v, after = %v; want %v, %v",
			before.DepartureTime, after.DepartureTime, ride.DepartureTime, params.DepartureTime)
	}
}

func TestCancelRideNotifiesWithUnfilteredContacts(t *testing.T) {
	fake, ride, _ := notifyFixture()
	fake.visible = func(uuid.UUID, uuid.UUID) bool { return false }
	notifier := &recordingNotifier{}

	if _, err := NewService(fake, notifier).CancelRide(t.Context(), CurrentUser{ID: ride.Owner.ID}, ride.ID); err != nil {
		t.Fatalf("CancelRide: %v", err)
	}
	if len(notifier.cancelled) != 1 {
		t.Fatalf("got %d notifications, want 1", len(notifier.cancelled))
	}
	for _, u := range notifier.cancelled[0].Riders {
		if u.Email == "" {
			t.Errorf("rider %s has no email", u.FirstName)
		}
	}
}

func TestCancelRideTwiceNotifiesOnce(t *testing.T) {
	fake, ride, _ := notifyFixture()
	notifier := &recordingNotifier{}
	service := NewService(fake, notifier)

	for range 2 {
		if _, err := service.CancelRide(t.Context(), CurrentUser{ID: ride.Owner.ID}, ride.ID); err != nil {
			t.Fatalf("CancelRide: %v", err)
		}
	}
	if got := len(notifier.cancelled); got != 1 {
		t.Errorf("got %d notifications, want 1", got)
	}
}

func TestNoNotificationWithoutCommit(t *testing.T) {
	tests := []struct {
		name string
		call func(*Service, LoadedRide, UserRecord) error
	}{
		{"join", func(s *Service, ride LoadedRide, joiner UserRecord) error {
			_, err := s.JoinRide(t.Context(), CurrentUser{ID: joiner.ID}, ride.ID)
			return err
		}},
		{"update", func(s *Service, ride LoadedRide, _ UserRecord) error {
			params := writeParams(ride)
			params.DepartureTime = params.DepartureTime.Add(time.Hour)
			_, err := s.UpdateRide(t.Context(), CurrentUser{ID: ride.Owner.ID}, ride.ID, params)
			return err
		}},
		{"leave", func(s *Service, ride LoadedRide, _ UserRecord) error {
			_, err := s.LeaveRide(t.Context(), CurrentUser{ID: ride.Riders[1].ID}, ride.ID)
			return err
		}},
		{"cancel", func(s *Service, ride LoadedRide, _ UserRecord) error {
			_, err := s.CancelRide(t.Context(), CurrentUser{ID: ride.Owner.ID}, ride.ID)
			return err
		}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			fake, ride, joiner := notifyFixture()
			commitErr := errors.New("commit failed")
			fake.failOp, fake.failErr = opCommit, commitErr
			notifier := &recordingNotifier{}

			if err := tt.call(NewService(fake, notifier), ride, joiner); !errors.Is(err, commitErr) {
				t.Fatalf("got error %v, want %v", err, commitErr)
			}
			if n := notifier.count(); n != 0 {
				t.Errorf("got %d notifications, want 0", n)
			}
		})
	}
}
