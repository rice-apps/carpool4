package app

// Service provides carpool operations using application-owned storage.
// Protected operations require a verified, nonempty CurrentUser from the caller.
// Public ride reads also accept guests. Authentication belongs to the RPC layer.
//
// Fields:
//   - database: starts a transaction for each operation that reads or writes data.
//   - notifier: informs ride members of joins, updates, and cancellations.
type Service struct {
	database Database
	notifier Notifier
}

// NewService returns a Service that uses database for storage access and
// notifier to inform ride members of changes.
func NewService(database Database, notifier Notifier) *Service {
	return &Service{database: database, notifier: notifier}
}
