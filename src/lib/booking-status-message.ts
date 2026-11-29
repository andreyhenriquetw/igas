import {
  formatLocalDateKey,
  formatLocalDateTime,
  getReservationDateKeys,
} from "@/lib/time";
import {
  getOvernightPrice,
  OVERNIGHT_MAX_NIGHTS,
} from "@/lib/overnight";
import type { CalendarEntryDto } from "@/types/calendar";

export type BookingWhatsAppAction = "confirm" | "refuse" | "cancel";

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function getReservationTotal(entry: CalendarEntryDto, nights: number) {
  if (entry.totalAmount !== null) return Math.round(entry.totalAmount * 100);
  if (entry.mode?.code === "DAY_USE") return 80_000;
  if (entry.mode?.code === "OVERNIGHT") {
    return nights >= 1 && nights <= OVERNIGHT_MAX_NIGHTS
      ? Math.round(getOvernightPrice(nights) * 100)
      : null;
  }
  if (entry.mode && entry.mode.durationMinutes >= 1440) return 150_000;
  if (entry.mode) return 80_000;
  return null;
}

export function buildBookingStatusMessage(
  entry: CalendarEntryDto,
  action: BookingWhatsAppAction,
) {
  const guestName = entry.guestName?.trim() || "tudo bem";
  const dates = getReservationDateKeys(
    entry.startsAt,
    entry.endsAt,
    entry.mode?.code,
  );
  const period = `${formatLocalDateTime(entry.startsAt, "dd/MM/yyyy 'às' HH:mm")} até ${formatLocalDateTime(entry.endsAt, "dd/MM/yyyy 'às' HH:mm")}`;
  const includedDates = dates.map(formatLocalDateKey).join(", ");
  const totalCents = getReservationTotal(entry, dates.length);
  const paidCents = Math.round((entry.paidAmount ?? 0) * 100);
  const dateDescription =
    entry.mode?.code === "OVERNIGHT" ? "Noites incluídas" : "Dias incluídos";

  const reservationDetails = [
    `Modalidade: ${entry.mode?.name ?? "Não informada"}`,
    `Período: ${period}`,
    `${dateDescription}: ${includedDates || "Não informado"}`,
  ];

  if (action === "confirm") {
    const paymentDetails =
      totalCents === null
        ? [
            "Valor total: a definir com o proprietário.",
            "Condição de pagamento: sinal de 50% do valor total para confirmar a reserva; os 50% restantes são pagos no check-in.",
          ]
        : [
            `Valor total: ${money.format(totalCents / 100)}.`,
            `Condição de pagamento: sinal de 50% (${money.format(Math.round(totalCents / 2) / 100)}) para confirmar a reserva; os 50% restantes são pagos no check-in.`,
          ];

    return [
      `Olá, ${guestName}! Seu agendamento no Balneário ÍGAS foi confirmado.`,
      "",
      ...reservationDetails,
      ...paymentDetails,
      "",
      "Agradecemos pela preferência. Será um prazer receber você!",
    ].join("\n");
  }

  if (action === "refuse") {
    const paymentDetails =
      totalCents === null
        ? ["Valor informado: a definir com o proprietário."]
        : [
            `Valor total informado: ${money.format(totalCents / 100)}.`,
            `Sinal de 50%: ${money.format(Math.round(totalCents / 2) / 100)}.`,
            `Valor já registrado como pago: ${money.format(paidCents / 100)}.`,
            `Saldo atual: ${money.format(Math.max(0, totalCents - paidCents) / 100)}.`,
          ];

    return [
      `Olá, ${guestName}. Agradecemos por escolher o Balneário ÍGAS.`,
      "",
      "Infelizmente, não será possível confirmar esta solicitação de agendamento.",
      ...reservationDetails,
      ...paymentDetails,
      ...(entry.paidAmount && entry.paidAmount > 0
        ? ["Entre em contato conosco para verificarmos a situação do pagamento registrado."]
        : []),
      "",
      "Esta solicitação não foi confirmada como reserva. Agradecemos a compreensão.",
    ].join("\n");
  }

  const paymentDetails =
    totalCents === null
      ? ["Valor total: a definir com o proprietário."]
      : [
          `Valor total: ${money.format(totalCents / 100)}.`,
          `Sinal de 50%: ${money.format(Math.round(totalCents / 2) / 100)}.`,
          `Valor registrado como pago: ${money.format(paidCents / 100)}.`,
          `Saldo atual: ${money.format(Math.max(0, totalCents - paidCents) / 100)}.`,
        ];

  return [
    `Olá, ${guestName}. Informamos que o agendamento no Balneário ÍGAS foi cancelado.`,
    "",
    ...reservationDetails,
    ...paymentDetails,
    "",
    "Conforme as condições do contrato, se o cancelamento for por iniciativa do locador, os valores pagos serão restituídos integralmente. Se for por iniciativa do locatário, o sinal de 50% não é reembolsável; a possibilidade de crédito para remarcação fica a critério do locador e depende de disponibilidade.",
    "",
    "Em caso de dúvidas, fale conosco por aqui.",
  ].join("\n");
}
