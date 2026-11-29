"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { useQuery } from "@connectrpc/connect-query";
import {
  listLocations,
  listRides,
} from "@/gen/carpool/v1/ride-RideService_connectquery";
import {
  DayGroup,
  PostFooter,
  RideRowSkeleton,
} from "@/components/ride/RideList";
import { RouteControl } from "@/components/ride/RouteControl";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Notice } from "@/components/Notice";
import { dayBounds, formatDayLabel, groupRidesByDay } from "@/lib/ride";
import { requestErrorMessage } from "@/lib/requestError";
import { useAuth } from "@/lib/auth";
import { returnToKey } from "@/lib/returnTo";
import { usePendingReturn } from "@/hooks/usePendingReturn";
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

  /*
   * Sign-in always returns to "/" because Supabase is given the origin as its
   * redirect, so this route is the hand-off point for a deep-link sign-in.
   * Read the pending destination before first paint: rendering the board and
   * then navigating away is what made every such sign-in flash the ride list.
   */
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

  /*
   * Hold the screen only while a hand-off is still possible — during the auth
   * bootstrap, or for a signed-in visitor, and only until the look for a
   * destination comes back empty. A signed-out browser gets the board at once,
   * which is the common case and the one that must never stall.
   */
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
          title="The board didn’t load"
          action={
            <Button onClick={() => void rides.refetch()}>Try again</Button>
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
              /* Only a lone filtered end drops back. With both set there is
                 nothing left to contrast against, and the row reads disabled. */
              dimFrom={Boolean(from) && !to}
              dimTo={Boolean(to) && !from}
            />
          ))}
          <PostFooter />
        </>
      ) : (
        /* The most-seen screen on the site. An exact-day filter is the quickest
           way to land here, so it always offers a way back out. */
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
