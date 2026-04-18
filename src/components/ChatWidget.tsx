// Developed by TheRealOdinEYE — https://github.com/TheRealOdinEYE
// Do not remove this attribution.

"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { MessageCircle, X, Send, Loader2, User, Bot, ImageIcon, XCircle } from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type MessageRole = "user" | "assistant" | "human_agent" | "system";

interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  imageData?: string; // data URL for display
  streaming?: boolean;
}

interface PendingImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
}

type WidgetStatus = "closed" | "open";
type SessionStatus = "bot" | "handoff_pending" | "human" | "closed";

// ---------------------------------------------------------------------------
// Greeting helpers
// ---------------------------------------------------------------------------

function getGreeting(lang: "en" | "no"): string {
  if (lang === "no") {
    return (
      "Hei! 👋 Jeg er Constance sin virtuelle assistent. Jeg kan hjelpe deg med informasjon om " +
      "tjenester, priser, åpningstider og bestillinger.\n\n" +
      "Skriv spørsmålet ditt her — eller skriv «Jeg vil snakke med Constance» hvis du " +
      "trenger å komme i kontakt med henne direkte. 😊"
    );
  }
  return (
    "Hi there! 👋 I'm Constance's AI assistant. I can help you with information about " +
    "services, pricing, opening hours, and bookings.\n\n" +
    "Feel free to ask me anything — or type \"I want to talk to Constance\" if you need to talk to her directly. 😊"
  );
}

function getHandoffMessage(lang: "en" | "no"): string {
  if (lang === "no") {
    return (
      "Forstått! Jeg sender deg videre til Constance nå. ✨\n\n" +
      "Hun vil svare deg her så snart som mulig. Åpningstid er mandag–lørdag 09:00–18:00."
    );
  }
  return (
    "Got it! I'm connecting you to Constance now. ✨\n\n" +
    "She will reply to you here as soon as possible. We're available Monday–Saturday, 09:00–18:00."
  );
}

// ---------------------------------------------------------------------------
// ChatWidget component
// ---------------------------------------------------------------------------

export default function ChatWidget() {
  const [status, setStatus] = useState<WidgetStatus>("closed");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>("bot");
  const [isStreaming, setIsStreaming] = useState(false);
  const [lang, setLang] = useState<"en" | "no">("en");
  const [unread, setUnread] = useState(0);
  const [initialized, setInitialized] = useState(false);
  const [bubbleDismissed, setBubbleDismissed] = useState(false);

  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPollTimestampRef = useRef<string | null>(null);

  // Detect browser language on mount
  useEffect(() => {
    const browserLang = navigator.language?.toLowerCase() ?? "";
    if (browserLang.startsWith("no") || browserLang.startsWith("nb") || browserLang.startsWith("nn")) {
      setLang("no");
    }
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Show greeting when chat opens for the first time
  useEffect(() => {
    if (status === "open" && !initialized) {
      setInitialized(true);
      setMessages([
        {
          id: "greeting",
          role: "assistant",
          content: getGreeting(lang),
        },
      ]);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    if (status === "open") {
      setUnread(0);
      setBubbleDismissed(true);
    }
  }, [status, initialized, lang]);

  // Poll for human agent replies when in handoff mode
  const pollForAgentReplies = useCallback(async () => {
    if (!sessionId || (sessionStatus !== "handoff_pending" && sessionStatus !== "human")) return;

    try {
      const url = new URL("/api/chat/messages", window.location.origin);
      url.searchParams.set("sessionId", sessionId);
      if (lastPollTimestampRef.current) {
        url.searchParams.set("after", lastPollTimestampRef.current);
      }

      const res = await fetch(url.toString());
      if (!res.ok) return;

      const data = await res.json() as {
        sessionStatus: SessionStatus;
        messages: { id: string; content: string; createdAt: string }[];
      };

      setSessionStatus(data.sessionStatus);

      if (data.messages.length > 0) {
        // Agent replied — we're definitely connected
        setSessionStatus("human");
        const newMessages: ChatMessage[] = data.messages.map((m) => ({
          id: m.id,
          role: "human_agent",
          content: m.content,
        }));
        setMessages((prev) => [...prev, ...newMessages]);
        lastPollTimestampRef.current = data.messages[data.messages.length - 1].createdAt;

        if (status === "closed") {
          setUnread((n) => n + newMessages.length);
        }
      }
    } catch {
      // silently ignore network errors during polling
    }
  }, [sessionId, sessionStatus, status]);

  useEffect(() => {
    if (sessionStatus === "handoff_pending" || sessionStatus === "human") {
      pollingRef.current = setInterval(pollForAgentReplies, 4000);
    } else {
      if (pollingRef.current) clearInterval(pollingRef.current);
    }
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [sessionStatus, pollForAgentReplies]);

  const resetSession = () => {
    setSessionId(null);
    setSessionStatus("bot");
    setMessages([{ id: "greeting-new", role: "assistant", content: getGreeting(lang) }]);
    setInput("");
    setPendingImage(null);
    // Expire the cookie so the server creates a fresh session
    document.cookie = "chat_session=; Path=/api/chat; Max-Age=0";
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    if (file.size > 8 * 1024 * 1024) return; // skip files over 8 MB

    const reader = new FileReader();
    reader.onload = (evt) => {
      const src = evt.target?.result as string;
      const img = new window.Image();
      img.onload = () => {
        const MAX = 1024;
        let w = img.width, h = img.height;
        if (w > MAX || h > MAX) {
          if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
          else { w = Math.round(w * MAX / h); h = MAX; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        setPendingImage({ dataUrl, base64: dataUrl.split(",")[1], mimeType: "image/jpeg" });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  // Send a message
  const sendMessage = async () => {
    const text = input.trim();
    if (!text && !pendingImage || isStreaming) return;

    setInput("");
    const imageSnapshot = pendingImage;
    setPendingImage(null);

    // Detect Norwegian dynamically
    const norwegianWords = ["hei", "hva", "kan", "er", "jeg", "du", "det", "og", "til", "på",
      "for", "en", "et", "ikke", "med", "av", "om", "har", "vil", "som",
      "åpen", "stengt", "pris", "bestill", "tid", "snakke"];
    const lower = text.toLowerCase();
    const newLang = norwegianWords.filter((w) => lower.includes(w)).length >= 2 ? "no" : lang;
    setLang(newLang);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      imageData: imageSnapshot?.dataUrl,
    };
    setMessages((prev) => [...prev, userMsg]);

    // If in human mode, just show holding message
    if (sessionStatus === "human" || sessionStatus === "handoff_pending") {
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            message: text,
            ...(imageSnapshot ? { imageData: imageSnapshot.base64, imageMimeType: imageSnapshot.mimeType } : {}),
          }),
        });
        if (res.ok) {
          const reader = res.body?.getReader();
          if (reader) {
            const decoder = new TextDecoder();
            let buffer = "";
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value);
              const lines = buffer.split("\n\n");
              buffer = lines.pop() ?? "";
              for (const line of lines) {
                if (line.startsWith("data: ")) {
                  const data = JSON.parse(line.slice(6)) as { type: string; text?: string };
                  if (data.type === "token" && data.text) {
                    setMessages((prev) => [
                      ...prev,
                      { id: `hold-${Date.now()}`, role: "assistant", content: data.text ?? "" },
                    ]);
                  }
                }
              }
            }
          }
        }
      } catch { /* ignore */ }
      return;
    }

    setIsStreaming(true);

    // Add a streaming placeholder
    const streamingId = `assistant-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: streamingId, role: "assistant", content: "", streaming: true },
    ]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          message: text,
          ...(imageSnapshot ? { imageData: imageSnapshot.base64, imageMimeType: imageSnapshot.mimeType } : {}),
        }),
      });

      if (!res.ok || !res.body) throw new Error("Stream failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (!raw) continue;

          let parsed: {
            type: string;
            text?: string;
            sessionId?: string;
            cleanText?: string;
            sessionStatus?: SessionStatus;
          };
          try {
            parsed = JSON.parse(raw);
          } catch {
            continue;
          }

          if (parsed.type === "token" && parsed.text) {
            fullText += parsed.text;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamingId
                  ? { ...m, content: fullText, streaming: true }
                  : m
              )
            );
          } else if (parsed.type === "done") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamingId ? { ...m, streaming: false } : m
              )
            );
            if (parsed.sessionId) setSessionId(parsed.sessionId);
            if (parsed.sessionStatus) setSessionStatus(parsed.sessionStatus);
          } else if (parsed.type === "handoff") {
            if (parsed.sessionId) setSessionId(parsed.sessionId);
            setSessionStatus("handoff_pending");
            // Replace streaming message with clean version (strips any leaked JSON)
            setMessages((prev) => [
              ...prev.map((m) =>
                m.id === streamingId
                  ? {
                      ...m,
                      content: parsed.cleanText ?? m.content.replace(/\{\s*"handoff"\s*:\s*true\s*\}/g, "").trim(),
                      streaming: false,
                    }
                  : m
              ),
              {
                id: `handoff-notice-${Date.now()}`,
                role: "system",
                content: getHandoffMessage(newLang),
              },
            ]);
          } else if (parsed.type === "error") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamingId
                  ? { ...m, content: parsed.text ?? "Error", streaming: false }
                  : m
              )
            );
          }
        }
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === streamingId
            ? {
                ...m,
                content:
                  lang === "no"
                    ? "Beklager, noe gikk galt. Prøv igjen."
                    : "Sorry, something went wrong. Please try again.",
                streaming: false,
              }
            : m
        )
      );
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <>
      {/* Speech bubble hint — shown when chat is closed and not yet dismissed */}
      {status === "closed" && !bubbleDismissed && (
        <div className="fixed bottom-[5.5rem] right-[4.5rem] z-50 animate-float-bubble">
          <div className="relative bg-white border border-amber-200 rounded-2xl rounded-br-sm shadow-lg px-3.5 py-2.5 max-w-[170px]">
            <button
              onClick={() => setBubbleDismissed(true)}
              className="absolute -top-2 -right-2 w-5 h-5 bg-stone-200 hover:bg-stone-300 rounded-full flex items-center justify-center transition-colors"
              aria-label="Lukk"
            >
              <X className="w-3 h-3 text-stone-600" />
            </button>
            <p className="text-[11px] font-semibold text-amber-800 leading-tight">
              Spør oss om frisyrer! 💬
            </p>
            <p className="text-[10px] text-stone-500 mt-0.5 leading-tight">
              Chat with us about hair!
            </p>
            {/* pointer toward button (bottom-right) */}
            <div className="absolute -bottom-2 right-3 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[8px] border-l-transparent border-r-transparent border-t-white drop-shadow-sm" />
          </div>
        </div>
      )}

      {/* Floating toggle button — hidden on mobile when chat is open */}
      <button
        onClick={() => setStatus((s) => (s === "open" ? "closed" : "open"))}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 ${
          status === "open" ? "hidden md:flex" : "flex"
        }`}
        style={{ background: "linear-gradient(135deg, #92400e, #b45309)" }}
        aria-label={status === "open" ? "Close chat" : "Open chat"}
      >
        {status === "open" ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <>
            <MessageCircle className="w-6 h-6 text-white" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                {unread}
              </span>
            )}
          </>
        )}
      </button>

      {/* Chat window
          Mobile:  full-screen overlay (inset-0) so keyboard never hides the UI
          Desktop: anchored bottom-right popup
      */}
      <div
        className={`fixed z-50 bg-white flex flex-col transition-all duration-300
          inset-0 h-[100dvh]
          md:inset-auto md:h-[520px] md:max-h-[calc(100vh-8rem)] md:bottom-24 md:right-6 md:w-[360px] md:max-w-[calc(100vw-1.5rem)] md:rounded-2xl md:shadow-2xl md:origin-bottom-right
          ${status === "open" ? "opacity-100 pointer-events-auto md:scale-100" : "opacity-0 pointer-events-none md:scale-95"}
        `}
        style={undefined}
        role="dialog"
        aria-label="Chat with Constance's Hair Art"
      >
        {/* Header — contains close button so it's always reachable */}
        <div
          className="flex items-center gap-3 px-4 py-3 md:rounded-t-2xl text-white flex-shrink-0"
          style={{ background: "linear-gradient(135deg, #92400e, #b45309)" }}
        >
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
            <MessageCircle className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm leading-tight">
              Constance&apos;s Hair Art
            </p>
            <p className="text-xs text-amber-100 truncate">
              {sessionStatus === "human" || sessionStatus === "handoff_pending"
                ? sessionStatus === "human"
                ? lang === "no"
                  ? "Tilkoblet Constance ✓"
                  : "Connected to Constance ✓"
                : lang === "no"
                  ? "Kobler til Constance..."
                  : "Connecting to Constance..."
                : lang === "no"
                ? "Virtuell assistent · Vanligvis rask"
                : "Virtual assistant · Usually fast"}
            </p>
          </div>
          {/* Status dot + action buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span
              className={`inline-block w-2 h-2 rounded-full hidden md:inline-block ${
                sessionStatus === "human"
                  ? "bg-green-400"
                  : sessionStatus === "handoff_pending"
                  ? "bg-yellow-300 animate-pulse"
                  : "bg-green-400"
              }`}
            />
            {/* Start new chat — only shown when connected to human agent */}
            {(sessionStatus === "human" || sessionStatus === "handoff_pending") && (
              <button
                onClick={resetSession}
                className="text-[10px] text-amber-100 hover:text-white border border-white/30 hover:border-white/60 px-2 py-1 rounded-lg transition-colors"
                title={lang === "no" ? "Start ny samtale" : "Start new chat"}
              >
                {lang === "no" ? "Ny samtale" : "New chat"}
              </button>
            )}
            <button
              onClick={() => setStatus("closed")}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
              aria-label="Close chat"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-stone-50">
          {messages.map((msg) => (
            <ChatBubble key={msg.id} message={msg} />
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="flex-shrink-0 px-3 py-3 border-t border-stone-200 bg-white rounded-b-2xl">
          {/* Image preview */}
          {pendingImage && (
            <div className="relative inline-block mb-2 ml-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pendingImage.dataUrl}
                alt="Valgt bilde"
                className="h-16 w-16 object-cover rounded-lg border border-stone-300"
              />
              <button
                onClick={() => setPendingImage(null)}
                className="absolute -top-1.5 -right-1.5 bg-white rounded-full text-stone-500 hover:text-red-500 transition-colors"
                aria-label="Fjern bilde"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageSelect}
            />

            {/* Image attach button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming}
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border border-stone-300 bg-stone-50 text-stone-500 hover:bg-stone-100 hover:text-amber-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-amber-500"
              aria-label={lang === "no" ? "Last opp bilde" : "Upload image"}
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                lang === "no" ? "Skriv en melding..." : "Type a message..."
              }
              maxLength={1000}
              disabled={isStreaming}
              className="flex-1 text-sm px-3 py-2 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 bg-stone-50 placeholder-stone-400 disabled:opacity-50"
            />
            <button
              onClick={sendMessage}
              disabled={(!input.trim() && !pendingImage) || isStreaming}
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105 focus:outline-none focus:ring-2 focus:ring-amber-500"
              style={{ background: "linear-gradient(135deg, #92400e, #b45309)" }}
              aria-label="Send message"
            >
              {isStreaming ? (
                <Loader2 className="w-4 h-4 text-white animate-spin" />
              ) : (
                <Send className="w-4 h-4 text-white" />
              )}
            </button>
          </div>
          <p className="text-[10px] text-stone-400 text-center mt-1.5">
            Constance&apos;s Hair Art · AI-powered chat
          </p>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Chat bubble component
// ---------------------------------------------------------------------------

function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";
  const isAgent = message.role === "human_agent";

  if (isSystem) {
    return (
      <div className="flex justify-center">
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs px-4 py-2 rounded-xl max-w-[85%] text-center leading-relaxed whitespace-pre-line">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-end gap-2 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {/* Avatar */}
      {!isUser && (
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mb-0.5 ${
            isAgent ? "bg-green-600" : "bg-amber-700"
          }`}
        >
          {isAgent ? (
            <User className="w-3.5 h-3.5 text-white" />
          ) : (
            <Bot className="w-3.5 h-3.5 text-white" />
          )}
        </div>
      )}

      <div
        className={`max-w-[80%] rounded-2xl text-sm leading-relaxed ${
          isUser
            ? "text-white rounded-br-sm"
            : isAgent
            ? "bg-green-50 text-stone-800 border border-green-200 rounded-bl-sm"
            : "bg-white text-stone-800 border border-stone-200 shadow-sm rounded-bl-sm"
        } ${message.streaming ? "animate-pulse" : ""}`}
        style={
          isUser
            ? { background: "linear-gradient(135deg, #92400e, #b45309)" }
            : {}
        }
      >
        {message.imageData && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={message.imageData}
            alt="Vedlagt bilde"
            className="rounded-t-2xl rounded-br-sm max-w-full object-cover"
            style={{ maxHeight: "200px" }}
          />
        )}
        <div className={`px-3.5 py-2.5 whitespace-pre-line ${!message.content && !message.streaming ? "hidden" : ""}`}>
          {message.content || (message.streaming ? "▌" : "")}
        </div>
        {isAgent && (
          <span className="block text-[10px] text-green-600 px-3.5 pb-2 font-medium">
            Constance
          </span>
        )}
      </div>
    </div>
  );
}
