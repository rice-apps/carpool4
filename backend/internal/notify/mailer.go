// Package notify emails ride members about changes to their rides.
//
// Delivery is best-effort. Emails are not persisted, so any still pending when
// the process exits abruptly are lost.
package notify

import (
	"context"
	"errors"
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

// Send sends message, retrying rate limits and network errors. Every attempt
// uses the same idempotency key, so the message is delivered at most once. A
// message with no recipients is not sent. Resend rejects messages with more
// than 50 recipients.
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

// retryDelay reports whether err is transient and how long to wait before
// retrying. Other API errors carry no status code, so they are not retried.
func retryDelay(err error, attempt int) (time.Duration, bool) {
	backoff := time.Duration(attempt) * 500 * time.Millisecond
	if rateLimit, ok := errors.AsType[*resend.RateLimitError](err); ok {
		if seconds, convErr := strconv.Atoi(rateLimit.RetryAfter); convErr == nil {
			return time.Duration(seconds) * time.Second, true
		}
		return backoff, true
	}
	if _, ok := errors.AsType[*url.Error](err); ok {
		return backoff, true
	}
	return 0, false
}
