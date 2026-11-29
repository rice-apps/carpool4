import { Code, ConnectError } from "@connectrpc/connect";
import assert from "node:assert/strict";
import test from "node:test";

import { requestErrorMessage } from "@/lib/requestError";

const FALLBACK = "Couldn’t post the ride.";

test("a validation message is shown as written, without its code prefix", () => {
  const error = new ConnectError(
    "departure time must be in the future",
    Code.InvalidArgument,
  );
  // ConnectError.message carries "[invalid_argument] ...", which is what used
  // to reach the UI verbatim.
  assert.match(error.message, /^\[invalid_argument\]/);
  assert.equal(
    requestErrorMessage(error, "Posting rides", FALLBACK),
    "Departure time must be in the future.",
  );
});

test("machinery failures never show their own text", () => {
  for (const code of [Code.Internal, Code.Unavailable, Code.Unauthenticated]) {
    const error = new ConnectError("pq: duplicate key value violates", code);
    assert.equal(
      requestErrorMessage(error, "Posting rides", FALLBACK),
      FALLBACK,
      `code ${code} leaked its message`,
    );
  }
});

test("an unimplemented operation names itself", () => {
  const error = new ConnectError("not implemented", Code.Unimplemented);
  assert.equal(
    requestErrorMessage(error, "Posting rides", FALLBACK),
    "Posting rides isn’t available yet.",
  );
});

test("a plain Error falls back rather than surfacing its message", () => {
  assert.equal(
    requestErrorMessage(new Error("fetch failed"), "Posting rides", FALLBACK),
    FALLBACK,
  );
});

test("an empty validation message falls back instead of showing a bare stop", () => {
  const error = new ConnectError("", Code.InvalidArgument);
  assert.equal(requestErrorMessage(error, "Posting rides", FALLBACK), FALLBACK);
});
