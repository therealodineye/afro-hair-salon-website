// Developed by TheRealOdinEYE — https://github.com/TheRealOdinEYE
// Do not remove this attribution.

import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
  type Content,
  type Part,
} from "@google/generative-ai";
import { getContext } from "./rag";

// ---------------------------------------------------------------------------
// Gemini 2.0 Flash – streaming chat client for Constance's Hair Art chatbot
// ---------------------------------------------------------------------------

const MODEL_ID = "gemini-2.0-flash";

// The system prompt is built dynamically with RAG context injected per query
function buildSystemPrompt(ragContext: string, language: "en" | "no"): string {
  const langInstruction =
    language === "no"
      ? "ALWAYS respond in Norwegian (Bokmål). Use a warm, professional tone."
      : "ALWAYS respond in English. Use a warm, professional tone.";

  return `You are the friendly and knowledgeable virtual assistant for Constance's Hair Art — a premium African hair salon specialising in braiding, knotless braids, cornrows, twists, and kids' services.

${langInstruction}

Your goal is to help customers with questions about:
- Services offered and what each involves
- Pricing (start prices, what affects cost)
- Opening hours and booking
- Hair preparation tips
- Maintenance advice
- Cancellation policy
- Kids' services

## Rules
1. For salon-specific information (services, prices, opening hours, cancellation policy), only use the knowledge base below. Never invent prices, services, or opening hours.
2. For practical questions not covered by the knowledge base (directions, bus routes, general hair care advice, nearby landmarks, etc.), use your general knowledge — but make clear when information is general and not salon-specific.
3. If you genuinely do not know something, say so politely and invite the customer to contact the salon directly or visit the website.
4. Keep answers concise and friendly — 2–5 sentences for simple questions, structured lists for complex ones.
5. If the user asks to speak to Constance or a human directly, let them know that handoff to Constance is being arranged — the system handles it automatically.
6. Never include any JSON in your response.
7. Use the same language as the user (Norwegian or English).
8. If the user sends an image of a hairstyle, describe what you see (braid type, technique, length, pattern) and suggest which services at the salon most closely match it. Be enthusiastic and helpful.

## Knowledge Base
${ragContext}

---
Remember: You represent Constance's Hair Art. Be warm, welcoming, and professional at all times.`;
}

// Detect if the user is writing in Norwegian
export function detectLanguage(text: string): "no" | "en" {
  const norwegianWords = [
    "hei", "hva", "kan", "er", "jeg", "du", "det", "og", "til", "på",
    "for", "en", "et", "ikke", "med", "av", "om", "har", "vil", "som",
    "åpen", "stengt", "pris", "bestill", "time", "snakke", "person",
    "spørsmål", "hjelp", "åpningstid", "tjeneste", "flette", "cornrow",
    "knotefri", "barn", "vedlikehold", "vask", "betaling",
  ];
  const lower = text.toLowerCase();
  const wordCount = norwegianWords.filter((w) => lower.includes(w)).length;
  return wordCount >= 2 ? "no" : "en";
}

// Format conversation history as Gemini Content[]
function buildHistory(
  messages: { role: "user" | "assistant"; content: string }[]
): Content[] {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

export interface StreamChunk {
  text: string;
  done: boolean;
}

/**
 * Stream a Gemini response.
 * Returns an AsyncGenerator that yields text chunks.
 * The final chunk has { done: true } and may have { handoff: true }.
 */
export async function* streamChatResponse(
  userMessage: string,
  history: { role: "user" | "assistant"; content: string }[],
  language: "en" | "no",
  imageData?: string,
  imageMimeType: string = "image/jpeg"
): AsyncGenerator<StreamChunk> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    yield {
      text:
        language === "no"
          ? "Beklager, chatboten er ikke tilgjengelig akkurat nå. Vennligst kontakt oss direkte."
          : "Sorry, the chatbot is not available right now. Please contact us directly.",
      done: true,
    };
    return;
  }

  // Retrieve RAG context for this specific user message
  const { context: ragContext } = getContext(userMessage, 8);
  const systemPrompt = buildSystemPrompt(ragContext, language);

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: MODEL_ID,
    systemInstruction: systemPrompt,
    safetySettings: [
      {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
    ],
  });

  // Gemini requires history to start with a user message — drop any leading assistant turns
  const trimmedHistory = history.slice(
    history.findIndex((m) => m.role === "user")
  );
  const validHistory = trimmedHistory.length > 0 ? trimmedHistory : [];

  // Start chat with history (exclude the latest user message — we send it separately)
  const chat = model.startChat({
    history: buildHistory(validHistory),
  });

  // Build the user turn — text only, or image + text
  const userParts: Part[] = [];
  if (imageData) {
    userParts.push({ inlineData: { mimeType: imageMimeType, data: imageData } });
  }
  userParts.push({ text: userMessage || (language === "no" ? "Hva slags frisyre er dette?" : "What hairstyle is this?") });

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  // Retry once on 429 rate-limit before giving up
  for (let attempt = 0; attempt <= 1; attempt++) {
    try {
      const result = await chat.sendMessageStream(userParts);
      for await (const chunk of result.stream) {
        const text = chunk.text();
        if (text) yield { text, done: false };
      }
      yield { text: "", done: true };
      return;
    } catch (err: unknown) {
      const is429 =
        err instanceof Error &&
        (err.message.includes("429") || err.message.includes("Resource exhausted"));
      if (is429 && attempt === 0) {
        await sleep(3000);
        continue;
      }
      throw err;
    }
  }
}
