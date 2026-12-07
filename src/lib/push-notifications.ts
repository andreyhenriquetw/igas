import { sendNotification, WebPushError } from "web-push";
import { EntryKind, EntryStatus } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/prisma";

type WebPushConfig = {
  publicKey: string;
  privateKey: string;
  subject: string;
};

function getWebPushConfig(): WebPushConfig | null {
  const { WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY, WEB_PUSH_SUBJECT } =
    process.env;
  if (!WEB_PUSH_PUBLIC_KEY || !WEB_PUSH_PRIVATE_KEY || !WEB_PUSH_SUBJECT) {
    return null;
  }

  return {
    publicKey: WEB_PUSH_PUBLIC_KEY,
    privateKey: WEB_PUSH_PRIVATE_KEY,
    subject: WEB_PUSH_SUBJECT,
  };
}

export async function sendPendingBookingPush(entryId: string) {
  const config = getWebPushConfig();
  if (!config) {
    console.warn("Web Push is not configured; pending-booking alert was not sent.");
    return;
  }

  try {
    const prisma = getPrisma();
    const [subscriptions, pendingCount] = await Promise.all([
      prisma.webPushSubscription.findMany(),
      prisma.calendarEntry.count({
        where: { kind: EntryKind.BOOKING, status: EntryStatus.PENDING },
      }),
    ]);
    if (subscriptions.length === 0) return;

    const payload = JSON.stringify({
      title: "Nova reserva pendente",
      body: `Há ${pendingCount} reserva${pendingCount === 1 ? "" : "s"} aguardando confirmação.`,
      url: "/agendamentos",
      pendingCount,
      entryId,
    });

    const results = await Promise.allSettled(
      subscriptions.map((subscription) =>
        sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          payload,
          {
            TTL: 60,
            urgency: "high",
            timeout: 2500,
            vapidDetails: {
              subject: config.subject,
              publicKey: config.publicKey,
              privateKey: config.privateKey,
            },
          },
        ),
      ),
    );

    const expiredIds: string[] = [];
    for (const [index, result] of results.entries()) {
      if (result.status === "fulfilled") continue;
      if (
        result.reason instanceof WebPushError &&
        (result.reason.statusCode === 404 || result.reason.statusCode === 410)
      ) {
        expiredIds.push(subscriptions[index].id);
      } else {
        const statusCode =
          result.reason instanceof WebPushError
            ? result.reason.statusCode
            : undefined;
        console.error("Could not deliver a pending-booking push notification.", {
          statusCode,
        });
      }
    }

    if (expiredIds.length > 0) {
      await prisma.webPushSubscription.deleteMany({
        where: { id: { in: expiredIds } },
      });
    }
  } catch (error) {
    console.error(
      "Could not send pending-booking push notifications.",
      error instanceof Error ? error.message : "Unknown error",
    );
  }
}

export function getWebPushPublicKey() {
  return getWebPushConfig()?.publicKey ?? null;
}
