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
        },
        update: parsed.data.weekend,
      }),
    ]);

    return NextResponse.json({ saved: true });
  } catch (error) {
    return apiError(error);
  }
}
