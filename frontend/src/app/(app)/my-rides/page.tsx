"use client";

import { useMemo, useState } from "react";

import Link from "next/link";

import { useQuery } from "@connectrpc/connect-query";

import { listMyRides } from "@/gen/carpool/v1/ride-RideService_connectquery";
import type { Ride } from "@/gen/carpool/v1/ride_pb";

import { useAuth } from "@/lib/auth";
import { requestErrorMessage } from "@/lib/requestError";
import { groupRidesByDay, rideState } from "@/lib/ride";

import { Notice } from "@/components/Notice";
import { PageHeading, PageShell } from "@/components/PageShell";
import { DayGroup, RideRowSkeleton } from "@/components/ride/RideList";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

  const days = useMemo(
    () => groupRidesByDay(rides, { newestFirst: history }),
    [rides, history],
  );

  const captionFor = (ride: Ride) =>
    ride.owner?.id === session?.user.id
      ? "You’re organizing"
      : `${ride.owner?.firstName} is organizing`;

  return (
    <PageShell>
      <PageHeading
        title="My rides"
        action={
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/rides/new">Post a ride</Link>
          </Button>
        }
      >
        Rides you have posted or joined.
      </PageHeading>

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
            <Notice
              alert
              title="Your rides didn’t load"
              action={
                <Button variant="outline" onClick={() => void refetch()}>
                  Try again
                </Button>
              }
            >
              {requestErrorMessage(
                error,
                "Getting your rides",
                "Check your connection and try again.",
              )}
            </Notice>
          ) : days.length ? (
            days.map((day) => (
              <DayGroup key={day.key} day={day} captionFor={captionFor} />
            ))
          ) : (
            <Notice
              title={history ? "No past rides yet" : "No upcoming rides"}
              action={
                history ? undefined : (
                  <Button asChild>
                    <Link href="/">Find a ride</Link>
                  </Button>
                )
              }
            >
              {history
                ? "Your past and cancelled rides will appear here."
                : "Find a ride, or post your own."}
            </Notice>
          )}
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
