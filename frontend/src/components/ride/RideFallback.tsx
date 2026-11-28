"use client";

import { Button } from "@/components/ui/button";
import { MessageScreen } from "@/components/MessageScreen";

/** The three states a single-ride route can be in before it has a ride. */
export function RideLoading() {
  return (
    <p className="px-4 py-12 text-center text-[14px] text-t2" role="status">
      Loading ride…
    </p>
  );
}

export function RideError({
  message,
  onRetry,
  back,
  backLabel,
}: {
  message: string;
  onRetry: () => void;
  back?: string;
  backLabel?: string;
}) {
  return (
    <MessageScreen
      title="This ride didn’t load"
      back={back}
      backLabel={backLabel}
      alert
      action={<Button onClick={onRetry}>Try again</Button>}
    >
      {message}
    </MessageScreen>
  );
}

export function RideMissing({
  title = "Ride not found",
  note,
  back,
  backLabel,
}: {
  title?: string;
  note?: string;
  back?: string;
  backLabel?: string;
}) {
  return (
    <MessageScreen title={title} back={back} backLabel={backLabel}>
      {note ?? "It may have been cancelled, or the link may be wrong."}
    </MessageScreen>
  );
}
