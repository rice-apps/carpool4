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
  hourCycle: "h23",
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
    readParts(parts, "hour"),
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
 * How long after departure the server still accepts changes, mirroring
 * rideDiscoveryLookback in internal/app/ride_lists.go. A ride reads as
 * Departed the moment it leaves, but someone whose plans fall apart at the
 * gate can still act on it for an hour; after that it is a record of a trip
 * that happened, and join, leave, edit and cancel are all refused.
 */
const CHANGE_WINDOW_MS = 60 * 60 * 1000;

/** Whether the server will still accept a change to this ride. */
export function acceptsChanges(ride: Ride): boolean {
  if (ride.status === RideStatus.CANCELLED) return false;
  const date = departureTime(ride);
  return !date || date.getTime() >= Date.now() - CHANGE_WINDOW_MS;
}

/**
 * Seat state in words — the one vocabulary every surface shares. Short enough
 * to sit at the end of a row, and uncoloured: having seats is ordinary.
 */
export function rideStateWord(ride: Ride): string | null {
  const state = rideState(ride);
  if (state === "cancelled") return "Cancelled";
  if (state === "past") return "Departed";
  return null;
}

export function seatWords(ride: Ride): string {
  const terminal = rideStateWord(ride);
  if (terminal) return terminal;
  const open = availableSeats(ride);
  if (open === 0) return "Full";
  return `${open} ${open === 1 ? "seat" : "seats"} open`;
}

export function seatDetail(ride: Ride): string {
  return `${availableSeats(ride)} of ${Math.max(ride.capacity, 0)} open`;
}

/** A Houston calendar day as YYYY-MM-DD, with the rides leaving on it. */
export type RideDay = { key: string; rides: Ride[] };

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (value: number) => String(value).padStart(2, "0");

/** Houston wall time as "YYYY-MM-DDTHH:mm", the datetime-local shape. */
export function houstonDateTime(date: Date): string {
  const parts = zoneClock.formatToParts(date);
  const field = (type: string) => pad(readParts(parts, type));
  return `${field("year")}-${field("month")}-${field("day")}T${field("hour")}:${field("minute")}`;
}

const HOUR_MS = 60 * 60 * 1000;

/**
 * Inverse of houstonDateTime; null if malformed or skipped by daylight saving.
 * A wall time the fall-back hour repeats names two instants: the first is
 * chosen unless it has already passed, in which case the second, still ahead,
 * is the one meant.
 */
export function parseHoustonDateTime(
  value: string,
  now: Date = new Date(),
): Date | null {
  const [y, m, d, h, min] = value.split(/[-T:]/).map(Number);
  if (Number.isNaN(Date.UTC(y, m - 1, d, h, min))) return null;
  const at = zonedInstant(y, m, d, h, min, 0, 0);
  if (houstonDateTime(at) !== value) return null;
  if (at.getTime() <= now.getTime()) {
    const repeat = new Date(at.getTime() + HOUR_MS);
    if (houstonDateTime(repeat) === value) return repeat;
  }
  return at;
}

/**
 * The earliest wall time a departure picker should offer. During the first
 * pass of the fall-back hour every minute of that hour comes around again, so
 * the floor drops to the top of the hour; submit still checks the instant.
 */
export function earliestHoustonDateTime(now: Date = new Date()): string {
  const wall = houstonDateTime(now);
  const repeats = houstonDateTime(new Date(now.getTime() + HOUR_MS)) === wall;
  return repeats ? `${wall.slice(0, 14)}00` : wall;
}

export function dayKey(date: Date): string {
  return houstonDateTime(date).slice(0, 10);
}

/** Calendar arithmetic on a day key. UTC has no daylight saving, so this is exact. */
export function shiftDayKey(key: string, days: number): string {
  const match = DAY_KEY.exec(key);
  if (!match) return key;
  const [, y, m, d] = match.map(Number);
  return utcDayKey(Date.UTC(y, m - 1, d) + days * 86_400_000);
}

export function utcDayKey(at: number): string {
  return new Date(at).toISOString().slice(0, 10);
}

/** Houston calendar days, each day's rides in departure order. */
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

const dayClock = new Intl.DateTimeFormat("en-US", {
  timeZone: DISPLAY_ZONE,
  hour: "numeric",
  minute: "2-digit",
});

export function timeOfDay(ride: Ride): { clock: string; meridiem: string } {
  const date = departureTime(ride);
  if (!date) return { clock: "Time unavailable", meridiem: "" };
  const parts = dayClock.formatToParts(date);
  const at = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return {
    clock: `${at("hour")}:${at("minute")}`,
    meridiem: at("dayPeriod"),
  };
}

export function formatTimeOfDay(ride: Ride): string {
  const { clock, meridiem } = timeOfDay(ride);
  return meridiem ? `${clock} ${meridiem}` : clock;
}

export function rideCardText(
  ride: Ride,
): { from: string; to: string; when: string } | null {
  const from = ride.departureLocation?.title;
  const to = ride.arrivalLocation?.title;
  const date = departureTime(ride);
  if (!from || !to || !date) return null;
  return {
    from,
    to,
    when: `${formatDayLabel(dayKey(date))} at ${formatTimeOfDay(ride)}`,
  };
}
