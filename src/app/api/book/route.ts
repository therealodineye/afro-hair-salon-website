import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import {
  addMinutes,
  isBefore,
  isAfter,
  startOfDay,
  endOfDay,
  getDay,
} from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { sendBookingEmails } from "@/lib/email";
import { withDateLock } from "@/lib/booking-lock";
import { rateLimit, getIP } from "@/lib/rate-limit";
import { format } from "date-fns";
import { createCalendarEvent } from "@/lib/google-calendar";

const TZ = "Europe/Oslo";
const OPEN_HOUR = 9;
const CLOSE_HOUR = 18;

const bookingSchema = z.object({
  serviceId: z.string().min(1),
  date: z.string().min(1),
  clientName: z.string().min(2).max(100),
  clientEmail: z.string().email().max(254),
  clientPhone: z.string().min(5).max(30),
  notes: z.string().max(1000).optional(),
});

export async function POST(request: NextRequest) {
  // Rate limit: max 5 bookings per IP per hour
  const { allowed } = rateLimit(`book:${getIP(request)}`, 5, 60 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json(
      { error: "For mange forespørsler. Prøv igjen om en time." },
      { status: 429 }
    );
  }

  const body = await request.json();
  const parsed = bookingSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Ugyldig data", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const {
    serviceId,
    date: dateStr,
    clientName,
    clientEmail,
    clientPhone,
    notes,
  } = parsed.data;

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service) {
    return NextResponse.json({ error: "Tjeneste ikke funnet" }, { status: 404 });
  }

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    return NextResponse.json({ error: "Ugyldig dato" }, { status: 400 });
  }

  // ── Server-side business hours validation ───────────────────────────────────
  // Reject bookings in the past
  if (isBefore(date, new Date())) {
    return NextResponse.json(
      { error: "Kan ikke booke i fortiden." },
      { status: 400 }
    );
  }

  // Resolve the booking time in Oslo timezone
  const osloDate = toZonedTime(date, TZ);
  const dayOfWeek = getDay(osloDate); // 0 = Sunday

  // Closed on Sundays
  if (dayOfWeek === 0) {
    return NextResponse.json(
      { error: "Vi er stengt på søndager." },
      { status: 400 }
    );
  }

  // Must start at or after opening time
  const openTime = fromZonedTime(
    new Date(
      osloDate.getFullYear(),
      osloDate.getMonth(),
      osloDate.getDate(),
      OPEN_HOUR,
      0,
      0
    ),
    TZ
  );

  // Must end at or before closing time
  const closeTime = fromZonedTime(
    new Date(
      osloDate.getFullYear(),
      osloDate.getMonth(),
      osloDate.getDate(),
      CLOSE_HOUR,
      0,
      0
    ),
    TZ
  );

  const duration = service.duration;
  const slotEnd = addMinutes(date, duration);

  if (isBefore(date, openTime) || isAfter(slotEnd, closeTime)) {
    return NextResponse.json(
      { error: "Timen faller utenfor åpningstidene (09:00–18:00)." },
      { status: 400 }
    );
  }
  // ────────────────────────────────────────────────────────────────────────────

  // Lock per day so the check+insert is serialised for concurrent requests
  const dateKey = format(date, "yyyy-MM-dd");

  const result = await withDateLock(dateKey, async () => {
    // Only look at appointments on the same day to keep the query small
    const existing = await prisma.appointment.findMany({
      where: {
        status: { not: "CANCELLED" },
        date: {
          gte: startOfDay(date),
          lte: endOfDay(date),
        },
      },
    });

    const hasConflict = existing.some((appt) => {
      const apptEnd = addMinutes(new Date(appt.date), appt.duration);
      return isBefore(date, apptEnd) && isAfter(slotEnd, new Date(appt.date));
    });

    if (hasConflict) return { conflict: true } as const;

    const appointment = await prisma.appointment.create({
      data: {
        clientName,
        clientEmail,
        clientPhone,
        serviceId,
        date,
        duration,
        notes,
        status: "PENDING",
      },
    });

    return { conflict: false, appointment } as const;
  });

  if (result.conflict) {
    return NextResponse.json(
      { error: "Denne tiden er ikke lenger tilgjengelig. Velg en annen tid." },
      { status: 409 }
    );
  }

  // Send emails — failure must not break the booking
  try {
    await sendBookingEmails(
      clientEmail,
      clientName,
      clientPhone,
      service.name,
      date,
      duration
    );
  } catch (emailError) {
    console.error("Email sending failed:", emailError);
  }

  // Create a Google Calendar event — failure must not break the booking
  try {
    const googleEventId = await createCalendarEvent(
      result.appointment.id,
      service.name,
      clientName,
      date,
      duration,
      notes
    );
    if (googleEventId) {
      await prisma.appointment.update({
        where: { id: result.appointment.id },
        data: { googleEventId },
      });
    }
  } catch (calError) {
    console.error("Google Calendar event creation failed:", calError);
  }

  return NextResponse.json({ appointment: result.appointment }, { status: 201 });
}
