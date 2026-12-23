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

import { useEmailNotifications } from "@/hooks/useEmailNotifications";

import { useAuth } from "@/lib/auth";
import { formatPhone, telHref } from "@/lib/phone";
import { isNotFound, requestErrorMessage } from "@/lib/requestError";
import { rideId } from "@/lib/rideLink";
import {
  acceptsChanges,
  dayKey,
  departureTime,
  formatTimeOfDay,
  relativeDayLabel,
  rideState,
  rideStateWord,
  seatDetail,
} from "@/lib/ride";

import { BackLink } from "@/components/BackLink";
import { PageShell } from "@/components/PageShell";
import { RequireProfile } from "@/components/RouteGate";
import { RouteArrowIcon } from "@/components/icons";
import { Clock } from "@/components/ride/Clock";
import {
  RideError,
  RideLoading,
  RideMissing,
} from "@/components/ride/RideFallback";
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
import { Button } from "@/components/ui/button";

/**
 * A departed ride needs a line because its action buttons are disabled. An
 * open ride says what joining shows to the other riders. Otherwise, the
 * buttons already describe the action.
 */
function actionNote({
  isMember,
  canChange,
  state,
  emailNotifications,
}: {
  isMember: boolean;
  canChange: boolean;
  state: ReturnType<typeof rideState>;
  emailNotifications: boolean;
}): string | null {
  if (isMember)
    return canChange
      ? null
      : "This ride has departed, so it can no longer be changed.";
  if (state === "past") return "This ride is in the past.";
  if (state === "open")
    return emailNotifications
      ? "Everyone on this ride will get an email when you join. You’ll see each other’s contact info on this page."
      : "Once you join, you’ll see each other’s contact info on this page.";
  return null;
}

function Pair({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 border-t px-4 py-3 first:border-t-0">
      <dt className="w-24 shrink-0 text-[14px] leading-[22px] text-t3">{label}</dt>
      <dd className="min-w-0 flex-1 text-[15px] leading-[22px]">{children}</dd>
    </div>
  );
}

function Phone({ value }: { value: string }) {
  const dial = telHref(value);
  const shown = formatPhone(value);
  if (!dial) {
    return (
      <span className="py-0.5 text-[14px] text-t1">{shown}</span>
    );
  }
  return (
    <a
      href={dial}
      className="py-0.5 text-[14px] font-medium text-accent hover:underline"
      data-numeric
    >
      {shown}
    </a>
  );
}

function Section({
  title,
  children,
  className = "mt-1",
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
  const code = useParams<{ id: string }>()?.id || "";
  const id = rideId(code);
  if (!id) return <RideMissing />;
  return <RideDetails id={id} code={code} />;
}

function RideDetails({ id, code }: { id: string; code: string }) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const { data, error, isLoading, refetch } = useQuery(getRide, { id });
  const join = useMutation(joinRide);
  const leave = useMutation(leaveRide);
  const cancel = useMutation(cancelRide);
  const emailNotifications = useEmailNotifications();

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
          "Check your connection and try again.",
        )}
        onRetry={() => void refetch()}
      />
    );
  if (!data?.ride) return <RideMissing />;

  const ride = data.ride;
  const state = rideState(ride);
  const isOwner = ride.owner?.id === session?.user.id;
  const isRider = ride.riders.some((rider) => rider.id === session?.user.id);

  const stateWord = rideStateWord(ride);
  const canChange = acceptsChanges(ride);
  const actionBlurb = actionNote({
    isMember: isOwner || isRider,
    canChange,
    state,
    emailNotifications,
  });
  let notificationBlurb: string | null = null;
  if (emailNotifications && canChange) {
    if (isOwner) {
      notificationBlurb = "You’ll get an email when someone joins or leaves your ride.";
    } else if (isRider) {
      notificationBlurb =
        "You’ll get emails when someone joins or leaves, the route or departure time changes, or the ride is canceled.";
    }
  }
  const pending = join.isPending || leave.isPending || cancel.isPending;
  const departs = departureTime(ride);
  const from = ride.departureLocation?.title || "Departure";
  const to = ride.arrivalLocation?.title || "Arrival";

  return (
    <PageShell>
      <div className="px-4 pt-4 sm:px-0 sm:pt-6">
        <BackLink href="/">Find a ride</BackLink>

        <h1 className="mt-3">
          {from}
          <RouteArrowIcon className="mx-2 inline size-[0.7em] text-accent [vertical-align:-0.02em]" />
          {to}
        </h1>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <time className="text-[16px] font-medium leading-6 text-primary">
            <Clock value={formatTimeOfDay(ride)} />
          </time>
          <span className="text-[15px] leading-6 text-t2">
            {departs ? relativeDayLabel(dayKey(departs)) : "Time unavailable"}
          </span>
        </p>
      </div>

      <Section title="Ride details" className="mt-1">
        <dl>
          <Pair label="Leaving from">
            <span className="font-medium">{from}</span>
            {ride.departureLocation?.address && (
              <span className="block text-[14px] leading-5 text-t2">
                {ride.departureLocation.address}
              </span>
            )}
          </Pair>
          <Pair label="Going to">
            <span className="font-medium">{to}</span>
            {ride.arrivalLocation?.address && (
              <span className="block text-[14px] leading-5 text-t2">
                {ride.arrivalLocation.address}
              </span>
            )}
          </Pair>
          {stateWord && <Pair label="Status">{stateWord}</Pair>}
          <Pair label="Seats">{seatDetail(ride)}</Pair>
        </dl>
      </Section>

      {session && ride.notes && (
        <Section title="Notes from the organizer">
          <p className="whitespace-pre-wrap break-words px-4 py-3 text-[15px] leading-[22px]">
            {ride.notes}
          </p>
        </Section>
      )}

      {session && (
        <Section title={`People on this ride (${ride.riders.length})`}>
          <ul>
            {ride.riders.map((rider) => (
              <li
                className="border-t px-4 py-3 first:border-t-0"
                key={rider.id}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <span className="min-w-0 max-w-full break-words text-[15px] font-medium leading-[22px]">
                    {rider.firstName} {rider.lastName}
                  </span>
                  <span className="shrink-0 text-[14px] text-t3">
                    {rider.id === ride.owner?.id
                      ? "Organizer"
                      : rider.id === session.user.id
                        ? "You"
                        : "Rider"}
                  </span>
                </div>
                {(rider.phone || rider.email) && (
                  <div className="mt-1 flex flex-col items-start">
                    {rider.phone && <Phone value={rider.phone} />}
                    {rider.email && (
                      <a
                        href={`mailto:${rider.email}`}
                        className="break-all py-0.5 text-[14px] text-accent hover:underline"
                      >
                        {rider.email}
                      </a>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {!session && state === "open" && (
        <Section title="Join this ride">
          <div className="px-4 py-4">
            <p className="text-[15px] leading-[22px] text-t2">
              Sign in with your Rice Google account to join.
            </p>
            <Button asChild className="mt-4">
              <Link href={`/login?next=${encodeURIComponent(`/rides/${code}`)}`}>
                Sign in to join
              </Link>
            </Button>
          </div>
        </Section>
      )}

      {session && ride.status !== RideStatus.CANCELLED && (
        <RequireProfile>
          <div className="mt-5 px-4 sm:px-0">
            {actionBlurb && (
              <p className="text-[15px] leading-[22px] text-t2">
                {actionBlurb}
              </p>
            )}
            {notificationBlurb && (
              <p
                className={`text-[14px] leading-5 text-t3 ${actionBlurb ? "mt-1" : ""}`}
              >
                {notificationBlurb}
              </p>
            )}
            <div
              className={`flex flex-wrap items-center gap-3 ${actionBlurb || notificationBlurb ? "mt-4" : ""}`}
            >
              {isOwner ? (
                <>
                  <Button asChild={canChange} disabled={!canChange}>
                    {canChange ? (
                      <Link href={`/rides/${code}/edit`}>Edit ride</Link>
                    ) : (
                      "Edit ride"
                    )}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        disabled={pending || !canChange}
                      >
                        Cancel ride
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Cancel this ride?</AlertDialogTitle>
                        {emailNotifications && (
                          <AlertDialogDescription>
                            Riders will be notified about the cancellation.
                          </AlertDialogDescription>
                        )}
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
                  disabled={pending || !canChange}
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
        </RequireProfile>
      )}

      {actionError && (
        <p
          className="px-4 pt-3 text-[14px] leading-6 text-destructive sm:px-0"
          role="alert"
        >
          {actionError}
        </p>
      )}

      <p className="sr-only" role="status">
        {actionSuccess}
      </p>
    </PageShell>
  );
}
