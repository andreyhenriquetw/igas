import { z } from "zod";
import { formatCpf, isValidCpf } from "./cpf";

const localDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Informe data e horário válidos.")
  .refine((value) => {
    const date = new Date(`${value}:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === value;
  }, "Informe data e horário válidos.");

const period = {
  startsAt: localDateTime,
  endsAt: localDateTime,
};

const bookingSchema = z
  .object({
    kind: z.literal("BOOKING"),
    guestName: z.string().trim().min(1, "Informe o nome do hóspede.").max(120).transform((value) => value.toLocaleUpperCase("pt-BR")),
    guestContact: z.string().trim().max(160).optional().default(""),
    guestCpf: z
      .string()
      .trim()
      .max(14)
      .refine((value) => !value || /^\d{11}$|^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(value), {
        message: "Informe os 11 dígitos do CPF.",
      })
      .refine((value) => !value || isValidCpf(value), {
        message: "Informe um CPF válido.",
      })
      .transform((value) => value ? formatCpf(value) : value)
      .optional()
      .default(""),
    guestAddress: z.string().trim().max(300).optional().default(""),
    modeId: z.string().min(1, "Selecione uma modalidade."),
    ...period,
    totalAmount: z.coerce.number().finite().positive("O valor total deve ser maior que zero."),
    paidAmount: z.coerce.number().finite().nonnegative("O valor pago não pode ser negativo."),
    status: z.enum(["PENDING", "CONFIRMED"]).default("PENDING"),
    notes: z.string().trim().max(2000).optional().default(""),
  })
  .refine((value) => value.paidAmount <= value.totalAmount, {
    message: "O valor pago não pode ser maior que o valor total.",
    path: ["paidAmount"],
  });

const blockSchema = z.object({
  kind: z.literal("BLOCK"),
  ...period,
  notes: z.string().trim().max(2000).optional().default(""),
});

export const entryInputSchema = z.discriminatedUnion("kind", [
  bookingSchema,
  blockSchema,
]);

export const accountInputSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome.").max(120).transform((value) => value.toLocaleUpperCase("pt-BR")),
  email: z.string().trim().email("Informe um e-mail válido.").max(254),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres.").max(128),
});

export const modesInputSchema = z.object({
  modes: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().trim().min(1).max(80),
        defaultStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        durationMinutes: z.coerce.number().int().min(15).max(10080),
        active: z.boolean(),
      }),
    )
    .min(1)
    .max(10)
    .refine((modes) => new Set(modes.map((mode) => mode.id)).size === modes.length, {
      message: "Uma modalidade foi informada mais de uma vez.",
    }),
});

const priceAmountSchema = z
  .number()
  .finite()
  .min(0.01, "O preço deve ser maior que zero.")
  .max(9999999.99, "O preço informado é muito alto.")
  .refine((value) => Number(value.toFixed(2)) === value, "Use no máximo duas casas decimais.");

const dateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data válida.")
  .refine((value) => {
    const date = new Date(`${value}T12:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Informe uma data válida.");

const weekendPricingInputSchema = z.object({
  months: z
    .array(z.number().int().min(1).max(12))
    .max(12)
    .refine((months) => new Set(months).size === months.length, "Um mês foi selecionado mais de uma vez."),
  daysOfWeek: z
    .array(z.number().int().min(0).max(6))
    .max(7)
    .refine((days) => new Set(days).size === days.length, "Um dia da semana foi selecionado mais de uma vez."),
  targetingMode: z.enum(["WEEKDAYS", "SPECIFIC_DATES"]).default("WEEKDAYS"),
  targetYear: z.number().int().min(1900).max(9999).nullable().default(null),
  specialDates: z
    .array(dateKeySchema)
    .max(366, "Selecione no máximo 366 datas.")
    .refine((dates) => new Set(dates).size === dates.length, "Uma data foi selecionada mais de uma vez.")
    .default([]),
  dayUsePrice: priceAmountSchema.nullable(),
  overnightNightPrice: priceAmountSchema.nullable(),
}).superRefine((weekend, context) => {
  for (const date of weekend.specialDates) {
    if (weekend.targetYear !== Number(date.slice(0, 4))) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Todas as datas específicas devem pertencer ao mesmo ano selecionado.",
        path: ["specialDates"],
      });
      break;
    }
    if (!weekend.months.includes(Number(date.slice(5, 7)))) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Selecione também o mês de cada data específica.",
        path: ["months"],
      });
      break;
    }
  }
});

export const reservationPricingInputSchema = z.object({
  specialOfferColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Escolha uma cor válida.").optional(),
  offerNamesByMonth: z
    .array(z.string().trim().max(60, "O nome da oferta deve ter até 60 caracteres."))
    .length(12, "Informe um nome para cada mês.")
    .optional(),
  offerColorsByMonth: z
    .array(z.string().regex(/^#[0-9a-fA-F]{6}$/, "Escolha uma cor válida para cada mês."))
    .length(12, "Informe uma cor para cada mês.")
    .optional(),
  months: z
    .array(
      z.object({
        month: z.number().int().min(1).max(12),
        dayUsePrice: priceAmountSchema,
        overnightNightPrice: priceAmountSchema,
      }),
    )
    .length(12, "Informe os preços de todos os meses.")
    .refine(
      (months) =>
        [...months.map((month) => month.month)].sort((a, b) => a - b)
          .every((month, index) => month === index + 1),
      "Informe cada mês uma única vez.",
    ),
  weekend: weekendPricingInputSchema,
});

export const specialOfferSettingsInputSchema = z.object({
  name: z.string().trim().max(60, "O nome da oferta deve ter até 60 caracteres."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Escolha uma cor válida."),
});

export const entryPatchSchema = z
  .object({
    status: z.enum(["PENDING", "CONFIRMED", "CANCELLED"]).optional(),
    paidAmount: z.coerce.number().finite().nonnegative("O valor pago não pode ser negativo.").optional(),
    holdernesContractSigned: z.boolean().optional(),
    josielContractSigned: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.status !== undefined
      || value.paidAmount !== undefined
      || value.holdernesContractSigned !== undefined
      || value.josielContractSigned !== undefined,
    { message: "Informe uma alteração para salvar." },
  );

export const contractInputSchema = z.object({
  contractText: z.string().trim().min(1, "O contrato não pode ficar vazio.").max(20000),
});

export const bookingMessageTemplatesInputSchema = z.object({
  welcomeMessage: z.string().trim().min(1, "A mensagem de boas-vindas não pode ficar vazia.").max(4000),
  thankYouMessage: z.string().trim().min(1, "A mensagem de agradecimento não pode ficar vazia.").max(4000),
});
