"use client";

import { CheckCircle2, Save, X } from "lucide-react";
import { useState } from "react";
import {
  buildBookingFollowupMessage,
  defaultBookingMessageTemplates,
  getBookingFollowupAction,
  getBookingFollowupHeading,
  getBookingFollowupTemplate,
  updateBookingFollowupTemplate,
  type BookingFollowupAction,
  type BookingMessageTemplates,
} from "@/lib/booking-followup-message";
import { toWhatsAppPhoneNumber } from "@/lib/whatsapp";
import type { CalendarEntryDto } from "@/types/calendar";
import { WhatsAppIcon } from "@/components/booking-whatsapp-dialog";

type Props = {
  entry: CalendarEntryDto;
};

function isBookingMessageTemplates(value: unknown): value is BookingMessageTemplates {
  if (!value || typeof value !== "object") return false;
  const templates = value as Record<string, unknown>;
  return typeof templates.welcomeMessage === "string"
    && typeof templates.thankYouMessage === "string";
}

export function BookingFollowupMessage({ entry }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [action, setAction] = useState<BookingFollowupAction>(() => getBookingFollowupAction(entry));
  const [templates, setTemplates] = useState(defaultBookingMessageTemplates);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const phoneNumber = toWhatsAppPhoneNumber(entry.guestContact ?? "");

  async function openMessageEditor() {
    const currentAction = getBookingFollowupAction(entry);
    setAction(currentAction);
    setLoading(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/booking-message-templates", { cache: "no-store" });
      const result: unknown = await response.json();
      if (!response.ok) {
        const apiResult = result as { error?: string };
        throw new Error(apiResult.error ?? "Não foi possível carregar as mensagens.");
      }
      if (!isBookingMessageTemplates(result)) {
        throw new Error("A resposta dos modelos de mensagem está incompleta.");
      }
      setTemplates(result);
      setDraft(getBookingFollowupTemplate(result, currentAction));
      setDialogOpen(true);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar as mensagens.");
    } finally {
      setLoading(false);
    }
  }

  async function saveTemplate() {
    setSaving(true);
    setError("");
    setSaved(false);
    const updatedTemplates = updateBookingFollowupTemplate(templates, action, draft);
    try {
      const response = await fetch("/api/booking-message-templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedTemplates),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const apiResult = result as { error?: string };
        throw new Error(apiResult.error ?? "Não foi possível salvar o modelo de mensagem.");
      }
      if (!isBookingMessageTemplates(result)) {
        throw new Error("A resposta dos modelos salvos está incompleta.");
      }
      setTemplates(result);
      setDraft(getBookingFollowupTemplate(result, action));
      setSaved(true);
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar o modelo de mensagem.");
    } finally {
      setSaving(false);
    }
  }

  const message = buildBookingFollowupMessage(entry, draft);
  const whatsappUrl = phoneNumber
    ? `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`
    : null;

  return (
    <>
      <button
        className="button button-secondary booking-followup-open"
        type="button"
        disabled={loading}
        onClick={() => void openMessageEditor()}
      >
        <WhatsAppIcon size={17} /> {loading ? "Carregando mensagem…" : getBookingFollowupHeading(action)}
      </button>
      {error && !dialogOpen && <p className="form-error booking-followup-error" role="alert">{error}</p>}
      {dialogOpen && (
        <div
          className="modal-backdrop booking-followup-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setDialogOpen(false);
          }}
        >
          <section
            className="modal-card booking-whatsapp-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-followup-title"
          >
            <div className="modal-heading">
              <div>
                <p className="eyebrow">MENSAGEM PARA {entry.guestName || "CLIENTE"}</p>
                <h2 id="booking-followup-title">{getBookingFollowupHeading(action)}</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>
            <p className="booking-whatsapp-description">
              Edite esta mensagem para este envio. Salve o modelo se quiser reutilizá-lo nas próximas reservas.
            </p>
            <label className="field booking-followup-field">
              <span>Texto do modelo</span>
              <textarea
                className="booking-followup-textarea"
                maxLength={4000}
                value={draft}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setSaved(false);
                }}
              />
            </label>
            <p className="booking-followup-help">
              Campos automáticos: <code>{"{{nome}}"}</code>, <code>{"{{saudacao}}"}</code>, <code>{"{{data}}"}</code> e <code>{"{{hora}}"}</code>.
            </p>
            <div className="booking-followup-preview">
              <strong>Prévia</strong>
              <pre className="booking-whatsapp-preview">{message}</pre>
            </div>
            {!phoneNumber && (
              <p className="form-error" role="alert">
                Cadastre um telefone válido com DDD nos dados da reserva para abrir a conversa do WhatsApp.
              </p>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
            {saved && <p className="success-message"><CheckCircle2 size={16} /> Modelo salvo para as próximas mensagens.</p>}
            <div className="modal-actions booking-followup-actions">
              <button
                className="button button-secondary"
                type="button"
                onClick={() => void saveTemplate()}
                disabled={saving || !draft.trim()}
              >
                <Save size={16} /> {saving ? "Salvando…" : "Salvar modelo"}
              </button>
              {whatsappUrl ? (
                <a
                  className="button button-primary booking-whatsapp-send"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setDialogOpen(false)}
                >
                  <WhatsAppIcon size={18} /> Abrir WhatsApp
                </a>
              ) : (
                <button className="button button-primary booking-whatsapp-send" type="button" disabled>
                  <WhatsAppIcon size={18} /> Abrir WhatsApp
                </button>
              )}
            </div>
            {phoneNumber && (
              <p className="booking-whatsapp-footnote">
                O WhatsApp abrirá com a mensagem pronta. Toque em enviar na conversa para encaminhá-la.
              </p>
            )}
          </section>
        </div>
      )}
    </>
  );
}
