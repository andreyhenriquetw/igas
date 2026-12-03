import assert from "node:assert/strict";
import test from "node:test";
import {
  changeMonthKey,
  getCalendarDayDifference,
  getInclusiveNightCount,
  getWeekStart,
  monthBounds,
} from "./calendar-dates";

test("calendar weeks start on Sunday", () => {
  assert.equal(getWeekStart("2026-11-22"), "2026-11-22");
  assert.equal(getWeekStart("2026-11-23"), "2026-11-22");
  assert.equal(getWeekStart("2026-11-28"), "2026-11-22");
});

test("month grid begins on the Sunday before or on the first", () => {
  assert.equal(monthBounds("2026-11-18").gridStart, "2026-11-01");
  assert.equal(monthBounds("2026-04-18").gridStart, "2026-03-29");
});

test("month grid includes only the weeks needed to display the month", () => {
  assert.equal(monthBounds("2026-11-18").gridDays, 35);
  assert.equal(monthBounds("2026-08-18").gridDays, 42);
});

test("moves calendar months across year boundaries", () => {
  assert.equal(changeMonthKey("2026-11-01", 3), "2027-02-01");
  assert.equal(changeMonthKey("2027-02-01", -3), "2026-11-01");
});

test("calculates stay nights across month boundaries", () => {
  assert.equal(getCalendarDayDifference("2026-11-28", "2026-12-01"), 3);
  assert.equal(getCalendarDayDifference("2026-12-01", "2026-11-28"), -3);
});

test("counts the day after check-in as checkout after one night", () => {
  assert.equal(getCalendarDayDifference("2026-12-03", "2026-12-04"), 1);
});

test("counts selected calendar dates inclusively as overnight nights", () => {
  assert.equal(getInclusiveNightCount("2026-11-28", "2026-11-28"), 1);
  assert.equal(getInclusiveNightCount("2026-11-28", "2026-11-29"), 2);
});
