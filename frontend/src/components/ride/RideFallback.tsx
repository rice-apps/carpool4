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
