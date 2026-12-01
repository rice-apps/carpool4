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
import { onboardingHref } from "@/lib/returnTo";
import { dayBounds, dayKey, formatDayLabel, groupRidesByDay } from "@/lib/ride";

import { takePendingReturn, usePendingReturn } from "@/hooks/usePendingReturn";

import { LoadingScreen } from "@/components/LoadingScreen";
import { useProfileStatus } from "@/components/RouteGate";
import { Notice } from "@/components/Notice";
import {
  DayGroup,
  PostFooter,
  RideRowSkeleton,
} from "@/components/ride/RideList";
import { RouteControl } from "@/components/ride/RouteControl";
import { Button } from "@/components/ui/button";

/*
 * Search never returns rides from earlier days (the server only looks back an
 * hour), so a past date would always come up empty. Drop it instead — it can
 * arrive from storage after midnight, or from a native picker that ignores min.
 */
function upcomingDate(date: string): string {
  return date && date < dayKey(new Date()) ? "" : date;
}

export default function HomePage() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const [filters, setFilters] = useState({ from: "", to: "", date: "" });
  const { from, to, date } = filters;
  const locations = useQuery(listLocations, {});

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("ride-filters");
      if (!stored) return;
      const params = new URLSearchParams(stored);
      // oxlint-disable-next-line react/set-state-in-effect -- Restore this tab's filters after hydration; storage is unavailable on the server.
      setFilters({
        from: params.get("from") || "",
        to: params.get("to") || "",
        date: upcomingDate(params.get("date") || ""),
      });
    } catch {
      /* Filters still work when browser storage is unavailable. */
    }
  }, []);

  function updateFilters(choice: typeof filters) {
    const next = { ...choice, date: upcomingDate(choice.date) };
    setFilters(next);
    try {
      sessionStorage.setItem(
        "ride-filters",
        new URLSearchParams(next).toString(),
      );
    } catch {
      /* Keep the selection in memory when it cannot be stored. */
    }
  }

  const bounds = dayBounds(date);
  const rides = useQuery(listRides, {
    departureLocationId: from || undefined,
    arrivalLocationId: to || undefined,
    departureAfter: bounds ? timestampFromDate(bounds.start) : undefined,
    departureBefore: bounds ? timestampFromDate(bounds.end) : undefined,
  });

  /*
   * Sign-in always lands here, so this is where a new student is sent to
   * onboarding — including one who signed in from the board itself, whose
   * destination ("/") has no profile gate of its own.
   */
  const pendingReturn = usePendingReturn();
  const signedIn = !loading && Boolean(session);
  const profile = useProfileStatus({ enabled: signedIn });

  useEffect(() => {
    if (loading) return;
    if (!session) {
      if (pendingReturn) takePendingReturn({ rerender: true });
      return;
    }
    if (profile.isLoading) return;
    if (profile.needsProfile) {
      router.replace(onboardingHref(pendingReturn ?? "/"));
      if (pendingReturn) takePendingReturn();
    } else if (pendingReturn && pendingReturn !== "/") {
      router.replace(pendingReturn);
      takePendingReturn();
    } else if (pendingReturn) {
      takePendingReturn({ rerender: true });
    }
  }, [
    loading,
    session,
    router,
    pendingReturn,
    profile.isLoading,
    profile.needsProfile,
  ]);

  const returning = (loading || Boolean(session)) && pendingReturn !== null;
  const checkingProfile = signedIn && profile.isLoading;
  const onboarding = signedIn && profile.needsProfile;

  const days = useMemo(
    () => groupRidesByDay(rides.data?.rides ?? []),
    [rides.data],
  );

  const named = (id: string) =>
    locations.data?.locations.find((location) => location.id === id)?.title;

  if (returning || checkingProfile || onboarding) return <LoadingScreen />;

  return (
    <div className="mx-auto w-full max-w-measure sm:px-4">
      <h1 className="sr-only">Find a ride</h1>

      <RouteControl
        locations={locations.data?.locations ?? []}
        from={from}
        to={to}
        date={date}
        disabled={locations.isLoading}
        onFrom={(from) => updateFilters({ ...filters, from })}
        onTo={(to) => updateFilters({ ...filters, to })}
        onDate={(date) => updateFilters({ ...filters, date })}
        onSwap={() => updateFilters({ from: to, to: from, date })}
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
          <p className="px-4 pb-1 text-[12px] text-t2">
            All times are in local Houston time.
          </p>
          {days.map((day) => (
            <DayGroup
              key={day.key}
              day={day}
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
                <Link
                  href="/rides/new?from=search"
                  aria-label="Post a ride on this route"
                >
                  Post a ride
                </Link>
              </Button>
              {(from || to || date) && (
                <Button
                  variant="outline"
                  onClick={() => updateFilters({ from: "", to: "", date: "" })}
                >
                  Show all rides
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
