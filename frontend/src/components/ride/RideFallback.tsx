"use client";

import { LoadingScreen } from "@/components/LoadingScreen";
import { MessageScreen } from "@/components/MessageScreen";
import { Button } from "@/components/ui/button";

export function RideLoading() {
  return <LoadingScreen label="Loading ride…" />;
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
      action={
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      }
    >
      {message}
    </MessageScreen>
  );
}

export function RideMissing() {
  return (
    <MessageScreen title="Ride not found">
      The link may be wrong, or the ride is no longer available.
    </MessageScreen>
  );
}
