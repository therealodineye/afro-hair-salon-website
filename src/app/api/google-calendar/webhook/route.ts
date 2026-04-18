import { NextRequest, NextResponse } from "next/server";
import { syncCalendarChanges } from "@/lib/google-calendar";

/**
 * Google Calendar push notification endpoint.
 *
 * Google sends a POST here whenever any event on the watched calendar changes.
 * The body is empty — the notification is just a "something changed" signal.
 * We verify the shared token and then do an incremental sync to fetch actual changes.
 *
 * Docs: https://developers.google.com/calendar/api/guides/push
 */
export async function POST(request: NextRequest) {
  // Verify that this notification came from our registered watch channel
  const channelToken = request.headers.get("x-goog-channel-token");
  const expectedToken = process.env.GOOGLE_WEBHOOK_TOKEN;

  if (expectedToken && channelToken !== expectedToken) {
    console.warn("[Google Calendar] Webhook received with invalid token");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Resource state can be "sync" (initial handshake) or "exists"/"not_exists" (change)
  const resourceState = request.headers.get("x-goog-resource-state");
  if (resourceState === "sync") {
    // This is Google's initial verification ping — just acknowledge it
    return new NextResponse(null, { status: 200 });
  }

  try {
    await syncCalendarChanges();
  } catch (err) {
    console.error("[Google Calendar] Sync after webhook failed:", err);
    // Still return 200 so Google doesn't retry aggressively
  }

  return new NextResponse(null, { status: 200 });
}
