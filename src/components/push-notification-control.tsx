"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";

type PushStatus =
  | "checking"
  | "unsupported"
  | "unconfigured"
  | "idle"
  | "enabled"
  | "blocked"
  | "working"
  | "error";

type PushConfig = {
  configured: boolean;
  publicKey: string | null;
};

function decodeVapidPublicKey(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(window.atob(base64), (character) =>
    character.charCodeAt(0),
  );
}

async function getPushConfig(): Promise<PushConfig> {
  const response = await fetch("/api/push-subscriptions", {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Não foi possível consultar a configuração de notificações.");
  }
  return (await response.json()) as PushConfig;
}

async function showExistingPendingBookings(registration: ServiceWorkerRegistration) {
  const response = await fetch("/api/entries/pending-count", {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Os alertas foram ativados, mas não consegui consultar as pendências atuais.");
  }
  const result = (await response.json()) as { count?: number };
  if (!Number.isInteger(result.count) || (result.count ?? 0) <= 0) return;

  const options: NotificationOptions = {
    body: `Você tem ${result.count} reserva${result.count === 1 ? "" : "s"} aguardando confirmação.`,
    icon: "/igas-pwa-512.png",
    badge: "/push-badge.png",
    tag: "pending-bookings-on-enable",
    data: { url: "/agendamentos" },
  };

  await registration.showNotification("Há reservas pendentes", options);
}

export function PushNotificationControl() {
  const [status, setStatus] = useState<PushStatus>("checking");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!message) return;

    const timeout = window.setTimeout(() => setMessage(""), 3000);
    return () => window.clearTimeout(timeout);
  }, [message]);

  useEffect(() => {
    let active = true;

    const checkSupport = async () => {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        if (active) setStatus("unsupported");
        return;
      }

      try {
        const config = await getPushConfig();
        if (!active) return;
        if (!config.configured || !config.publicKey) {
          setStatus("unconfigured");
          return;
        }

        if (Notification.permission === "denied") {
          setStatus("blocked");
          return;
        }

        const registration = await navigator.serviceWorker.getRegistration("/");
        const subscription = await registration?.pushManager.getSubscription();
        if (active) setStatus(subscription ? "enabled" : "idle");
      } catch {
        if (active) setStatus("error");
      }
    };

    void checkSupport();
    return () => {
      active = false;
    };
  }, []);

  const toggleNotifications = async () => {
    setMessage("");
    if (status === "unconfigured") {
      setMessage(
        "As chaves Web Push precisam ser configuradas no servidor para ativar os alertas.",
      );
      return;
    }

    if (status === "blocked" || Notification.permission === "denied") {
      setMessage(
        "As notificações estão bloqueadas pelo navegador. Libere a permissão nas configurações do site e tente novamente.",
      );
      setStatus("blocked");
      return;
    }

    setStatus("working");
    try {
      if (status === "enabled") {
        const registration = await navigator.serviceWorker.getRegistration("/");
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          const response = await fetch("/api/push-subscriptions", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          });
          if (!response.ok) {
            throw new Error("Não foi possível desativar os alertas neste aparelho.");
          }
          await subscription.unsubscribe();
        }
        setStatus("idle");
        setMessage("Notificações desativadas neste aparelho.");
        return;
      }

      const config = await getPushConfig();
      if (!config.configured || !config.publicKey) {
        setStatus("unconfigured");
        setMessage(
          "As chaves Web Push precisam ser configuradas no servidor para ativar os alertas.",
        );
        return;
      }

      const permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "blocked" : "idle");
        setMessage("Permita as notificações para receber alertas de reservas.");
        return;
      }

      await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidPublicKey(config.publicKey),
        }));

      const response = await fetch("/api/push-subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? "Não foi possível ativar as notificações.");
      }

      setStatus("enabled");
      try {
        await showExistingPendingBookings(registration);
        setMessage("Este aparelho receberá alertas de novas reservas pendentes.");
      } catch (error) {
        setMessage(
          error instanceof Error
            ? error.message
            : "Alertas ativados, mas não consegui verificar as pendências atuais.",
        );
      }
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível configurar as notificações.",
      );
    }
  };

  const disabled = ["checking", "unsupported", "working"].includes(status);
  const label =
    status === "enabled"
      ? "Desativar alertas"
      : status === "unsupported"
        ? "Notificações não suportadas"
        : status === "checking" || status === "working"
          ? "Configurando notificações"
          : "Ativar alertas";

  return (
    <div className="push-notification-control">
      <button
        className="icon-button push-notification-button"
        type="button"
        onClick={() => void toggleNotifications()}
        disabled={disabled}
        aria-label={label}
        title={label}
      >
        {status === "enabled" ? (
          <BellOff size={17} aria-hidden="true" />
        ) : (
          <Bell size={17} aria-hidden="true" />
        )}
        <span>{status === "enabled" ? "Alertas ativos" : "Ativar alertas"}</span>
      </button>
      {message && (
        <span className="push-notification-feedback" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
