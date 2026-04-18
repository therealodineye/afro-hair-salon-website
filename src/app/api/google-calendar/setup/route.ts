import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { setupCalendarWatch } from "@/lib/google-calendar";

export const dynamic = "force-dynamic";

// Admin-only: registers (or renews) the Google Calendar push-notification channel.
export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Ikke autorisert" }, { status: 401 });
  }

  const baseUrl = process.env.NEXTAUTH_URL;
  if (!baseUrl) {
    return NextResponse.json({ error: "NEXTAUTH_URL not set" }, { status: 500 });
  }

  try {
    const expiresAt = await setupCalendarWatch(baseUrl);
    return NextResponse.json({ ok: true, expiresAt: expiresAt.toISOString() });
  } catch (err) {
    console.error("[Google Calendar] Setup failed:", err);
    return NextResponse.json(
      { error: (err as Error).message ?? "Ukjent feil" },
      { status: 500 }
    );
  }
}
