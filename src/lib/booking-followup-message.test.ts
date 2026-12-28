import assert from "node:assert/strict";
import test from "node:test";
import {
  buildBookingFollowupMessage,
  defaultBookingMessageTemplates,
  getBookingFollowupAction,
  getBookingFollowupTemplate,
  updateBookingFollowupTemplate,
} from "./booking-followup-message";
import type { CalendarEntryDto } from "@/types/calendar";

const entry: CalendarEntryDto = {
  id: "booking-message-1",
  kind: "BOOKING",
  status: "CONFIRMED",
  guestName: "João Vito",
  guestContact: "9399999999",
  guestCpf: null,
  guestAddress: null,
  modeId: "mode-day-use",
  startsAt: "2026-12-29T11:00:00.000Z",
  endsAt: "2026-12-29T23:00:00.000Z",
  quotedAmount: null,
  totalAmount: 800,
  paidAmount: 400,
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
  createdAt: "2026-12-01T12:00:00.000Z",
  updatedAt: "2026-12-01T12:00:00.000Z",
  mode: {
    id: "mode-day-use",
    code: "DAY_USE",
    name: "Day-use",
    defaultStart: "08:00",
    durationMinutes: 720,
    active: true,
  },
};

test("chooses welcome until the reservation ends and thank-you after it ends", () => {
  const now = new Date("2026-12-28T15:00:00.000Z");
  assert.equal(getBookingFollowupAction(entry, now), "welcome");
  assert.equal(
    getBookingFollowupAction({ ...entry, endsAt: "2026-12-28T14:59:00.000Z" }, now),
    "thank_you",
  );
});

test("fills guest, greeting, date, and time in an editable welcome template", () => {
  const message = buildBookingFollowupMessage(
    entry,
    "Olá, {{nome}}! {{saudacao}} Reserva: {{data}}, às {{hora}}.",
    new Date("2026-12-28T15:00:00.000Z"),
  );

  assert.equal(
    message,
    "Olá, João Vito! Boa tarde! Reserva: terça-feira, 29 de dezembro de 2026, às 08:00.",
  );
});

test("stores the edited message template for reuse", () => {
  const templates = updateBookingFollowupTemplate(
    defaultBookingMessageTemplates,
    "thank_you",
    "Obrigado, {{nome}}!",
  );

  assert.equal(getBookingFollowupTemplate(templates, "thank_you"), "Obrigado, {{nome}}!");
  assert.equal(templates.welcomeMessage, defaultBookingMessageTemplates.welcomeMessage);
});
