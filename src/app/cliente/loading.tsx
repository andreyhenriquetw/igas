import { CalendarDays } from "lucide-react";

export default function Loading() {
  return (
    <main
      className="client-site client-loading-page"
      aria-live="polite"
      aria-busy="true"
    >
      <section className="client-loading-content">
        <span className="client-loading-emblem" aria-hidden="true">
          <span className="client-loading-ring" />
          <span className="client-loading-icon">
            <CalendarDays size={28} strokeWidth={1.7} />
          </span>
        </span>
        <span className="client-loading-eyebrow">BALNEÁRIO ÍGAS</span>
        <h1>Preparando sua experiência</h1>
        <p>Estamos organizando o calendário e os horários disponíveis.</p>
        <span className="client-loading-progress" aria-hidden="true">
          <span />
        </span>
      </section>
    </main>
  );
}
