// Package notify emails ride members about changes to their rides.
package notify

import (
	"context"
	"errors"
	"log/slog"
	"net/url"
	"strconv"
	"time"

	"github.com/google/uuid"
	"github.com/resend/resend-go/v3"
)

const (
	sendTimeout  = 10 * time.Second
	sendAttempts = 3
)

// Message is a plain-text email.
type Message struct {
	To      []string
	Subject string
	Body    string
}

// Mailer sends email.
type Mailer interface {
	Send(ctx context.Context, message Message) error
}

// Resend is a Mailer that sends through the Resend API.
type Resend struct {
	client *resend.Client
	from   string
}

// NewResend returns a Resend that authenticates with apiKey and sends from the
// address from, which must use a domain verified in Resend.
func NewResend(apiKey, from string) *Resend {
	return &Resend{client: resend.NewClient(apiKey), from: from}
}

// Send sends message. It does nothing if message has no recipients.
//
// Rate limiting and network errors are retried. Every attempt carries the same
// idempotency key, so Resend delivers the message at most once.
func (r *Resend) Send(ctx context.Context, message Message) error {
	if len(message.To) == 0 {
		return nil
	}
	req := &resend.SendEmailRequest{
		From:    r.from,
		To:      message.To,
		Subject: message.Subject,
		Text:    message.Body,
	}
	opts := &resend.SendEmailOptions{IdempotencyKey: uuid.NewString()}

	var err error
	for attempt := 1; ; attempt++ {
		if _, err = r.client.Emails.SendWithOptions(ctx, req, opts); err == nil {
			return nil
		}
		delay, ok := retryDelay(err, attempt)
		if !ok || attempt == sendAttempts {
			return err
		}
		select {
		case <-time.After(delay):
		case <-ctx.Done():
			return err
		}
	}
}

// retryDelay reports whether err is worth retrying and how long to wait first.
// resend-go does not expose the status of other API errors, so a 5xx cannot be
// told apart from an authentication or validation failure and is not retried.
func retryDelay(err error, attempt int) (time.Duration, bool) {
	backoff := time.Duration(attempt) * 500 * time.Millisecond
	if rateLimit, ok := errors.AsType[*resend.RateLimitError](err); ok {
		if seconds, err := strconv.Atoi(rateLimit.RetryAfter); err == nil {
			return time.Duration(seconds) * time.Second, true
		}
		return backoff, true
	}
	if _, ok := errors.AsType[*url.Error](err); ok {
		return backoff, true
	}
	return 0, false
}

// deliver sends message in a new goroutine and logs any error. It does not use
// the request context, which is canceled when the RPC returns.
func deliver(logger *slog.Logger, mailer Mailer, message Message) {
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), sendTimeout)
		defer cancel()
		if err := mailer.Send(ctx, message); err != nil {
			logger.Error("notification not sent",
				slog.String("subject", message.Subject),
				slog.Int("recipients", len(message.To)),
				slog.String("error", err.Error()))
		}
	}()
}
