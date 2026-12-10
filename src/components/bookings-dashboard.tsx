"use client";

import { startTransition, useState, ViewTransition } from "react";
import { CalendarCheck2, Check, CircleX, Copy, Eye, RefreshCw } from "lucide-react";
import { BookingWhatsAppDialog } from "@/components/booking-whatsapp-dialog";
import { ReservationDetailsDialog } from "@/components/calendar/reservation-details-dialog";
import { notifyPendingBookingsChanged } from "@/components/pending-booking-badge";
import type { BookingWhatsAppAction } from "@/lib/booking-status-message";
import {
  formatLocalDateKey,
  formatLocalDateTime,
  getReservationDateKeys,
} from "@/lib/time";
import type { CalendarEntryDto } from "@/types/calendar";

type Props = {
  initialEntries: CalendarEntryDto[];
};

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function BookingsDashboard({ initialEntries }: Props) {
  const [entries, setEntries] = useState(initialEntries);
  const [selectedEntry, setSelectedEntry] = useState<CalendarEntryDto | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [whatsAppNotice, setWhatsAppNotice] = useState<{
    entry: CalendarEntryDto;
    action: BookingWhatsAppAction;
  } | null>(null);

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
      setWhatsAppNotice({ entry: result.entry, action });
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
                  <dd>{entry.totalAmount === null ? "A definir pelo proprietário" : money.format(entry.totalAmount)}</dd>
                </div>
              </dl>
              {entry.notes && <p className="booking-notes"><strong>Observações:</strong> {entry.notes}</p>}
              <div className="booking-actions">
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() => { setError(""); setSelectedEntry(entry); }}
                >
                  <Eye size={16} /> Ver detalhes
                </button>
                <button
                  className="button button-primary"
                  type="button"
                  disabled={loadingId !== null}
                  onClick={() => void updateStatus(entry, "CONFIRMED", "confirm")}
                >
                  <Check size={16} /> Confirmar
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={loadingId !== null}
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
                disabled={loadingId !== null}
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
      {whatsAppNotice && (
        <BookingWhatsAppDialog
          entry={whatsAppNotice.entry}
          action={whatsAppNotice.action}
          onClose={() => setWhatsAppNotice(null)}
        />
      )}
    </main>
  );
}
