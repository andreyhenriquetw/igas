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
  quotedAmount: null,
  totalAmount: 2700,
  paidAmount: 0,
  contractStatus: "PENDING",
  holdernesContractSignedAt: null,
  josielContractSignedAt: null,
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

test("highlights confirmation details and omits the payment condition line", () => {
  const message = buildBookingStatusMessage(entry, "confirm");

  assert.match(message, /\*Olá, Ana Cliente! Seu agendamento no Ígas Balneário foi confirmado\.\*/);
  assert.match(message, /\*Modalidade:\* Day-use com pernoite/);
  assert.match(message, /\*Período:\* /);
  assert.match(message, /\*Noites incluídas:\* 02\/12\/2026, 03\/12\/2026/);
  assert.match(message, /\*Valor total: R\$\s?2\.700,00 \| Sinal de 50%: R\$\s?1\.350,00\.\*/);
  assert.match(message, /\*Valor total:.*\n\n\*IMPORTANTE – CONFIRMAÇÃO DA RESERVA\*/);
  assert.match(message, /Seu contrato oficial será gerado automaticamente após a confirmação do pagamento do sinal de 50%/);
  assert.match(message, /assinatura digital pelo GOV\.BR ou com reconhecimento de firma em cartório/);
  assert.match(message, /\*Atenção:\* a reserva somente será considerada confirmada após a identificação do pagamento e a formalização do contrato/);
  assert.match(message, /Realize o pagamento via PIX utilizando a chave disponibilizada abaixo/);
  assert.doesNotMatch(message, /Agradecemos pela preferência\. Será um prazer receber você/);
  assert.doesNotMatch(message, /Condição de pagamento/);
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

test("thanks the guest and confirms the full payment for a settled booking", () => {
  const message = buildBookingStatusMessage(
    { ...entry, status: "CONFIRMED", paidAmount: 2700 },
    "paid",
  );

  assert.match(message, /recebimento do pagamento integral/);
  assert.match(message, /Agradecemos por escolher o Ígas Balneário/);
  assert.match(message, /Valor total: R\$\s?2\.700,00/);
  assert.match(message, /Valor recebido: R\$\s?2\.700,00/);
  assert.match(message, /Saldo restante: R\$\s?0,00/);
});

test("does not invent a fixed total for an unpriced overnight reservation", () => {
  const message = buildBookingStatusMessage(
    { ...entry, totalAmount: null, paidAmount: null },
    "confirm",
  );

  assert.match(message, /\*Valor total:\* a definir/);
  assert.match(message, /\*Sinal de 50%:\* a definir/);
  assert.doesNotMatch(message, /Condição de pagamento/);
});

test("does not invent a fixed total for an unpriced Day Use reservation", () => {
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

  assert.match(message, /\*Valor total:\* a definir/);
  assert.match(message, /\*Sinal de 50%:\* a definir/);
  assert.doesNotMatch(message, /Condição de pagamento/);
});

test("uses a defined reservation amount instead of a mode estimate", () => {
  const message = buildBookingStatusMessage(
    { ...entry, quotedAmount: 2000, totalAmount: 1234 },
    "confirm",
  );

  assert.match(message, /\*Valor total: R\$\s?1\.234,00 \| Sinal de 50%: R\$\s?617,00\.\*/);
  assert.doesNotMatch(message, /Condição de pagamento/);
});

test("uses the quoted reservation price and calculates its 50 percent signal when the total is unset", () => {
  const message = buildBookingStatusMessage(
    { ...entry, quotedAmount: 1950, totalAmount: null },
    "confirm",
  );

  assert.match(message, /\*Valor total: R\$\s?1\.950,00 \| Sinal de 50%: R\$\s?975,00\.\*/);
});

test("keeps the amount unset when the reservation has no known mode or saved price", () => {
  const message = buildBookingStatusMessage(
    { ...entry, mode: null, totalAmount: null, paidAmount: null },
    "confirm",
  );

  assert.match(message, /\*Valor total:\* a definir/);
  assert.doesNotMatch(message, /Condição de pagamento/);
});

