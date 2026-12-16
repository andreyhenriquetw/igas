"use client";

import { startTransition, useEffect, useState, ViewTransition } from "react";
import { CalendarCheck2, Check, CircleX, Copy, Eye, RefreshCw, X } from "lucide-react";
import { BookingWhatsAppDialog, WhatsAppIcon } from "@/components/booking-whatsapp-dialog";
import { ReservationDetailsDialog } from "@/components/calendar/reservation-details-dialog";
import { notifyPendingBookingsChanged } from "@/components/pending-booking-badge";
import type { BookingWhatsAppAction } from "@/lib/booking-status-message";
import {
  getBookingWhatsAppQueueStorageKey,
  readBookingPaymentWhatsAppQueue,
  readBookingWhatsAppQueue,
  writeBookingPaymentWhatsAppQueue,
  writeBookingWhatsAppQueue,
} from "@/lib/booking-whatsapp-queue";
import {
  formatLocalDateKey,
  formatLocalDateTime,
  getReservationDateKeys,
} from "@/lib/time";
import type { CalendarEntryDto } from "@/types/calendar";

type Props = {
  initialEntries: CalendarEntryDto[];
  storageNamespace: string;
};

type WhatsAppNotice = {
  entry: CalendarEntryDto;
  action: BookingWhatsAppAction;
};

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function BookingsDashboard({ initialEntries, storageNamespace }: Props) {
  const whatsappQueueStorageKey = getBookingWhatsAppQueueStorageKey(storageNamespace);
  const [entries, setEntries] = useState(initialEntries);
  const [selectedEntry, setSelectedEntry] = useState<CalendarEntryDto | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pendingWhatsAppMessages, setPendingWhatsAppMessages] = useState<WhatsAppNotice[]>([]);
  const [activeWhatsAppNotice, setActiveWhatsAppNotice] = useState<WhatsAppNotice | null>(null);
  const [whatsAppQueueReady, setWhatsAppQueueReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function restoreWhatsAppQueue() {
      try {
        const savedNotices = readBookingWhatsAppQueue(storageNamespace);
        const legacyPaymentNotices = savedNotices.filter((notice) => notice.action === "paid");
        const persistedNotices = savedNotices.filter((notice) => notice.action !== "paid");
        if (legacyPaymentNotices.length > 0) {
          const currentPaymentNotices = readBookingPaymentWhatsAppQueue(storageNamespace);
          const mergedPaymentNotices = [
            ...currentPaymentNotices.filter(
              (current) => !legacyPaymentNotices.some((legacy) => legacy.entryId === current.entryId),
            ),
            ...legacyPaymentNotices,
          ];
          writeBookingPaymentWhatsAppQueue(storageNamespace, mergedPaymentNotices);
        }
        const restored = await Promise.all(
          persistedNotices.map(async ({ entryId, action }) => {
            const response = await fetch(`/api/entries/${encodeURIComponent(entryId)}`, {
              cache: "no-store",
            });
            if (response.status === 404) return null;
            const result = await response.json() as { entry?: CalendarEntryDto; error?: string };
            if (!response.ok) {
              throw new Error(result.error ?? "Não foi possível recuperar uma mensagem salva.");
            }
            if (!result.entry) {
              throw new Error("A reserva de uma mensagem salva não foi encontrada na resposta.");
            }
            return { entry: result.entry, action };
          }),
        );
        if (!active) return;

        const validNotices = restored.filter((notice): notice is WhatsAppNotice => notice !== null);
        setPendingWhatsAppMessages(validNotices);
        writeBookingWhatsAppQueue(
          storageNamespace,
          validNotices.map(({ entry, action }) => ({ entryId: entry.id, action })),
        );
      } catch (restoreError) {
        if (active) {
          setError(
            restoreError instanceof Error
              ? `Não foi possível recuperar as mensagens do WhatsApp: ${restoreError.message}`
              : "Não foi possível recuperar as mensagens do WhatsApp.",
          );
        }
      } finally {
        if (active) setWhatsAppQueueReady(true);
      }
    }

    void restoreWhatsAppQueue();
    return () => {
      active = false;
    };
  }, [storageNamespace, whatsappQueueStorageKey]);

  function saveWhatsAppQueue(notices: WhatsAppNotice[]) {
    setPendingWhatsAppMessages(notices);
    try {
      writeBookingWhatsAppQueue(
        storageNamespace,
        notices.map(({ entry, action }) => ({ entryId: entry.id, action })),
      );
    } catch (storageError) {
      setError(
        storageError instanceof Error
          ? `A mensagem ficará disponível apenas nesta página: ${storageError.message}`
          : "A mensagem ficará disponível apenas nesta página porque não foi possível salvá-la no navegador.",
      );
    }
  }

  function removeWhatsAppNotice(entryId: string, action: BookingWhatsAppAction) {
    saveWhatsAppQueue(
      pendingWhatsAppMessages.filter(
        (notice) => notice.entry.id !== entryId || notice.action !== action,
      ),
    );
    setActiveWhatsAppNotice((current) =>
      current?.entry.id === entryId && current.action === action ? null : current,
    );
  }

  async function updateStatus(
    entry: CalendarEntryDto,
    status: "CONFIRMED" | "CANCELLED",
    action: BookingWhatsAppAction,
  ) {
    setLoadingId(entry.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/entries/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = (await response.json()) as {
        entry?: CalendarEntryDto;
        error?: string;
      };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível atualizar.");
      if (!result.entry) throw new Error("A resposta da reserva está incompleta.");
      startTransition(() => {
        setEntries((current) => current.filter((item) => item.id !== entry.id));
        setSelectedEntry((current) => current?.id === entry.id ? null : current);
      });
      notifyPendingBookingsChanged(-1);
      setMessage(status === "CONFIRMED" ? "Agendamento confirmado." : "Solicitação recusada.");
      const notice = { entry: result.entry, action };
      saveWhatsAppQueue([
        ...pendingWhatsAppMessages.filter(
          (item) => item.entry.id !== entry.id || item.action === "paid",
        ),
        notice,
      ]);
      setActiveWhatsAppNotice(notice);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Não foi possível atualizar.");
    } finally {
      setLoadingId(null);
    }
  }

  async function refresh() {
    setError("");
    try {
      const response = await fetch("/api/entries?kind=BOOKING&status=PENDING", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      startTransition(() => {
        setEntries((result.entries as CalendarEntryDto[]).filter((entry) => entry.kind === "BOOKING" && entry.status === "PENDING"));
      });
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : "Não foi possível atualizar.");
    }
  }

  async function copyPublicLink() {
    const url = "https://balneario-igas.online/reservar";
    await navigator.clipboard.writeText(url);
    setMessage("Link público copiado.");
  }

  return (
    <main className="app-main settings-main">
      <section className="page-intro">
        <div>
          <p className="eyebrow">SOLICITAÇÕES ONLINE</p>
          <h1>Agendamentos</h1>
          <p className="muted">Acompanhe e confirme os pedidos feitos pelo link público.</p>
        </div>
        <div className="booking-actions">
          <button className="button button-secondary" type="button" onClick={() => void copyPublicLink()}>
            <Copy size={16} /> Copiar link público
          </button>
          <button className="button button-secondary" type="button" onClick={() => void refresh()}>
            <RefreshCw size={16} /> Atualizar
          </button>
        </div>
      </section>

      {message && <p className="form-success" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {pendingWhatsAppMessages.length > 0 && (
        <section className="booking-whatsapp-queue" aria-labelledby="booking-whatsapp-queue-title">
          <div className="booking-whatsapp-queue-heading">
            <div className="booking-whatsapp-queue-title">
              <span className="booking-whatsapp-brand-icon" aria-hidden="true">
                <WhatsAppIcon size={17} />
              </span>
              <h2 id="booking-whatsapp-queue-title">Mensagens para enviar</h2>
              <span className="booking-whatsapp-queue-count">{pendingWhatsAppMessages.length}</span>
            </div>
          </div>
          <div className="booking-whatsapp-queue-list">
            {pendingWhatsAppMessages.map(({ entry, action }) => (
              <div className="booking-whatsapp-queue-item" key={`${entry.id}:${action}`}>
                <div className="booking-whatsapp-queue-copy">
                  <strong>{entry.guestName}</strong>
                  <div className="booking-whatsapp-queue-meta">
                    <span className={`booking-whatsapp-queue-status ${action === "confirm" || action === "paid" ? "is-confirmed" : "is-refused"}`}>
                      {action === "confirm"
                        ? "Reserva confirmada"
                        : action === "paid"
                          ? "Pagamento quitado"
                          : action === "cancel"
                            ? "Reserva cancelada"
                            : "Solicitação recusada"}
                    </span>
                    <time dateTime={new Date(entry.startsAt).toISOString()}>
                      {formatLocalDateTime(entry.startsAt, "dd/MM/yyyy")}
                    </time>
                  </div>
                </div>
                <div className="booking-whatsapp-queue-actions">
                  <button
                    className="button button-primary booking-whatsapp-queue-open"
                    type="button"
                    onClick={() => setActiveWhatsAppNotice({ entry, action })}
                  >
                    <WhatsAppIcon size={16} /> Abrir WhatsApp
                  </button>
                  <button
                    className="booking-whatsapp-queue-remove"
                    type="button"
                    aria-label={`Remover mensagem de ${entry.guestName}`}
                    title="Remover mensagem"
                    onClick={() => removeWhatsAppNotice(entry.id, action)}
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {entries.length === 0 ? (
        <section className="empty-bookings">
          <CalendarCheck2 size={28} />
          <h2>Não há solicitações pendentes</h2>
          <p>Novos agendamentos aparecerão aqui automaticamente.</p>
        </section>
      ) : (
        <div className="bookings-list">
          {entries.map((entry, index) => (
            <ViewTransition
              key={entry.id}
              name={`booking-${entry.id}`}
              enter={`dashboard-item-enter-${Math.min(index, 4)}`}
              exit="dashboard-item-exit"
              update="dashboard-item-move"
              default="none"
            >
            <article className="booking-card">
              <div className="booking-card-heading">
                <div>
                  <p className="eyebrow">{entry.mode?.name ?? "Reserva"}</p>
                  <h2>{entry.guestName}</h2>
                </div>
                <span className="badge badge-pending">Pendente</span>
              </div>
              <dl className="booking-card-details">
                <div>
                  <dt>Período da reserva</dt>
                  <dd>{formatLocalDateTime(entry.startsAt, "dd/MM/yyyy 'às' HH:mm")} – {formatLocalDateTime(entry.endsAt, "dd/MM/yyyy 'às' HH:mm")}</dd>
                </div>
                <div>
                  <dt>{entry.mode?.code === "OVERNIGHT"
                    ? `Noites incluídas (${getReservationDateKeys(entry.startsAt, entry.endsAt, entry.mode?.code).length})`
                    : "Dias incluídos"}
                  </dt>
                  <dd>{getReservationDateKeys(entry.startsAt, entry.endsAt, entry.mode?.code).map(formatLocalDateKey).join(", ")}</dd>
                </div>
                <div>
                  <dt>Contato</dt>
                  <dd>{entry.guestContact || "Não informado"}</dd>
                </div>
                <div>
                  <dt>CPF</dt>
                  <dd>{entry.guestCpf || "Não informado"}</dd>
                </div>
                <div>
                  <dt>Endereço</dt>
                  <dd>{entry.guestAddress || "Não informado"}</dd>
                </div>
                <div>
                  <dt>Valor</dt>
                  <dd>
                    {entry.totalAmount !== null
                      ? money.format(entry.totalAmount)
                      : entry.quotedAmount !== null
                        ? money.format(entry.quotedAmount)
                        : "A definir pelo proprietário"}
                  </dd>
                </div>
                <div>
                  <dt>A receber (50%)</dt>
                  <dd>
                    {entry.totalAmount !== null
                      ? money.format(entry.totalAmount / 2)
                      : entry.quotedAmount !== null
                        ? money.format(entry.quotedAmount / 2)
                        : "A definir pelo proprietário"}
                  </dd>
                </div>
              </dl>
              {entry.notes && <p className="booking-notes"><strong>Observações:</strong> {entry.notes}</p>}
              <div className="booking-actions">
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={loadingId !== null || !whatsAppQueueReady}
                  onClick={() => { setError(""); setSelectedEntry(entry); }}
                >
                  <Eye size={16} /> Ver detalhes
                </button>
                <button
                  className="button button-primary"
                  type="button"
                  disabled={loadingId !== null || !whatsAppQueueReady}
                  onClick={() => void updateStatus(entry, "CONFIRMED", "confirm")}
                >
                  <Check size={16} /> Confirmar
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={loadingId !== null || !whatsAppQueueReady}
                  onClick={() => void updateStatus(entry, "CANCELLED", "refuse")}
                >
                  <CircleX size={16} /> Recusar
                </button>
              </div>
            </article>
            </ViewTransition>
          ))}
        </div>
      )}
      {selectedEntry && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && loadingId === null) setSelectedEntry(null);
        }}>
          <ReservationDetailsDialog
            entry={selectedEntry}
            error={error}
            onClose={() => { if (loadingId === null) setSelectedEntry(null); }}
          >
            <div className="modal-actions detail-actions">
              <button
                className="button button-primary"
                type="button"
                disabled={loadingId !== null || !whatsAppQueueReady}
                onClick={() => void updateStatus(selectedEntry, "CONFIRMED", "confirm")}
              >
                <Check size={16} /> Confirmar reserva
              </button>
              <button
                className="button button-secondary"
                type="button"
                disabled={loadingId !== null}
                onClick={() => void updateStatus(selectedEntry, "CANCELLED", "refuse")}
              >
                <CircleX size={16} /> Cancelar solicitação
              </button>
            </div>
          </ReservationDetailsDialog>
        </div>
      )}
      {activeWhatsAppNotice && (
        <BookingWhatsAppDialog
          entry={activeWhatsAppNotice.entry}
          action={activeWhatsAppNotice.action}
          onClose={() => setActiveWhatsAppNotice(null)}
          onSend={() => {
            removeWhatsAppNotice(activeWhatsAppNotice.entry.id, activeWhatsAppNotice.action);
          }}
        />
      )}
    </main>
  );
}
