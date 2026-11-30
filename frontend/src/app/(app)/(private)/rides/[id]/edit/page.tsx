"use client";

import { useParams } from "next/navigation";

import { useQuery } from "@connectrpc/connect-query";

import { getRide } from "@/gen/carpool/v1/ride-RideService_connectquery";
import { RideStatus } from "@/gen/carpool/v1/ride_pb";

import { useAuth } from "@/lib/auth";
import { isNotFound, requestErrorMessage } from "@/lib/requestError";
import { rideId } from "@/lib/rideLink";
import { acceptsChanges } from "@/lib/ride";

import { MessageScreen } from "@/components/MessageScreen";
import { RideForm } from "@/components/ride/RideForm";
import {
  RideError,
  RideLoading,
  RideMissing,
} from "@/components/ride/RideFallback";

function CannotEdit({ code, reason }: { code: string; reason: string }) {
  return (
    <MessageScreen
      title="You can’t edit this ride"
      back={`/rides/${code}`}
      backLabel="Back to ride"
    >
      {reason}
    </MessageScreen>
  );
}

export default function EditRidePage() {
  const code = useParams<{ id: string }>()?.id || "";
  const id = rideId(code);
  if (!id) return <RideMissing />;
  return <EditRide id={id} code={code} />;
}

function EditRide({ id, code }: { id: string; code: string }) {
  const { session } = useAuth();
  const { data, error, isLoading, refetch } = useQuery(getRide, { id });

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
      <CannotEdit code={code} reason="Only the organizer can change a ride." />
    );
  if (data.ride.status === RideStatus.CANCELLED)
    return (
      <CannotEdit
        code={code}
        reason="This ride was cancelled, so it can’t be changed."
      />
    );
  if (!acceptsChanges(data.ride))
    return (
      <CannotEdit
        code={code}
        reason="This ride has departed, so it can’t be changed."
      />
    );

  return <RideForm ride={data.ride} />;
}
