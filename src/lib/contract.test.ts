import assert from "node:assert/strict";
import test from "node:test";
import {
  buildContractText,
  contractLandlords,
  contractPdfFilename,
  createContractPdf,
  defaultContractTemplate,
  personalizeContractText,
} from "./contract";
import { formatLocalDateTime } from "./time";
import type { CalendarEntryDto } from "@/types/calendar";

const entry: CalendarEntryDto = {
  id: "booking-1",
  kind: "BOOKING",
  status: "CONFIRMED",
  guestName: "João da Silva",
  guestContact: "joao@example.com",
  guestCpf: "529.982.247-25",
  guestAddress: "Rua das Flores, 123, Centro",
  modeId: "mode-day-use",
  startsAt: "2026-11-20T11:00:00.000Z",
  endsAt: "2026-11-20T23:00:00.000Z",
  quotedAmount: null,
  totalAmount: 800,
  paidAmount: 400,
  contractStatus: "PENDING",
  holdernesContractSignedAt: null,
  josielContractSignedAt: null,
  contractAcceptanceStatus: "NONE",
  contractAcceptanceExpiresAt: null,
  landlordAcceptedAt: null,
  contractAcceptedAt: null,
  contractAcceptedName: null,
  notes: null,
  createdById: "user-1",
  createdAt: "2026-11-18T12:00:00.000Z",
  updatedAt: "2026-11-18T12:00:00.000Z",
  mode: {
    id: "mode-day-use",
    code: "DAY_USE",
    name: "Day-use",
    defaultStart: "08:00",
    durationMinutes: 720,
    active: true,
  },
};

test("monta o novo modelo de contrato com os dados e valores da reserva", () => {
  const contract = buildContractText(entry);
  assert.match(contract, /CONTRATO DE LOCAÇÃO — ÍGAS BALNEÁRIO/);
  assert.match(contract, /LOCADOR: Holdernes Carvalho Serrão, CPF: 020\.894\.192-45/);
  assert.match(contract, /LOCATÁRIO\(A\): JOÃO DA SILVA, CPF: 529\.982\.247-25/);
  assert.match(contract, /MODALIDADE: DAY-USE/);
  assert.match(contract, /Check-in: 20\/11\/2026 \(SEXTA-FEIRA\) a partir das 08h/);
  assert.match(contract, /Check-out: 20\/11\/2026 \(SEXTA-FEIRA\) até 20h/);
  assert.match(contract, new RegExp(`Santarém/PA, ${formatLocalDateTime(new Date(), "d 'de' MMMM 'de' yyyy")}\\.`));
  assert.match(contract, /R\$\u00a0800,00 \(oitocentos reais\)/);
  assert.match(contract, /sinal de 50%, equivalente a R\$\u00a0400,00/);
  assert.match(contract, /O saldo de R\$\u00a0400,00 deverá ser pago no check-in/);
  const updatedTotalContract = buildContractText({ ...entry, totalAmount: 1400 });
  assert.match(updatedTotalContract, /sinal de 50%, equivalente a R\$\u00a0700,00/);
  assert.match(updatedTotalContract, /O saldo de R\$\u00a0700,00 deverá ser pago no check-in/);
  assert.doesNotMatch(contract, /Valor já pago|saldo restante/i);
  assert.match(contract, /Day-Use: disponível para acomodar até 30 \(trinta\) pessoas/);
  assert.match(contract, /Day-Use \+ Pernoite: disponível para acomodar até 24 \(vinte e quatro\) pessoas/);
  assert.match(contract, /Os quartos estarão disponíveis exclusivamente na modalidade DAY-USE \+ PERNOITE/);
  assert.match(contract, /GELADEIRA DE CONFIANÇA E COMODATO/);
  assert.match(contract, /Holdernes Carvalho Serrão\tJOÃO DA SILVA/);
  assert.match(contract, /CPF: 020\.894\.192-45\tCPF: 529\.982\.247-25/);
  assert.match(contract, /PRESERVAÇÃO DO IGARAPÉ E DAS COMPORTAS/);
  const pdf = createContractPdf(contract, "João da Silva");
  assert.equal(pdf.getNumberOfPages(), 1);
  assert.equal(Math.round(pdf.internal.pageSize.getWidth()), 210);
  assert.equal(Math.round(pdf.internal.pageSize.getHeight()), 297);
});

test("personaliza o modelo configurável e mantém cláusulas adicionadas", () => {
  const editedTemplate = defaultContractTemplate.replace(
    "1. IDENTIFICAÇÃO DAS PARTES",
    "CLÁUSULA ADICIONADA PELO PROPRIETÁRIO\n\n1. IDENTIFICAÇÃO DAS PARTES",
  );
  const personalized = personalizeContractText(editedTemplate, entry, contractLandlords[1]);

  assert.match(personalized, /CLÁUSULA ADICIONADA PELO PROPRIETÁRIO/);
  assert.match(personalized, /LOCADOR: Josiel Barreto de Lima Júnior, CPF: 707\.603\.812-91/);
  assert.match(personalized, /LOCATÁRIO\(A\): JOÃO DA SILVA, CPF: 529\.982\.247-25/);
  assert.match(personalized, /sinal de 50%, equivalente a R\$\u00a0400,00/);
  assert.doesNotMatch(personalized, /\[\[(?:LOCADOR|CLIENTE|MODALIDADE|DATA|HORA|CLAUSULA)_/);
});

test("destaca em negrito a capacidade e o rótulo de observação no PDF", () => {
  const output = createContractPdf(buildContractText(entry), "João da Silva").output();
  const fontForText = (text: string) => {
    const textIndex = output.indexOf(`(${text}) Tj`);
    return output.slice(0, textIndex).match(/\/F[12] 7\.2 Tf/g)?.at(-1);
  };

  assert.equal(fontForText("30"), "/F2 7.2 Tf");
  assert.equal(fontForText("24"), "/F2 7.2 Tf");
  assert.equal(fontForText("Obs:"), "/F2 7.2 Tf");
  assert.equal(fontForText("disponível"), "/F1 7.2 Tf");
});

test("personaliza o contrato salvo com o nome e CPF de cada locador", () => {
  const savedContract = buildContractText(entry).replace(
    "É expressamente proibida a 5ª pessoa em qualquer quarto",
    "Cláusula personalizada para Holdernes Carvalho Serrão",
  );
  const josielContract = personalizeContractText(savedContract, entry, contractLandlords[1]);
  const pdf = createContractPdf(josielContract, "João da Silva", undefined, contractLandlords[1]);
  const output = pdf.output();

  assert.match(josielContract, /LOCADOR: Josiel Barreto de Lima Júnior, CPF: 707\.603\.812-91/);
  assert.match(josielContract, /Josiel Barreto de Lima Júnior\tJOÃO DA SILVA/);
  assert.match(josielContract, /CPF: 707\.603\.812-91\tCPF: 529\.982\.247-25/);
  assert.match(josielContract, /Cláusula personalizada para Josiel Barreto de Lima Júnior/);
  assert.doesNotMatch(josielContract, /Holdernes Carvalho Serrão|020\.894\.192-45/);
  assert.match(output, /Josiel Barreto de Lima Júnior/);
  assert.match(output, /707\.603\.812-91/);
  assert.equal(pdf.getNumberOfPages(), 1);
});

test("nomeia o PDF do contrato com o nome do cliente, sem adicionar o locador", () => {
  assert.equal(contractPdfFilename("João da Silva"), "contrato-joao-da-silva.pdf");
});

test("mantém as edições do contrato e atualiza a data final conforme a reserva", () => {
  const savedText = buildContractText(entry)
    .replace(
      "Check-in: 20/11/2026 (SEXTA-FEIRA) a partir das 08h",
      "Check-in: 30/12/2026 (QUARTA-FEIRA) a partir das 08h",
    )
    .replace(
      "Check-out: 20/11/2026 (SEXTA-FEIRA) até 20h",
      "Check-out: 02/01/2027 (SÁBADO) até 08h",
    )
    .replace(
      "É expressamente proibida a 5ª pessoa em qualquer quarto",
      "É proibida a ocupação acima de quatro pessoas por quarto",
    )
    .replace(/Santarém\/PA, .+\./, "Santarém/PA, 16 de janeiro de 2027.");
  const updatedEntry: CalendarEntryDto = {
    ...entry,
    guestName: "Maria Oliveira",
    guestCpf: "123.456.789-09",
    startsAt: "2026-12-25T11:00:00.000Z",
    endsAt: "2026-12-28T11:00:00.000Z",
    totalAmount: 1500,
    paidAmount: 750,
    createdAt: "2026-12-01T12:00:00.000Z",
    mode: entry.mode ? { ...entry.mode, code: "OVERNIGHT", name: "Pernoite" } : null,
  };

  const personalized = personalizeContractText(savedText, updatedEntry);
  assert.match(personalized, /Check-in: 30\/12\/2026 \(QUARTA-FEIRA\) a partir das 08h/);
  assert.match(personalized, /Check-out: 02\/01\/2027 \(SÁBADO\) até 08h/);
  const generatedDate = formatLocalDateTime(new Date(), "d 'de' MMMM 'de' yyyy");
  assert.match(personalized, new RegExp(`Santarém/PA, ${generatedDate}\\.`));
  assert.match(personalized, /É proibida a ocupação acima de quatro pessoas por quarto/);
  assert.match(personalized, /LOCATÁRIO\(A\): JOÃO DA SILVA, CPF: 529\.982\.247-25/);
  assert.doesNotMatch(personalized, /Santarém\/PA, 16 de janeiro de 2027\./);
});

test("preserva contratos salvos sem placeholders em vez de reconstruí-los", () => {
  const oldContract = "CONTRATO DE LOCAÇÃO — ÍGAS\n\n1. IDENTIFICAÇÃO\n\n2. OBJETO\nTexto antigo";
  const contract = personalizeContractText(oldContract, entry);
  assert.equal(contract, oldContract);
});

test("mostra o aceite digital apenas do locatário e deixa a assinatura do locador em branco", () => {
  const pdf = createContractPdf(
    buildContractText(entry),
    "João da Silva",
    {
      landlordAcceptedAt: "2026-11-18T12:00:00.000Z",
      tenantAcceptedName: "João da Silva",
      tenantAcceptedAt: "2026-11-20T04:18:00.000Z",
    },
  );
  const output = pdf.output();

  assert.equal((output.match(/Documento aceito eletronicamente/g) ?? []).length, 1);
  assert.match(output, /Holdernes Carvalho Serrão/);
  assert.match(output, /João da Silva/);
  assert.match(output, /20\/11\/2026/);
  assert.doesNotMatch(output, /18\/11\/2026/);
  assert.doesNotMatch(output, /gov\.br|validar\.iti\.gov\.br/);
  assert.equal(pdf.getNumberOfPages(), 1);
});

test("não mostra aceite digital quando somente o locador aceitou", () => {
  const pdf = createContractPdf(
    buildContractText(entry),
    "João da Silva",
    {
      landlordAcceptedAt: "2026-11-18T12:00:00.000Z",
      tenantAcceptedName: null,
      tenantAcceptedAt: null,
    },
  );
  const output = pdf.output();

  assert.equal((output.match(/Documento aceito eletronicamente/g) ?? []).length, 0);
  assert.equal(pdf.getNumberOfPages(), 1);
});
