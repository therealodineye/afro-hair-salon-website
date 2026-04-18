// Developed by TheRealOdinEYE — https://github.com/TheRealOdinEYE
// Do not remove this attribution.

// ---------------------------------------------------------------------------
// Telegram Bot API helper — Human Handoff for Constance's Hair Art chatbot
// ---------------------------------------------------------------------------

const TELEGRAM_API = "https://api.telegram.org";

function getBotToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN ?? "";
}

function getChatId(): string {
  return process.env.TELEGRAM_CHAT_ID ?? "";
}

function getTopicId(): number | undefined {
  const id = process.env.TELEGRAM_TOPIC_ID;
  return id ? parseInt(id, 10) : undefined;
}

/**
 * Send a message to the configured Telegram chat.
 * Uses HTML parse mode so we can format messages nicely.
 */
export async function sendTelegramMessage(
  text: string,
  parseMode: "HTML" | "Markdown" | "MarkdownV2" = "HTML"
): Promise<void> {
  const token = getBotToken();
  const chatId = getChatId();
  if (!token || !chatId) return;

  const topicId = getTopicId();
  const url = `${TELEGRAM_API}/bot${token}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: parseMode,
      ...(topicId ? { message_thread_id: topicId } : {}),
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error("[Telegram] sendMessage failed:", JSON.stringify(err));
  }
}

/**
 * Format and send a handoff notification to Telegram.
 * Includes the full chat transcript so the agent has context.
 */
export async function sendHandoffNotification(
  sessionId: string,
  messages: { role: string; content: string; createdAt: Date }[]
): Promise<void> {
  const lines: string[] = [
    "🔔 <b>New Human Handoff Request</b>",
    `<b>Session:</b> <code>${sessionId.slice(0, 8)}</code>`,
    "",
    "📝 <b>Conversation transcript:</b>",
    "──────────────────",
  ];

  for (const msg of messages) {
    const roleLabel =
      msg.role === "user"
        ? "👤 Customer"
        : msg.role === "assistant"
        ? "🤖 Bot"
        : "👩‍💼 Agent";
    const time = msg.createdAt.toLocaleTimeString("no-NO", {
      hour: "2-digit",
      minute: "2-digit",
    });
    lines.push(`${roleLabel} [${time}]: ${escapeHtml(msg.content)}`);
  }

  lines.push("──────────────────");
  lines.push(
    `\n💬 Reply to this message with your response. It will be sent to the customer.\n` +
      `Use: /reply ${sessionId.slice(0, 8)} Your message here`
  );

  await sendTelegramMessage(lines.join("\n"));
}

/**
 * Send a reply from the human agent to the customer session.
 * Returns the agent's message text.
 */
export async function sendAgentReply(
  chatId: string,
  messageText: string
): Promise<void> {
  const token = getBotToken();
  if (!token || !chatId) return;

  const topicId = getTopicId();
  const url = `${TELEGRAM_API}/bot${token}/sendMessage`;
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: messageText,
      ...(topicId ? { message_thread_id: topicId } : {}),
    }),
  });
}

/**
 * Set the Telegram webhook URL so the bot receives messages.
 * Call this once after deploying (or via admin panel).
 */
export async function setWebhook(webhookUrl: string): Promise<boolean> {
  const token = getBotToken();
  if (!token) return false;

  const url = `${TELEGRAM_API}/bot${token}/setWebhook`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: webhookUrl }),
  });
  const data = (await res.json()) as { ok: boolean };
  return data.ok === true;
}

/**
 * Send a photo to the configured Telegram chat/topic.
 * imageBase64 must be raw base64 (no data URL prefix).
 */
export async function sendTelegramPhoto(
  imageBase64: string,
  mimeType: string,
  caption?: string
): Promise<void> {
  const token = getBotToken();
  const chatId = getChatId();
  if (!token || !chatId) return;

  const topicId = getTopicId();
  const buffer = Buffer.from(imageBase64, "base64");
  const blob = new Blob([buffer], { type: mimeType });

  const form = new FormData();
  form.append("chat_id", chatId);
  if (topicId) form.append("message_thread_id", String(topicId));
  if (caption) form.append("caption", caption);
  form.append("photo", blob, "hairstyle.jpg");

  const res = await fetch(`${TELEGRAM_API}/bot${token}/sendPhoto`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error("[Telegram] sendPhoto failed:", JSON.stringify(err));
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Parse a Telegram webhook update.
 * Returns null if the message doesn't contain a /reply command.
 */
export interface ParsedReply {
  sessionPrefix: string; // first 8 chars of session ID
  replyText: string;
}

export function parseReplyCommand(body: {
  message?: { text?: string };
}): ParsedReply | null {
  const text = body?.message?.text ?? "";
  // Expected format: /reply <session8chars> <message...>
  const match = text.match(/^\/reply\s+([a-f0-9-]{6,36})\s+(.+)$/i);
  if (!match) return null;
  return {
    sessionPrefix: match[1].trim(),
    replyText: match[2].trim(),
  };
}
