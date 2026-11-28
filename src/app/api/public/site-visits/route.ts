import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { requireUser } from "@/lib/auth-helpers";
import { getPrisma } from "@/lib/prisma";
import { formatLocalDateTime } from "@/lib/time";

const visitorCookieName = "igas_client_visitor";
const visitorCookiePattern = /^[a-f0-9]{64}$/;
let lastVisitorCleanupMonth: string | null = null;
let visitorCleanupPromise: Promise<void> | null = null;

function dateColumn(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

async function cleanupPreviousMonths(currentMonth: string) {
  if (lastVisitorCleanupMonth === currentMonth) return;

  if (visitorCleanupPromise) {
    await visitorCleanupPromise;
    if (lastVisitorCleanupMonth === currentMonth) return;
  }

  const cleanup = getPrisma()
    .clientSiteVisitorDay.deleteMany({
      where: { visitedOn: { lt: dateColumn(`${currentMonth}-01`) } },
    })
    .then(() => {
      lastVisitorCleanupMonth = currentMonth;
    });
  visitorCleanupPromise = cleanup;

  try {
    await cleanup;
  } finally {
    if (visitorCleanupPromise === cleanup) visitorCleanupPromise = null;
  }
}

export async function POST() {
  try {
    const cookieStore = await cookies();
    const existingToken = cookieStore.get(visitorCookieName)?.value;
    const hasValidToken =
      existingToken !== undefined && visitorCookiePattern.test(existingToken);
    const visitorToken = hasValidToken
      ? existingToken
      : randomBytes(32).toString("hex");
    const visitorHash = createHash("sha256").update(visitorToken).digest("hex");
    const today = formatLocalDateTime(new Date(), "yyyy-MM-dd");
    const visitedOn = dateColumn(today);

    await cleanupPreviousMonths(today.slice(0, 7));
    await getPrisma().clientSiteVisitorDay.upsert({
      where: {
        visitorHash_visitedOn: { visitorHash, visitedOn },
      },
      create: { visitorHash, visitedOn },
      update: {},
    });

    const response = NextResponse.json(
      { recorded: true },
      { headers: { "Cache-Control": "no-store" } },
    );
    if (!hasValidToken) {
      response.cookies.set(visitorCookieName, visitorToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 365 * 24 * 60 * 60,
      });
    }
    return response;
  } catch (error) {
    return apiError(error);
  }
}

export async function GET() {
  try {
    await requireUser();
    const todayKey = formatLocalDateTime(new Date(), "yyyy-MM-dd");
    const [year, month] = todayKey.slice(0, 7).split("-").map(Number);
    const monthStart = dateColumn(`${todayKey.slice(0, 7)}-01`);
    const nextMonthStart = new Date(Date.UTC(year, month, 1));
    const today = dateColumn(todayKey);
    const prisma = getPrisma();
    const [todayVisitors, monthVisitors] = await Promise.all([
      prisma.clientSiteVisitorDay.count({ where: { visitedOn: today } }),
      prisma.clientSiteVisitorDay.groupBy({
        by: ["visitorHash"],
        where: {
          visitedOn: { gte: monthStart, lt: nextMonthStart },
        },
      }),
    ]);

    return NextResponse.json(
      { today: todayVisitors, month: monthVisitors.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
