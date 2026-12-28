import { formatLocalDateTime } from "@/lib/time";
import type { CalendarEntryDto } from "@/types/calendar";

export type BookingFollowupAction = "welcome" | "thank_you";

export type BookingMessageTemplates = {
  welcomeMessage: string;
  thankYouMessage: string;
};

export const defaultBookingMessageTemplates: BookingMessageTemplates = {
  welcomeMessage:
    "Olá, {{nome}}! {{saudacao}} Sua reserva no ÍGAS Balneário é {{data}} às {{hora}}. Se tiver alguma dúvida, estamos à disposição. Sejam bem-vindos desde já!",
  thankYouMessage:
    "Olá, {{nome}}! Obrigado por esses dias e por sua estadia no ÍGAS Balneário. Será um prazer recebê-lo(a) novamente em uma próxima oportunidade.",
};

export function getBookingFollowupAction(
  entry: CalendarEntryDto,
  now: Date = new Date(),
): BookingFollowupAction {
  return new Date(entry.endsAt).getTime() < now.getTime() ? "thank_you" : "welcome";
}

export function buildBookingFollowupMessage(
  entry: CalendarEntryDto,
  template: string,
  now: Date = new Date(),
): string {
  const greetingHour = Number(formatLocalDateTime(now, "H"));
  const greeting = greetingHour < 12 ? "Bom dia!" : greetingHour < 18 ? "Boa tarde!" : "Boa noite!";
  const replacements: Record<string, string> = {
    "{{nome}}": entry.guestName?.trim() || "tudo bem",
    "{{saudacao}}": greeting,
    "{{data}}": formatLocalDateTime(entry.startsAt, "EEEE, dd 'de' MMMM 'de' yyyy"),
    "{{hora}}": formatLocalDateTime(entry.startsAt, "HH:mm"),
  };
  return Object.entries(replacements).reduce(
    (message, [placeholder, value]) => message.replaceAll(placeholder, value),
    template,
  );
}

export function getBookingFollowupTemplate(
  templates: BookingMessageTemplates,
  action: BookingFollowupAction,
): string {
  return action === "welcome" ? templates.welcomeMessage : templates.thankYouMessage;
}

export function updateBookingFollowupTemplate(
  templates: BookingMessageTemplates,
  action: BookingFollowupAction,
  template: string,
): BookingMessageTemplates {
  return action === "welcome"
    ? { ...templates, welcomeMessage: template }
    : { ...templates, thankYouMessage: template };
}

export function getBookingFollowupHeading(action: BookingFollowupAction): string {
  return action === "welcome" ? "Mensagem de boas-vindas" : "Mensagem de agradecimento";
}
