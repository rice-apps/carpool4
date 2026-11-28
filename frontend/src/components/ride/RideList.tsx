import Link from "next/link";
import type { Ride } from "@/gen/carpool/v1/ride_pb";
import {
  formatTimeOfDay,
  relativeDayLabel,
  seatWords,
  type RideDay,
} from "@/lib/ride";
import { RouteArrowIcon } from "@/components/icons";
import { Clock } from "./Clock";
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
  /** Replaces the notes line where the row's context matters more, as on
   *  my-rides, where every ride is one you are already on. */
  caption?: string;
}) {
  const from = ride.departureLocation?.title || "Departure";
  const to = ride.arrivalLocation?.title || "Arrival";
  const sub = caption ?? ride.notes.trim();
  const clock = formatTimeOfDay(ride);
  const [hhmm, meridiem = ""] = clock.split(/\s+(?=[AP]M$)/);

  return (
    <Link
      href={`/rides/${ride.id}`}
      aria-label={`View ride from ${from} to ${to}`}
      /* A full ride is not a lesser row — it says "Full" and otherwise looks
         exactly like the others. Dimming it made two different things on one
         screen mean "lighter text". */
      className="tt-row transition-[background-color] hover:bg-fill active:bg-fill"
    >
      <time className="tt-time">
        <b>
          <Clock value={hhmm} />
        </b>
        <i>{meridiem}</i>
      </time>
      <span className="min-w-0 flex-1">
        {/* Two wrapping items, with the arrow leading the destination — so a
            route too long for one line breaks at the arrow rather than in the
            middle of "George Bush Intercontinental". */}
        <span className="tt-route flex flex-wrap items-baseline gap-x-1.5">
          <span className={`min-w-0 ${dimFrom ? "text-t3" : ""}`}>{from}</span>
          <span className={`min-w-0 ${dimTo ? "text-t3" : ""}`}>
            <RouteArrowIcon className="mr-1.5 inline size-[0.95em] text-t3 [vertical-align:-0.1em]" />
            {to}
          </span>
        </span>
        {sub && (
          <span className="mt-0.5 block truncate text-[12px] text-t3">
            {sub}
          </span>
        )}
      </span>
      <span className="tt-seats">{seatWords(ride)}</span>
    </Link>
  );
}

export function DayGroup({
  day,
  dimFrom,
  dimTo,
  captionFor,
  now,
}: {
  day: RideDay;
  dimFrom?: boolean;
  dimTo?: boolean;
  captionFor?: (ride: Ride) => string | undefined;
  now?: Date;
}) {
  return (
    <section>
      <h2 className="tt-day">
        <b>{relativeDayLabel(day.key, now)}</b>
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

/**
 * Closes every board. It makes no claim about how many rides are above it, so
 * there is no count to get wrong — and it lands where someone who has read to
 * the end and found nothing suitable is already looking.
 */
export function PostFooter() {
  return (
    <div className="tt-group mt-6">
      <div className="tt-foot flex items-center gap-3 bg-card px-4 py-3">
        <p className="min-w-0 flex-1 text-[13px] leading-snug text-t2">
          Not seeing your trip? Post it and anyone searching will find you.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/rides/new" aria-label="Post a ride on this route">
            Post
          </Link>
        </Button>
      </div>
    </div>
  );
}

export function RideRowSkeleton() {
  return (
    <div className="tt-row" aria-hidden="true">
      {/* Mirrors the real time block, both lines, so the row does not grow
          taller the moment the rides arrive. */}
      <span className="tt-time">
        <span className="block h-[22px] w-12 rounded bg-fill" />
        <span className="mt-0.5 block h-3 w-6 rounded bg-fill" />
      </span>
      <span className="min-w-0 flex-1 pt-0.5">
        <span className="block h-3.5 w-44 rounded bg-fill" />
      </span>
      <span className="block h-3 w-10 self-center rounded bg-fill" />
    </div>
  );
}
