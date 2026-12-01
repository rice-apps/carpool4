package app

import (
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"
)

type recordingNotifier struct {
	joined    []LoadedRide
	changed   []LoadedRide
	cancelled []LoadedRide
}

func (n *recordingNotifier) RideJoined(ride LoadedRide, _ uuid.UUID) {
	n.joined = append(n.joined, ride)
}
func (n *recordingNotifier) RideChanged(ride LoadedRide)   { n.changed = append(n.changed, ride) }
func (n *recordingNotifier) RideCancelled(ride LoadedRide) { n.cancelled = append(n.cancelled, ride) }
func (n *recordingNotifier) Close() error                  { return nil }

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

func TestUpdateRideNotifiesOnlyOnVisibleChanges(t *testing.T) {
	tests := []struct {
		name   string
		modify func(*RideWriteParams)
		want   int
	}{
		{"departure time", func(p *RideWriteParams) { p.DepartureTime = p.DepartureTime.Add(time.Hour) }, 1},
		{"no change", func(*RideWriteParams) {}, 0},
		{"capacity only", func(p *RideWriteParams) { p.Capacity++ }, 0},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			fake, ride, _ := notifyFixture()
			notifier := &recordingNotifier{}
			params := writeParams(ride)
			tt.modify(&params)

			if _, err := NewService(fake, notifier).UpdateRide(t.Context(), CurrentUser{ID: ride.Owner.ID}, ride.ID, params); err != nil {
				t.Fatalf("UpdateRide: %v", err)
			}
			if got := len(notifier.changed); got != tt.want {
				t.Errorf("got %d notifications, want %d", got, tt.want)
			}
		})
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
			if n := len(notifier.joined) + len(notifier.changed) + len(notifier.cancelled); n != 0 {
				t.Errorf("got %d notifications, want 0", n)
			}
		})
	}
}
