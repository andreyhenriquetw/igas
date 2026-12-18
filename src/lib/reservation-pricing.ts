export type MonthlyReservationRate = {
  month: number;
  dayUsePrice: number;
  overnightNightPrice: number;
};

export type ReservationPricing = {
  months: MonthlyReservationRate[];
  offerNamesByMonth?: string[];
  offerColorsByMonth?: string[];
  specialOfferColor?: string;
  weekend: {
    months: number[];
    daysOfWeek: number[];
    targetingMode: "WEEKDAYS" | "SPECIFIC_DATES";
    targetYear: number | null;
    specialDates: string[];
    dayUsePrice: number | null;
    overnightNightPrice: number | null;
  };
};

export type PricedModeCode = "DAY_USE" | "OVERNIGHT";

export function getOfferNameForDate(pricing: ReservationPricing, dateKey: string): string {
  const date = getDateParts(dateKey);
  return pricing.offerNamesByMonth?.[date.getUTCMonth()]?.trim() ?? "";
}

export function getOfferColorForDate(pricing: ReservationPricing, dateKey: string): string {
  const date = getDateParts(dateKey);
  return pricing.offerColorsByMonth?.[date.getUTCMonth()] ?? pricing.specialOfferColor ?? "#f5c35f";
}

export function isSpecialRateDate(pricing: ReservationPricing, dateKey: string): boolean {
  const date = getDateParts(dateKey);
  if (!pricing.weekend.months.includes(date.getUTCMonth() + 1)) return false;
  if (pricing.weekend.targetingMode === "SPECIFIC_DATES") {
    return pricing.weekend.targetYear === date.getUTCFullYear()
      && pricing.weekend.specialDates.includes(dateKey);
  }
  return pricing.weekend.daysOfWeek.includes(date.getUTCDay());
}

function getDateParts(dateKey: string) {
  const date = new Date(`${dateKey}T12:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)
    || !Number.isFinite(date.getTime())
    || date.toISOString().slice(0, 10) !== dateKey
  ) {
    throw new RangeError("A data da reserva é inválida.");
  }
  return date;
}

function getNightRate(
  pricing: ReservationPricing,
  dateKey: string,
  mode: PricedModeCode,
  applyWeekendRate: boolean,
) {
  const date = getDateParts(dateKey);
  const monthRate = pricing.months.find((rate) => rate.month === date.getUTCMonth() + 1);
  if (!monthRate) {
    throw new RangeError("Não há tarifa cadastrada para este mês.");
  }

  const weekendRate = applyWeekendRate && isSpecialRateDate(pricing, dateKey);
  if (mode === "DAY_USE") {
    return weekendRate && pricing.weekend.dayUsePrice !== null
      ? pricing.weekend.dayUsePrice
      : monthRate.dayUsePrice;
  }

  return weekendRate && pricing.weekend.overnightNightPrice !== null
    ? pricing.weekend.overnightNightPrice
    : monthRate.overnightNightPrice;
}

export function calculateReservationPrice(
  pricing: ReservationPricing,
  mode: PricedModeCode,
  startDate: string,
  nights = 1,
  applyWeekendRate = true,
) {
  if (mode === "DAY_USE") {
    return getNightRate(pricing, startDate, mode, applyWeekendRate);
  }
  if (!Number.isInteger(nights) || nights < 1 || nights > 5) {
    throw new RangeError("A quantidade de noites deve estar entre 1 e 5.");
  }

  const start = getDateParts(startDate);
  return Array.from({ length: nights }, (_, index) => {
    const night = new Date(start);
    night.setUTCDate(night.getUTCDate() + index);
    return getNightRate(
      pricing,
      night.toISOString().slice(0, 10),
      index === 0 ? "OVERNIGHT" : "DAY_USE",
      applyWeekendRate,
    );
  }).reduce((total, nightRate) => total + nightRate, 0);
}
