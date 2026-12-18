import assert from "node:assert/strict";
import test from "node:test";
import {
  accountInputSchema,
  entryInputSchema,
  entryPatchSchema,
  reservationPricingInputSchema,
  specialOfferSettingsInputSchema,
} from "./validation";

const validBooking = {
  kind: "BOOKING",
  guestName: "Dendes",
  guestContact: "11999999999",
  modeId: "mode-day-use",
  startsAt: "2026-11-20T08:00",
  endsAt: "2026-11-20T20:00",
  totalAmount: 800,
  paidAmount: 400,
};

test("aceita reserva com exatamente metade paga", () => {
  assert.equal(entryInputSchema.safeParse(validBooking).success, true);
});

test("aceita dados cadastrais opcionais e valida o formato do CPF", () => {
  assert.equal(entryInputSchema.safeParse({
    ...validBooking,
    guestCpf: "529.982.247-25",
    guestAddress: "Rua das Flores, 123, Centro",
  }).success, true);
  assert.equal(entryInputSchema.safeParse({
    ...validBooking,
    guestCpf: "52998224725",
  }).success, true);
  assert.equal(entryInputSchema.safeParse({
    ...validBooking,
    guestCpf: "529.982.247-24",
  }).success, false);
  const legacyDigitsCpf = entryInputSchema.safeParse({
    ...validBooking,
    guestCpf: "52998224725",
  });
  assert.equal(legacyDigitsCpf.success, true);
  if (legacyDigitsCpf.success && legacyDigitsCpf.data.kind === "BOOKING") {
    assert.equal(legacyDigitsCpf.data.guestCpf, "529.982.247-25");
  }
  assert.equal(entryInputSchema.safeParse(validBooking).success, true);
});

test("rejeita data impossível e valor pago acima do total", () => {
  assert.equal(
    entryInputSchema.safeParse({ ...validBooking, startsAt: "2026-02-30T08:00" }).success,
    false,
  );
  assert.equal(
    entryInputSchema.safeParse({ ...validBooking, paidAmount: 801 }).success,
    false,
  );
});

test("valida atualização parcial do pagamento da reserva", () => {
  assert.equal(entryPatchSchema.safeParse({ paidAmount: 0 }).success, true);
  assert.equal(entryPatchSchema.safeParse({ paidAmount: 400 }).success, true);
  assert.equal(entryPatchSchema.safeParse({ status: "CONFIRMED" }).success, true);
  assert.equal(entryPatchSchema.safeParse({ holdernesContractSigned: true }).success, true);
  assert.equal(entryPatchSchema.safeParse({ josielContractSigned: false }).success, true);
  assert.equal(entryPatchSchema.safeParse({ holdernesContractSigned: "true" }).success, false);
  assert.equal(entryPatchSchema.safeParse({ paidAmount: -1 }).success, false);
  assert.equal(entryPatchSchema.safeParse({}).success, false);
});

test("aceita senhas de 6 caracteres e rejeita as menores", () => {
  const account = { name: "Dendes", email: "dendes@example.com", password: "abc123" };
  assert.equal(accountInputSchema.safeParse(account).success, true);
  assert.equal(accountInputSchema.safeParse({ ...account, password: "abc12" }).success, false);
});

test("validates all monthly prices and optional weekend overrides", () => {
  const pricing = {
    specialOfferColor: "#e9a323",
    offerNamesByMonth: Array.from({ length: 12 }, (_, index) =>
      index === 0 ? "Oferta de janeiro" : "",
    ),
    offerColorsByMonth: Array(12).fill("#f5c35f"),
    months: Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      dayUsePrice: 650,
      overnightNightPrice: 1300,
    })),
    weekend: {
      months: Array.from({ length: 12 }, (_, index) => index + 1),
      daysOfWeek: [0, 6],
      targetingMode: "WEEKDAYS",
      targetYear: null,
      specialDates: [],
      dayUsePrice: null,
      overnightNightPrice: 1800,
    },
  };

  assert.equal(reservationPricingInputSchema.safeParse(pricing).success, true);
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      offerNamesByMonth: Array(12).fill("x".repeat(61)),
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      offerNamesByMonth: ["Janeiro"],
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      offerColorsByMonth: ["#fff000"],
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      offerColorsByMonth: [...Array(11).fill("#f5c35f"), "yellow"],
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      specialOfferColor: "amarelo",
    }).success,
    false,
  );
  const legacyWeekend = {
    months: pricing.weekend.months,
    daysOfWeek: pricing.weekend.daysOfWeek,
    dayUsePrice: pricing.weekend.dayUsePrice,
    overnightNightPrice: pricing.weekend.overnightNightPrice,
  };
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      weekend: legacyWeekend,
    }).success,
    true,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      months: pricing.months.map((month, index) =>
        index === 11 ? { ...month, month: 11 } : month,
      ),
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      weekend: { ...pricing.weekend, months: [2, 2] },
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      weekend: { ...pricing.weekend, months: [13] },
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      weekend: { ...pricing.weekend, months: [] },
    }).success,
    true,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      weekend: { ...pricing.weekend, daysOfWeek: [6, 6] },
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      weekend: {
        ...pricing.weekend,
        targetingMode: "SPECIFIC_DATES",
        targetYear: 2027,
        specialDates: ["2027-02-05", "2027-02-05"],
      },
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      weekend: {
        ...pricing.weekend,
        targetingMode: "SPECIFIC_DATES",
        targetYear: 2027,
        specialDates: ["2027-02-30"],
      },
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      weekend: {
        ...pricing.weekend,
        targetingMode: "SPECIFIC_DATES",
        targetYear: 2027,
        specialDates: ["2026-02-05"],
      },
    }).success,
    false,
  );
  assert.equal(
    reservationPricingInputSchema.safeParse({
      ...pricing,
      months: pricing.months.map((month, index) =>
        index === 0 ? { ...month, dayUsePrice: 650.001 } : month,
      ),
    }).success,
    false,
  );
});

test("validates special offer name and hex color", () => {
  assert.equal(specialOfferSettingsInputSchema.safeParse({ name: "Glaucia", color: "#e9a323" }).success, true);
  const trimmed = specialOfferSettingsInputSchema.safeParse({ name: "  Dia dos Pais  ", color: "#AABBCC" });
  assert.equal(trimmed.success, true);
  if (trimmed.success) assert.equal(trimmed.data.name, "Dia dos Pais");
  assert.equal(specialOfferSettingsInputSchema.safeParse({ name: "Oferta", color: "red" }).success, false);
  assert.equal(specialOfferSettingsInputSchema.safeParse({ name: "x".repeat(61), color: "#112233" }).success, false);
});
