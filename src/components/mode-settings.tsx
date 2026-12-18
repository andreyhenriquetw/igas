"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  BadgeDollarSign,
  CheckCircle2,
  Clock3,
  FileText,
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

function getLocalDateKey() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type PricingDraft = {
  offerNamesByMonth: string[];
  offerColorsByMonth: string[];
  months: Array<{
    month: number;
    dayUsePrice: string;
    overnightNightPrice: string;
  }>;
  weekend: {
    months: number[];
    daysOfWeek: number[];
    targetingMode: "WEEKDAYS" | "SPECIFIC_DATES";
    targetYear: number | null;
    specialDates: string[];
    dayUsePrice: string;
    overnightNightPrice: string;
  };
};

function createPricingDraft(pricing: ReservationPricing): PricingDraft {
  return {
    offerNamesByMonth: pricing.offerNamesByMonth?.length === 12
      ? [...pricing.offerNamesByMonth]
      : Array(12).fill(""),
    offerColorsByMonth: pricing.offerColorsByMonth?.length === 12
      ? [...pricing.offerColorsByMonth]
      : Array(12).fill(pricing.specialOfferColor ?? "#f5c35f"),
    months: pricing.months.map((month) => ({
      month: month.month,
      dayUsePrice: month.dayUsePrice.toFixed(2),
      overnightNightPrice: month.overnightNightPrice.toFixed(2),
    })),
    weekend: {
      months: pricing.weekend.months,
      daysOfWeek: pricing.weekend.daysOfWeek,
      targetingMode: pricing.weekend.targetingMode,
      targetYear: pricing.weekend.targetYear,
      specialDates: pricing.weekend.specialDates,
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
    offerNamesByMonth: draft.offerNamesByMonth.map((name) => name.trim()),
    offerColorsByMonth: draft.offerColorsByMonth,
    months: draft.months.map((month) => ({
      month: month.month,
      dayUsePrice: parsePrice(month.dayUsePrice, false),
      overnightNightPrice: parsePrice(month.overnightNightPrice, false),
    })),
    weekend: {
      months: draft.weekend.months,
      daysOfWeek: draft.weekend.daysOfWeek,
      targetingMode: draft.weekend.targetingMode,
      targetYear: draft.weekend.specialDates.length > 0 ? draft.weekend.targetYear : null,
      specialDates: draft.weekend.specialDates,
      dayUsePrice: parsePrice(draft.weekend.dayUsePrice, true),
      overnightNightPrice: parsePrice(draft.weekend.overnightNightPrice, true),
    },
  };
}

export function ModeSettings({
  initialModes,
  initialPricing,
  initialContractTemplate,
}: {
  initialModes: ReservationModeDto[];
  initialPricing: ReservationPricing;
  initialContractTemplate: string;
}) {
  const [modes, setModes] = useState(initialModes);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [pricing, setPricing] = useState(initialPricing);
  const [contractTemplateOpen, setContractTemplateOpen] = useState(false);
  const [contractTemplate, setContractTemplate] = useState(initialContractTemplate);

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
      <section className="pricing-settings-launch">
        <div>
          <strong>Contrato padrão em PDF</strong>
          <p>Edite as cláusulas do modelo usado em novas reservas. Os dados do cliente e da locação são preenchidos automaticamente.</p>
        </div>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => setContractTemplateOpen(true)}
        >
          <FileText size={17} />
          Editar contrato padrão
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
          onSaved={(updatedPricing) => setPricing((current) => ({ ...current, ...updatedPricing }))}
          onClose={() => setPricingOpen(false)}
        />
      )}
      {contractTemplateOpen && (
        <ContractTemplateSettingsModal
          initialTemplate={contractTemplate}
          onSaved={setContractTemplate}
          onClose={() => setContractTemplateOpen(false)}
        />
      )}
    </div>
  );
}

function ContractTemplateSettingsModal({
  initialTemplate,
  onSaved,
  onClose,
}: {
  initialTemplate: string;
  onSaved: (template: string) => void;
  onClose: () => void;
}) {
  const [template, setTemplate] = useState(initialTemplate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/contracts/template", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractText: template }),
      });
      const result = await response.json() as { contractText?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Não foi possível salvar o contrato padrão.");
      if (!result.contractText) throw new Error("A resposta do modelo de contrato está incompleta.");
      setTemplate(result.contractText);
      onSaved(result.contractText);
      setSaved(true);
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar o contrato padrão.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop pricing-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section className="modal-card contract-template-modal" role="dialog" aria-modal="true" aria-labelledby="contract-template-title">
        <header className="pricing-modal-header">
          <div>
            <span className="pricing-modal-icon"><FileText size={20} /></span>
            <div>
              <h2 id="contract-template-title">Editar contrato padrão</h2>
              <p>As alterações serão usadas em novas reservas; contratos existentes não serão alterados.</p>
            </div>
          </div>
          <button className="icon-button" type="button" onClick={onClose} disabled={saving} aria-label="Fechar edição do contrato">
            <X size={18} />
          </button>
        </header>
        <form className="special-offer-form" onSubmit={(event) => void save(event)}>
          <label className="field">
            <span>Texto do contrato</span>
            <textarea
              className="contract-textarea"
              maxLength={20000}
              required
              value={template}
              onChange={(event) => {
                setTemplate(event.target.value);
                setSaved(false);
              }}
            />
          </label>
          <p className="contract-template-help">
            Mantenha os campos automáticos no texto: <code>[[LOCADOR_NOME]]</code>, <code>[[LOCADOR_CPF]]</code>, <code>[[CLIENTE_NOME]]</code>, <code>[[CLIENTE_CPF]]</code>, <code>[[MODALIDADE]]</code>, <code>[[DATA_CHECKIN]]</code>, <code>[[HORA_CHECKIN]]</code>, <code>[[DATA_CHECKOUT]]</code>, <code>[[HORA_CHECKOUT]]</code>, <code>[[CLAUSULA_PAGAMENTO]]</code> e <code>[[DATA_ASSINATURA]]</code>.
          </p>
          {error && <p className="form-error" role="alert">{error}</p>}
          {saved && <p className="success-message"><CheckCircle2 size={16} /> Modelo padrão salvo para novas reservas.</p>}
          <footer className="pricing-modal-footer">
            <button className="button button-secondary" type="button" onClick={onClose} disabled={saving}>Fechar</button>
            <button className="button button-primary" type="submit" disabled={saving}>
              {saving ? "Salvando…" : "Salvar modelo"}
            </button>
          </footer>
        </form>
      </section>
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
  const [specialDateDraft, setSpecialDateDraft] = useState(() =>
    initialPricing.weekend.specialDates[0] ?? getLocalDateKey(),
  );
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
  const offerMonths = draft.weekend.targetingMode === "SPECIFIC_DATES"
    ? [...new Set(draft.weekend.specialDates.map((date) => Number(date.slice(5, 7))))].sort((a, b) => a - b)
    : draft.weekend.months;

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
              <h3 id="pricing-weekend-title">Oferta especial</h3>
              <p>Defina o período, os nomes e as cores por mês e os preços da oferta.</p>
            </div>
            <div className="pricing-targeting-options" role="radiogroup" aria-label="Regra da tarifa especial">
              <label className={`pricing-weekday ${draft.weekend.targetingMode === "WEEKDAYS" ? "pricing-weekday-selected" : ""}`}>
                <input
                  type="radio"
                  name="weekend-targeting-mode"
                  checked={draft.weekend.targetingMode === "WEEKDAYS"}
                  onChange={() =>
                    updateDraft((current) => ({
                      ...current,
                      weekend: { ...current.weekend, targetingMode: "WEEKDAYS" },
                    }))
                  }
                />
                <span>Repetir por dia da semana</span>
              </label>
              <label className={`pricing-weekday ${draft.weekend.targetingMode === "SPECIFIC_DATES" ? "pricing-weekday-selected" : ""}`}>
                <input
                  type="radio"
                  name="weekend-targeting-mode"
                  checked={draft.weekend.targetingMode === "SPECIFIC_DATES"}
                  onChange={() =>
                    updateDraft((current) => ({
                      ...current,
                      weekend: { ...current.weekend, targetingMode: "SPECIFIC_DATES" },
                    }))
                  }
                />
                <span>Escolher datas específicas</span>
              </label>
            </div>
            {draft.weekend.targetingMode === "WEEKDAYS" ? (
              <>
                <div className="pricing-weekend-months">
                  <div className="pricing-month-selector-heading">
                    <strong>Meses</strong>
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
              </>
            ) : (
              <div className="pricing-exact-dates">
                <div className="pricing-date-entry">
                  <label className="field">
                    <span>Datas da oferta</span>
                    <input
                      type="date"
                      min={draft.weekend.targetYear ? `${draft.weekend.targetYear}-01-01` : undefined}
                      max={draft.weekend.targetYear ? `${draft.weekend.targetYear}-12-31` : undefined}
                      value={specialDateDraft}
                      onChange={(event) => setSpecialDateDraft(event.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="pricing-add-date"
                    disabled={
                      !specialDateDraft
                      || (draft.weekend.targetYear !== null
                        && Number(specialDateDraft.slice(0, 4)) !== draft.weekend.targetYear)
                      || draft.weekend.specialDates.includes(specialDateDraft)
                      || draft.weekend.specialDates.length >= 366
                    }
                    onClick={() =>
                      updateDraft((current) => {
                        const dates = [...current.weekend.specialDates, specialDateDraft].sort();
                        const months = [...new Set(dates.map((date) => Number(date.slice(5, 7))))].sort((a, b) => a - b);
                        return {
                          ...current,
                          weekend: {
                            ...current.weekend,
                            targetYear: Number(specialDateDraft.slice(0, 4)),
                            months,
                            specialDates: dates,
                          },
                        };
                      })
                    }
                  >
                    Adicionar
                  </button>
                </div>
                {draft.weekend.specialDates.length > 0 ? (
                  <ul className="pricing-exact-date-list" aria-label="Datas específicas selecionadas">
                    {[...draft.weekend.specialDates].sort().map((date) => (
                      <li key={date}>
                        <details className="pricing-date-item">
                          <summary>
                            {new Intl.DateTimeFormat("pt-BR", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              timeZone: "UTC",
                            }).format(new Date(`${date}T12:00:00.000Z`))}
                          </summary>
                          <div className="pricing-date-edit">
                            <label className="field">
                              <span>Corrigir data</span>
                              <input
                                type="date"
                                value={date}
                                onChange={(event) =>
                                  updateDraft((current) => {
                                    const nextDate = event.target.value;
                                    const nextYear = Number(nextDate.slice(0, 4));
                                    if (
                                      !nextDate
                                      || current.weekend.specialDates.some(
                                        (existing) => existing !== date && existing === nextDate,
                                      )
                                      || current.weekend.specialDates.some(
                                        (existing) =>
                                          existing !== date
                                          && Number(existing.slice(0, 4)) !== nextYear,
                                      )
                                    ) {
                                      return current;
                                    }
                                    const dates = current.weekend.specialDates
                                      .map((existing) => existing === date ? nextDate : existing)
                                      .sort();
                                    return {
                                      ...current,
                                      weekend: {
                                        ...current.weekend,
                                        specialDates: dates,
                                        months: [...new Set(dates.map((item) => Number(item.slice(5, 7))))].sort((a, b) => a - b),
                                        targetYear: nextYear,
                                      },
                                    };
                                  })
                                }
                              />
                            </label>
                            <button
                              type="button"
                              aria-label={`Remover data ${date}`}
                              onClick={() =>
                                updateDraft((current) => {
                                  const dates = current.weekend.specialDates.filter((value) => value !== date);
                                  return {
                                    ...current,
                                    weekend: {
                                      ...current.weekend,
                                      specialDates: dates,
                                      months: [...new Set(dates.map((value) => Number(value.slice(5, 7))))].sort((a, b) => a - b),
                                      targetYear: dates.length === 0 ? null : current.weekend.targetYear,
                                    },
                                  };
                                })
                              }
                            >
                              Remover
                            </button>
                          </div>
                        </details>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="pricing-no-dates">Escolha uma data e toque em Adicionar.</span>
                )}
              </div>
            )}
            <div className="pricing-offer-months">
              <strong>Nome da oferta por mês</strong>
              {offerMonths.length > 0 ? (
                offerMonths.map((month) => (
                  <details className="pricing-offer-month" key={month}>
                    <summary>
                      <span>{MONTHS[month - 1]}</span>
                      <span className={`pricing-offer-month-name ${draft.offerNamesByMonth[month - 1] ? "" : "pricing-offer-month-example"}`}>
                        {draft.offerNamesByMonth[month - 1] || "Ex.: Dia das Crianças"}
                      </span>
                      <span
                        className="pricing-offer-color-preview"
                        style={{ backgroundColor: draft.offerColorsByMonth[month - 1] }}
                        aria-label={`Cor de ${MONTHS[month - 1]}`}
                      />
                    </summary>
                    <div className="pricing-offer-month-edit">
                      <label className="field">
                        <span>{`Nome que aparecerá em ${MONTHS[month - 1]}`}</span>
                        <input
                          type="text"
                          maxLength={60}
                          placeholder="Ex.: Dia das Crianças"
                          value={draft.offerNamesByMonth[month - 1]}
                          onChange={(event) =>
                            updateDraft((current) => ({
                              ...current,
                              offerNamesByMonth: current.offerNamesByMonth.map((name, index) =>
                                index === month - 1 ? event.target.value : name,
                              ),
                            }))
                          }
                        />
                      </label>
                      <label className="field pricing-offer-month-color">
                        <span>Cor do nome</span>
                        <input
                          type="color"
                          aria-label={`Cor da oferta de ${MONTHS[month - 1]}`}
                          value={draft.offerColorsByMonth[month - 1]}
                          onChange={(event) =>
                            updateDraft((current) => ({
                              ...current,
                              offerColorsByMonth: current.offerColorsByMonth.map((color, index) =>
                                index === month - 1 ? event.target.value : color,
                              ),
                            }))
                          }
                        />
                      </label>
                    </div>
                  </details>
                ))
              ) : (
                <span className="pricing-no-dates">Selecione meses ou datas para configurar os nomes.</span>
              )}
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
