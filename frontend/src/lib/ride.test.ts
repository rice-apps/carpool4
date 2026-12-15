import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import assert from "node:assert/strict";
import test from "node:test";

import { RideSchema, RideStatus } from "@/gen/carpool/v1/ride_pb";

import {
  acceptsChanges,
  availableSeats,
  dayBounds,
  dayKey,
  formatDayLabel,
  formatTimeOfDay,
  groupRidesByDay,
  earliestHoustonDateTime,
  houstonDateTime,
  parseHoustonDateTime,
  relativeDayLabel,
  rideCardText,
  seatDetail,
  seatWords,
  shiftDayKey,
  timeOfDay,
} from "@/lib/ride";

function rideAt(
  iso: string,
  options: { capacity?: number; occupied?: number; cancelled?: boolean } = {},
) {
  const { capacity = 4, occupied = 1, cancelled = false } = options;
  return create(RideSchema, {
    id: iso,
    capacity,
    occupiedSeats: occupied,
    departureTime: timestampFromDate(new Date(iso)),
    status: cancelled ? RideStatus.CANCELLED : RideStatus.ACTIVE,
  });
}

test("full guest ride has no available seats", () => {
  const ride = create(RideSchema, {
    capacity: 2,
    occupiedSeats: 2,
    riders: [],
  });
  assert.equal(availableSeats(ride), 0);
});

/*
 * One vocabulary, locked here: `rideState` returns a lowercase discriminant
 * that must never reach the screen on its own.
 */
test("seat words say the same thing on every surface", () => {
  assert.equal(
    seatWords(rideAt("2099-03-01T14:00", { capacity: 4, occupied: 1 })),
    "3 seats open",
  );
  assert.equal(
    seatWords(rideAt("2099-03-01T14:00", { capacity: 3, occupied: 2 })),
    "1 seat open",
  );
  assert.equal(
    seatWords(rideAt("2099-03-01T14:00", { capacity: 1, occupied: 0 })),
    "1 seat open",
  );
  assert.equal(
    seatWords(rideAt("2099-03-01T14:00", { capacity: 2, occupied: 2 })),
    "Full",
  );
  assert.equal(
    seatWords(rideAt("2099-03-01T14:00", { capacity: 1, occupied: 1 })),
    "Full",
  );
  assert.equal(seatWords(rideAt("2020-01-01T14:00")), "Departed");
  assert.equal(
    seatWords(rideAt("2099-03-01T14:00", { cancelled: true })),
    "Cancelled",
  );
});

test("seat detail is the same fact as a sentence", () => {
  assert.equal(
    seatDetail(rideAt("2099-03-01T14:00", { capacity: 4, occupied: 1 })),
    "3 of 4 open",
  );
  assert.equal(
    seatDetail(rideAt("2099-03-01T14:00", { capacity: 2, occupied: 2 })),
    "0 of 2 open",
  );
  assert.equal(
    seatDetail(rideAt("2020-01-01T14:00", { capacity: 4, occupied: 1 })),
    "3 of 4 open",
    "a departed ride still reports its seats",
  );
  assert.equal(
    seatDetail(
      rideAt("2099-03-01T14:00", { capacity: 4, occupied: 1, cancelled: true }),
    ),
    "3 of 4 open",
    "a cancelled ride still reports its seats",
  );
});

test("day keys follow Houston, not the machine's own zone", () => {
  // 05:30 UTC on 19 Dec is still the evening of the 18th in Houston.
  assert.equal(dayKey(new Date("2026-12-19T05:30:00Z")), "2026-12-18");
  // 06:30 UTC has crossed midnight there.
  assert.equal(dayKey(new Date("2026-12-19T06:30:00Z")), "2026-12-19");
});

test("form times are Houston wall times, and the skipped DST hour is refused", () => {
  const fivePm = new Date("2026-12-18T23:00:00Z");
  const dayBefore = new Date("2026-12-17T23:00:00Z");
  assert.equal(houstonDateTime(fivePm), "2026-12-18T17:00");
  assert.equal(
    parseHoustonDateTime("2026-12-18T17:00", dayBefore)?.toISOString(),
    fivePm.toISOString(),
  );
  assert.equal(
    houstonDateTime(new Date("2026-12-19T06:00:00Z")),
    "2026-12-19T00:00",
  );
  assert.equal(parseHoustonDateTime("2026-03-08T02:30"), null);
  assert.equal(parseHoustonDateTime("2026-02-30T12:00"), null);
});

test("a repeated fall-back time resolves to the pass still ahead", () => {
  // 1 Nov 2026: 01:00 CDT is 06:00Z; the clock falls back and 01:00 CST is 07:00Z.
  const firstPass = new Date("2026-11-01T06:10:00Z"); // 01:10 CDT
  const secondPass = new Date("2026-11-01T07:15:00Z"); // 01:15 CST
  assert.equal(
    parseHoustonDateTime("2026-11-01T01:30", firstPass)?.toISOString(),
    "2026-11-01T06:30:00.000Z",
  );
  assert.equal(
    parseHoustonDateTime("2026-11-01T01:30", secondPass)?.toISOString(),
    "2026-11-01T07:30:00.000Z",
  );
  // An unrepeated time in the past stays in the past, for submit to refuse.
  assert.equal(
    parseHoustonDateTime("2026-11-01T00:30", secondPass)?.toISOString(),
    "2026-11-01T05:30:00.000Z",
  );
});

test("the picker floor drops to the top of the hour only on its first pass", () => {
  assert.equal(
    earliestHoustonDateTime(new Date("2026-11-01T06:45:00Z")),
    "2026-11-01T01:00",
  );
  assert.equal(
    earliestHoustonDateTime(new Date("2026-11-01T07:15:00Z")),
    "2026-11-01T01:15",
  );
});

test("day bounds wrap a Houston day, in standard time and in daylight time", () => {
  // December: CST, UTC-6.
  const winter = dayBounds("2026-12-18");
  assert.ok(winter);
  assert.equal(winter.start.toISOString(), "2026-12-18T06:00:00.000Z");
  assert.equal(winter.end.toISOString(), "2026-12-19T05:59:59.999Z");

  // July: CDT, UTC-5.
  const summer = dayBounds("2026-07-15");
  assert.ok(summer);
  assert.equal(summer.start.toISOString(), "2026-07-15T05:00:00.000Z");
  assert.equal(summer.end.toISOString(), "2026-07-16T04:59:59.999Z");
});

test("day bounds survive the days daylight saving starts and ends", () => {
  // 8 March 2026: clocks jump forward, so this day is 23 hours long.
  const springs = dayBounds("2026-03-08");
  assert.ok(springs);
  assert.equal(springs.start.toISOString(), "2026-03-08T06:00:00.000Z");
  assert.equal(
    Math.round((springs.end.getTime() - springs.start.getTime()) / 3_600_000),
    23,
  );

  // 1 November 2026: clocks fall back, so this day is 25 hours long.
  const falls = dayBounds("2026-11-01");
  assert.ok(falls);
  assert.equal(falls.start.toISOString(), "2026-11-01T05:00:00.000Z");
  assert.equal(
    Math.round((falls.end.getTime() - falls.start.getTime()) / 3_600_000),
    25,
  );
});

test("day bounds reject junk and impossible dates", () => {
  assert.equal(dayBounds(""), null);
  assert.equal(dayBounds("2026-13-01"), null);
  assert.equal(dayBounds("2026-02-30"), null);
});

test("day keys shift across month and daylight-saving edges", () => {
  assert.equal(shiftDayKey("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDayKey("2026-03-08", 1), "2026-03-09");
  assert.equal(shiftDayKey("2026-11-01", -1), "2026-10-31");
});

test("groups rides into Houston days in departure order", () => {
  const days = groupRidesByDay([
    rideAt("2099-03-02T21:00:00Z"),
    rideAt("2099-03-02T02:00:00Z"),
    rideAt("2099-03-01T20:00:00Z"),
  ]);
  // 02:00 UTC on the 2nd is the evening of the 1st in Houston.
  assert.deepEqual(
    days.map((day) => day.key),
    ["2099-03-01", "2099-03-02"],
  );
  assert.equal(days[0].rides.length, 2);
  assert.equal(days[0].rides[0].id, "2099-03-01T20:00:00Z");
});

test("rides without a departure time are left out of the grouping", () => {
  assert.deepEqual(
    groupRidesByDay([create(RideSchema, { id: "undated" })]),
    [],
  );
});

test("relative day labels are decided in Houston", () => {
  // 02:00 UTC on 19 Dec is still the 18th in Houston, so that is "today".
  const now = new Date("2026-12-19T02:00:00Z");
  assert.equal(relativeDayLabel("2026-12-18", now), "Today");
  assert.equal(relativeDayLabel("2026-12-19", now), "Tomorrow");
  assert.equal(
    relativeDayLabel("2026-12-22", now),
    formatDayLabel("2026-12-22"),
  );
});

test("day labels read the key as a calendar date, not an instant", () => {
  assert.equal(formatDayLabel("2026-12-05"), "Sat, Dec 5");
  assert.equal(formatDayLabel("nonsense"), "nonsense");
});

/*
 * The window the server allows, mirrored: a ride reads as Departed the moment
 * it leaves, but stays changeable for an hour after, so the UI must not
 * disable what the server would still accept.
 */
test("changes are accepted for an hour after departure, then refused", () => {
  const at = (minutesAgo: number) =>
    create(RideSchema, {
      departureTime: timestampFromDate(
        new Date(Date.now() - minutesAgo * 60_000),
      ),
    });

  assert.equal(acceptsChanges(at(-60)), true, "an hour before departure");
  assert.equal(acceptsChanges(at(30)), true, "half an hour after");
  assert.equal(acceptsChanges(at(90)), false, "an hour and a half after");
});

test("a cancelled ride accepts no changes, whenever it leaves", () => {
  assert.equal(
    acceptsChanges(rideAt("2099-03-01T14:00", { cancelled: true })),
    false,
  );
});

test("a preview card names the route and an absolute departure", () => {
  const card = rideCardText(
    create(RideSchema, {
      departureTime: timestampFromDate(new Date("2099-03-01T20:00:00Z")),
      departureLocation: { title: "Rice University" },
      arrivalLocation: { title: "Hobby Airport" },
    }),
  );

  assert.equal(card?.from, "Rice University");
  assert.equal(card?.to, "Hobby Airport");
  assert.match(card?.when ?? "", /Mar 1/);
  assert.match(card?.when ?? "", /2:00\sPM/);
});

test("a ride leaving today still shows a dated departure", () => {
  const card = rideCardText(
    create(RideSchema, {
      departureTime: timestampFromDate(new Date()),
      departureLocation: { title: "Rice University" },
      arrivalLocation: { title: "Hobby Airport" },
    }),
  );
  assert.doesNotMatch(card?.when ?? "", /Today|Tomorrow/);
});

test("a departure splits into a clock and its meridiem", () => {
  const ride = rideAt("2099-03-01T20:00:00Z");
  assert.deepEqual(timeOfDay(ride), { clock: "2:00", meridiem: "PM" });
  assert.equal(formatTimeOfDay(ride), "2:00 PM");
});

test("a ride with no departure time says so instead of a clock", () => {
  const undated = create(RideSchema, { id: "undated" });
  assert.deepEqual(timeOfDay(undated), {
    clock: "Time unavailable",
    meridiem: "",
  });
  assert.equal(formatTimeOfDay(undated), "Time unavailable");
});
