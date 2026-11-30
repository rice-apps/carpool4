import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { rideCode, rideHref, rideId } from "@/lib/rideLink";

test("a short code carries the whole id, in 22 characters", () => {
  const id = "ca4d0002-0000-4000-8000-000000000013";
  const code = rideCode(id);

  assert.equal(code.length, 22);
  assert.equal(rideId(code), id);
  assert.match(code, /^[A-Za-z0-9_-]+$/, "safe in a URL without escaping");
});

test("every id round-trips, whatever bits it holds", () => {
  for (let i = 0; i < 500; i++) {
    const id = randomUUID();
    assert.equal(rideId(rideCode(id)), id);
  }
  // The ends of the range, where a byte-at-a-time conversion would slip.
  for (const id of [
    "00000000-0000-4000-8000-000000000000",
    "ffffffff-ffff-4fff-bfff-ffffffffffff",
  ]) {
    assert.equal(rideId(rideCode(id)), id);
  }
});

test("a code that stands for nothing resolves to nothing", () => {
  const junk = [
    "",
    "nope",
    "../../etc/passwd",
    "a".repeat(21),
    "a".repeat(23),
    "!",
    // The raw id is not a code: a ride has one address, not two.
    "ca4d0002-0000-4000-8000-000000000013",
  ];
  for (const value of junk) assert.equal(rideId(value), null);
});

// Hand-rolled because Buffer is not in the browser; Node's is the reference.
test("the code is ordinary base64url, not a private dialect", () => {
  const bytesOf = (id: string) => Buffer.from(id.replace(/-/g, ""), "hex");

  const id = "ca4d0002-0000-4000-8000-000000000013";
  assert.equal(rideCode(id), bytesOf(id).toString("base64url"));
  assert.equal(rideHref(id), `/rides/${bytesOf(id).toString("base64url")}`);

  for (let i = 0; i < 200; i++) {
    const random = randomUUID();
    assert.equal(rideCode(random), bytesOf(random).toString("base64url"));
  }
});
