"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@connectrpc/connect-query";
import { listMyRides } from "@/gen/carpool/v1/ride-RideService_connectquery";
import type { Ride } from "@/gen/carpool/v1/ride_pb";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DayGroup, RideRowSkeleton } from "@/components/ride/RideList";
import { groupRidesByDay, rideState } from "@/lib/ride";
import { requestErrorMessage } from "@/lib/requestError";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

const HISTORY = ["past", "cancelled"];

export default function MyRidesPage() {
  const [view, setView] = useState("upcoming");
  const { session } = useAuth();
  const { data, error, isLoading, refetch } = useQuery(listMyRides, {});

  const history = view !== "upcoming";
  const rides = useMemo(
    () =>
      (data?.rides ?? []).filter((ride) =>
        history
          ? HISTORY.includes(rideState(ride))
          : !HISTORY.includes(rideState(ride)),
      ),
    [data, history],
  );

  /*
   * The tabs are a filter, not a grouping — each one is still a list of rides
   * on days, so it reuses the board's own grouping. History reads newest first.
   */
  const days = useMemo(
    () => groupRidesByDay(rides, { newestFirst: history }),
    [rides, history],
  );

  /* Every ride here is one you are on, so say which side you are on. */
  const captionFor = (ride: Ride) =>
    ride.owner?.id === session?.user.id
      ? "You’re organizing"
      : `${ride.owner?.firstName || "A Rice student"} is organizing`;

  return (
    <div className="mx-auto w-full max-w-measure pb-8 sm:px-4">
      <div className="flex items-end justify-between gap-3 px-4 pt-4 sm:px-0">
        <div>
          <h1>My rides</h1>
          <p className="mt-0.5 text-[14px] text-t2">
            Rides you have posted or joined.
          </p>
        </div>
        <Button asChild size="sm" className="hidden sm:inline-flex">
          <Link href="/rides/new">Post a ride</Link>
        </Button>
      </div>

      <Tabs value={view} onValueChange={setView}>
        <TabsList className="mx-4 mt-3 sm:mx-0" aria-label="Ride history">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="history">Past &amp; cancelled</TabsTrigger>
        </TabsList>
        <TabsContent value={view}>
          {isLoading ? (
            <section aria-busy="true">
              <p className="tt-day" role="status">
                <b>Loading your rides…</b>
              </p>
              <div className="tt-group">
                <RideRowSkeleton />
                <RideRowSkeleton />
              </div>
            </section>
          ) : error ? (
            <section className="px-6 pt-10 text-center" role="alert">
              <h2>Your rides didn’t load</h2>
              <p className="mx-auto mt-1.5 max-w-sm text-[14px] text-t2">
                {requestErrorMessage(
                  error,
                  "Getting your rides",
                  "Couldn’t load your rides.",
                )}
              </p>
              <Button onClick={() => void refetch()} className="mt-4">
                Try again
              </Button>
            </section>
          ) : days.length ? (
            days.map((day) => (
              <DayGroup key={day.key} day={day} captionFor={captionFor} />
            ))
          ) : (
            <section className="px-6 pt-10 text-center">
              <h2>{history ? "No past rides yet" : "No upcoming rides"}</h2>
              <p className="mx-auto mt-1.5 max-w-sm text-[14px] leading-relaxed text-t2">
                {history
                  ? "Your past and cancelled rides will appear here."
                  : "Find a ride going your way, or post your own."}
              </p>
              {!history && (
                <Button asChild className="mt-4">
                  <Link href="/">Find a ride</Link>
                </Button>
              )}
            </section>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
