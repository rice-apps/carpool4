import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

import { rideCode, rideHref, rideId } from "@/lib/rideLink";

const ID = "ca4d0002-0000-4000-8000-000000000013";
const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

// Hand-rolled because Buffer is not in the browser; Node's is the reference.
test("the code is ordinary base64url, in 22 characters", () => {
  const bytesOf = (id: string) => Buffer.from(id.replace(/-/g, ""), "hex");

  assert.equal(rideCode(ID), bytesOf(ID).toString("base64url"));
  assert.equal(rideCode(ID).length, 22);
  assert.equal(rideHref(ID), `/rides/${bytesOf(ID).toString("base64url")}`);

  for (let i = 0; i < 50; i++) {
    const id = randomUUID();
    assert.equal(rideCode(id), bytesOf(id).toString("base64url"));
  }
});

test("a code decodes back to the id it was made from", () => {
  for (let i = 0; i < 50; i++) {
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

test("a ride has one address, not sixteen", () => {
  // 22 characters hold 132 bits and a UUID is 128, so the last character has
  // four spare ones. Every spelling but the canonical must be refused.
  const code = rideCode(ID);
  const spellings = [...ALPHABET]
    .map((character) => code.slice(0, 21) + character)
    .filter((candidate) => rideId(candidate) === ID);

  assert.deepEqual(spellings, [code]);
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
    ID,
  ];
  for (const value of junk) assert.equal(rideId(value), null);
});
