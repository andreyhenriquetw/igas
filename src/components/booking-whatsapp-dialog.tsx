"use client";

import { X } from "lucide-react";
import { buildBookingStatusMessage, type BookingWhatsAppAction } from "@/lib/booking-status-message";
import { toWhatsAppPhoneNumber } from "@/lib/whatsapp";
import type { CalendarEntryDto } from "@/types/calendar";

type Props = {
  entry: CalendarEntryDto;
  action: BookingWhatsAppAction;
  onClose: () => void;
  onSend?: () => void;
};

export function WhatsAppIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#25D366" />
      <path
        fill="#fff"
        d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.496.099-.198.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.213-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.875 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.626.711.226 1.358.194 1.87.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414-.074-.123-.272-.198-.57-.347m8.413-18.3A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c-.001 2.096.547 4.142 1.588 5.946L.057 24l6.304-1.654a11.882 11.882 0 0 0 5.684 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 0 0-3.48-8.398ZM12.05 21.3h-.004a9.87 9.87 0 0 1-5.032-1.378l-.36-.214-3.747.983 1-3.653-.235-.375a9.86 9.86 0 0 1-1.51-5.27c.002-5.46 4.445-9.902 9.897-9.902a9.84 9.84 0 0 1 7.01 2.906 9.84 9.84 0 0 1 2.897 7.012c-.002 5.46-4.444 9.902-9.896 9.902Zm5.434-7.412c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.496.099-.198.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.213-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.875 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.693.626.711.226 1.358.194 1.87.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414-.074-.123-.272-.198-.57-.347Z"
        transform="translate(2.4 2.4) scale(.8)"
      />
    </svg>
  );
}

const actionCopy: Record<
  BookingWhatsAppAction,
  { title: string; description: string }
> = {
  confirm: {
    title: "Agendamento confirmado",
    description:
      "A confirmação foi registrada. Confira a mensagem abaixo e abra o WhatsApp para enviá-la ao cliente.",
  },
  refuse: {
    title: "Solicitação recusada",
    description:
      "A recusa foi registrada. Confira a mensagem abaixo e abra o WhatsApp para avisar o cliente.",
  },
  cancel: {
    title: "Reserva cancelada",
    description:
      "O cancelamento foi registrado. Confira a mensagem abaixo e abra o WhatsApp para informar o cliente.",
  },
  paid: {
    title: "Pagamento quitado",
    description:
      "O pagamento integral foi registrado. Confira a mensagem de agradecimento e abra o WhatsApp para enviá-la ao cliente.",
  },
};

export function BookingWhatsAppDialog({ entry, action, onClose, onSend }: Props) {
  const message = buildBookingStatusMessage(entry, action);
  const phoneNumber = toWhatsAppPhoneNumber(entry.guestContact ?? "");
  const copy = actionCopy[action];
  const whatsappUrl = phoneNumber
    ? `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`
    : null;

  return (
    <div
      className="modal-backdrop booking-whatsapp-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="modal-card booking-whatsapp-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-whatsapp-title"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">MENSAGEM PARA O CLIENTE</p>
            <h2 id="booking-whatsapp-title">{copy.title}</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Fechar"
          >
            <X size={20} />
          </button>
        </div>
        <p className="booking-whatsapp-description">{copy.description}</p>
        <pre className="booking-whatsapp-preview">{message}</pre>
        {!phoneNumber && (
          <p className="form-error" role="alert">
            Cadastre um telefone válido com DDD nos dados da reserva para abrir
            a conversa do WhatsApp.
          </p>
        )}
        <div className="modal-actions">
          <button className="button button-secondary" type="button" onClick={onClose}>
            Fechar
          </button>
          {whatsappUrl ? (
            <a
              className="button button-primary booking-whatsapp-send"
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                onSend?.();
                onClose();
              }}
            >
              <WhatsAppIcon size={18} /> Abrir WhatsApp
            </a>
          ) : (
            <button
              className="button button-primary booking-whatsapp-send"
              type="button"
              disabled
            >
              <WhatsAppIcon size={18} /> Abrir WhatsApp
            </button>
          )}
        </div>
        {phoneNumber && (
          <p className="booking-whatsapp-footnote">
            O WhatsApp abrirá com a mensagem pronta. Toque em enviar na conversa
            para encaminhá-la.
          </p>
        )}
      </section>
    </div>
  );
}
