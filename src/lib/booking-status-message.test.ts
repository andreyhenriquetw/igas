import assert from "node:assert/strict";
import test from "node:test";
import { buildBookingStatusMessage } from "./booking-status-message";
import type { CalendarEntryDto } from "../types/calendar";

const entry: CalendarEntryDto = {
  id: "booking-1",
  kind: "BOOKING",
  status: "PENDING",
  guestName: "Ana Cliente",
  guestContact: "9399999999",
  guestCpf: null,
  guestAddress: null,
  modeId: "overnight",
  startsAt: "2026-12-02T11:00:00.000Z",
  endsAt: "2026-12-04T23:00:00.000Z",
  totalAmount: 2700,
  paidAmount: 0,
  contractStatus: "PENDING",
  contractAcceptanceStatus: "NONE",
  contractAcceptanceExpiresAt: null,
  landlordAcceptedAt: null,
  contractAcceptedAt: null,
  contractAcceptedName: null,
  notes: null,
  createdById: "owner-1",
  createdAt: "2026-11-28T15:00:00.000Z",
  updatedAt: "2026-11-28T15:00:00.000Z",
  mode: {
    id: "overnight",
    code: "OVERNIGHT",
    name: "Day-use com pernoite",
    defaultStart: "08:00",
    durationMinutes: 3600,
    active: true,
  },
};

test("includes reservation dates and the verified 50/50 payment terms on confirmation", () => {
  const message = buildBookingStatusMessage(entry, "confirm");

  assert.match(message, /agendamento no Balneário ÍGAS foi confirmado/);
  assert.match(message, /Valor total: R\$\s?2\.700,00/);
  assert.match(message, /sinal de 50% \(R\$\s?1\.350,00\)/);
  assert.match(message, /50% restantes são pagos no check-in/);
  assert.match(message, /Noites incluídas: 02\/12\/2026, 03\/12\/2026/);
  assert.doesNotMatch(message, /Valor já registrado como pago/);
  assert.doesNotMatch(message, /Saldo atual/);
});

test("explains a refused request without applying cancellation terms", () => {
  const message = buildBookingStatusMessage(entry, "refuse");

  assert.match(message, /não será possível confirmar esta solicitação/);
  assert.match(message, /não foi confirmada como reserva/);
  assert.doesNotMatch(message, /não é reembolsável/);
});

test("includes the contract cancellation terms for a cancelled reservation", () => {
  const message = buildBookingStatusMessage(entry, "cancel");

  assert.match(message, /foi cancelado/);
  assert.match(message, /valores pagos serão restituídos integralmente/);
  assert.match(message, /sinal de 50% não é reembolsável/);
});

test("derives the total and deposit from the selected overnight duration", () => {
  const message = buildBookingStatusMessage(
    { ...entry, totalAmount: null, paidAmount: null },
    "confirm",
  );

  assert.match(message, /Valor total: R\$\s?2\.700,00/);
  assert.match(message, /sinal de 50% \(R\$\s?1\.350,00\)/);
});

test("derives the Day Use total and half-price deposit from the mode", () => {
  const message = buildBookingStatusMessage(
    {
      ...entry,
      endsAt: "2026-12-02T23:00:00.000Z",
      totalAmount: null,
      paidAmount: null,
      mode: entry.mode ? { ...entry.mode, code: "DAY_USE", name: "Day-use" } : null,
    },
    "confirm",
  );

  assert.match(message, /Valor total: R\$\s?800,00/);
  assert.match(message, /sinal de 50% \(R\$\s?400,00\)/);
});

test("uses a defined reservation amount instead of a mode estimate", () => {
  const message = buildBookingStatusMessage(
    { ...entry, totalAmount: 1234 },
    "confirm",
  );

  assert.match(message, /Valor total: R\$\s?1\.234,00/);
  assert.match(message, /sinal de 50% \(R\$\s?617,00\)/);
});

test("keeps the amount unset when the reservation has no known mode or saved price", () => {
  const message = buildBookingStatusMessage(
    { ...entry, mode: null, totalAmount: null, paidAmount: null },
    "confirm",
  );

  assert.match(message, /Valor total: a definir/);
  assert.match(message, /sinal de 50% do valor total/);
});

