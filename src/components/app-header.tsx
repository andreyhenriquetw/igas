import Link from "next/link";
import Image from "next/image";
import { CalendarDays, CalendarCheck2, ChartNoAxesColumnIncreasing, Settings2, UsersRound } from "lucide-react";
import { UserRole } from "@/generated/prisma/enums";
import { PendingBookingBadge } from "@/components/pending-booking-badge";
import { PwaInstallButton } from "@/components/pwa-install-button";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";

type Props = {
  user: { name?: string | null; role: UserRole };
  current: "calendar" | "bookings" | "modes" | "reports" | "team";
};

export function AppHeader({ user, current }: Props) {
  return (
    <>
      <header className="app-header" style={{ viewTransitionName: "dashboard-header" }}>
        <Link
          className="brand"
          href="/"
          aria-label="Agenda do espaço"
          transitionTypes={["dashboard-navigation"]}
        >
          <span className="brand-mark">
            <Image className="brand-logo-light" src="/igas-logo-transparent.png" width={44} height={44} alt="" />
            <Image className="brand-logo-dark" src="/igas-logo-transparent.png" width={44} height={44} alt="" />
          </span>
          <span className="brand-copy">
            <span className="brand-name"><span>Balneário</span><strong>Ígas</strong></span>
            <small>Seu lazer, nossa prioridade!</small>
          </span>
        </Link>
        <nav className="desktop-nav" aria-label="Navegação principal">
          <Link className={current === "calendar" ? "nav-link active" : "nav-link"} href="/" transitionTypes={["dashboard-navigation"]}>
            <CalendarDays size={16} />
            <span>Agenda</span>
          </Link>
          <Link className={current === "bookings" ? "nav-link active" : "nav-link"} href="/agendamentos" transitionTypes={["dashboard-navigation"]}>
            <CalendarCheck2 size={16} />
            <span>Agendamentos</span>
            <PendingBookingBadge />
          </Link>
          <Link className={current === "modes" ? "nav-link active" : "nav-link"} href="/modes" transitionTypes={["dashboard-navigation"]}>
            <Settings2 size={16} />
            <span>Modalidades</span>
          </Link>
          <Link className={current === "reports" ? "nav-link active" : "nav-link"} href="/reports" transitionTypes={["dashboard-navigation"]}>
            <ChartNoAxesColumnIncreasing size={16} />
            <span>Relatórios</span>
          </Link>
          {user.role === UserRole.OWNER && (
            <Link className={current === "team" ? "nav-link active" : "nav-link"} href="/team" transitionTypes={["dashboard-navigation"]}>
              <UsersRound size={16} />
              <span>Equipe</span>
            </Link>
          )}
        </nav>
        <div className="account-area">
          <PwaInstallButton appName="ÍGAS Dashboard" />
          <ThemeToggle />
          <span className="account-name">{user.name}</span>
          <SignOutButton />
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Navegação principal">
        <Link className={current === "calendar" ? "mobile-nav-link active" : "mobile-nav-link"} href="/" transitionTypes={["dashboard-navigation"]}>
          <CalendarDays size={18} /><span>Agenda</span>
        </Link>
        <Link className={current === "bookings" ? "mobile-nav-link active" : "mobile-nav-link"} href="/agendamentos" transitionTypes={["dashboard-navigation"]}>
          <CalendarCheck2 size={18} /><span>Agendamentos</span>
          <PendingBookingBadge />
        </Link>
        <Link className={current === "modes" ? "mobile-nav-link active" : "mobile-nav-link"} href="/modes" transitionTypes={["dashboard-navigation"]}>
          <Settings2 size={18} /><span>Modalidades</span>
        </Link>
        <Link className={current === "reports" ? "mobile-nav-link active" : "mobile-nav-link"} href="/reports" transitionTypes={["dashboard-navigation"]}>
          <ChartNoAxesColumnIncreasing size={18} /><span>Relatórios</span>
        </Link>
        {user.role === UserRole.OWNER && (
          <Link className={current === "team" ? "mobile-nav-link active" : "mobile-nav-link"} href="/team" transitionTypes={["dashboard-navigation"]}>
            <UsersRound size={18} /><span>Equipe</span>
          </Link>
        )}
      </nav>
    </>
  );
}
