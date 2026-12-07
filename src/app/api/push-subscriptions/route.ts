import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth-helpers";
import { apiError, validationError } from "@/lib/api-error";
import { getPrisma } from "@/lib/prisma";
import { isAllowedPushEndpoint } from "@/lib/push-endpoint";
import { getWebPushPublicKey } from "@/lib/push-notifications";

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(1).max(255),
    auth: z.string().min(1).max(255),
  }),
  expirationTime: z.number().nullable().optional(),
});

const endpointSchema = z.object({
  endpoint: z.string().url().max(2048),
});

export async function GET() {
  try {
    await requireUser();
    const publicKey = getWebPushPublicKey();
    return NextResponse.json(
      { configured: Boolean(publicKey), publicKey },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body: unknown = await request.json();
    const parsed = subscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return validationError("A inscrição de notificações é inválida.");
    }
    if (!isAllowedPushEndpoint(parsed.data.endpoint)) {
      return validationError("O serviço de notificações do aparelho não é aceito.");
    }

    const prisma = getPrisma();
    const existing = await prisma.webPushSubscription.findUnique({
      where: { endpoint: parsed.data.endpoint },
      select: { id: true, userId: true },
    });
    if (existing && existing.userId !== user.id) {
      return NextResponse.json(
        { error: "Este aparelho já está vinculado a outra conta." },
        { status: 409 },
      );
    }
    const subscriptionCount = await prisma.webPushSubscription.count({
      where: { userId: user.id },
    });
    if (!existing && subscriptionCount >= 10) {
      return NextResponse.json(
        { error: "Limite de 10 aparelhos com notificações por conta." },
        { status: 429 },
      );
    }

    await prisma.webPushSubscription.upsert({
      where: { endpoint: parsed.data.endpoint },
      create: {
        userId: user.id,
        endpoint: parsed.data.endpoint,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
      },
      update: {
        userId: user.id,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
      },
    });

    return NextResponse.json({ subscribed: true });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    const body: unknown = await request.json();
    const parsed = endpointSchema.safeParse(body);
    if (!parsed.success || !isAllowedPushEndpoint(parsed.data?.endpoint ?? "")) {
      return validationError("A inscrição de notificações é inválida.");
    }

    await getPrisma().webPushSubscription.deleteMany({
      where: { endpoint: parsed.data.endpoint, userId: user.id },
    });
    return NextResponse.json({ subscribed: false });
  } catch (error) {
    return apiError(error);
  }
}
