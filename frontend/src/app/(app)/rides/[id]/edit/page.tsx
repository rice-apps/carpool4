"use client";

import { useParams } from "next/navigation";

import { useQuery } from "@connectrpc/connect-query";

import { getRide } from "@/gen/carpool/v1/ride-RideService_connectquery";
import { RideStatus } from "@/gen/carpool/v1/ride_pb";

import { useAuth } from "@/lib/auth";
import { isNotFound, requestErrorMessage } from "@/lib/requestError";

import { RideForm } from "@/components/RideForm";
import {
  RideError,
  RideLoading,
  RideMissing,
} from "@/components/ride/RideFallback";

export default function EditRidePage() {
  const id = useParams<{ id: string }>()?.id || "";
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
  /* Two different refusals: say the one that applies. */
  if (data.ride.owner?.id !== session?.user.id)
    return (
      <RideMissing
        title="You can’t edit this ride"
        note="Only the organizer can change a ride."
        back={`/rides/${id}`}
        backLabel="Back to ride"
      />
    );
  if (data.ride.status === RideStatus.CANCELLED)
    return (
      <RideMissing
        title="You can’t edit this ride"
        note="This ride was cancelled, so it can’t be changed."
        back={`/rides/${id}`}
        backLabel="Back to ride"
      />
    );

  return <RideForm ride={data.ride} />;
}
