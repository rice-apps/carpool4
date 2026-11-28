import test from "node:test";
import assert from "node:assert/strict";
import { formatPhone, phoneDigits, telHref } from "./phone";

test("a stored ten-digit number is grouped for reading", () => {
  assert.equal(formatPhone("7135550123"), "(713) 555-0123");
});

test("an already-grouped number survives a round trip", () => {
  assert.equal(formatPhone("(713) 555-0123"), "(713) 555-0123");
  assert.equal(phoneDigits("(713) 555-0123"), "7135550123");
});

test("a leading country code is dropped from the display but kept for dialling", () => {
  assert.equal(formatPhone("17135550123"), "(713) 555-0123");
  assert.equal(telHref("17135550123"), "tel:+17135550123");
});

test("anything not a North American number is left alone", () => {
  assert.equal(formatPhone("+44 20 7946 0958"), "+44 20 7946 0958");
  assert.equal(formatPhone("ask me"), "ask me");
});

test("a ten-digit number dials with its country code", () => {
  assert.equal(telHref("7135550123"), "tel:+17135550123");
});
