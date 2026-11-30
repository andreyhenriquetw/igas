import { ViewTransition, type ReactNode } from "react";

type Props = {
  children: ReactNode;
};

export function DashboardPageTransition({ children }: Props) {
  return (
    <ViewTransition
      enter={{
        "dashboard-navigation": "dashboard-content-enter",
        default: "none",
      }}
      exit={{
        "dashboard-navigation": "dashboard-content-exit",
        default: "none",
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
