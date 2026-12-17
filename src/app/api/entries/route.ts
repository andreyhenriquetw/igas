import { NextResponse } from "next/server";
import { EntryKind, EntryStatus, Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/lib/auth-helpers";
import { apiError, validationError } from "@/lib/api-error";
import { activeStatuses, findEntriesForPeriod, serializeEntry } from "@/lib/entries";
import { getPrisma } from "@/lib/prisma";
import { defaultContractTemplate } from "@/lib/contract";
import { sendPendingBookingPush } from "@/lib/push-notifications";
import { localDateTimeToUtc } from "@/lib/time";
import { entryInputSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    await requireUser();
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const kind = searchParams.get("kind");
    const status = searchParams.get("status");
    if (kind || status) {
      if (from || to || kind !== "BOOKING" || status !== "PENDING") {
        return validationError("Filtro de agendamentos inválido.");
      }
      const entries = await getPrisma().calendarEntry.findMany({
        where: { kind: EntryKind.BOOKING, status: EntryStatus.PENDING },
        include: { mode: true },
        orderBy: { startsAt: "asc" },
      });
      return NextResponse.json({ entries: entries.map(serializeEntry) });
    }
    if (!from || !to || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      return validationError("Informe um período de consulta válido.");
    }
    return NextResponse.json({ entries: await findEntriesForPeriod(from, to) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body: unknown = await request.json();
    const parsed = entryInputSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.issues[0]?.message ?? "Confira os dados.");

    const startsAt = localDateTimeToUtc(parsed.data.startsAt);
    const endsAt = localDateTimeToUtc(parsed.data.endsAt);
    if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime()) || startsAt >= endsAt) {
      return validationError("A saída deve ser posterior à entrada.");
    }

    const prisma = getPrisma();
    const kind = parsed.data.kind === "BOOKING" ? EntryKind.BOOKING : EntryKind.BLOCK;
    if (parsed.data.kind === "BOOKING") {
      const mode = await prisma.reservationMode.findFirst({
        where: { id: parsed.data.modeId, active: true },
        select: { id: true },
      });
      if (!mode) return validationError("A modalidade selecionada não está disponível.");
    }

    const conflict = await prisma.calendarEntry.findFirst({
      where: {
        status: { in: activeStatuses },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
      select: { id: true },
    });
    if (conflict) return NextResponse.json({ error: "Esse horário já está ocupado." }, { status: 409 });

    const data =
      parsed.data.kind === "BOOKING"
        ? {
            kind,
            status: parsed.data.status as EntryStatus,
            guestName: parsed.data.guestName,
            guestContact: parsed.data.guestContact,
            guestCpf: parsed.data.guestCpf || null,
            guestAddress: parsed.data.guestAddress || null,
            modeId: parsed.data.modeId,
            startsAt,
            endsAt,
            totalAmount: new Prisma.Decimal(parsed.data.totalAmount),
            paidAmount: new Prisma.Decimal(parsed.data.paidAmount),
            contractText: (await prisma.contractTemplate.findUnique({
              where: { id: 1 },
              select: { content: true },
            }))?.content ?? defaultContractTemplate,
            notes: parsed.data.notes,
            createdById: user.id,
          }
        : {
            kind,
            status: EntryStatus.BLOCKED,
            startsAt,
            endsAt,
            notes: parsed.data.notes,
            createdById: user.id,
          };

    const entry = await prisma.calendarEntry.create({
      data,
      include: { mode: true },
    });
    if (
      parsed.data.kind === "BOOKING" &&
      parsed.data.status === EntryStatus.PENDING
    ) {
      await sendPendingBookingPush(entry.id);
    }
    return NextResponse.json({ entry: serializeEntry(entry) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
