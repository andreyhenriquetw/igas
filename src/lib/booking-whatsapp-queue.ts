import type { BookingWhatsAppAction } from "@/lib/booking-status-message";

export type PersistedBookingWhatsAppNotice = {
  entryId: string;
  action: BookingWhatsAppAction;
};

const STORAGE_KEY = "igas:booking-whatsapp-queue";
const PAYMENT_STORAGE_KEY = "igas:booking-payment-whatsapp";
const PAYMENT_RESOLVED_STORAGE_KEY = "igas:booking-payment-whatsapp-resolved";

export function isBookingWhatsAppAction(value: unknown): value is BookingWhatsAppAction {
  return value === "confirm" || value === "refuse" || value === "cancel" || value === "paid";
}

export function getBookingWhatsAppQueueStorageKey(storageNamespace: string) {
  return `${STORAGE_KEY}:${storageNamespace}`;
}

export function getBookingPaymentWhatsAppStorageKey(storageNamespace: string) {
  return `${PAYMENT_STORAGE_KEY}:${storageNamespace}`;
}

function readNotices(key: string): PersistedBookingWhatsAppNotice[] {
  const storedValue = localStorage.getItem(key);
  if (!storedValue) return [];

  const parsed: unknown = JSON.parse(storedValue);
  if (!Array.isArray(parsed)) {
    throw new Error("A lista de mensagens salvas está em um formato inválido.");
  }

  return parsed.map((item): PersistedBookingWhatsAppNotice => {
    if (
      typeof item !== "object"
      || item === null
      || !("entryId" in item)
      || typeof item.entryId !== "string"
      || !("action" in item)
      || !isBookingWhatsAppAction(item.action)
    ) {
      throw new Error("Uma mensagem salva está em um formato inválido.");
    }
    return { entryId: item.entryId, action: item.action };
  });
}

export function readBookingWhatsAppQueue(storageNamespace: string) {
  return readNotices(getBookingWhatsAppQueueStorageKey(storageNamespace));
}

export function readBookingPaymentWhatsAppQueue(storageNamespace: string) {
  return readNotices(getBookingPaymentWhatsAppStorageKey(storageNamespace));
}

export function readBookingPaymentWhatsAppNotice(storageNamespace: string, entryId: string) {
  return readBookingPaymentWhatsAppQueue(storageNamespace).some(
    (notice) => notice.entryId === entryId && notice.action === "paid",
  );
}

export function isBookingPaymentWhatsAppNoticeResolved(
  storageNamespace: string,
  entryId: string,
) {
  const key = `${PAYMENT_RESOLVED_STORAGE_KEY}:${storageNamespace}`;
  const storedValue = localStorage.getItem(key);
  if (!storedValue) return false;
  const parsed: unknown = JSON.parse(storedValue);
  if (!Array.isArray(parsed) || parsed.some((item) => typeof item !== "string")) {
    throw new Error("A lista de mensagens concluídas está em um formato inválido.");
  }
  return parsed.includes(entryId);
}

export function setBookingPaymentWhatsAppNoticeResolved(
  storageNamespace: string,
  entryId: string,
  resolved: boolean,
) {
  const key = `${PAYMENT_RESOLVED_STORAGE_KEY}:${storageNamespace}`;
  const storedValue = localStorage.getItem(key);
  let existingIds: string[] = [];
  if (storedValue) {
    const parsed: unknown = JSON.parse(storedValue);
    if (!Array.isArray(parsed) || parsed.some((item) => typeof item !== "string")) {
      throw new Error("A lista de mensagens concluídas está em um formato inválido.");
    }
    existingIds = parsed;
  }

  const nextIds = resolved
    ? [...new Set([...existingIds, entryId])]
    : existingIds.filter((id) => id !== entryId);
  if (nextIds.length > 0) {
    localStorage.setItem(key, JSON.stringify(nextIds));
  } else {
    localStorage.removeItem(key);
  }
}

export function writeBookingWhatsAppQueue(
  storageNamespace: string,
  notices: PersistedBookingWhatsAppNotice[],
) {
  const key = getBookingWhatsAppQueueStorageKey(storageNamespace);
  writeNotices(key, notices);
}

export function writeBookingPaymentWhatsAppQueue(
  storageNamespace: string,
  notices: PersistedBookingWhatsAppNotice[],
) {
  writeNotices(getBookingPaymentWhatsAppStorageKey(storageNamespace), notices);
}

function writeNotices(key: string, notices: PersistedBookingWhatsAppNotice[]) {
  if (notices.length > 0) {
    localStorage.setItem(key, JSON.stringify(notices));
  } else {
    localStorage.removeItem(key);
  }
}

export function enqueueBookingWhatsAppNotice(
  storageNamespace: string,
  notice: PersistedBookingWhatsAppNotice,
) {
  const notices = readBookingWhatsAppQueue(storageNamespace);
  const next = [
    ...notices.filter(
      (item) => item.entryId !== notice.entryId || item.action !== notice.action,
    ),
    notice,
  ];
  writeBookingWhatsAppQueue(storageNamespace, next);
}

export function enqueueBookingPaymentWhatsAppNotice(
  storageNamespace: string,
  notice: PersistedBookingWhatsAppNotice,
) {
  const notices = readNotices(getBookingPaymentWhatsAppStorageKey(storageNamespace));
  const next = [
    ...notices.filter(
      (item) => item.entryId !== notice.entryId || item.action !== notice.action,
    ),
    notice,
  ];
  writeBookingPaymentWhatsAppQueue(storageNamespace, next);
}
