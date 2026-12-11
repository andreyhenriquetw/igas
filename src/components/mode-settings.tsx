"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  BadgeDollarSign,
  CheckCircle2,
  Clock3,
  X,
} from "lucide-react";
import type { ReservationPricing } from "@/lib/reservation-pricing";
import type { ReservationModeDto } from "@/types/calendar";

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const WEEKDAYS = [
  { value: 0, label: "Domingo" },
  { value: 1, label: "Segunda" },
  { value: 2, label: "Terça" },
  { value: 3, label: "Quarta" },
  { value: 4, label: "Quinta" },
  { value: 5, label: "Sexta" },
  { value: 6, label: "Sábado" },
];

type PricingDraft = {
  months: Array<{
    month: number;
    dayUsePrice: string;
    overnightNightPrice: string;
  }>;
  weekend: {
    months: number[];
    daysOfWeek: number[];
    dayUsePrice: string;
    overnightNightPrice: string;
  };
};

function createPricingDraft(pricing: ReservationPricing): PricingDraft {
  return {
    months: pricing.months.map((month) => ({
      month: month.month,
      dayUsePrice: month.dayUsePrice.toFixed(2),
      overnightNightPrice: month.overnightNightPrice.toFixed(2),
    })),
    weekend: {
      months: pricing.weekend.months,
      daysOfWeek: pricing.weekend.daysOfWeek,
      dayUsePrice: pricing.weekend.dayUsePrice?.toFixed(2) ?? "",
      overnightNightPrice: pricing.weekend.overnightNightPrice?.toFixed(2) ?? "",
    },
  };
}

function parsePrice(value: string, optional: false): number;
function parsePrice(value: string, optional: true): number | null;
function parsePrice(value: string, optional: boolean): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!normalized && optional) return null;
  const amount = Number(normalized);
  if (
    !Number.isFinite(amount)
    || amount <= 0
    || amount > 9999999.99
    || Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-7
  ) {
    throw new Error("Informe preços positivos com até duas casas decimais.");
  }
  return Math.round(amount * 100) / 100;
}

function toPricingPayload(draft: PricingDraft): ReservationPricing {
  return {
    months: draft.months.map((month) => ({
      month: month.month,
      dayUsePrice: parsePrice(month.dayUsePrice, false),
      overnightNightPrice: parsePrice(month.overnightNightPrice, false),
    })),
    weekend: {
      months: draft.weekend.months,
      daysOfWeek: draft.weekend.daysOfWeek,
      dayUsePrice: parsePrice(draft.weekend.dayUsePrice, true),
      overnightNightPrice: parsePrice(draft.weekend.overnightNightPrice, true),
    },
  };
}

export function ModeSettings({
  initialModes,
  initialPricing,
}: {
  initialModes: ReservationModeDto[];
  initialPricing: ReservationPricing;
}) {
  const [modes, setModes] = useState(initialModes);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [pricing, setPricing] = useState(initialPricing);

  function updateMode(id: string, key: "name" | "defaultStart" | "durationMinutes" | "active", value: string | boolean) {
    setModes((current) => current.map((mode) => mode.id === id ? { ...mode, [key]: value } : mode));
    setSaved(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    setLoading(true);
    try {
      const response = await fetch("/api/modes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modes }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Não foi possível salvar as modalidades.");
      setModes(result.modes);
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar as modalidades.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="settings-form">
      <section className="pricing-settings-launch">
        <div>
          <strong>Preços do site público</strong>
          <p>Defina a tarifa de cada mês e personalize os valores dos dias selecionados como fim de semana.</p>
        </div>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => setPricingOpen(true)}
        >
          <BadgeDollarSign size={17} />
          Gerenciar preços
        </button>
      </section>
      <form className="mode-settings-form" onSubmit={submit}>
        <div className="settings-intro">
          <Clock3 size={20} />
          <p>Esses horários são sugestões para novas reservas. Você pode ajustar a entrada e saída individualmente em cada reserva.</p>
        </div>
        <div className="mode-cards">
          {modes.map((mode) => (
            <section className={`mode-card ${mode.active ? "" : "mode-inactive"}`} key={mode.id}>
              <label className="field">
                <span>Nome da modalidade</span>
                <input value={mode.name} onChange={(event) => updateMode(mode.id, "name", event.target.value)} maxLength={80} required />
              </label>
              <div className="field-row">
                <label className="field">
                  <span>Horário de entrada</span>
                  <input type="time" value={mode.defaultStart} onChange={(event) => updateMode(mode.id, "defaultStart", event.target.value)} required />
                </label>
                <label className="field">
                  <span>Duração padrão</span>
                  <div className="duration-input">
                    <input type="number" min={0.25} max={168} step={0.25} value={Number((mode.durationMinutes / 60).toFixed(2))} onChange={(event) => updateMode(mode.id, "durationMinutes", String(Math.round(Number(event.target.value || 0) * 60)))} required />
                    <span>horas</span>
                  </div>
                </label>
              </div>
              <label className="toggle-field">
                <input type="checkbox" checked={mode.active} onChange={(event) => updateMode(mode.id, "active", event.target.checked)} />
                <span>Disponível para novas reservas</span>
              </label>
            </section>
          ))}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {saved && <p className="success-message"><CheckCircle2 size={16} /> Modalidades atualizadas.</p>}
        <button className="button button-primary" type="submit" disabled={loading}>
          {loading ? "Salvando…" : "Salvar modalidades"}
        </button>
      </form>
      {pricingOpen && (
        <PricingSettingsModal
          initialPricing={pricing}
          onSaved={setPricing}
          onClose={() => setPricingOpen(false)}
        />
      )}
    </div>
  );
}

function PricingSettingsModal({
  initialPricing,
  onSaved,
  onClose,
}: {
  initialPricing: ReservationPricing;
  onSaved: (pricing: ReservationPricing) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => createPricingDraft(initialPricing));
  const [hasChanges, setHasChanges] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const revision = useRef(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const canClose = saveStatus !== "saving";
  const parsedPricing = useMemo(() => {
    try {
      return { payload: toPricingPayload(draft), error: "" };
    } catch (error) {
      return {
        payload: null,
        error: error instanceof Error ? error.message : "Confira os preços informados.",
      };
    }
  }, [draft]);

  useEffect(() => {
    if (!hasChanges || !parsedPricing.payload) return;

    const currentRevision = revision.current;
    const timeout = window.setTimeout(() => {
      setSaveStatus("saving");
      setSaveError("");
      saveQueue.current = saveQueue.current
        .catch(() => undefined)
        .then(async () => {
          const response = await fetch("/api/pricing", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsedPricing.payload),
          });
          const result = (await response.json()) as { error?: string };
          if (!response.ok) {
            throw new Error(result.error ?? "Não foi possível salvar os preços.");
          }
          if (revision.current === currentRevision) {
            onSaved(parsedPricing.payload);
            setHasChanges(false);
            setSaveStatus("saved");
          }
        })
        .catch((error: unknown) => {
          if (revision.current === currentRevision) {
            setSaveStatus("error");
            setSaveError(
              error instanceof Error ? error.message : "Não foi possível salvar os preços.",
            );
          }
        });
    }, 700);

    return () => window.clearTimeout(timeout);
  }, [hasChanges, onSaved, parsedPricing, retryKey]);

  function updateDraft(change: (current: PricingDraft) => PricingDraft) {
    revision.current += 1;
    setDraft(change);
    setHasChanges(true);
    setSaveStatus("idle");
    setSaveError("");
  }

  function requestClose() {
    if (!canClose) return;
    if (
      hasChanges
      && !window.confirm("Há alterações sem salvar. Deseja descartá-las e fechar?")
    ) {
      return;
    }
    onClose();
  }

  return (
    <div
      className="modal-backdrop pricing-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section
        className="modal-card pricing-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pricing-modal-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") requestClose();
        }}
      >
        <header className="pricing-modal-header">
          <div>
            <span className="pricing-modal-icon"><BadgeDollarSign size={20} /></span>
            <div>
              <h2 id="pricing-modal-title">Preços por período</h2>
              <p>Os preços salvos são atualizados automaticamente no site público.</p>
            </div>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={requestClose}
            disabled={!canClose}
            aria-label="Fechar configuração de preços"
          >
            <X size={18} />
          </button>
        </header>

        <div className="pricing-modal-content">
          <div className="pricing-month-heading" aria-hidden="true">
            <span>Mês</span>
            <span>Day Use</span>
            <span>Pernoite · 1ª noite</span>
          </div>
          <div className="pricing-month-list">
            {draft.months.map((month) => (
              <div className="pricing-month-row" key={month.month}>
                <strong>{MONTHS[month.month - 1]}</strong>
                <label className="pricing-input">
                  <span className="visually-hidden">{`Day Use em ${MONTHS[month.month - 1]}`}</span>
                  <span aria-hidden="true">R$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={month.dayUsePrice}
                    onChange={(event) =>
                      updateDraft((current) => ({
                        ...current,
                        months: current.months.map((item) =>
                          item.month === month.month
                            ? { ...item, dayUsePrice: event.target.value }
                            : item,
                        ),
                      }))
                    }
                  />
                </label>
                <label className="pricing-input">
                  <span className="visually-hidden">{`Primeira noite de pernoite em ${MONTHS[month.month - 1]}`}</span>
                  <span aria-hidden="true">R$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={month.overnightNightPrice}
                    onChange={(event) =>
                      updateDraft((current) => ({
                        ...current,
                        months: current.months.map((item) =>
                          item.month === month.month
                            ? { ...item, overnightNightPrice: event.target.value }
                            : item,
                        ),
                      }))
                    }
                  />
                </label>
              </div>
            ))}
          </div>

          <section className="pricing-weekend-section" aria-labelledby="pricing-weekend-title">
            <div>
              <h3 id="pricing-weekend-title">Fim de semana</h3>
              <p>Escolha os meses e dias que terão tarifa especial. No pernoite, o valor definido é para a primeira noite; cada noite adicional usa a tarifa Day Use do respectivo dia.</p>
            </div>
            <div className="pricing-weekend-months">
              <div className="pricing-month-selector-heading">
                <strong>Meses com tarifa especial</strong>
                <div className="pricing-month-selector-actions">
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((current) => ({
                        ...current,
                        weekend: {
                          ...current.weekend,
                          months: MONTHS.map((_, index) => index + 1),
                        },
                      }))
                    }
                  >
                    Todos
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((current) => ({
                        ...current,
                        weekend: { ...current.weekend, months: [] },
                      }))
                    }
                  >
                    Nenhum
                  </button>
                </div>
              </div>
              <div className="pricing-month-chip-grid">
                {MONTHS.map((month, index) => {
                  const monthNumber = index + 1;
                  const selected = draft.weekend.months.includes(monthNumber);
                  return (
                    <label
                      className={`pricing-weekday ${selected ? "pricing-weekday-selected" : ""}`}
                      key={monthNumber}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(event) =>
                          updateDraft((current) => ({
                            ...current,
                            weekend: {
                              ...current.weekend,
                              months: event.target.checked
                                ? [...current.weekend.months, monthNumber].sort((a, b) => a - b)
                                : current.weekend.months.filter((value) => value !== monthNumber),
                            },
                          }))
                        }
                      />
                      <span>{month}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="pricing-weekend-days">
              <strong>Dias da semana com tarifa especial</strong>
              <div className="pricing-weekday-list">
                {WEEKDAYS.map((day) => {
                  const selected = draft.weekend.daysOfWeek.includes(day.value);
                  return (
                    <label
                      className={`pricing-weekday ${selected ? "pricing-weekday-selected" : ""}`}
                      key={day.value}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(event) =>
                          updateDraft((current) => ({
                            ...current,
                            weekend: {
                              ...current.weekend,
                              daysOfWeek: event.target.checked
                                ? [...current.weekend.daysOfWeek, day.value].sort((a, b) => a - b)
                                : current.weekend.daysOfWeek.filter((value) => value !== day.value),
                            },
                          }))
                        }
                      />
                      <span>{day.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="pricing-weekend-prices">
              <label className="field">
                <span>Day Use · preço especial</span>
                <span className="pricing-input">
                  <span aria-hidden="true">R$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Usar preço do mês"
                    value={draft.weekend.dayUsePrice}
                    onChange={(event) =>
                      updateDraft((current) => ({
                        ...current,
                        weekend: { ...current.weekend, dayUsePrice: event.target.value },
                      }))
                    }
                  />
                </span>
              </label>
              <label className="field">
                <span>Pernoite · preço especial na 1ª noite</span>
                <span className="pricing-input">
                  <span aria-hidden="true">R$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Usar preço do mês"
                    value={draft.weekend.overnightNightPrice}
                    onChange={(event) =>
                      updateDraft((current) => ({
                        ...current,
                        weekend: { ...current.weekend, overnightNightPrice: event.target.value },
                      }))
                    }
                  />
                </span>
              </label>
            </div>
          </section>

          <div className={`pricing-save-status pricing-save-${parsedPricing.error || saveStatus === "error" ? "error" : saveStatus}`} role="status" aria-live="polite">
            {parsedPricing.error ? (
              <>{parsedPricing.error}</>
            ) : saveStatus === "saving" ? (
              <>Salvando alterações…</>
            ) : saveStatus === "saved" ? (
              <><CheckCircle2 size={16} /> Alterações salvas e publicadas.</>
            ) : saveStatus === "error" ? (
              <>{saveError}<button type="button" onClick={() => setRetryKey((current) => current + 1)}>Tentar novamente</button></>
            ) : (
              <>As alterações são salvas automaticamente.</>
            )}
          </div>
        </div>
        <footer className="pricing-modal-footer">
          <button className="button button-secondary" type="button" onClick={requestClose} disabled={!canClose}>
            Fechar
          </button>
        </footer>
      </section>
    </div>
  );
}
