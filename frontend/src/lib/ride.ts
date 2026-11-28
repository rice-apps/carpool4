import { timestampDate } from "@bufbuild/protobuf/wkt";
import type { Ride } from "@/gen/carpool/v1/ride_pb";
import { RideStatus } from "@/gen/carpool/v1/ride_pb";

/**
 * Every ride on this board leaves from or arrives in Houston, so dates and
 * times are shown in Houston time rather than the viewer's. A student checking
 * the board from California sees the day the driver meant, not their own.
 */
export const DISPLAY_ZONE = "America/Chicago";

const zoneClock = new Intl.DateTimeFormat("en-US", {
  timeZone: DISPLAY_ZONE,
  hour12: false,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function readParts(parts: Intl.DateTimeFormatPart[], type: string): number {
  return Number(parts.find((part) => part.type === type)?.value);
}

/**
 * How far an instant runs ahead of the same wall clock read as UTC. Measured at
 * a whole second, because the formatter has no milliseconds to report and any
 * remainder would otherwise be counted as part of the offset.
 */
function zoneOffsetMs(at: Date): number {
  const whole = Math.floor(at.getTime() / 1000) * 1000;
  const parts = zoneClock.formatToParts(new Date(whole));
  const wallAsUtc = Date.UTC(
    readParts(parts, "year"),
    readParts(parts, "month") - 1,
    readParts(parts, "day"),
    readParts(parts, "hour") % 24,
    readParts(parts, "minute"),
    readParts(parts, "second"),
  );
  return whole - wallAsUtc;
}

/**
 * The instant at which Houston's wall clock reads the given date and time.
 * Solved twice because the offset at the first guess can be the wrong side of
 * a daylight-saving change.
 */
function zonedInstant(
  y: number,
  m: number,
  d: number,
  h: number,
  min: number,
  s: number,
  ms: number,
): Date {
  const wall = Date.UTC(y, m - 1, d, h, min, s, ms);
  const guess = wall + zoneOffsetMs(new Date(wall));
  return new Date(wall + zoneOffsetMs(new Date(guess)));
}

export function departureTime(ride: Ride): Date | null {
  return ride.departureTime ? timestampDate(ride.departureTime) : null;
}

export function formatDeparture(
  ride: Ride,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = departureTime(ride);
  if (!date) return "Time unavailable";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: DISPLAY_ZONE,
    ...(options ?? {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
  }).format(date);
}

export function availableSeats(ride: Ride): number {
  return Math.max(0, ride.capacity - ride.occupiedSeats);
}

/** A discriminant, never user-facing text. Render it through `seatWords`. */
export function rideState(ride: Ride): "cancelled" | "past" | "full" | "open" {
  if (ride.status === RideStatus.CANCELLED) return "cancelled";
  const date = departureTime(ride);
  if (date && date.getTime() < Date.now()) return "past";
  return availableSeats(ride) === 0 ? "full" : "open";
}

/**
 * Seat state in words — the one vocabulary every surface shares. Short enough
 * to sit at the end of a row, and uncoloured: having seats is ordinary.
 */
export function seatWords(ride: Ride): string {
  const state = rideState(ride);
  if (state === "cancelled") return "Cancelled";
  if (state === "past") return "Departed";
  const open = availableSeats(ride);
  if (open === 0) return "Full";
  return `${open} seat${open === 1 ? "" : "s"}`;
}

/** The same fact as a sentence, for a screen with room to say it. */
export function seatDetail(ride: Ride): string {
  const state = rideState(ride);
  // Terminal states defer to seatWords so the two vocabularies cannot drift.
  if (state === "cancelled" || state === "past") return seatWords(ride);
  const total = Math.max(ride.capacity, 0);
  const open = availableSeats(ride);
  if (open === 0) return `All ${total} taken`;
  return `${open} of ${total} open`;
}

/** The flexibility window students name for themselves most often. */
export const NEAR_MISS_MINUTES = 30;

/** A Houston calendar day as YYYY-MM-DD, with the rides leaving on it. */
export type RideDay = { key: string; rides: Ride[] };

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The Houston calendar day an instant falls on. */
export function dayKey(date: Date): string {
  const parts = zoneClock.formatToParts(date);
  const pad = (value: number) => String(value).padStart(2, "0");
  return [
    readParts(parts, "year"),
    pad(readParts(parts, "month")),
    pad(readParts(parts, "day")),
  ].join("-");
}

/** Calendar arithmetic on a day key. UTC has no daylight saving, so this is exact. */
export function shiftDayKey(key: string, days: number): string {
  const match = DAY_KEY.exec(key);
  if (!match) return key;
  const [, y, m, d] = match.map(Number);
  const moved = new Date(Date.UTC(y, m - 1, d) + days * 86_400_000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return [
    moved.getUTCFullYear(),
    pad(moved.getUTCMonth() + 1),
    pad(moved.getUTCDate()),
  ].join("-");
}

/**
 * Groups rides into Houston calendar days, each day's rides in departure order.
 * `newestFirst` reverses both, for a history where the most recent is the most
 * interesting rather than the oldest.
 */
export function groupRidesByDay(
  rides: readonly Ride[],
  { newestFirst = false }: { newestFirst?: boolean } = {},
): RideDay[] {
  const days = new Map<string, RideDay>();
  for (const ride of rides) {
    const date = departureTime(ride);
    if (!date) continue;
    const key = dayKey(date);
    const day = days.get(key);
    if (day) day.rides.push(ride);
    else days.set(key, { key, rides: [ride] });
  }
  const direction = newestFirst ? -1 : 1;
  const ordered = [...days.values()];
  for (const day of ordered) {
    day.rides.sort(
      (a, b) =>
        direction *
        ((departureTime(a)?.getTime() ?? 0) -
          (departureTime(b)?.getTime() ?? 0)),
    );
  }
  ordered.sort((a, b) => direction * a.key.localeCompare(b.key));
  return ordered;
}

/**
 * Smallest gap in whole minutes between any two joinable rides in the list, or
 * null when fewer than two can still be joined. Cancelled, past and full rides
 * cannot absorb anyone, so they are not near misses.
 */
export function closestGapMinutes(rides: readonly Ride[]): number | null {
  const times = rides
    .filter((ride) => rideState(ride) === "open")
    .map((ride) => departureTime(ride)?.getTime())
    .filter((time): time is number => typeof time === "number")
    .sort((a, b) => a - b);
  if (times.length < 2) return null;
  let smallest = Infinity;
  for (let i = 1; i < times.length; i += 1) {
    smallest = Math.min(smallest, times[i] - times[i - 1]);
  }
  return Math.round(smallest / 60000);
}

/** "Sat, Dec 5" for a day key, read as a calendar date rather than an instant. */
export function formatDayLabel(key: string): string {
  const match = DAY_KEY.exec(key);
  if (!match) return key;
  const [, y, m, d] = match.map(Number);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "Today", "Tomorrow", otherwise the weekday and date — all in Houston time. */
export function relativeDayLabel(key: string, now: Date = new Date()): string {
  const today = dayKey(now);
  if (key === today) return "Today";
  if (key === shiftDayKey(today, 1)) return "Tomorrow";
  return formatDayLabel(key);
}

/** First and last instant of a Houston calendar day given as YYYY-MM-DD. */
export function dayBounds(value: string): { start: Date; end: Date } | null {
  const match = DAY_KEY.exec(value);
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null;
  return {
    start: zonedInstant(y, m, d, 0, 0, 0, 0),
    end: zonedInstant(y, m, d, 23, 59, 59, 999),
  };
}

export function formatTimeOfDay(ride: Ride): string {
  const date = departureTime(ride);
  if (!date) return "Time unavailable";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: DISPLAY_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/**
 * Feeds a datetime-local input, which is unavoidably in the browser's own zone.
 * Posting therefore still happens in local time; only display is pinned.
 */
export function localDateTime(date: Date): string {
  const parts = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ];
  return `${parts.join("-")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
