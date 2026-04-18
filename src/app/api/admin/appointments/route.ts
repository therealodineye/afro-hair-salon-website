import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { sendStatusEmail } from "@/lib/email";
import { confirmCalendarEvent, deleteCalendarEvent } from "@/lib/google-calendar";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Ikke autorisert" }, { status: 401 });

  const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const appointments = await prisma.appointment.findMany({
    orderBy: { date: "asc" },
    where: { date: { gte: from } },
  });

  const serviceIds = Array.from(new Set(appointments.map((a) => a.serviceId)));
  const services = await prisma.service.findMany({
    where: { id: { in: serviceIds } },
  });
  const serviceMap = Object.fromEntries(services.map((s) => [s.id, s.name]));

  return NextResponse.json({
    appointments: appointments.map((a) => ({
      ...a,
      serviceName:
        a.source === "google_calendar"
          ? a.notes ?? "Google Kalender — opptatt"
          : (serviceMap[a.serviceId] ?? "Ukjent"),
    })),
  });
}

const patchSchema = z.object({
  id: z.string().uuid("Ugyldig appointment ID"),
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED"]),
});

export async function PATCH(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Ikke autorisert" }, { status: 401 });

  const body = await request.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Ugyldig data" },
      { status: 400 }
    );
  }

  const { id, status } = parsed.data;

  const updated = await prisma.appointment.update({
    where: { id },
    data: { status },
  });

  // Email notification for website bookings only
  if ((status === "CONFIRMED" || status === "CANCELLED") && updated.source === "website") {
    try {
      const service = await prisma.service.findUnique({
        where: { id: updated.serviceId },
      });
      if (service) {
        await sendStatusEmail(
          updated.clientEmail,
          updated.clientName,
          service.name,
          new Date(updated.date),
          status as "CONFIRMED" | "CANCELLED"
        );
      }
    } catch (emailError) {
      console.error("Status email failed:", emailError);
    }
  }

  // Sync status change to Google Calendar
  if (updated.googleEventId) {
    try {
      if (status === "CONFIRMED") {
        await confirmCalendarEvent(updated.googleEventId);
      } else if (status === "CANCELLED") {
        await deleteCalendarEvent(updated.googleEventId);
      }
    } catch (calError) {
      console.error("Google Calendar sync failed:", calError);
    }
  }

  return NextResponse.json({ appointment: updated });
}
