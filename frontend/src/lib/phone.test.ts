import assert from "node:assert/strict";
import test from "node:test";

import { formatPhone, telHref } from "@/lib/phone";

test("a North American number is grouped for reading", () => {
  assert.equal(formatPhone("7135550123"), "(713) 555-0123");
  assert.equal(formatPhone("713-555-0123"), "(713) 555-0123");
  assert.equal(formatPhone("+1 (713) 555-0123"), "(713) 555-0123");
  assert.equal(formatPhone("1 713 555 0123"), "(713) 555-0123");
});

test("a number from anywhere else is shown exactly as written", () => {
  for (const typed of ["+44 20 7946 0958", "07700 900461", "+81 3-1234-5678"]) {
    assert.equal(formatPhone(typed), typed, `${typed} was rewritten`);
  }
});

test("an extension or a note survives", () => {
  assert.equal(formatPhone("713-555-0123 ext 4"), "713-555-0123 ext 4");
  assert.equal(formatPhone("text only"), "text only");
});

test("a North American number dials with its country code", () => {
  assert.equal(telHref("7135550123"), "tel:+17135550123");
  assert.equal(telHref("+1 (713) 555-0123"), "tel:+17135550123");
});

test("an international number keeps its plus, so it does not dial as domestic", () => {
  assert.equal(telHref("+44 20 7946 0958"), "tel:+442079460958");
  assert.equal(telHref("+81 3-1234-5678"), "tel:+81312345678");
});

test("a value a dialler cannot take is not linked at all", () => {
  // Stripping the separators here would dial 7135550123 *4*, a wrong number.
  assert.equal(telHref("713-555-0123 ext 4"), null);
  assert.equal(telHref("text only"), null);
});
