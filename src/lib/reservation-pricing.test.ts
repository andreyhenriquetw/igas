import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateReservationPrice,
  getOfferColorForDate,
  getOfferNameForDate,
  type ReservationPricing,
} from "./reservation-pricing";

const pricing: ReservationPricing = {
  months: Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    dayUsePrice: [1, 7, 9, 11, 12].includes(index + 1) ? 800 : 650,
    overnightNightPrice: [1, 7, 9, 11, 12].includes(index + 1) ? 1500 : 1300,
  })),
  offerNamesByMonth: Array.from({ length: 12 }, (_, index) =>
    index === 0 ? "Ano Novo" : index === 9 ? "Dia das Crianças" : "",
  ),
  offerColorsByMonth: Array.from({ length: 12 }, (_, index) =>
    index === 0 ? "#ff0000" : index === 9 ? "#00aa00" : "#f5c35f",
  ),
  weekend: {
    months: Array.from({ length: 12 }, (_, index) => index + 1),
    daysOfWeek: [0, 6],
    targetingMode: "WEEKDAYS",
    targetYear: null,
    specialDates: [],
    dayUsePrice: null,
    overnightNightPrice: null,
  },
};

test("returns the special offer name configured for the date's month", () => {
  assert.equal(getOfferNameForDate(pricing, "2027-01-15"), "Ano Novo");
  assert.equal(getOfferNameForDate(pricing, "2027-10-12"), "Dia das Crianças");
  assert.equal(getOfferNameForDate(pricing, "2027-02-15"), "");
});

test("returns the special offer color configured for the date's month", () => {
  assert.equal(getOfferColorForDate(pricing, "2027-01-15"), "#ff0000");
  assert.equal(getOfferColorForDate(pricing, "2027-10-12"), "#00aa00");
  assert.equal(getOfferColorForDate(pricing, "2027-02-15"), "#f5c35f");
});

test("uses the overnight tariff for the first night and Day Use for each extra night", () => {
  assert.equal(calculateReservationPrice(pricing, "DAY_USE", "2026-02-10"), 650);
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((nights) =>
      calculateReservationPrice(pricing, "OVERNIGHT", "2026-01-10", nights),
    ),
    [1500, 2300, 3100, 3900, 4700],
  );
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((nights) =>
      calculateReservationPrice(pricing, "OVERNIGHT", "2026-02-10", nights),
    ),
    [1300, 1950, 2600, 3250, 3900],
  );
});

test("uses configurable weekend prices only on selected weekdays", () => {
  const weekendPricing: ReservationPricing = {
    ...pricing,
    weekend: {
      months: [2],
      daysOfWeek: [5, 6],
      targetingMode: "WEEKDAYS",
      targetYear: null,
      specialDates: [],
      dayUsePrice: 900,
      overnightNightPrice: 1700,
    },
  };

  assert.equal(calculateReservationPrice(weekendPricing, "DAY_USE", "2026-02-07"), 900);
  assert.equal(calculateReservationPrice(weekendPricing, "OVERNIGHT", "2026-02-06", 2), 2600);
  assert.equal(calculateReservationPrice(weekendPricing, "OVERNIGHT", "2026-02-05", 2), 2200);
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
      targetingMode: "WEEKDAYS",
      targetYear: null,
      specialDates: [],
      dayUsePrice: null,
      overnightNightPrice: 1700,
    },
  };

  assert.equal(calculateReservationPrice(mixedPricing, "OVERNIGHT", "2026-02-06", 3), 3000);
});

test("prices extra overnight nights using the month and weekend Day Use rates", () => {
  const discountPricing: ReservationPricing = {
    ...pricing,
    weekend: {
      months: [2],
      daysOfWeek: [5, 6],
      targetingMode: "WEEKDAYS",
      targetYear: null,
      specialDates: [],
      dayUsePrice: 500,
      overnightNightPrice: 1600,
    },
  };

  assert.equal(calculateReservationPrice(discountPricing, "OVERNIGHT", "2026-02-06", 3), 2750);
});

test("uses each night's own monthly Day Use rate when a stay crosses months", () => {
  assert.equal(calculateReservationPrice(pricing, "OVERNIGHT", "2027-01-31", 2), 2150);
});

test("applies weekend promotions only in their configured months", () => {
  const summerPromotion: ReservationPricing = {
    ...pricing,
    weekend: {
      months: [7, 12],
      daysOfWeek: [6],
      targetingMode: "WEEKDAYS",
      targetYear: null,
      specialDates: [],
      dayUsePrice: 900,
      overnightNightPrice: 1700,
    },
  };

  assert.equal(calculateReservationPrice(summerPromotion, "DAY_USE", "2026-02-07"), 650);
  assert.equal(calculateReservationPrice(summerPromotion, "DAY_USE", "2026-07-04"), 900);
});

test("applies specific-date promotions only to the selected dates and year", () => {
  const datePromotion: ReservationPricing = {
    ...pricing,
    weekend: {
      months: [2],
      daysOfWeek: [5],
      targetingMode: "SPECIFIC_DATES",
      targetYear: 2026,
      specialDates: ["2026-02-06"],
      dayUsePrice: 500,
      overnightNightPrice: 1000,
    },
  };

  assert.equal(calculateReservationPrice(datePromotion, "DAY_USE", "2026-02-06"), 500);
  assert.equal(calculateReservationPrice(datePromotion, "DAY_USE", "2026-02-13"), 650);
  assert.equal(calculateReservationPrice(datePromotion, "DAY_USE", "2027-02-06"), 650);
  assert.equal(calculateReservationPrice(datePromotion, "OVERNIGHT", "2026-02-06", 2), 1650);
});

test("rejects invalid reservation dates and overnight lengths", () => {
  assert.throws(() => calculateReservationPrice(pricing, "DAY_USE", "2026-02-30"), RangeError);
  assert.throws(() => calculateReservationPrice(pricing, "OVERNIGHT", "2026-02-10", 6), RangeError);
});
