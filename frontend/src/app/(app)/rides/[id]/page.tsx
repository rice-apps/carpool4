"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@connectrpc/connect-query";
import { useQueryClient } from "@tanstack/react-query";
import {
  cancelRide,
  getRide,
  joinRide,
  leaveRide,
} from "@/gen/carpool/v1/ride-RideService_connectquery";
import { RideStatus } from "@/gen/carpool/v1/ride_pb";
import { useAuth } from "@/lib/auth";
import {
  dayKey,
  departureTime,
  formatTimeOfDay,
  relativeDayLabel,
  rideState,
  seatDetail,
  seatWords,
} from "@/lib/ride";
import { isNotFound, requestErrorMessage } from "@/lib/requestError";
import { RequireProfile } from "@/components/RouteGate";
import {
  RideError,
  RideLoading,
  RideMissing,
} from "@/components/ride/RideFallback";
import { RouteArrowIcon } from "@/components/icons";
import { BackLink } from "@/components/BackLink";
import { Clock } from "@/components/ride/Clock";
import { formatPhone, telHref } from "@/lib/phone";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

/** A labelled row inside a grouped list, matching the board's hairline rhythm. */
function Pair({ label, children }: { label: string; children: ReactNode }) {
  return (
    /* first:border-t-0 is load-bearing: .tt-group's own rule only reaches a
       direct child, and here that is the <dl>, not this row. */
    <div className="border-t px-4 py-3 first:border-t-0">
      <dt className="text-[11px] font-bold uppercase tracking-[0.09em] text-t3">
        {label}
      </dt>
      <dd className="mt-1 text-[15px] leading-snug">{children}</dd>
    </div>
  );
}

function Section({
  title,
  children,
  className = "mt-3",
}: {
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <h2 className="tt-day">
        <b>{title}</b>
      </h2>
      <div className="tt-group">{children}</div>
    </section>
  );
}

export default function RideDetailsPage() {
  const id = useParams<{ id: string }>()?.id || "";
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const { data, error, isLoading, refetch } = useQuery(getRide, { id });
  const join = useMutation(joinRide);
  const leave = useMutation(leaveRide);
  const cancel = useMutation(cancelRide);
  /*
   * Feedback state lives here, above the profile gate the action buttons sit
   * inside — otherwise a gate re-render would wipe the message the action just
   * produced. It renders outside that subtree, and also outside the
   * `status !== CANCELLED` branch, because cancelling unmounts that branch.
   * Moving either paragraph back inside re-breaks both.
   */
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  async function act(action: "join" | "leave" | "cancel") {
    setActionError("");
    setActionSuccess("");
    try {
      if (action === "join") await join.mutateAsync({ rideId: id });
      if (action === "leave") await leave.mutateAsync({ rideId: id });
      if (action === "cancel") await cancel.mutateAsync({ id });
      await queryClient.invalidateQueries();
      setActionSuccess(
        action === "join"
          ? "You joined this ride."
          : action === "leave"
            ? "You left this ride."
            : "Ride cancelled.",
      );
    } catch (cause) {
      setActionError(
        requestErrorMessage(
          cause,
          action === "join"
            ? "Joining rides"
            : action === "leave"
              ? "Leaving rides"
              : "Cancelling rides",
          "The ride couldn’t be updated. Try again.",
        ),
      );
    }
  }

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

  const ride = data.ride;
  const state = rideState(ride);
  const isOwner = ride.owner?.id === session?.user.id;
  const isRider = ride.riders.some((rider) => rider.id === session?.user.id);

  /*
   * Owner and full say nothing: "Edit ride" / "Cancel ride" and a disabled
   * "Ride is full" already do. Past keeps a line, because its button still
   * reads "Join this ride".
   */
  const actionBlurb = isOwner
    ? null
    : isRider
      ? "Your seat is saved."
      : state === "full"
        ? null
        : state === "past"
          ? "This ride has already left."
          : "Join to save a seat and get the organizer’s number.";
  const pending = join.isPending || leave.isPending || cancel.isPending;
  const departs = departureTime(ride);
  const from = ride.departureLocation?.title || "Departure";
  const to = ride.arrivalLocation?.title || "Arrival";

  return (
    <div className="mx-auto w-full max-w-measure pb-8 sm:px-4">
      <div className="px-4 pt-4 sm:px-0">
        <BackLink href="/">Find a ride</BackLink>

        {/* Time leads here as it does on the board, in the same words. */}
        <h1 className="mt-2.5 leading-tight">
          {from}
          <RouteArrowIcon className="mx-1.5 inline size-[0.8em] text-t3 [vertical-align:-0.02em]" />
          {to}
        </h1>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <time className="text-[18px] font-bold tracking-[-0.035em]">
            <Clock value={formatTimeOfDay(ride)} />
          </time>
          <span className="text-[14px] text-t2">
            {departs ? relativeDayLabel(dayKey(departs)) : "Time unavailable"}
          </span>
          {/*
            The seat count left this line because it was redundant with the
            Seats row. "Cancelled" and "Departed" stay: they are not counts,
            and without one here a cancelled ride is identical to a live one
            apart from a single word further down the page.
          */}
          {(state === "cancelled" || state === "past") && (
            <>
              <span
                className="h-3 w-px shrink-0 self-center bg-[var(--line)]"
                aria-hidden="true"
              />
              <span className="text-[13px] font-semibold text-t2">
                {seatWords(ride)}
              </span>
            </>
          )}
        </p>
      </div>

      <Section title="Ride details" className="mt-5">
        <dl>
          <Pair label="Leaving from">
            <span className="font-medium">{from}</span>
            {ride.departureLocation?.address && (
              <span className="mt-0.5 block text-[13px] text-t2">
                {ride.departureLocation.address}
              </span>
            )}
          </Pair>
          <Pair label="Going to">
            <span className="font-medium">{to}</span>
            {ride.arrivalLocation?.address && (
              <span className="mt-0.5 block text-[13px] text-t2">
                {ride.arrivalLocation.address}
              </span>
            )}
          </Pair>
          <Pair label="Seats">{seatDetail(ride)}</Pair>
        </dl>
      </Section>

      {session && ride.notes && (
        <Section title="Notes from the organizer">
          <p className="whitespace-pre-wrap break-words px-4 py-2.5 text-[15px] leading-snug">
            {ride.notes}
          </p>
        </Section>
      )}

      {session && (
        /*
         * Contacts belong in this list, not a card of their own: the API
         * populates phone and email for every person you share a ride with,
         * and you may need to reach any of them, not only the organizer.
         */
        <Section title={`People on this ride (${ride.riders.length})`}>
          <ul>
            {ride.riders.map((rider) => (
              <li
                className="border-t px-4 py-3 first:border-t-0"
                key={rider.id}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <span className="break-words text-[15px] font-medium">
                    {rider.firstName} {rider.lastName}
                  </span>
                  <span className="shrink-0 text-[13px] text-t2">
                    {rider.id === ride.owner?.id
                      ? "Organizer"
                      : rider.id === session.user.id
                        ? "You"
                        : "Rider"}
                  </span>
                </div>
                {(rider.phone || rider.email) && (
                  <div className="mt-1 flex flex-col items-start">
                    {rider.phone && (
                      <a
                        href={telHref(rider.phone)}
                        className="py-0.5 text-[14px] font-semibold text-primary"
                        data-numeric
                      >
                        {formatPhone(rider.phone)}
                      </a>
                    )}
                    {rider.email && (
                      <a
                        href={`mailto:${rider.email}`}
                        className="break-all py-0.5 text-[13px] text-primary underline"
                      >
                        {rider.email}
                      </a>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
          {!ride.riders.some((rider) => rider.phone || rider.email) && (
            <p className="tt-foot px-4 py-2.5 text-[13px] text-t2">
              Phone and email appear once you join.
            </p>
          )}
        </Section>
      )}

      {!session && state === "open" && (
        <Section title="Join this ride">
          <div className="px-4 py-3">
            <p className="text-[14px] leading-snug text-t2">
              Sign in with your Rice account to join.
            </p>
            <Button asChild className="mt-3">
              <Link href={`/login?next=${encodeURIComponent(`/rides/${id}`)}`}>
                Sign in to join
              </Link>
            </Button>
          </div>
        </Section>
      )}

      {session && ride.status !== RideStatus.CANCELLED && (
        <>
          <RequireProfile>
            <Section
              title={
                isOwner
                  ? "You’re organizing"
                  : isRider
                    ? "You’re on this ride"
                    : "Join this ride"
              }
            >
              <div className="px-4 py-3.5">
                {actionBlurb && (
                  <p className="text-[14px] leading-snug text-t2">
                    {actionBlurb}
                  </p>
                )}
                <div
                  className={`flex flex-wrap items-center gap-2 ${actionBlurb ? "mt-3.5" : ""}`}
                >
                  {isOwner ? (
                    <>
                      <Button asChild>
                        <Link href={`/rides/${id}/edit`}>Edit ride</Link>
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" disabled={pending}>
                            Cancel ride
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Cancel this ride?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Everyone on it will see that it was cancelled.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Keep ride</AlertDialogCancel>
                            <AlertDialogAction
                              variant="destructive"
                              disabled={pending}
                              onClick={() => void act("cancel")}
                            >
                              Cancel ride
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </>
                  ) : isRider ? (
                    <Button
                      variant="outline"
                      disabled={pending}
                      onClick={() => void act("leave")}
                    >
                      {pending ? "Leaving…" : "Leave ride"}
                    </Button>
                  ) : (
                    <Button
                      disabled={pending || state === "full" || state === "past"}
                      onClick={() => void act("join")}
                    >
                      {pending
                        ? "Joining…"
                        : state === "full"
                          ? "Ride is full"
                          : "Join this ride"}
                    </Button>
                  )}
                </div>
              </div>
            </Section>
          </RequireProfile>
        </>
      )}

      {/*
        Outside the gate that wraps the buttons, and outside the status
        condition above: cancelling flips the ride to CANCELLED, which unmounts
        that whole branch — so a confirmation rendered inside it was destroyed
        by the very change it was reporting.
      */}
      {actionError && (
        <p
          className="px-4 pt-3 text-[14px] text-destructive sm:px-0"
          role="alert"
        >
          {actionError}
        </p>
      )}
      {/*
        Mounted always, filled later. Sighted users already have four
        confirmations — the section title, the button, the people list and the
        seat count — so this one is for screen readers only, and a live region
        that arrives with its text already in it is announced unreliably.
      */}
      <p className="sr-only" role="status">
        {actionSuccess}
      </p>
    </div>
  );
}
