import { NextRequest, NextResponse } from "next/server";
import { setupCalendarWatch } from "@/lib/google-calendar";

export const dynamic = "force-dynamic";

// Called by a server cron job every 5 days to keep the webhook alive.
// Protected by CRON_SECRET so only the server can trigger it.
export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const baseUrl = process.env.NEXTAUTH_URL;
  if (!baseUrl) {
    return NextResponse.json({ error: "NEXTAUTH_URL not set" }, { status: 500 });
  }

  try {
    const expiresAt = await setupCalendarWatch(baseUrl);
    console.log("[Cron] Webhook renewed, expires:", expiresAt.toISOString());
    return NextResponse.json({ ok: true, expiresAt: expiresAt.toISOString() });
  } catch (err) {
    console.error("[Cron] Webhook renewal failed:", err);
    return NextResponse.json(
      { error: (err as Error).message ?? "Unknown error" },
      { status: 500 }
    );
  }
}
