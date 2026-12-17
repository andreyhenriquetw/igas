import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-helpers";
import { apiError, validationError } from "@/lib/api-error";
import { getPrisma } from "@/lib/prisma";
import { specialOfferSettingsInputSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  try {
    await requireUser();
    const body: unknown = await request.json();
    const parsed = specialOfferSettingsInputSchema.safeParse(body);
    if (!parsed.success) {
      return validationError(parsed.error.issues[0]?.message ?? "Confira as configurações da oferta.");
    }

    await getPrisma().reservationWeekendRate.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        months: [],
        daysOfWeek: [],
        dayUsePrice: null,
        overnightNightPrice: null,
        specialOfferName: parsed.data.name,
        specialOfferColor: parsed.data.color,
      },
      update: {
        specialOfferName: parsed.data.name,
        specialOfferColor: parsed.data.color,
      },
    });

    return NextResponse.json({ saved: true, ...parsed.data });
  } catch (error) {
    return apiError(error);
  }
}
