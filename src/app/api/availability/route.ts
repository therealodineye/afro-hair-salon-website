import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { addMinutes, isBefore, isAfter, getDay } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { rateLimit, getIP } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const TZ = "Europe/Oslo";
const OPEN_HOUR = 9;
const CLOSE_HOUR = 18;
const SLOT_INTERVAL = 30; // minutes

/** Build a Date representing h:mm in Oslo timezone, returned as UTC */
function osloTime(year: number, month: number, day: number, hour: number, minute: number): Date {
  return fromZonedTime(new Date(year, month, day, hour, minute, 0, 0), TZ);
}

export async function GET(request: NextRequest) {
  // Rate limit — 60 lookups per minute per IP
  const { allowed } = rateLimit(`avail:${getIP(request)}`, 60, 60 * 1000);
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const dateStr = searchParams.get("date");   // expects YYYY-MM-DD
  const serviceId = searchParams.get("serviceId");

  if (!dateStr || !serviceId) {
    return NextResponse.json({ error: "Mangler dato eller serviceId" }, { status: 400 });
  }

  // Validate serviceId is a non-empty string (UUID-ish)
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(serviceId)) {
    return NextResponse.json({ error: "Ugyldig serviceId" }, { status: 400 });
  }

  // Parse the plain date — no timezone ambiguity
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return NextResponse.json({ error: "Ugyldig datoformat, forventet YYYY-MM-DD" }, { status: 400 });
  }
  const [year, month, day] = parts;

  const osloMidnight = osloTime(year, month - 1, day, 0, 0);
  const dayOfWeek = getDay(osloMidnight);

  if (dayOfWeek === 0) return NextResponse.json({ slots: [] });
  if (osloMidnight < new Date()) return NextResponse.json({ slots: [] });

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service) {
    return NextResponse.json({ error: "Tjeneste ikke funnet" }, { status: 404 });
  }

  const serviceDuration = service.duration;
  const openTime = osloTime(year, month - 1, day, OPEN_HOUR, 0);
  const closeTime = osloTime(year, month - 1, day, CLOSE_HOUR, 0);

  const appointments = await prisma.appointment.findMany({
    where: {
      date: { gte: openTime, lt: closeTime },
      status: { not: "CANCELLED" },
    },
  });

  const occupied: Array<{ start: Date; end: Date }> = appointments.map((a) => ({
    start: new Date(a.date),
    end: addMinutes(new Date(a.date), a.duration),
  }));

  const slots: string[] = [];
  let current = openTime;

  while (
    isBefore(addMinutes(current, serviceDuration), closeTime) ||
    addMinutes(current, serviceDuration).getTime() === closeTime.getTime()
  ) {
    const slotEnd = addMinutes(current, serviceDuration);
    const isOccupied = occupied.some(
      (occ) => isBefore(current, occ.end) && isAfter(slotEnd, occ.start)
    );
    if (!isOccupied) slots.push(current.toISOString());
    current = addMinutes(current, SLOT_INTERVAL);
  }

  return NextResponse.json({ slots });
}
