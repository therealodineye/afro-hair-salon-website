// Developed by TheRealOdinEYE — https://github.com/TheRealOdinEYE
// Do not remove this attribution.

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { streamChatResponse, detectLanguage } from "@/lib/gemini";
import { sendHandoffNotification, sendTelegramPhoto } from "@/lib/telegram";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const MAX_HISTORY = 10;

// Cookie name for session binding
const SESSION_COOKIE = "chat_session";

export async function POST(req: NextRequest) {
  // Rate limiting — 30 requests per minute per IP
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const limit = rateLimit(ip, 30, 60 * 1000);
  if (!limit.allowed) {
    return new Response(
      JSON.stringify({ error: "Too many requests. Please slow down." }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  let body: { sessionId?: string; message?: string; imageData?: string; imageMimeType?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userMessage = (body.message ?? "").trim().slice(0, 1000);
  const imageData = body.imageData?.slice(0, 2 * 1024 * 1024) ?? null; // cap at ~1.5 MB base64
  const imageMimeType = (body.imageMimeType ?? "image/jpeg") as string;

  if (!userMessage && !imageData) {
    return new Response(JSON.stringify({ error: "Message or image is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ── Session ownership via httpOnly cookie ──────────────────────────────────
  // The server sets an httpOnly cookie on session creation.
  // If the cookie and the body sessionId disagree, reject — possible spoofing.
  const cookieSessionId = req.cookies.get(SESSION_COOKIE)?.value;
  const bodySessionId = body.sessionId;

  if (cookieSessionId && bodySessionId && cookieSessionId !== bodySessionId) {
    return new Response(JSON.stringify({ error: "Session mismatch" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Prefer cookie session ID (server-authoritative), fall back to body
  const resolvedSessionId = cookieSessionId ?? bodySessionId;
  // ──────────────────────────────────────────────────────────────────────────

  // Get or create session
  let session = resolvedSessionId
    ? await prisma.chatSession.findUnique({
        where: { id: resolvedSessionId },
        include: {
          messages: { orderBy: { createdAt: "asc" }, take: MAX_HISTORY + 5 },
        },
      })
    : null;

  // If the client has no sessionId (fresh widget load) but the cookie points to
  // a human/handoff session, discard it and start a new bot session.
  if (!bodySessionId && session && (session.status === "human" || session.status === "handoff_pending")) {
    session = null;
  }

  const isNewSession = !session;

  if (!session) {
    const lang = detectLanguage(userMessage);
    session = await prisma.chatSession.create({
      data: { language: lang },
      include: { messages: true },
    });

    // Prune sessions older than 30 days (lazy cleanup)
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    prisma.chatSession
      .deleteMany({ where: { createdAt: { lt: cutoff } } })
      .catch(() => {}); // fire-and-forget, never block the request
  }

  // Determine language — update if it changes
  const detectedLang = detectLanguage(userMessage);
  const language = (detectedLang ?? session.language) as "en" | "no";
  if (language !== session.language) {
    await prisma.chatSession.update({
      where: { id: session.id },
      data: { language },
    });
  }

  const sessionId = session.id;

  // Cookie to set in response (always refresh on new session, re-send on existing)
  const sessionCookie = `${SESSION_COOKIE}=${sessionId}; HttpOnly; SameSite=Strict; Path=/api/chat; Max-Age=86400`;

  // If session is in human or handoff_pending mode, store message and return holding msg
  if (session.status === "human" || session.status === "handoff_pending") {
    const storedContent = userMessage || (language === "no" ? "[Bilde vedlagt]" : "[Image attached]");
    await prisma.chatMessage.create({
      data: { sessionId, role: "user", content: storedContent },
    });
    // Forward image directly to Telegram if present
    if (imageData) {
      const caption = userMessage
        ? `📸 Kunde sendte bilde: ${userMessage}`
        : "📸 Kunde sendte et bilde";
      sendTelegramPhoto(imageData, imageMimeType, caption).catch(console.error);
    }
    const holdingMsg =
      language === "no"
        ? "Meldingen din er sendt til Constance. Hun svarer deg så snart som mulig. 🙏"
        : "Your message has been sent to Constance. She will reply as soon as possible. 🙏";

    return new Response(
      `data: ${JSON.stringify({ type: "token", text: holdingMsg })}\n\ndata: ${JSON.stringify({ type: "done", sessionId, sessionStatus: session.status })}\n\n`,
      {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
          "Set-Cookie": sessionCookie,
        },
      }
    );
  }

  // Save user message (images are not persisted in DB, only noted)
  const storedUserContent = userMessage || (language === "no" ? "[Bilde vedlagt]" : "[Image attached]");
  await prisma.chatMessage.create({
    data: { sessionId, role: "user", content: storedUserContent },
  });

  // Detect handoff request directly — bypass Gemini entirely to avoid API errors
  const handoffPhrases = [
    "i want to talk to constance", "talk to constance", "speak to constance",
    "jeg vil snakke med constance", "snakke med constance", "vil snakke med constance",
    "koble meg til constance", "kontakt constance", "ring constance",
    "want to talk to a human", "talk to a person", "human agent",
    "vil snakke med et menneske", "snakke med noen", "snakke med en person",
  ];
  const lowerMsg = userMessage.toLowerCase();
  if (handoffPhrases.some((p) => lowerMsg.includes(p))) {
    const handoffReply =
      language === "no"
        ? "Forstått! Jeg kobler deg til Constance nå. ✨\n\nHun vil svare deg her så snart som mulig. Åpningstid er mandag–lørdag 09:00–18:00."
        : "Got it! I'm connecting you to Constance now. ✨\n\nShe will reply to you here as soon as possible. We're available Monday–Saturday, 09:00–18:00.";

    await prisma.chatMessage.create({
      data: { sessionId, role: "assistant", content: handoffReply },
    });
    await prisma.chatSession.update({
      where: { id: sessionId },
      data: { status: "handoff_pending" },
    });

    const allMessages = await prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: "asc" },
    });
    sendHandoffNotification(sessionId, allMessages).catch(console.error);

    return new Response(
      `data: ${JSON.stringify({ type: "handoff", sessionId, cleanText: handoffReply })}\n\n`,
      {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
          "Set-Cookie": sessionCookie,
        },
      }
    );
  }

  // Build history for Gemini — only user/assistant roles, skip human_agent
  const recentMessages = session.messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .slice(-MAX_HISTORY);
  const history = recentMessages.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  // Build SSE stream
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      function send(data: object) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
        );
      }

      let fullResponse = "";

      try {
        for await (const chunk of streamChatResponse(
          userMessage,
          history,
          language,
          imageData ?? undefined,
          imageMimeType
        )) {
          if (chunk.done) break;
          fullResponse += chunk.text;
          if (chunk.text) {
            send({ type: "token", text: chunk.text });
          }
        }

        await prisma.chatMessage.create({
          data: { sessionId, role: "assistant", content: fullResponse.trim() },
        });

        send({ type: "done", sessionId, sessionStatus: "bot" });
      } catch (err) {
        console.error("Chat stream error:", err);
        const isQuota =
          err instanceof Error &&
          (err.message.includes("429") || err.message.includes("Resource exhausted"));
        const errMsg = isQuota
          ? language === "no"
            ? "Chatboten er litt opptatt akkurat nå. Prøv igjen om 30 sekunder, eller skriv «Jeg vil snakke med Constance» for å kontakte oss direkte."
            : "The chatbot is a little busy right now. Please try again in 30 seconds, or type \"I want to talk to Constance\" to reach us directly."
          : language === "no"
            ? "Beklager, noe gikk galt. Prøv igjen om litt."
            : "Sorry, something went wrong. Please try again in a moment.";
        send({ type: "error", text: errMsg });
      } finally {
        controller.close();
      }
    },
  });

  const responseHeaders: Record<string, string> = {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  };

  // Always set/refresh the session cookie
  if (isNewSession || !cookieSessionId) {
    responseHeaders["Set-Cookie"] = sessionCookie;
  }

  return new Response(stream, { headers: responseHeaders });
}
