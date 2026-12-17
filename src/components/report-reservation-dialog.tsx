"use client";

import {
  CheckCircle2,
  Pencil,
  Save,
  X,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { BookingWhatsAppDialog } from "@/components/booking-whatsapp-dialog";
import { ReservationDetailsDialog } from "@/components/calendar/reservation-details-dialog";
import type { BookingWhatsAppAction } from "@/lib/booking-status-message";
import {
  buildContractText,
  personalizeContractText,
} from "@/lib/contract";
import { LandlordContractDownloads } from "@/components/landlord-contract-downloads";
import {
  formatLocalDateKey,
  formatLocalDateTime,
  getReservationDateKeys,
} from "@/lib/time";
import type { CalendarEntryDto } from "@/types/calendar";

type Props = {
  entryId: string;
  onClose: () => void;
  onSaved: (entry: CalendarEntryDto) => void;
};

export function ReportReservationDialog({ entryId, onClose, onSaved }: Props) {
  const [entry, setEntry] = useState<CalendarEntryDto | null>(null);
  const [paidAmount, setPaidAmount] = useState("");
  const [contractDraft, setContractDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [contractBusy, setContractBusy] = useState(false);
  const [editingPayment, setEditingPayment] = useState(false);
  const [editingContract, setEditingContract] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [whatsAppNotice, setWhatsAppNotice] = useState<BookingWhatsAppAction | null>(null);

  useEffect(() => {
    let isCurrent = true;
    void fetch(`/api/entries/${encodeURIComponent(entryId)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const result = await response.json() as { entry?: CalendarEntryDto; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Não foi possível carregar a reserva.");
        if (!result.entry) throw new Error("Os detalhes da reserva estão incompletos.");
        if (!isCurrent) return;
        setEntry(result.entry);
        setPaidAmount((result.entry.paidAmount ?? 0).toFixed(2));
      })
      .catch((loadError: unknown) => {
        if (!isCurrent) return;
        setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar a reserva.");
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [entryId]);

  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(""), 2400);
    return () => window.clearTimeout(timeout);
  }, [message]);

  function applyUpdatedEntry(updatedEntry: CalendarEntryDto) {
    setEntry(updatedEntry);
    setPaidAmount((updatedEntry.paidAmount ?? 0).toFixed(2));
    onSaved(updatedEntry);
  }

  async function savePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!entry) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/entries/${encodeURIComponent(entry.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paidAmount: Number(paidAmount) }),
      });
      const result = await response.json() as { entry?: CalendarEntryDto; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível salvar o pagamento.");
      if (!result.entry) throw new Error("A resposta do pagamento está incompleta.");
      applyUpdatedEntry(result.entry);
      setMessage("Pagamento salvo.");
      setEditingPayment(false);
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar o pagamento.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(
    status: "CANCELLED" | "CONFIRMED",
    action: BookingWhatsAppAction | null,
  ) {
    if (!entry) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/entries/${encodeURIComponent(entry.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json() as { entry?: CalendarEntryDto; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível atualizar a reserva.");
      if (!result.entry) throw new Error("A resposta da reserva está incompleta.");
      applyUpdatedEntry(result.entry);
      setMessage(status === "CANCELLED" ? "Reserva cancelada." : "Reserva confirmada.");
      if (action) setWhatsAppNotice(action);
    } catch (updateError: unknown) {
      setError(updateError instanceof Error ? updateError.message : "Não foi possível atualizar a reserva.");
    } finally {
      setSaving(false);
    }
  }

  async function openContractEditor() {
    if (!entry) return;
    setContractBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/entries/${encodeURIComponent(entry.id)}/contract`, { cache: "no-store" });
      const result = await response.json() as { contractText?: string | null; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível carregar o contrato.");
      setContractDraft(personalizeContractText(result.contractText ?? buildContractText(entry), entry));
      setEditingContract(true);
    } catch (loadError: unknown) {
      setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar o contrato.");
    } finally {
      setContractBusy(false);
    }
  }

  async function persistContract(contractText: string) {
    if (!entry) throw new Error("A reserva não está carregada.");
    const response = await fetch(`/api/entries/${encodeURIComponent(entry.id)}/contract`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contractText }),
    });
    const result = await response.json() as { entry?: CalendarEntryDto; error?: string };
    if (!response.ok) throw new Error(result.error ?? "Não foi possível salvar o contrato.");
    if (!result.entry) throw new Error("A resposta do contrato está incompleta.");
    return result.entry;
  }

  async function saveContract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setContractBusy(true);
    setError("");
    setMessage("");
    try {
      const updatedEntry = await persistContract(contractDraft);
      applyUpdatedEntry(updatedEntry);
      setEditingContract(false);
      setMessage("Contrato salvo.");
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar o contrato.");
    } finally {
      setContractBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="modal-backdrop report-reservation-backdrop">
        <section className="modal-card report-reservation-modal" role="dialog" aria-modal="true" aria-busy="true">
          <div className="modal-heading">
            <h2>Detalhes da reserva</h2>
            <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar detalhes">
              <X size={20} />
            </button>
          </div>
          <p className="muted" role="status">Carregando informações da reserva…</p>
        </section>
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="modal-backdrop report-reservation-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}>
        <section className="modal-card report-reservation-modal" role="dialog" aria-modal="true" aria-labelledby="report-reservation-error-title">
          <div className="modal-heading">
            <h2 id="report-reservation-error-title">Detalhes da reserva</h2>
            <button className="icon-button" type="button" onClick={onClose} aria-label="Fechar detalhes">
              <X size={20} />
            </button>
          </div>
          <p className="form-error" role="alert">{error || "Não foi possível carregar a reserva."}</p>
        </section>
      </div>
    );
  }

  const total = entry.totalAmount ?? 0;
  const canEdit = entry.kind === "BOOKING" && entry.status !== "CANCELLED";
  if (editingContract) {
    return (
      <div className="modal-backdrop report-reservation-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) setEditingContract(false);
      }}>
        <section className="modal-card contract-modal" role="dialog" aria-modal="true" aria-labelledby="report-contract-title">
          <div className="modal-heading">
            <div>
              <p className="eyebrow">CONTRATO DA RESERVA</p>
              <h2 id="report-contract-title">Editar contrato</h2>
            </div>
            <button className="icon-button" type="button" onClick={() => setEditingContract(false)} aria-label="Voltar aos detalhes">
              <X size={20} />
            </button>
          </div>
          <p className="muted contract-help">
            Revise as condições do estabelecimento. Os dados da reserva são atualizados automaticamente no contrato.
          </p>
          <form className="form-stack modal-form" onSubmit={saveContract}>
            <label className="field">
              <span>Texto do contrato</span>
              <textarea
                className="contract-textarea"
                autoFocus
                value={contractDraft}
                onChange={(event) => setContractDraft(event.target.value)}
                maxLength={20000}
                required
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button className="button button-secondary" type="button" disabled={contractBusy} onClick={() => setEditingContract(false)}>
                Voltar
              </button>
              <button className="button button-primary" type="submit" disabled={contractBusy}>
                <Save size={16} /> {contractBusy ? "Salvando…" : "Salvar contrato"}
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  if (editingPayment) {
    return (
      <div className="modal-backdrop report-reservation-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) setEditingPayment(false);
      }}>
        <section className="modal-card reservation-form-modal report-reservation-modal" role="dialog" aria-modal="true" aria-labelledby="report-payment-title">
          <div className="modal-heading">
            <div>
              <p className="eyebrow">EDITAR AGENDA</p>
              <h2 id="report-payment-title">Editar reserva</h2>
            </div>
            <button className="icon-button" type="button" onClick={() => setEditingPayment(false)} aria-label="Voltar aos detalhes">
              <X size={20} />
            </button>
          </div>
          <p className="muted">
            {entry.guestName} · {formatLocalDateTime(entry.startsAt, "dd/MM/yyyy 'às' HH:mm")} – {formatLocalDateTime(entry.endsAt, "dd/MM/yyyy 'às' HH:mm")}
            {getReservationDateKeys(entry.startsAt, entry.endsAt, entry.mode?.code).length > 1 && (
              <> · {entry.mode?.code === "OVERNIGHT" ? `Noites (${getReservationDateKeys(entry.startsAt, entry.endsAt, entry.mode.code).length})` : "Dias"}: {getReservationDateKeys(entry.startsAt, entry.endsAt, entry.mode?.code).map(formatLocalDateKey).join(", ")}</>
            )}
          </p>
          <form className="form-stack modal-form" onSubmit={savePayment}>
            <label className="field">
              <span>Valor total <small>(R$)</small></span>
              <input value={total.toFixed(2)} readOnly />
            </label>
            <label className="field">
              <span>Valor já pago <small>(R$)</small></span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                max={total}
                step="0.01"
                value={paidAmount}
                onChange={(event) => setPaidAmount(event.target.value)}
                required
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button className="button button-secondary" type="button" onClick={() => setEditingPayment(false)}>Voltar</button>
              <button className="button button-primary" type="submit" disabled={saving}>
                <Save size={16} /> {saving ? "Salvando…" : "Salvar pagamento"}
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  if (whatsAppNotice) {
    return (
      <BookingWhatsAppDialog
        entry={entry}
        action={whatsAppNotice}
        onClose={() => setWhatsAppNotice(null)}
      />
    );
  }

  return (
    <div className="modal-backdrop report-reservation-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <ReservationDetailsDialog entry={entry} error={error} onClose={onClose}>
        <div className="modal-actions detail-actions report-reservation-actions">
          {canEdit && (
            <button className="button button-secondary" type="button" disabled={saving} onClick={() => setEditingPayment(true)}>
              <Pencil size={16} /> Editar reserva
            </button>
          )}
          {entry.kind === "BOOKING" && (
            <>
              <button className="button button-secondary" type="button" disabled={contractBusy || saving} onClick={() => void openContractEditor()}>
                <Pencil size={16} /> Editar contrato
              </button>
              <LandlordContractDownloads
                entry={entry}
                disabled={contractBusy || saving}
                onEntryUpdated={applyUpdatedEntry}
              />
            </>
          )}
          {entry.status !== "CANCELLED" && (
            <button
              className="button button-danger"
              type="button"
              disabled={saving}
              onClick={() => {
                void updateStatus(
                  "CANCELLED",
                  entry.kind === "BLOCK"
                    ? null
                    : entry.status === "PENDING"
                      ? "refuse"
                      : "cancel",
                );
              }}
            >
              {entry.kind === "BLOCK" ? "Liberar horário" : "Cancelar reserva"}
            </button>
          )}
          {entry.kind === "BOOKING" && entry.status === "PENDING" && (
            <button className="button button-primary" type="button" disabled={saving} onClick={() => void updateStatus("CONFIRMED", "confirm")}>
              <CheckCircle2 size={16} /> Confirmar reserva
            </button>
          )}
          {message && <p className="report-payment-success" role="status">{message}</p>}
        </div>
      </ReservationDetailsDialog>
    </div>
  );
}
