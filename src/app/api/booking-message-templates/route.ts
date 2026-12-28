import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-helpers";
import { apiError, validationError } from "@/lib/api-error";
import { defaultBookingMessageTemplates } from "@/lib/booking-followup-message";
import { getPrisma } from "@/lib/prisma";
import { bookingMessageTemplatesInputSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireUser();
    const templates = await getPrisma().bookingMessageTemplate.findUnique({
      where: { id: 1 },
      select: { welcomeMessage: true, thankYouMessage: true },
    });
    return NextResponse.json(templates ?? defaultBookingMessageTemplates);
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    await requireUser();
    const body: unknown = await request.json();
    const parsed = bookingMessageTemplatesInputSchema.safeParse(body);
    if (!parsed.success) {
      return validationError(parsed.error.issues[0]?.message ?? "Confira os textos das mensagens.");
    }

    const templates = await getPrisma().bookingMessageTemplate.upsert({
      where: { id: 1 },
      create: { id: 1, ...parsed.data },
      update: parsed.data,
      select: { welcomeMessage: true, thankYouMessage: true },
    });
    return NextResponse.json(templates);
  } catch (error) {
    return apiError(error);
  }
}
