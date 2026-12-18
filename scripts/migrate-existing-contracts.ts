import { loadEnvConfig } from "@next/env";
import { ContractStatus, EntryKind } from "../src/generated/prisma/client";
import { buildContractText } from "../src/lib/contract";
import { serializeEntry } from "../src/lib/entries";
import { getPrisma } from "../src/lib/prisma";

loadEnvConfig(process.cwd());

function isSignedOrAccepted(entry: {
  contractAcceptedAt: Date | null;
  contractAcceptedName: string | null;
  holdernesContractSignedAt: Date | null;
  josielContractSignedAt: Date | null;
  contractAcceptances: { acceptedAt: Date | null }[];
}) {
  return Boolean(
    entry.contractAcceptedAt
    || entry.contractAcceptedName
    || entry.holdernesContractSignedAt
    || entry.josielContractSignedAt
    || entry.contractAcceptances.some((acceptance) => acceptance.acceptedAt),
  );
}

function withoutGeneratedDate(text: string | null): string {
  return (text ?? "").replace(/^Santarém\/PA,[^\r\n]*/gm, "Santarém/PA, [[DATA_ASSINATURA]].");
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some((argument) => argument !== "--apply")) {
    throw new Error("Uso: npm run contracts:migrate-existing [-- --apply]");
  }
  const apply = args.includes("--apply");
  const prisma = getPrisma();

  try {
    const bookings = await prisma.calendarEntry.findMany({
      where: { kind: EntryKind.BOOKING },
      include: {
        mode: true,
        contractAcceptances: { select: { acceptedAt: true } },
      },
      orderBy: { startsAt: "asc" },
    });

    const protectedBookings = bookings.filter(isSignedOrAccepted);
    const unsignedBookings = bookings.filter((entry) => !isSignedOrAccepted(entry));
    const needingUpdate = unsignedBookings.filter(
      (entry) => withoutGeneratedDate(entry.contractText) !== withoutGeneratedDate(buildContractText(serializeEntry(entry))),
    );

    console.log(
      `${apply ? "Atualização" : "Simulação"}: ${needingUpdate.length} contratos para atualizar; `
      + `${protectedBookings.length} assinados/aceitos preservados; `
      + `${unsignedBookings.length - needingUpdate.length} já no modelo atual.`,
    );

    if (!apply) {
      console.log("Nenhum dado foi alterado. Para aplicar, execute com -- --apply.");
      return;
    }

    let updated = 0;
    let skipped = 0;
    for (const booking of needingUpdate) {
      const result = await prisma.$transaction(async (transaction) => {
        const current = await transaction.calendarEntry.findUnique({
          where: { id: booking.id },
          include: {
            mode: true,
            contractAcceptances: { select: { acceptedAt: true } },
          },
        });
        if (!current || current.kind !== EntryKind.BOOKING || isSignedOrAccepted(current)) {
          return "skipped";
        }

        const contractText = buildContractText(serializeEntry(current));
        if (withoutGeneratedDate(current.contractText) === withoutGeneratedDate(contractText)) return "skipped";

        await transaction.contractAcceptance.updateMany({
          where: { entryId: current.id, acceptedAt: null, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        await transaction.calendarEntry.update({
          where: { id: current.id },
          data: {
            contractText,
            contractStatus: ContractStatus.GENERATED,
            contractRevision: { increment: 1 },
            contractAcceptanceExpiresAt: null,
            contractAcceptedAt: null,
            contractAcceptedName: null,
            holdernesContractSignedAt: null,
            josielContractSignedAt: null,
          },
        });
        return "updated";
      });

      if (result === "updated") updated += 1;
      else skipped += 1;
    }

    console.log(`Concluído: ${updated} contratos atualizados; ${skipped} ignorados por alteração concorrente.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Não foi possível atualizar os contratos existentes.", error);
  process.exitCode = 1;
});
