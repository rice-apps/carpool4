"use client";

import { useEffect, useMemo, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { useQuery } from "@connectrpc/connect-query";

import {
  listLocations,
  listRides,
} from "@/gen/carpool/v1/ride-RideService_connectquery";

import { useAuth } from "@/lib/auth";
import { requestErrorMessage } from "@/lib/requestError";
import { returnToKey } from "@/lib/returnTo";
import { dayBounds, formatDayLabel, groupRidesByDay } from "@/lib/ride";

import { usePendingReturn } from "@/hooks/usePendingReturn";

import { LoadingScreen } from "@/components/LoadingScreen";
import { Notice } from "@/components/Notice";
import {
  DayGroup,
  PostFooter,
  RideRowSkeleton,
} from "@/components/ride/RideList";
import { RouteControl } from "@/components/ride/RouteControl";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const locations = useQuery(listLocations, {});

  const bounds = dayBounds(date);
  const rides = useQuery(listRides, {
    departureLocationId: from || undefined,
    arrivalLocationId: to || undefined,
    departureAfter: bounds ? timestampFromDate(bounds.start) : undefined,
    departureBefore: bounds ? timestampFromDate(bounds.end) : undefined,
  });

  /* Supabase redirects to the origin, so this route is the deep-link hand-off. */
  const pendingReturn = usePendingReturn();

  useEffect(() => {
    if (loading || !pendingReturn) return;
    try {
      // Consume it either way; a key that outlived its sign-in is stale.
      sessionStorage.removeItem(returnToKey);
    } catch {
      /* Private mode: nothing to clear. */
    }
    if (session) router.replace(pendingReturn);
  }, [loading, session, router, pendingReturn]);

  /* Hold the screen only while a hand-off is still possible. */
  const returning = (loading || Boolean(session)) && pendingReturn !== null;

  const days = useMemo(
    () => groupRidesByDay(rides.data?.rides ?? []),
    [rides.data],
  );

  const named = (id: string) =>
    locations.data?.locations.find((location) => location.id === id)?.title;

  if (returning) return <LoadingScreen />;

  return (
    <div className="mx-auto w-full max-w-measure sm:px-4">
      <h1 className="sr-only">Find a ride</h1>

      <RouteControl
        locations={locations.data?.locations ?? []}
        from={from}
        to={to}
        date={date}
        disabled={locations.isLoading}
        onFrom={setFrom}
        onTo={setTo}
        onDate={setDate}
        onSwap={() => {
          setFrom(to);
          setTo(from);
        }}
      />

      {locations.error && (
        <p className="px-4 py-2 text-[13px] text-destructive" role="alert">
          {requestErrorMessage(
            locations.error,
            "Getting locations",
            "Couldn’t load locations.",
          )}{" "}
          <button
            onClick={() => void locations.refetch()}
            className="underline"
          >
            Try again
          </button>
        </p>
      )}

      {rides.isLoading ? (
        <section aria-busy="true">
          <p className="tt-day" role="status">
            <b>Loading rides…</b>
          </p>
          <div className="tt-group">
            <RideRowSkeleton />
            <RideRowSkeleton />
            <RideRowSkeleton />
          </div>
        </section>
      ) : rides.error ? (
        <Notice
          alert
          title="Rides didn’t load"
          action={
            <Button variant="outline" onClick={() => void rides.refetch()}>
              Try again
            </Button>
          }
        >
          {requestErrorMessage(
            rides.error,
            "Getting rides",
            "Check your connection and try again.",
          )}
        </Notice>
      ) : days.length ? (
        <>
          {/* Every location is in Houston, and so is every time on this board.
              "Houston time" over "Central Time" because it is what a student
              would say, and it stays right across daylight saving. */}
          {/* t2, not t3: Ink 3 clears 4.5:1 on a white card but only reaches
              4.3:1 on the warm page ground this line sits on. */}
          <p className="px-4 pb-1 text-[12px] text-t2">
            All times are in local Houston time.
          </p>
          {days.map((day) => (
            <DayGroup
              key={day.key}
              day={day}
              /* With both ends set there is nothing to contrast against. */
              dimFrom={Boolean(from) && !to}
              dimTo={Boolean(to) && !from}
            />
          ))}
          <PostFooter />
        </>
      ) : (
        <Notice
          title={
            from || to
              ? "No rides on this route yet"
              : date
                ? `No rides on ${formatDayLabel(date)}`
                : "No rides posted yet"
          }
          action={
            <>
              <Button asChild>
                <Link href="/rides/new" aria-label="Post a ride on this route">
                  Post a ride
                </Link>
              </Button>
              {date && (
                <Button variant="outline" onClick={() => setDate("")}>
                  Show all dates
                </Button>
              )}
            </>
          }
        >
          Nobody has posted a ride
          {from && to
            ? ` from ${named(from)} to ${named(to)}`
            : from
              ? ` leaving from ${named(from)}`
              : to
                ? ` to ${named(to)}`
                : ""}
          {date ? ` on ${formatDayLabel(date)}` : ""}. Post yours, and other
          students will be able to join your ride!
        </Notice>
      )}
    </div>
  );
}
