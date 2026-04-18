import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCalendarStatus } from "@/lib/google-calendar";

export const dynamic = "force-dynamic";

// Admin-only: returns the current Google Calendar connection status.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Ikke autorisert" }, { status: 401 });
  }

  const status = await getCalendarStatus();
  return NextResponse.json(status);
}
