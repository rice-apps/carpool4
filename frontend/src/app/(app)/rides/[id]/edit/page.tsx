"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@connectrpc/connect-query";
import { getRide } from "@/gen/carpool/v1/ride-RideService_connectquery";
import { RideForm } from "@/components/RideForm";
import { useAuth } from "@/lib/auth";
import { RideStatus } from "@/gen/carpool/v1/ride_pb";
import { isNotFound, requestErrorMessage } from "@/lib/requestError";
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
          "Couldn’t load this ride.",
        )}
        onRetry={() => void refetch()}
      />
    );
  if (!data?.ride) return <RideMissing />;
  if (
    data.ride.owner?.id !== session?.user.id ||
    data.ride.status === RideStatus.CANCELLED
  )
    return (
      <RideMissing
        title="You can’t edit this ride"
        note="Only its organizer can, and a cancelled ride can’t be changed."
        back={`/rides/${id}`}
        backLabel="Back to ride"
      />
    );

  return <RideForm ride={data.ride} />;
}
