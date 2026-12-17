import {
  formatLocalDateKey,
  formatLocalDateTime,
  getReservationDateKeys,
} from "@/lib/time";
import type { CalendarEntryDto } from "@/types/calendar";

export type BookingWhatsAppAction = "confirm" | "refuse" | "cancel" | "paid";

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function getReservationTotal(entry: CalendarEntryDto) {
  return entry.totalAmount === null
    ? null
    : Math.round(entry.totalAmount * 100);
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
  const totalCents = getReservationTotal(entry);
  const paidCents = Math.round((entry.paidAmount ?? 0) * 100);
  const dateDescription =
    entry.mode?.code === "OVERNIGHT" ? "Noites incluídas" : "Dias incluídos";

  const reservationDetails = [
    `Modalidade: ${entry.mode?.name ?? "Não informada"}`,
    `Período: ${period}`,
    `${dateDescription}: ${includedDates || "Não informado"}`,
  ];

  if (action === "confirm") {
    const highlightedDetails = [
      `*Modalidade:* ${entry.mode?.name ?? "Não informada"}`,
      `*Período:* ${period}`,
      `*${dateDescription}:* ${includedDates || "Não informado"}`,
    ];
    const confirmationTotalCents = totalCents
      ?? (entry.quotedAmount === null ? null : Math.round(entry.quotedAmount * 100));
    const paymentDetails =
      confirmationTotalCents === null
        ? ["*Valor total:* a definir com o proprietário | *Sinal de 50%:* a definir."]
        : [
            `*Valor total: ${money.format(confirmationTotalCents / 100)} | Sinal de 50%: ${money.format(Math.round(confirmationTotalCents / 2) / 100)}.*`,
          ];

    return [
      `*Olá, ${guestName}! Seu agendamento no Ígas Balneário foi confirmado.*`,
      "",
      ...highlightedDetails,
      ...paymentDetails,
      "",
      "*IMPORTANTE – CONFIRMAÇÃO DA RESERVA*",
      "",
      "Seu contrato oficial será gerado automaticamente após a confirmação do pagamento do sinal de 50% do valor total da locação.",
      "",
      "Após a confirmação do pagamento, seu contrato será emitido para assinatura digital pelo GOV.BR ou com reconhecimento de firma em cartório.",
      "",
      "*Atenção:* a reserva somente será considerada confirmada após a identificação do pagamento e a formalização do contrato.",
      "",
      "Obrigado por escolher o ÍGAS! Será um prazer receber você.",
      "",
      "Realize o pagamento via PIX utilizando a chave disponibilizada abaixo.",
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
      `Olá, ${guestName}. Agradecemos por escolher o Ígas Balneário.`,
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

  if (action === "paid") {
    const paymentDetails =
      totalCents === null
        ? ["Pagamento integral recebido."]
        : [
            `Valor total: ${money.format(totalCents / 100)}.`,
            `Valor recebido: ${money.format(paidCents / 100)}.`,
            `Saldo restante: ${money.format(Math.max(0, totalCents - paidCents) / 100)}.`,
          ];

    return [
      `Olá, ${guestName}! Confirmamos o recebimento do pagamento integral da sua reserva no Ígas Balneário.`,
      "",
      ...reservationDetails,
      ...paymentDetails,
      "",
      "Agradecemos por escolher o Ígas Balneário e pela confiança. Ficamos muito felizes em receber você! Se precisar de qualquer coisa, estamos à disposição.",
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
    `Olá, ${guestName}. Informamos que o agendamento no Ígas Balneário foi cancelado.`,
    "",
    ...reservationDetails,
    ...paymentDetails,
    "",
    "Conforme as condições do contrato, se o cancelamento for por iniciativa do locador, os valores pagos serão restituídos integralmente. Se for por iniciativa do locatário, o sinal de 50% não é reembolsável; a possibilidade de crédito para remarcação fica a critério do locador e depende de disponibilidade.",
    "",
    "Em caso de dúvidas, fale conosco por aqui.",
  ].join("\n");
}
