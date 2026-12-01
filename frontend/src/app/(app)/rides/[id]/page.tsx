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
import { CAPTION } from "@/components/form/classes";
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
 * The line above the action buttons, or null where the heading and the button
 * already say it — the organizer, a rider and a full ride. A departed ride
 * always needs a line, because the buttons it shows are all disabled.
 */
function actionNote({
  isMember,
  canChange,
  state,
}: {
  isMember: boolean;
  canChange: boolean;
  state: ReturnType<typeof rideState>;
}): string | null {
  if (isMember)
    return canChange
      ? null
      : "This ride has departed, so it can no longer be changed.";
  if (state === "full") return null;
  if (state === "past") return "This ride is in the past.";
  return "Joining adds you to the ride and shows everyone’s contact details.";
}

function Pair({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-t px-4 py-3 first:border-t-0">
      <dt className={CAPTION}>{label}</dt>
      <dd className="mt-1 text-[15px] leading-snug">{children}</dd>
    </div>
  );
}

function Phone({ value }: { value: string }) {
  const dial = telHref(value);
  const shown = formatPhone(value);
  if (!dial) {
    return (
      <span className="py-0.5 text-[14px] font-semibold text-t1">{shown}</span>
    );
  }
  return (
    <a
      href={dial}
      className="py-0.5 text-[14px] font-semibold text-primary"
      data-numeric
    >
      {shown}
    </a>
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
  });
  let notificationBlurb: string | null = null;
  if (emailNotifications && canChange) {
    if (isOwner) {
      notificationBlurb = "You’ll be notified when someone joins your ride.";
    } else if (isRider) {
      notificationBlurb =
        "You’ll get emails when someone joins, the route or departure time changes, or the ride is cancelled.";
    } else if (state === "open") {
      notificationBlurb = "People on this ride will be emailed when you join.";
    }
  }
  const pending = join.isPending || leave.isPending || cancel.isPending;
  const departs = departureTime(ride);
  const from = ride.departureLocation?.title || "Departure";
  const to = ride.arrivalLocation?.title || "Arrival";

  return (
    <PageShell>
      <div className="px-4 pt-4 sm:px-0">
        <BackLink href="/">Find a ride</BackLink>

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
          {stateWord && <Pair label="Status">{stateWord}</Pair>}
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
        <Section title={`People on this ride (${ride.riders.length})`}>
          <ul>
            {ride.riders.map((rider) => (
              <li
                className="border-t px-4 py-3 first:border-t-0"
                key={rider.id}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <span className="min-w-0 max-w-full break-words text-[15px] font-medium">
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
                    {rider.phone && <Phone value={rider.phone} />}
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
              Contact information will appear once you join.
            </p>
          )}
        </Section>
      )}

      {!session && state === "open" && (
        <Section title="Join this ride">
          <div className="px-4 py-3">
            <p className="text-[14px] leading-snug text-t2">
              Sign in with your Rice Google account to join.
            </p>
            <Button asChild className="mt-3">
              <Link href={`/login?next=${encodeURIComponent(`/rides/${code}`)}`}>
                Sign in to join
              </Link>
            </Button>
          </div>
        </Section>
      )}

      {session && ride.status !== RideStatus.CANCELLED && (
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
              {notificationBlurb && (
                <p
                  className={`text-[13px] leading-snug text-t2 ${actionBlurb ? "mt-2" : ""}`}
                >
                  {notificationBlurb}
                </p>
              )}
              <div
                className={`flex flex-wrap items-center gap-2 ${actionBlurb || notificationBlurb ? "mt-3.5" : ""}`}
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
          </Section>
        </RequireProfile>
      )}

      {actionError && (
        <p
          className="px-4 pt-3 text-[14px] text-destructive sm:px-0"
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
