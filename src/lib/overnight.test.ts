import assert from "node:assert/strict";
import test from "node:test";
import { getOvernightDurationMinutes } from "./overnight";

test("reserves each night through 20:00 on the checkout date", () => {
  assert.equal(getOvernightDurationMinutes(1), 2160);
  assert.equal(getOvernightDurationMinutes(3), 5040);
});

test("calculates checkout duration from the configured check-in time", () => {
  assert.equal(getOvernightDurationMinutes(2, "10:00"), 3480);
});
