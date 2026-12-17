import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-helpers";
import { apiError, validationError } from "@/lib/api-error";
import { defaultContractTemplate } from "@/lib/contract";
import { getPrisma } from "@/lib/prisma";
import { contractInputSchema } from "@/lib/validation";

const requiredPlaceholders = [
  "[[LOCADOR_NOME]]",
  "[[LOCADOR_CPF]]",
  "[[CLIENTE_NOME]]",
  "[[CLIENTE_CPF]]",
  "[[MODALIDADE]]",
  "[[DATA_CHECKIN]]",
  "[[HORA_CHECKIN]]",
  "[[DATA_CHECKOUT]]",
  "[[HORA_CHECKOUT]]",
  "[[CLAUSULA_PAGAMENTO]]",
  "[[DATA_ASSINATURA]]",
];

export async function GET() {
  try {
    await requireUser();
    const template = await getPrisma().contractTemplate.findUnique({
      where: { id: 1 },
      select: { content: true },
    });
    return NextResponse.json({ contractText: template?.content ?? defaultContractTemplate });
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    await requireUser();
    const body: unknown = await request.json();
    const parsed = contractInputSchema.safeParse(body);
    if (!parsed.success) {
      return validationError(parsed.error.issues[0]?.message ?? "Confira o texto do contrato.");
    }

    const missingPlaceholder = requiredPlaceholders.find(
      (placeholder) => !parsed.data.contractText.includes(placeholder),
    );
    if (missingPlaceholder) {
      return validationError(
        `Mantenha o campo automático ${missingPlaceholder} no modelo do contrato.`,
      );
    }

    const template = await getPrisma().contractTemplate.upsert({
      where: { id: 1 },
      create: { id: 1, content: parsed.data.contractText },
      update: { content: parsed.data.contractText },
      select: { content: true },
    });
    return NextResponse.json({ contractText: template.content });
  } catch (error) {
    return apiError(error);
  }
}
