import Link from "next/link";

import type { Ride } from "@/gen/carpool/v1/ride_pb";

import { rideHref } from "@/lib/rideLink";

import {
  relativeDayLabel,
  seatWords,
  timeOfDay,
  type RideDay,
} from "@/lib/ride";

import { RouteArrowIcon } from "@/components/icons";
import { Clock } from "@/components/ride/Clock";
import { Button } from "@/components/ui/button";

export function RideRow({
  ride,
  dimFrom = false,
  dimTo = false,
  caption,
}: {
  ride: Ride;
  /** The end you filtered on is a constant, so it drops back out of the way. */
  dimFrom?: boolean;
  dimTo?: boolean;
  /** Replaces the notes line where the row's context matters more. */
  caption?: string;
}) {
  const from = ride.departureLocation?.title || "Departure";
  const to = ride.arrivalLocation?.title || "Arrival";
  const sub = caption ?? ride.notes.trim();
  const { clock, meridiem } = timeOfDay(ride);
  const seats = seatWords(ride);

  return (
    <Link
      href={rideHref(ride.id)}
      aria-label={`View ride from ${from} to ${to}, ${seats}`}
      className="tt-row transition-[background-color] duration-150 hover:bg-fill active:bg-fill"
    >
      <time className="tt-time">
        <b>
          <Clock value={clock} />
        </b>
        <i>{meridiem}</i>
      </time>
      <span className="min-w-0 flex-1">
        <span className="tt-route flex flex-wrap items-baseline gap-x-1.5">
          <span className={`min-w-0 ${dimFrom ? "text-t3" : ""}`}>{from}</span>
          <span className={`min-w-0 ${dimTo ? "text-t3" : ""}`}>
            <RouteArrowIcon className="mr-1.5 inline size-[0.9em] text-accent [vertical-align:-0.08em]" />
            {to}
          </span>
        </span>
        {sub && (
          <span className="block truncate text-[14px] leading-5 text-t2">
            {sub}
          </span>
        )}
      </span>
      <span className="tt-seats">{seats}</span>
    </Link>
  );
}

export function DayGroup({
  day,
  dimFrom,
  dimTo,
  captionFor,
}: {
  day: RideDay;
  dimFrom?: boolean;
  dimTo?: boolean;
  captionFor?: (ride: Ride) => string | undefined;
}) {
  return (
    <section>
      <h2 className="tt-day">
        <b>{relativeDayLabel(day.key)}</b>
      </h2>
      <div className="tt-group">
        {day.rides.map((ride) => (
          <RideRow
            key={ride.id}
            ride={ride}
            dimFrom={dimFrom}
            dimTo={dimTo}
            caption={captionFor?.(ride)}
          />
        ))}
      </div>
    </section>
  );
}

export function PostFooter() {
  return (
    /*
     * Tinted, not outlined: the outlined cards above are rides, this is not.
     * 30px = the button's 18px end radius + its 12px inset, so the two nest.
     */
    <div className="mx-4 mt-5 flex items-center gap-3 rounded-[30px] bg-fill py-3 pl-5 pr-3 sm:mx-0">
      <p className="min-w-0 flex-1 text-[15px] leading-[22px] text-t1">
        Can’t find a ride?
      </p>
      <div>
        <Button asChild variant="outline" size="sm">
          <Link
            href="/rides/new?from=search"
            aria-label="Post a ride on this route"
          >
            Post a ride
          </Link>
        </Button>
      </div>
    </div>
  );
}

export function RideRowSkeleton() {
  return (
    <div className="tt-row" aria-hidden="true">
      <span className="tt-time">
        <span className="block h-6 w-12 rounded-full bg-fill" />
        <span className="mt-1 block h-3 w-6 rounded-full bg-fill" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block h-4 w-44 rounded-full bg-fill" />
      </span>
      <span className="block h-3.5 w-12 rounded-full bg-fill" />
    </div>
  );
}
