/**
 * Google Calendar integration for Constance Hair Art.
 *
 * Bidirectional sync:
 *  Site → Calendar  : bookings create/update/delete events on the connected calendar.
 *  Calendar → Site  : manual events on the calendar are synced to the DB as blocked slots.
 *
 * Auth: OAuth 2.0 with a long-lived refresh token stored in SystemConfig.
 * Push notifications: Google Calendar sends a POST to /api/google-calendar/webhook
 *   whenever the calendar changes. We then call events.list with a sync token to get
 *   the actual changes.
 */

import { google, calendar_v3 } from "googleapis";
import prisma from "@/lib/prisma";

// Tag added to all events created by this system so we can skip them during sync
const SOURCE_MARKER = "hair-art-booking";

function buildOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.NEXTAUTH_URL}/api/google-calendar/oauth/callback`
  );
}

/** Returns an authenticated calendar client, or null if not connected. */
async function getCalendar() {
  const record = await prisma.systemConfig.findUnique({
    where: { key: "google_refresh_token" },
  });
  if (!record) return null;

  const auth = buildOAuth2Client();
  auth.setCredentials({ refresh_token: record.value });
  return google.calendar({ version: "v3", auth });
}

function calendarId() {
  return process.env.GOOGLE_CALENDAR_ID || "primary";
}

// ─── Site → Calendar ─────────────────────────────────────────────────────────

/**
 * Creates a Google Calendar event for a new booking.
 * Returns the Google event ID, or null if Calendar is not connected / call fails.
 */
export async function createCalendarEvent(
  appointmentId: string,
  serviceName: string,
  clientName: string,
  date: Date,
  duration: number,
  notes?: string | null
): Promise<string | null> {
  const cal = await getCalendar();
  if (!cal) return null;

  try {
    const endDate = new Date(date.getTime() + duration * 60_000);
    const event = await cal.events.insert({
      calendarId: calendarId(),
      requestBody: {
        summary: `${serviceName} — ${clientName}`,
        description: notes || undefined,
        start: { dateTime: date.toISOString(), timeZone: "Europe/Oslo" },
        end: { dateTime: endDate.toISOString(), timeZone: "Europe/Oslo" },
        status: "tentative", // shows as tentative until admin confirms
        extendedProperties: {
          private: { source: SOURCE_MARKER, appointmentId },
        },
      },
    });
    return event.data.id ?? null;
  } catch (err) {
    console.error("[Google Calendar] createEvent failed:", err);
    return null;
  }
}

/**
 * Marks an event as confirmed (shown as a solid block on the calendar).
 */
export async function confirmCalendarEvent(googleEventId: string): Promise<void> {
  const cal = await getCalendar();
  if (!cal) return;
  try {
    await cal.events.patch({
      calendarId: calendarId(),
      eventId: googleEventId,
      requestBody: { status: "confirmed", colorId: "2" }, // sage green
    });
  } catch (err) {
    console.error("[Google Calendar] confirmEvent failed:", err);
  }
}

/**
 * Deletes a calendar event when an appointment is cancelled.
 */
export async function deleteCalendarEvent(googleEventId: string): Promise<void> {
  const cal = await getCalendar();
  if (!cal) return;
  try {
    await cal.events.delete({ calendarId: calendarId(), eventId: googleEventId });
  } catch (err) {
    console.error("[Google Calendar] deleteEvent failed:", err);
  }
}

// ─── Calendar → Site (sync) ───────────────────────────────────────────────────

/**
 * Fetches incremental changes from Google Calendar and upserts blocked slots in the DB.
 * Called by the webhook handler every time Google signals a change.
 */
export async function syncCalendarChanges(): Promise<void> {
  const cal = await getCalendar();
  if (!cal) return;

  const syncTokenRecord = await prisma.systemConfig.findUnique({
    where: { key: "google_sync_token" },
  });

  const params: calendar_v3.Params$Resource$Events$List = {
    calendarId: calendarId(),
    showDeleted: true,
    singleEvents: true,
  };

  if (syncTokenRecord) {
    params.syncToken = syncTokenRecord.value;
  } else {
    // First run — only look at upcoming events
    params.timeMin = new Date().toISOString();
    params.orderBy = "startTime";
  }

  let response;
  try {
    response = await cal.events.list(params);
  } catch (err: unknown) {
    // 410 = sync token expired; clear it so next run does a full fetch
    if ((err as { code?: number }).code === 410) {
      await prisma.systemConfig.delete({ where: { key: "google_sync_token" } }).catch(() => {});
      console.warn("[Google Calendar] Sync token expired, will re-sync on next webhook.");
      return;
    }
    throw err;
  }

  const events = response.data.items ?? [];

  for (const event of events) {
    // Skip events that were created by our own system
    if (event.extendedProperties?.private?.source === SOURCE_MARKER) continue;
    // Skip all-day events (no dateTime)
    if (!event.start?.dateTime || !event.end?.dateTime) continue;

    const googleEventId = event.id!;
    const start = new Date(event.start.dateTime);
    const end = new Date(event.end.dateTime);
    const durationMins = Math.round((end.getTime() - start.getTime()) / 60_000);

    if (event.status === "cancelled") {
      // Free the slot by cancelling the corresponding DB appointment
      await prisma.appointment.updateMany({
        where: { googleEventId, source: "google_calendar" },
        data: { status: "CANCELLED" },
      });
    } else {
      const existing = await prisma.appointment.findFirst({
        where: { googleEventId },
      });

      if (existing) {
        // Update time if the event was moved
        await prisma.appointment.update({
          where: { id: existing.id },
          data: { date: start, duration: durationMins, status: "CONFIRMED" },
        });
      } else {
        // Create a new blocked slot
        await prisma.appointment.create({
          data: {
            clientName: event.summary ?? "Google Kalender — opptatt",
            clientEmail: "calendar@block.local",
            clientPhone: "-",
            serviceId: "google-calendar-block",
            date: start,
            duration: durationMins,
            status: "CONFIRMED",
            source: "google_calendar",
            googleEventId,
            notes: event.summary ?? undefined,
          },
        });
      }
    }
  }

  // Persist the new sync token for the next incremental call
  if (response.data.nextSyncToken) {
    await prisma.systemConfig.upsert({
      where: { key: "google_sync_token" },
      create: { key: "google_sync_token", value: response.data.nextSyncToken },
      update: { value: response.data.nextSyncToken },
    });
  }
}

// ─── OAuth helpers ────────────────────────────────────────────────────────────

export function getAuthUrl(): string {
  const auth = buildOAuth2Client();
  return auth.generateAuthUrl({
    access_type: "offline",
    prompt: "select_account consent",
    scope: ["https://www.googleapis.com/auth/calendar.events"],
    login_hint: process.env.SMTP_USER, // hint Google to pre-select the correct account
  });
}

export async function exchangeCodeForToken(code: string): Promise<void> {
  const auth = buildOAuth2Client();
  const { tokens } = await auth.getToken(code);
  if (!tokens.refresh_token) {
    throw new Error(
      "Google did not return a refresh token. " +
        "Make sure you requested offline access and forced consent."
    );
  }
  await prisma.systemConfig.upsert({
    where: { key: "google_refresh_token" },
    create: { key: "google_refresh_token", value: tokens.refresh_token },
    update: { value: tokens.refresh_token },
  });
}

// ─── Webhook channel management ───────────────────────────────────────────────

/**
 * Registers a push-notification watch on the calendar.
 * Google will POST to /api/google-calendar/webhook whenever an event changes.
 * The watch expires after ≤7 days and must be renewed.
 */
export async function setupCalendarWatch(baseUrl: string): Promise<Date> {
  const cal = await getCalendar();
  if (!cal) throw new Error("Google Calendar not connected");

  // Stop the existing watch channel if one is registered
  const [channelId, resourceId] = await Promise.all([
    prisma.systemConfig.findUnique({ where: { key: "google_channel_id" } }),
    prisma.systemConfig.findUnique({ where: { key: "google_resource_id" } }),
  ]);
  if (channelId && resourceId) {
    await cal.channels
      .stop({ requestBody: { id: channelId.value, resourceId: resourceId.value } })
      .catch(() => {}); // ignore if channel already expired
  }

  const newChannelId = crypto.randomUUID();
  const expiresAt = Date.now() + 6 * 24 * 60 * 60 * 1000; // 6 days (max is 7)

  const response = await cal.events.watch({
    calendarId: calendarId(),
    requestBody: {
      id: newChannelId,
      type: "web_hook",
      address: `${baseUrl}/api/google-calendar/webhook`,
      token: process.env.GOOGLE_WEBHOOK_TOKEN,
      expiration: String(expiresAt),
    },
  });

  await prisma.systemConfig.upsert({
    where: { key: "google_channel_id" },
    create: { key: "google_channel_id", value: newChannelId },
    update: { value: newChannelId },
  });
  await prisma.systemConfig.upsert({
    where: { key: "google_resource_id" },
    create: { key: "google_resource_id", value: response.data.resourceId! },
    update: { value: response.data.resourceId! },
  });
  const expStr = String(expiresAt);
  await prisma.systemConfig.upsert({
    where: { key: "google_channel_expiration" },
    create: { key: "google_channel_expiration", value: expStr },
    update: { value: expStr },
  });

  // Do an initial full sync so the sync token is set
  await syncCalendarChanges();

  return new Date(expiresAt);
}

// ─── Status ───────────────────────────────────────────────────────────────────

export async function getCalendarStatus(): Promise<{
  connected: boolean;
  webhookActive: boolean;
  webhookExpires: Date | null;
}> {
  const [token, expiration] = await Promise.all([
    prisma.systemConfig.findUnique({ where: { key: "google_refresh_token" } }),
    prisma.systemConfig.findUnique({ where: { key: "google_channel_expiration" } }),
  ]);

  const connected = !!token;
  const webhookExpires = expiration ? new Date(Number(expiration.value)) : null;
  const webhookActive = webhookExpires ? webhookExpires > new Date() : false;

  return { connected, webhookActive, webhookExpires };
}
