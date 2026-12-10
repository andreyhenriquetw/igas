import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateReservationPrice,
  type ReservationPricing,
} from "./reservation-pricing";

const pricing: ReservationPricing = {
  months: Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    dayUsePrice: [1, 7, 9, 11, 12].includes(index + 1) ? 800 : 650,
    overnightNightPrice: [1, 7, 9, 11, 12].includes(index + 1) ? 1500 : 1300,
  })),
  weekend: {
    months: Array.from({ length: 12 }, (_, index) => index + 1),
    daysOfWeek: [0, 6],
    dayUsePrice: null,
    overnightNightPrice: null,
  },
};

test("applies the month tariff to day use and to each overnight date", () => {
  assert.equal(calculateReservationPrice(pricing, "DAY_USE", "2026-02-10"), 650);
  assert.equal(calculateReservationPrice(pricing, "OVERNIGHT", "2026-02-10", 2), 2600);
});

test("uses configurable weekend prices only on selected weekdays", () => {
  const weekendPricing: ReservationPricing = {
    ...pricing,
    weekend: {
      months: [2],
      daysOfWeek: [5, 6],
      dayUsePrice: 900,
      overnightNightPrice: 1700,
    },
  };

  assert.equal(calculateReservationPrice(weekendPricing, "DAY_USE", "2026-02-07"), 900);
  assert.equal(calculateReservationPrice(weekendPricing, "OVERNIGHT", "2026-02-06", 2), 3400);
  assert.equal(calculateReservationPrice(weekendPricing, "OVERNIGHT", "2026-02-05", 2), 3000);
  assert.equal(
    calculateReservationPrice(weekendPricing, "DAY_USE", "2026-02-07", 1, false),
    650,
  );
  assert.equal(
    calculateReservationPrice(weekendPricing, "OVERNIGHT", "2026-02-07", 1, false),
    1300,
  );
});

test("combines month and weekend pricing for overnight stays across dates", () => {
  const mixedPricing: ReservationPricing = {
    ...pricing,
    weekend: {
      months: [2],
      daysOfWeek: [5, 6],
      dayUsePrice: null,
      overnightNightPrice: 1700,
    },
  };

  assert.equal(calculateReservationPrice(mixedPricing, "OVERNIGHT", "2026-02-06", 3), 4700);
});

test("applies weekend promotions only in their configured months", () => {
  const summerPromotion: ReservationPricing = {
    ...pricing,
    weekend: {
      months: [7, 12],
      daysOfWeek: [6],
      dayUsePrice: 900,
      overnightNightPrice: 1700,
    },
  };

  assert.equal(calculateReservationPrice(summerPromotion, "DAY_USE", "2026-02-07"), 650);
  assert.equal(calculateReservationPrice(summerPromotion, "DAY_USE", "2026-07-04"), 900);
});

test("rejects invalid reservation dates and overnight lengths", () => {
  assert.throws(() => calculateReservationPrice(pricing, "DAY_USE", "2026-02-30"), RangeError);
  assert.throws(() => calculateReservationPrice(pricing, "OVERNIGHT", "2026-02-10", 6), RangeError);
});
