"use client";

import { useParams } from "next/navigation";

import { useQuery } from "@connectrpc/connect-query";

import { getRide } from "@/gen/carpool/v1/ride-RideService_connectquery";
import { RideStatus } from "@/gen/carpool/v1/ride_pb";

import { useAuth } from "@/lib/auth";
import { isNotFound, requestErrorMessage } from "@/lib/requestError";
import { rideHref, rideId as decodeRideId } from "@/lib/rideLink";
import { acceptsChanges } from "@/lib/ride";

import { MessageScreen } from "@/components/MessageScreen";
import { RideForm } from "@/components/ride/RideForm";
import {
  RideError,
  RideLoading,
  RideMissing,
} from "@/components/ride/RideFallback";

function CannotEdit({ id, reason }: { id: string; reason: string }) {
  return (
    <MessageScreen
      title="You can’t edit this ride"
      back={rideHref(id)}
      backLabel="Back to ride"
    >
      {reason}
    </MessageScreen>
  );
}

export default function EditRidePage() {
  const id = decodeRideId(useParams<{ id: string }>()?.id || "");
  const { session } = useAuth();
  const { data, error, isLoading, refetch } = useQuery(
    getRide,
    { id: id ?? "" },
    { enabled: id !== null },
  );

  if (!id) return <RideMissing />;
  if (isLoading) return <RideLoading />;
  if (error && isNotFound(error)) return <RideMissing />;
  if (error)
    return (
      <RideError
        message={requestErrorMessage(
          error,
          "Getting ride details",
          "Check your connection and try again.",
        )}
        onRetry={() => void refetch()}
      />
    );
  if (!data?.ride) return <RideMissing />;

  if (data.ride.owner?.id !== session?.user.id)
    return (
      <CannotEdit id={id} reason="Only the organizer can change a ride." />
    );
  if (data.ride.status === RideStatus.CANCELLED)
    return (
      <CannotEdit
        id={id}
        reason="This ride was cancelled, so it can’t be changed."
      />
    );
  if (!acceptsChanges(data.ride))
    return (
      <CannotEdit
        id={id}
        reason="This ride has departed, so it can’t be changed."
      />
    );

  return <RideForm ride={data.ride} />;
}
