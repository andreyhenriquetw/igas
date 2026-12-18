import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-helpers";
import { apiError, validationError } from "@/lib/api-error";
import { getPrisma } from "@/lib/prisma";
import { reservationPricingInputSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  try {
    await requireUser();
    const body: unknown = await request.json();
    const parsed = reservationPricingInputSchema.safeParse(body);
    if (!parsed.success) {
      return validationError(
        parsed.error.issues[0]?.message ?? "Confira os preços informados.",
      );
    }

    const prisma = getPrisma();
    await prisma.$transaction([
      ...parsed.data.months.map((monthRate) =>
        prisma.reservationMonthlyRate.upsert({
          where: { month: monthRate.month },
          create: monthRate,
          update: {
            dayUsePrice: monthRate.dayUsePrice,
            overnightNightPrice: monthRate.overnightNightPrice,
          },
        }),
      ),
      prisma.reservationWeekendRate.upsert({
        where: { id: 1 },
        create: {
          id: 1,
          ...parsed.data.weekend,
          offerNamesByMonth: parsed.data.offerNamesByMonth ?? Array(12).fill(""),
          offerColorsByMonth: parsed.data.offerColorsByMonth ?? Array(12).fill("#f5c35f"),
          specialOfferColor: parsed.data.specialOfferColor ?? "#f5c35f",
        },
        update: {
          ...parsed.data.weekend,
          ...(parsed.data.offerNamesByMonth !== undefined
            ? { offerNamesByMonth: parsed.data.offerNamesByMonth }
            : {}),
          ...(parsed.data.offerColorsByMonth !== undefined
            ? { offerColorsByMonth: parsed.data.offerColorsByMonth }
            : {}),
          ...(parsed.data.specialOfferColor !== undefined
            ? { specialOfferColor: parsed.data.specialOfferColor }
            : {}),
        },
      }),
    ]);

    return NextResponse.json({ saved: true });
  } catch (error) {
    return apiError(error);
  }
}
