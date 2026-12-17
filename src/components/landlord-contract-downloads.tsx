"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import {
  buildContractText,
  contractLandlords,
  downloadContractPdf,
  personalizeContractText,
  type ContractLandlord,
} from "@/lib/contract";
import type { CalendarEntryDto } from "@/types/calendar";

type Props = {
  entry: CalendarEntryDto;
  disabled?: boolean;
  downloadDisabled?: boolean;
  onEntryUpdated: (entry: CalendarEntryDto) => void;
};

function signedAt(entry: CalendarEntryDto, landlord: ContractLandlord) {
  return landlord.id === "holdernes"
    ? entry.holdernesContractSignedAt
    : entry.josielContractSignedAt;
}

function signaturePatch(landlord: ContractLandlord, signed: boolean) {
  return landlord.id === "holdernes"
    ? { holdernesContractSigned: signed }
    : { josielContractSigned: signed };
}

export function LandlordContractDownloads({
  entry,
  disabled = false,
  downloadDisabled = false,
  onEntryUpdated,
}: Props) {
  const [downloading, setDownloading] = useState<ContractLandlord["id"] | null>(null);
  const [savingSignature, setSavingSignature] = useState<ContractLandlord["id"] | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function download(landlord: ContractLandlord) {
    setDownloading(landlord.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/entries/${encodeURIComponent(entry.id)}/contract`, { cache: "no-store" });
      const result = await response.json() as { contractText?: string | null; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível carregar o contrato.");
      const contractText = personalizeContractText(
        result.contractText ?? buildContractText(entry, landlord),
        entry,
        landlord,
      );
      let updatedEntry: CalendarEntryDto | null = null;
      if (!result.contractText) {
        const saveResponse = await fetch(`/api/entries/${encodeURIComponent(entry.id)}/contract`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contractText }),
        });
        const savedResult = await saveResponse.json() as { entry?: CalendarEntryDto; error?: string };
        if (!saveResponse.ok) throw new Error(savedResult.error ?? "Não foi possível salvar o contrato.");
        if (!savedResult.entry) throw new Error("A resposta do contrato está incompleta.");
        updatedEntry = savedResult.entry;
        onEntryUpdated(updatedEntry);
      }

      await downloadContractPdf(contractText, entry.guestName ?? "reserva", landlord);
      setMessage(`Contrato de ${landlord.name} baixado em PDF.`);
    } catch (downloadError: unknown) {
      setError(downloadError instanceof Error ? downloadError.message : "Não foi possível baixar o contrato.");
    } finally {
      setDownloading(null);
    }
  }

  async function updateSignedStatus(landlord: ContractLandlord, signed: boolean) {
    setSavingSignature(landlord.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/entries/${encodeURIComponent(entry.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signaturePatch(landlord, signed)),
      });
      const result = await response.json() as { entry?: CalendarEntryDto; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível salvar o status da assinatura.");
      if (!result.entry) throw new Error("A resposta da assinatura está incompleta.");
      onEntryUpdated(result.entry);
      setMessage(signed ? `Assinatura de ${landlord.name} registrada.` : `Assinatura de ${landlord.name} desmarcada.`);
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar o status da assinatura.");
    } finally {
      setSavingSignature(null);
    }
  }

  const controlsDisabled = disabled || entry.status === "CANCELLED";

  return (
    <div className="landlord-contract-downloads">
      {contractLandlords.map((landlord, index) => {
        const isSigned = Boolean(signedAt(entry, landlord));
        const isDownloading = downloading === landlord.id;
        const isSaving = savingSignature === landlord.id;

        return (
          <div className="landlord-contract-row" key={landlord.id}>
            <button
              className={`button ${index === 0 ? "button-primary" : "button-secondary"}`}
              type="button"
              disabled={controlsDisabled || downloadDisabled || downloading !== null || savingSignature !== null}
              onClick={() => void download(landlord)}
            >
              <Download size={16} />
              {isDownloading ? "Preparando…" : `Baixar contrato — ${landlord.name}`}
            </button>
            <label className="landlord-contract-signed">
              <input
                type="checkbox"
                aria-label={`Contrato assinado por ${landlord.name}`}
                checked={isSigned}
                disabled={controlsDisabled || downloading !== null || savingSignature !== null}
                onChange={(event) => void updateSignedStatus(landlord, event.currentTarget.checked)}
              />
              <span>{isSaving ? "Salvando…" : "Assinado"}</span>
            </label>
          </div>
        );
      })}
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="report-payment-success" role="status">{message}</p>}
    </div>
  );
}
