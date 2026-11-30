"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";
type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => void;
};
const THEME_CHANGE_EVENT = "agenda-theme-change";

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, onChange);
}

function getThemeSnapshot(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getThemeSnapshot, getServerThemeSnapshot);

  function toggleTheme(button: HTMLButtonElement) {
    const nextTheme = theme === "light" ? "dark" : "light";
    const root = document.documentElement;
    const updateTheme = () => {
      root.dataset.theme = nextTheme;
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    };
    const transitionDocument = document as ViewTransitionDocument;

    if (
      !document.body.querySelector(".mobile-nav") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !transitionDocument.startViewTransition
    ) {
      updateTheme();
      return;
    }

    const buttonBounds = button.getBoundingClientRect();
    root.style.setProperty(
      "--theme-transition-x",
      `${buttonBounds.left + buttonBounds.width / 2}px`,
    );
    root.style.setProperty(
      "--theme-transition-y",
      `${buttonBounds.top + buttonBounds.height / 2}px`,
    );
    transitionDocument.startViewTransition(updateTheme);
  }

  const isDark = theme === "dark";
  return (
    <button
      className="icon-button theme-toggle"
      type="button"
      aria-label={isDark ? "Ativar tema claro" : "Ativar tema noturno"}
      title={isDark ? "Ativar tema claro" : "Ativar tema noturno"}
      aria-pressed={isDark}
      onClick={(event) => toggleTheme(event.currentTarget)}
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
