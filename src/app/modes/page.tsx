import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppHeader } from "@/components/app-header";
import { DashboardPageTransition } from "@/components/dashboard-page-transition";
import { ModeSettings } from "@/components/mode-settings";
import { defaultContractTemplate } from "@/lib/contract";
import type { ReservationPricing } from "@/lib/reservation-pricing";
import { getAuthenticatedUser } from "@/lib/auth-helpers";
import { getPrisma } from "@/lib/prisma";

export default async function ModesPage() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  const prisma = getPrisma();
  const [modes, monthlyRates, weekendRate, contractTemplate] = await Promise.all([
    prisma.reservationMode.findMany({ orderBy: { name: "asc" } }),
    prisma.reservationMonthlyRate.findMany({ orderBy: { month: "asc" } }),
    prisma.reservationWeekendRate.findUnique({ where: { id: 1 } }),
    prisma.contractTemplate.findUnique({ where: { id: 1 }, select: { content: true } }),
  ]);
  if (monthlyRates.length !== 12 || !weekendRate) {
    throw new Error("As configurações de preços ainda não foram inicializadas.");
  }
  const pricing: ReservationPricing = {
    months: monthlyRates.map((rate) => ({
      month: rate.month,
      dayUsePrice: Number(rate.dayUsePrice),
      overnightNightPrice: Number(rate.overnightNightPrice),
    })),
    weekend: {
      months: weekendRate.months,
      daysOfWeek: weekendRate.daysOfWeek,
      targetingMode: weekendRate.targetingMode === "SPECIFIC_DATES" ? "SPECIFIC_DATES" : "WEEKDAYS",
      targetYear: weekendRate.targetYear,
      specialDates: weekendRate.specialDates,
      dayUsePrice:
        weekendRate.dayUsePrice === null ? null : Number(weekendRate.dayUsePrice),
      overnightNightPrice:
        weekendRate.overnightNightPrice === null
          ? null
          : Number(weekendRate.overnightNightPrice),
    },
    offerNamesByMonth: weekendRate.offerNamesByMonth,
    offerColorsByMonth: weekendRate.offerColorsByMonth,
    specialOfferColor: weekendRate.specialOfferColor,
  };

  return (
    <>
      <AppHeader user={user} current="modes" />
      <DashboardPageTransition>
        <main className="app-main settings-main">
          <section className="page-intro">
            <div>
              <p className="eyebrow">CONFIGURAÇÃO</p>
              <h1>Configurações</h1>
              <p className="muted">Gerencie modalidades, preços, ofertas especiais e o contrato padrão.</p>
            </div>
          </section>
          <ModeSettings
            initialModes={modes}
            initialPricing={pricing}
            initialContractTemplate={contractTemplate?.content ?? defaultContractTemplate}
          />
        </main>
      </DashboardPageTransition>
    </>
  );
}
