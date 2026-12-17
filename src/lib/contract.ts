import { jsPDF } from "jspdf";
import {
  formatLocalDateTime,
} from "@/lib/time";
import type { CalendarEntryDto } from "@/types/calendar";

const money = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const landlordName = "Holdernes Carvalho Serrão";
const landlordCpf = "020.894.192-45";

export const contractLandlords = [
  { id: "holdernes", name: landlordName, cpf: landlordCpf },
  { id: "josiel", name: "Josiel Barreto de Lima Júnior", cpf: "707.603.812-91" },
] as const;

export type ContractLandlord = (typeof contractLandlords)[number];

export type ContractEntryData = Pick<
  CalendarEntryDto,
  "guestName" | "guestCpf" | "startsAt" | "endsAt" | "totalAmount" | "paidAmount" | "createdAt"
> & {
  mode: Pick<NonNullable<CalendarEntryDto["mode"]>, "name" | "code"> | null;
};

export type ContractSignatureData = {
  landlordAcceptedAt: string | null;
  tenantAcceptedName: string | null;
  tenantAcceptedAt: string | null;
};

function underThousandInWords(value: number): string {
  const units = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
  const teens = ["dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
  const tens = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
  const hundreds = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

  if (value === 0) return "zero";
  if (value === 100) return "cem";
  if (value < 10) return units[value];
  if (value < 20) return teens[value - 10];
  if (value < 100) {
    const remainder = value % 10;
    return remainder ? `${tens[Math.floor(value / 10)]} e ${units[remainder]}` : tens[value / 10];
  }

  const remainder = value % 100;
  return remainder
    ? `${hundreds[Math.floor(value / 100)]} e ${underThousandInWords(remainder)}`
    : hundreds[value / 100];
}

function integerInWords(value: number): string {
  if (value < 1_000) return underThousandInWords(value);

  if (value < 1_000_000) {
    const thousands = Math.floor(value / 1_000);
    const remainder = value % 1_000;
    const prefix = thousands === 1 ? "mil" : `${underThousandInWords(thousands)} mil`;
    if (!remainder) return prefix;
    return `${prefix}${remainder < 100 || remainder % 100 === 0 ? " e " : " "}${underThousandInWords(remainder)}`;
  }

  const millions = Math.floor(value / 1_000_000);
  const remainder = value % 1_000_000;
  const prefix = `${integerInWords(millions)} ${millions === 1 ? "milhão" : "milhões"}`;
  if (!remainder) return prefix;
  return `${prefix}${remainder < 100 || remainder % 100 === 0 ? " e " : " "}${integerInWords(remainder)}`;
}

function currencyInWords(value: number): string {
  const cents = Math.round(Math.abs(value) * 100);
  const reais = Math.floor(cents / 100);
  const centavos = cents % 100;
  const reaisText = `${integerInWords(reais)} ${reais === 1 ? "real" : "reais"}`;

  if (!centavos) return reaisText;
  const centsText = `${integerInWords(centavos)} ${centavos === 1 ? "centavo" : "centavos"}`;
  return `${reaisText} e ${centsText}`;
}

function reservationDate(entry: ContractEntryData): string {
  return `${formatLocalDateTime(entry.startsAt, "dd/MM/yyyy")} (${formatLocalDateTime(entry.startsAt, "EEEE").toLocaleUpperCase("pt-BR")})`;
}

function checkInTime(entry: ContractEntryData): string {
  return `${formatLocalDateTime(entry.startsAt, "HH")}h`;
}

function checkOutDate(entry: ContractEntryData): string {
  return `${formatLocalDateTime(entry.endsAt, "dd/MM/yyyy")} (${formatLocalDateTime(entry.endsAt, "EEEE").toLocaleUpperCase("pt-BR")})`;
}

function contractModality(entry: ContractEntryData): string {
  if (entry.mode?.code === "OVERNIGHT") return "DAY-USE + PERNOITE";
  if (entry.mode?.code === "DAY_USE") return "DAY-USE";
  return entry.mode?.name.toLocaleUpperCase("pt-BR") ?? "[MODALIDADE]";
}

function paymentClause(entry: ContractEntryData): string {
  if (entry.totalAmount === null) {
    return "O valor total da locação e o sinal de 50% serão definidos entre LOCADOR e LOCATÁRIO(A). O valor restante deverá ser pago no check-in.";
  }
  const totalCents = Math.round(entry.totalAmount * 100);
  const depositCents = Math.round(totalCents / 2);
  const total = totalCents / 100;
  const deposit = depositCents / 100;
  const balance = (totalCents - depositCents) / 100;

  return `O valor total da locação é de ${money.format(total)} (${currencyInWords(total)}). Para confirmação da reserva, deverá ser pago sinal de 50%, equivalente a ${money.format(deposit)}. O saldo de ${money.format(balance)} deverá ser pago no check-in.`;
}

function signatureDate(entry: ContractEntryData): string {
  return `Santarém/PA, ${formatLocalDateTime(entry.createdAt, "d 'de' MMMM 'de' yyyy")}.`;
}

function signatureColumns(entry: ContractEntryData, landlord: ContractLandlord): [string, string, string] {
  return [
    `${landlord.name}\t${entry.guestName?.toLocaleUpperCase("pt-BR") || "[NOME DO LOCATÁRIO]"}`,
    `LOCADOR\tLOCATÁRIO(A)`,
    `CPF: ${landlord.cpf}\tCPF: ${entry.guestCpf || "[CPF NÃO INFORMADO]"}`,
  ];
}

export const defaultContractTemplate = [
    "CONTRATO DE LOCAÇÃO — ÍGAS BALNEÁRIO",
    "",
    "1. IDENTIFICAÇÃO DAS PARTES",
    "LOCADOR: [[LOCADOR_NOME]], CPF: [[LOCADOR_CPF]].",
    "LOCATÁRIO(A): [[CLIENTE_NOME]], CPF: [[CLIENTE_CPF]].",
    "MODALIDADE: [[MODALIDADE]].",
    "",
    "2. PERÍODO, CHECK-IN E CHECK-OUT",
    "Check-in: [[DATA_CHECKIN]] a partir das [[HORA_CHECKIN]]",
    "Check-out: [[DATA_CHECKOUT]] até [[HORA_CHECKOUT]]",
    "",
    "VALOR E CONDIÇÕES DE",
    "PAGAMENTO",
    "[[CLAUSULA_PAGAMENTO]]",
    "",
    "3. CAPACIDADE E UTILIZAÇÃO DO ESPAÇO",
    "Modalidade Day-Use: disponível para acomodar até 30 (trinta) pessoas, entre adultos e crianças.",
    "Modalidade Day-Use + Pernoite: disponível para acomodar até 24 (vinte e quatro) pessoas, entre adultos e crianças.",
    "Obs: Cada quarto possui lotação máxima de 04 pessoas. É expressamente proibida a 5ª pessoa em qualquer quarto, independentemente de ser criança ou adulto.",
    "As demais pessoas poderão se acomodar na maloca, sendo de responsabilidade de cada uma levar sua própria rede, lençóis e cordas para instalação e utilização.",
    "",
    "4. ESTRUTURA DISPONIBILIZA:",
    "• Área de lazer e churrasqueira;",
    "• Cozinha completa (geladeira, fogão, botija de gás, liquidificador, sanduicheira, pratos, talheres e panelas);",
    "• Cervejeira;",
    "• Smart TV Samsung 55” com controle remoto, YouTube Premium sem anúncios e Globoplay configurados;",
    "• Decodificador Vivensis;",
    "• Caixa de som JBL PartyBox 310;",
    "• Wi-Fi;",
    "• 10 jogos de mesas;",
    "• Bilhar;",
    "• 2 quartos, cada um com 1 cama de casal, 1 cama de solteiro, 1 rede e central de ar;",
    "• IMPORTANTE — MODALIDADE DAY-USE: OS QUARTOS NÃO SERÃO DISPONIBILIZADOS. Os quartos estarão disponíveis exclusivamente na modalidade DAY-USE + PERNOITE.",
    "",
    "5. RESPONSABILIDADES DO(A) LOCATÁRIO(A) E PROIBIÇÃO DE RETIRADA DE ITENS",
    "O(A) LOCATÁRIO(A) deverá zelar pelo imóvel, móveis, equipamentos, utensílios e demais itens disponibilizados, responsabilizando-se por danos, perdas ou avarias causados por si ou por seus convidados.",
    "Atenção: É proibido retirar qualquer utensílio ou item do ÍGAS Balneário no momento da saída, mesmo que temporariamente ou sob qualquer justificativa. Todos os itens deverão permanecer no local, garantindo que o espaço esteja completo e adequado para receber o próximo locatário.",
    "",
    "6. PRESERVAÇÃO DO IGARAPÉ E DAS COMPORTAS",
    "É proibido encher, secar, represar ou alterar o fluxo do igarapé. O(A) LOCATÁRIO(A) e seus convidados não poderão mexer, abrir, fechar ou alterar as comportas.",
    "",
    "7. CANCELAMENTO E ALTERAÇÃO DA DATA",
    "O sinal de 50% garante a exclusividade da data reservada e não será reembolsado em caso de cancelamento ou desistência por iniciativa do(a) LOCATÁRIO(A), podendo, a critério do LOCADOR e conforme disponibilidade, ser convertido em crédito para remarcação. Se o cancelamento ocorrer por iniciativa do LOCADOR, todos os valores pagos serão restituídos integralmente.",
    "",
    "8. DISPOSIÇÕES GERAIS E ACEITE",
    "O(A) LOCATÁRIO(A) declara ciência das condições deste contrato. O aceite poderá ocorrer por assinatura via GOV.",
    "",
    "9. GELADEIRA DE CONFIANÇA E COMODATO",
    "O ÍGAS disponibiliza cervejas, refrigerantes e picolés na modalidade de comodato. O(A) LOCATÁRIO(A) será responsável pela conferência dos produtos no check-in, pelo controle do consumo de seus convidados e pela prestação de contas no check-out, realizando o pagamento dos itens consumidos conforme tabela de preços vigente. Os produtos não consumidos deverão permanecer no estabelecimento.",
    "",
    "Santarém/PA, [[DATA_ASSINATURA]].",
    "",
    "________________________________________\t________________________________________",
    "[[LOCADOR_NOME]]\t[[CLIENTE_NOME]]",
    "LOCADOR\tLOCATÁRIO(A)",
    "CPF: [[LOCADOR_CPF]]\tCPF: [[CLIENTE_CPF]]",
  ].join("\n");

export function buildContractText(
  entry: ContractEntryData,
  landlord: ContractLandlord = contractLandlords[0],
): string {
  return personalizeContractText(defaultContractTemplate, entry, landlord);
}

export function personalizeContractText(
  contractText: string,
  entry: ContractEntryData,
  landlord: ContractLandlord = contractLandlords[0],
): string {
  if (
    contractText.startsWith("CONTRATO DE RESERVA\n")
    || /^2\. OBJETO$/m.test(contractText)
  ) {
    return buildContractText(entry, landlord);
  }

  const replacements: Record<string, string> = {
    "[[LOCADOR_NOME]]": landlord.name,
    "[[LOCADOR_CPF]]": landlord.cpf,
    "[[CLIENTE_NOME]]": (entry.guestName || "[NOME DO LOCATÁRIO]").toLocaleUpperCase("pt-BR"),
    "[[CLIENTE_CPF]]": entry.guestCpf || "[CPF NÃO INFORMADO]",
    "[[MODALIDADE]]": contractModality(entry),
    "[[DATA_CHECKIN]]": reservationDate(entry),
    "[[HORA_CHECKIN]]": checkInTime(entry),
    "[[DATA_CHECKOUT]]": checkOutDate(entry),
    "[[HORA_CHECKOUT]]": `${formatLocalDateTime(entry.endsAt, "HH")}h`,
    "[[CLAUSULA_PAGAMENTO]]": paymentClause(entry),
    "[[DATA_ASSINATURA]]": formatLocalDateTime(entry.createdAt, "d 'de' MMMM 'de' yyyy"),
  };
  const personalizedTemplate = Object.entries(replacements).reduce(
    (text, [placeholder, value]) => text.replaceAll(placeholder, value),
    contractText,
  );
  const signatures = signatureColumns(entry, landlord);
  const knownLandlordNames = contractLandlords.map((item) => item.name);
  const lines = personalizedTemplate
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => {
      if (line.startsWith("LOCATÁRIO(A):") || line.startsWith("LOCATÁRIO:")) {
        return `LOCATÁRIO(A): ${(entry.guestName || "[NOME DO LOCATÁRIO]").toLocaleUpperCase("pt-BR")}, CPF: ${entry.guestCpf || "[CPF NÃO INFORMADO]"}.`;
      }
      if (line.startsWith("LOCADOR:")) return `LOCADOR: ${landlord.name}, CPF: ${landlord.cpf}.`;
      if (line.startsWith("MODALIDADE:")) {
        return `MODALIDADE: ${contractModality(entry)}.`;
      }
      if (line.startsWith("Check-in:")) return `Check-in: ${reservationDate(entry)} a partir das ${checkInTime(entry)}`;
      if (line.startsWith("Check-out:")) {
        return `Check-out: ${checkOutDate(entry)} até ${formatLocalDateTime(entry.endsAt, "HH")}h`;
      }
      if (line.startsWith("O valor total da locação é de")) return paymentClause(entry);
      if (line.startsWith("Santarém/PA,")) return signatureDate(entry);
      if (knownLandlordNames.some((name) => line.startsWith(`${name}\t`))) return signatures[0];
      if (line.startsWith("LOCADOR\tLOCATÁRIO")) return signatures[1];
      if (/^CPF: [^\t]+\tCPF: /.test(line)) return signatures[2];
      return line;
    });
  return lines.join("\n");
}

export function createContractPdf(
  contractText: string,
  guestName: string,
  signatures?: ContractSignatureData,
  landlord: ContractLandlord = contractLandlords[0],
): jsPDF {
  const pdf = new jsPDF({ format: "a4", unit: "mm" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 11;
  const contentWidth = pageWidth - margin * 2;
  const maxY = pageHeight - 9;
  const columnGap = 8;
  let y = margin + 1;

  pdf.setProperties({ title: "Contrato de locação — ÍGAS", subject: guestName });
  pdf.setFillColor(255, 255, 255);
  pdf.setTextColor(0, 0, 0);

  function ensureSpace(height: number) {
    if (y + height > maxY) {
      pdf.addPage();
      y = margin;
    }
  }

  function writeRule(thickness = 0.35) {
    ensureSpace(2.5);
    y += 1.6;
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(thickness);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 2.2;
  }

  function writeText(text: string, size: number, bold: boolean, centered = false) {
    const fontSize = size;
    pdf.setTextColor(0, 0, 0);
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(fontSize);
    const lineHeight = fontSize * 0.41;
    const wrapped = pdf.splitTextToSize(text, contentWidth) as string[];
    for (const wrappedLine of wrapped) {
      ensureSpace(lineHeight);
      pdf.text(wrappedLine, centered ? pageWidth / 2 : margin, y, centered ? { align: "center" } : undefined);
      y += lineHeight;
    }
    y += bold ? 0.55 : 0.4;
  }

  function writeInlineParts(parts: { text: string; bold: boolean }[], size = 7.2) {
    const fontSize = size;
    const lineHeight = fontSize * 0.41;
    let x = margin;
    ensureSpace(lineHeight);

    for (const part of parts) {
      pdf.setTextColor(0, 0, 0);
      pdf.setFont("helvetica", part.bold ? "bold" : "normal");
      pdf.setFontSize(fontSize);
      const words = part.text.match(/\s+|\S+/g) ?? [];
      for (const word of words) {
        const isWhitespace = /^\s+$/.test(word);
        const width = pdf.getTextWidth(word);
        if (isWhitespace && x === margin) continue;
        if (!isWhitespace && x + width > pageWidth - margin) {
          y += lineHeight;
          ensureSpace(lineHeight);
          x = margin;
        }
        pdf.text(word, x, y);
        x += width;
      }
    }

    y += lineHeight + 0.5;
  }

  function writePartyLine(label: string, name: string, cpf: string) {
    writeInlineParts([
      { text: `${label}: `, bold: false },
      { text: name, bold: true },
      { text: ", CPF: ", bold: false },
      { text: `${cpf}.`, bold: true },
    ]);
  }

  function writeColumns(line: string) {
    const [left = "", right = ""] = line.split("\t");
    const columnWidth = (contentWidth - columnGap) / 2;
    const isNameRow = left === landlord.name;
    const isCpfRow = left.startsWith(`CPF: ${landlord.cpf}`);
    pdf.setFont("helvetica", isNameRow ? "bold" : "normal");
    pdf.setFontSize(7.2);
    const leftLines = pdf.splitTextToSize(left, columnWidth) as string[];
    const rightLines = pdf.splitTextToSize(right, columnWidth) as string[];
    const lineHeight = 3.1;

    for (let index = 0; index < Math.max(leftLines.length, rightLines.length); index += 1) {
      ensureSpace(lineHeight);
      if (isCpfRow) {
        const leftCpf = leftLines[index]?.match(/^(CPF: )(.+)$/);
        const rightCpf = rightLines[index]?.match(/^(CPF: )(.+)$/);
        if (leftCpf) {
          pdf.setFont("helvetica", "normal");
          pdf.text(leftCpf[1], margin, y);
          const cpfX = margin + pdf.getTextWidth(leftCpf[1]);
          pdf.setFont("helvetica", "bold");
          pdf.text(leftCpf[2], cpfX, y);
        }
        if (rightCpf) {
          const rightX = margin + columnWidth + columnGap;
          pdf.setFont("helvetica", "normal");
          pdf.text(rightCpf[1], rightX, y);
          const cpfX = rightX + pdf.getTextWidth(rightCpf[1]);
          pdf.setFont("helvetica", "bold");
          pdf.text(rightCpf[2], cpfX, y);
        }
      } else {
        pdf.setFont("helvetica", isNameRow ? "bold" : "normal");
        if (leftLines[index]) pdf.text(leftLines[index], margin, y);
        if (rightLines[index]) pdf.text(rightLines[index], margin + columnWidth + columnGap, y);
      }
      y += lineHeight;
    }
  }

  function writeSignatureBlock(
    nameLine: string,
    labelLine: string,
    cpfLine: string,
    contactLine: string,
    signatureData?: ContractSignatureData,
  ) {
    const [leftName = "", rightName = ""] = nameLine.split("\t");
    const [leftLabel = "", rightLabel = ""] = labelLine.split("\t");
    const [leftCpf = "", rightCpf = ""] = cpfLine.split("\t");
    const columnWidth = (contentWidth - columnGap) / 2;
    const rightColumnX = margin + columnWidth + columnGap;
    const tenantStamp = signatureData?.tenantAcceptedAt && signatureData.tenantAcceptedName
      ? {
          title: "Documento aceito eletronicamente",
          name: signatureData.tenantAcceptedName,
          acceptedAt: signatureData.tenantAcceptedAt,
        }
      : null;
    const tenantNameLines = tenantStamp
      ? pdf.splitTextToSize(tenantStamp.name, columnWidth - 4) as string[]
      : [];
    const tenantDateY = tenantStamp ? 5 + tenantNameLines.length * 2.5 + 1.5 : 0;
    const signatureTop = tenantStamp
      ? tenantDateY + 2
      : 8;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7.5);
    const leftNameLines = pdf.splitTextToSize(leftName, columnWidth - 4) as string[];
    const rightNameLines = pdf.splitTextToSize(rightName, columnWidth - 4) as string[];
    const nameLineCount = Math.max(leftNameLines.length, rightNameLines.length);
    const labelOffset = nameLineCount * 3 + 1.5;
    const blockHeight = signatureTop + 4.5 + labelOffset + 4.5 + 4.5 + 4;

    ensureSpace(blockHeight);
    function writeAcceptanceStamp(
      stamp: { title: string; acceptedAt: string } | null,
      nameLines: string[],
      columnX: number,
      dateY: number,
    ) {
      if (!stamp) return;
      const signatureCenter = columnX + columnWidth / 2;
      pdf.setTextColor(25, 25, 25);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7);
      pdf.text(stamp.title, signatureCenter, y + 2, { align: "center" });
      pdf.setFont("helvetica", "bold");
      pdf.text(nameLines, signatureCenter, y + 5, { align: "center" });
      pdf.setFontSize(6.5);
      pdf.text(
        `Data e horário: ${formatLocalDateTime(stamp.acceptedAt, "dd/MM/yyyy 'às' HH:mm")}`,
        signatureCenter,
        y + dateY,
        { align: "center" },
      );
    }
    writeAcceptanceStamp(tenantStamp, tenantNameLines, rightColumnX, tenantDateY);

    const adjustedLineY = y + signatureTop;
    const adjustedNameY = adjustedLineY + 4.5;
    const adjustedLabelY = adjustedNameY + labelOffset;
    const adjustedCpfY = adjustedLabelY + 4.5;
    const adjustedContactY = adjustedCpfY + 4.5;

    pdf.setDrawColor(55, 55, 55);
    pdf.setLineWidth(0.18);
    pdf.line(margin + 2, adjustedLineY, margin + columnWidth - 2, adjustedLineY);
    pdf.line(rightColumnX + 2, adjustedLineY, rightColumnX + columnWidth - 2, adjustedLineY);

    pdf.setTextColor(25, 25, 25);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7.5);
    pdf.text(leftNameLines, margin + columnWidth / 2, adjustedNameY, { align: "center" });
    pdf.text(rightNameLines, rightColumnX + columnWidth / 2, adjustedNameY, { align: "center" });

    pdf.setTextColor(25, 25, 25);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.2);
    pdf.text(leftLabel, margin + columnWidth / 2, adjustedLabelY, { align: "center" });
    pdf.text(rightLabel, rightColumnX + columnWidth / 2, adjustedLabelY, { align: "center" });

    pdf.setTextColor(25, 25, 25);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.text(leftCpf, margin + columnWidth / 2, adjustedCpfY, { align: "center" });
    pdf.text(rightCpf, rightColumnX + columnWidth / 2, adjustedCpfY, { align: "center" });

    pdf.setFontSize(6.5);
    pdf.text(contactLine, pageWidth / 2, adjustedContactY, { align: "center" });
    pdf.setTextColor(0, 0, 0);
    pdf.setDrawColor(0, 0, 0);
    y = adjustedContactY + 4;
  }

  const lines = contractText.replace(/\r\n/g, "\n").split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^_+\t_+$/.test(line) && lines[index + 1]?.includes("\t") && lines[index + 2]?.includes("\t") && lines[index + 3]?.includes("\t")) {
      writeSignatureBlock(
        lines[index + 1],
        lines[index + 2],
        lines[index + 3],
        lines[index + 5] ?? "",
        signatures,
      );
      index += 5;
      continue;
    }

    const partyLine = /^(LOCADOR|LOCATÁRIO\(A\)): (.+), CPF: (.+)\.$/.exec(line);
    if (partyLine) {
      writePartyLine(partyLine[1], partyLine[2], partyLine[3]);
      continue;
    }
    if (line.startsWith("• ")) {
      const isImportant = line.includes("IMPORTANTE — MODALIDADE DAY-USE");
      const fontSize = 7.2;
      const lineHeight = fontSize * 0.41;
      const text = line.slice(2);
      const indent = 3;
      pdf.setFontSize(fontSize);
      pdf.setTextColor(isImportant ? 255 : 0, 0, 0);
      pdf.setFont("helvetica", isImportant ? "bold" : "normal");
      const wrapped = pdf.splitTextToSize(text, contentWidth - indent) as string[];
      for (let lineIndex = 0; lineIndex < wrapped.length; lineIndex += 1) {
        ensureSpace(lineHeight);
        pdf.text(lineIndex === 0 ? "•" : "", margin, y);
        pdf.text(wrapped[lineIndex], margin + indent, y);
        y += lineHeight;
      }
      y += 0.5;
      pdf.setTextColor(0, 0, 0);
      if (isImportant) writeRule();
      continue;
    }
    if (line.includes("\t")) {
      writeColumns(line);
      continue;
    }
    const capacityLine = /^(Modalidade Day-Use(?: \+ Pernoite)?: disponível para acomodar até )(.+? pessoas)(, entre adultos e crianças\.)$/.exec(line);
    if (capacityLine) {
      writeInlineParts([
        { text: capacityLine[1], bold: false },
        { text: capacityLine[2], bold: true },
        { text: capacityLine[3], bold: false },
      ]);
      continue;
    }
    if (line.startsWith("Obs:")) {
      writeInlineParts([
        { text: "Obs:", bold: true },
        { text: line.slice("Obs:".length), bold: false },
      ]);
      continue;
    }
    if (!line.trim()) {
      y += 3;
      continue;
    }

    const isTitle = index === 0;
    const isPaymentHeading = line === "VALOR E CONDIÇÕES DE" || line === "PAGAMENTO";
    const isSection = /^\d+\.\s/.test(line) || isPaymentHeading;
    const isSignatureDate = line.startsWith("Santarém/PA,");
    writeText(
      line,
      isTitle ? 12 : isPaymentHeading ? 9 : isSection ? 8 : 7.2,
      isTitle || isSection,
      isTitle || isSignatureDate,
    );
    if (isTitle) y += 4;

    if (
      line.startsWith("MODALIDADE:")
      ||       line.startsWith("Check-out:")
      || line.startsWith("O valor total da locação")
      || line.startsWith("O valor total da locação e o sinal")
      || line.startsWith("As demais pessoas")
      || line.startsWith("Atenção:")
      || line.startsWith("É proibido encher")
      || line.startsWith("O sinal de 50% garante")
      || line.startsWith("O(A) LOCATÁRIO(A) declara")
    ) {
      writeRule(line.startsWith("Check-out:") ? 0.8 : 0.35);
    }
  }

  return pdf;
}

export async function downloadContractPdf(
  contractText: string,
  guestName: string,
  landlord: ContractLandlord = contractLandlords[0],
): Promise<void> {
  const pdf = createContractPdf(contractText, guestName, undefined, landlord);
  await pdf.save(`contrato-${contractPdfFilename(guestName)}`, {
    returnPromise: true,
  });
}

export function contractPdfFilename(guestName: string): string {
  const filename = guestName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  return `contrato-${filename || "reserva"}.pdf`;
}
