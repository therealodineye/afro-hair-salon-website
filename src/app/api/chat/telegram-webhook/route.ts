import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseReplyCommand } from "@/lib/telegram";

export const dynamic = "force-dynamic";

// POST /api/chat/telegram-webhook
// Receives updates from Telegram.
// REQUIRES the webhook to be registered with a secret token:
//   curl -X POST https://api.telegram.org/bot<TOKEN>/setWebhook \
//     -d url=https://yourdomain.com/api/chat/telegram-webhook \
//     -d secret_token=<TELEGRAM_WEBHOOK_SECRET>
//
// To reply to a customer, agent types in Telegram:
//   /reply <sessionId8chars> Your message here

export async function POST(req: NextRequest) {
  // ── Authenticate: validate Telegram's secret token header ─────────────────
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const incomingSecret = req.headers.get("x-telegram-bot-api-secret-token");
    if (!incomingSecret || incomingSecret !== expectedSecret) {
      // Return 200 to avoid Telegram retrying, but do nothing
      return NextResponse.json({ ok: false }, { status: 200 });
    }
  }
  // ──────────────────────────────────────────────────────────────────────────

  let body: { message?: { text?: string; message_thread_id?: number } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = parseReplyCommand(body);
  if (!parsed) {
    // Not a reply command — silently acknowledge
    return NextResponse.json({ ok: true });
  }

  const { sessionPrefix, replyText } = parsed;

  // Find the matching session — prefix is the first 8 chars of the UUID
  const session = await prisma.chatSession.findFirst({
    where: {
      id: { startsWith: sessionPrefix },
      status: { in: ["handoff_pending", "human"] },
    },
  });

  if (!session) {
    return NextResponse.json({ ok: false, error: "Session not found" });
  }

  // Store the agent's reply
  await prisma.chatMessage.create({
    data: {
      sessionId: session.id,
      role: "human_agent",
      content: replyText,
    },
  });

  // Mark session as active human conversation
  if (session.status === "handoff_pending") {
    await prisma.chatSession.update({
      where: { id: session.id },
      data: { status: "human" },
    });
  }

  return NextResponse.json({ ok: true });
}
