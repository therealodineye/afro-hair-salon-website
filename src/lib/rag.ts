import fs from "fs";
import path from "path";

// ---------------------------------------------------------------------------
// RAG – Retrieval Augmented Generation context loader
// Loads the /data markdown files and returns the most relevant sections
// based on keyword scoring against the user's query.
// ---------------------------------------------------------------------------

interface DataFile {
  name: string;
  content: string;
}

const DATA_DIR = path.join(process.cwd(), "data");

const DATA_FILES = [
  "services.md",
  "prices.md",
  "faq.md",
  "opening_hours.md",
  "contact.md",
] as const;

// Cache file contents in memory after first load
let fileCache: DataFile[] | null = null;

function loadFiles(): DataFile[] {
  if (fileCache) return fileCache;
  fileCache = DATA_FILES.map((filename) => {
    const filePath = path.join(DATA_DIR, filename);
    try {
      const content = fs.readFileSync(filePath, "utf-8");
      return { name: filename, content };
    } catch {
      return { name: filename, content: "" };
    }
  });
  return fileCache;
}

// Split a markdown file into logical sections by heading (## or ###)
function splitIntoSections(content: string): string[] {
  const lines = content.split("\n");
  const sections: string[] = [];
  let current: string[] = [];

  for (const line of lines) {
    if (line.startsWith("## ") || line.startsWith("### ")) {
      if (current.length > 0) {
        const text = current.join("\n").trim();
        if (text) sections.push(text);
      }
      current = [line];
    } else {
      current.push(line);
    }
  }
  if (current.length > 0) {
    const text = current.join("\n").trim();
    if (text) sections.push(text);
  }

  return sections;
}

// Tokenise a string into lowercase words (strips punctuation)
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\wæøåÆØÅ\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

// Score a section against the query tokens
function scoreSection(section: string, queryTokens: string[]): number {
  const sectionTokens = new Set(tokenize(section));
  const sectionArr = Array.from(sectionTokens);
  let score = 0;
  for (const qt of queryTokens) {
    if (sectionTokens.has(qt)) score += 2;
    // Partial match (prefix)
    for (const st of sectionArr) {
      if (st.startsWith(qt) || qt.startsWith(st)) score += 1;
    }
  }
  return score;
}

// High-value keyword groups: if query contains any of these, always include
// the matching file's top content
const TOPIC_MAP: Record<string, string[]> = {
  "opening_hours.md": [
    "open", "åpen", "åpent", "åpningstid", "åpningstider", "åpningstidene",
    "hours", "timer", "time", "tid", "when", "når", "schedule",
    "monday", "mandag", "tuesday", "tirsdag", "wednesday", "onsdag",
    "thursday", "torsdag", "friday", "fredag", "saturday", "lørdag",
    "sunday", "søndag", "close", "closed", "stenger", "stengt", "stengetid",
    "holiday", "helligdag", "late", "sen", "walk-in", "lenge", "lang",
  ],
  "prices.md": [
    "price", "pris", "cost", "koster", "koste", "nok", "kr", "expensive",
    "cheap", "affordable", "how much", "hvor mye", "payment", "betaling",
    "card", "kort", "cash", "kontant", "cancel", "avbestill",
  ],
  "services.md": [
    "service", "tjeneste", "braid", "flett", "cornrow", "knotless", "box",
    "twist", "goddess", "bohemian", "jumbo", "medium", "small",
    "kids", "barn", "maintenance", "vedlikehold",
    "senegalese", "passion", "spring", "take-down", "remove", "fjern",
  ],
  "faq.md": [
    "book", "bestill", "appointment", "time", "cancel", "avbestill",
    "reschedule", "change", "endre", "prepare", "forbered", "extension",
    "how long", "where long", "duration", "varighet", "last", "vare",
    "maintain", "vedlikehold", "satin", "bonnet", "hygiene", "clean",
    "ren", "satisfied", "fornøyd", "consultation", "konsultasjon",
    "human", "person", "agent", "talk", "snakke",
  ],
  "contact.md": [
    "address", "adresse", "adressere", "location", "beliggenhet", "where",
    "hvor", "find", "finn", "directions", "veibeskrivelse", "maps", "kart",
    "bus", "buss", "transport", "kollektiv", "kolumbus", "route", "rute",
    "drive", "kjøre", "parking", "parkering", "contact", "kontakt",
    "phone", "telefon", "email", "epost", "reach", "nå",
  ],
};

export interface RagContext {
  context: string;
  sources: string[];
}

/**
 * Retrieve the most relevant context from the knowledge base for a given query.
 * Returns a formatted string suitable for inclusion in a system prompt.
 *
 * @param query  The user's message / question
 * @param maxSections  Maximum number of sections to include (default: 8)
 */
export function getContext(query: string, maxSections = 8): RagContext {
  const files = loadFiles();
  const queryTokens = tokenize(query);

  // Build a flat list of {file, section, score}
  const candidates: { file: string; section: string; score: number }[] = [];

  for (const file of files) {
    if (!file.content) continue;
    const sections = splitIntoSections(file.content);

    // Topic-level boost: if the query matches the file's topic keywords,
    // add a base boost to all sections in that file
    const topicKeywords = TOPIC_MAP[file.name] ?? [];
    const topicBoost = queryTokens.some(
      (qt) =>
        qt.length >= 4 &&
        topicKeywords.some((tk) => tk.includes(qt) || qt.includes(tk))
    )
      ? 10
      : 0;

    for (const section of sections) {
      const score = scoreSection(section, queryTokens) + topicBoost;
      if (score > 0) {
        candidates.push({ file: file.name, section, score });
      }
    }
  }

  // Sort by score descending, take top N
  candidates.sort((a, b) => b.score - a.score);
  const top = candidates.slice(0, maxSections);

  if (top.length === 0) {
    // Fall back: return the first section of every file (general overview)
    const fallback: string[] = [];
    for (const file of files) {
      if (!file.content) continue;
      const sections = splitIntoSections(file.content);
      if (sections[0]) fallback.push(sections[0]);
    }
    return {
      context: fallback.join("\n\n---\n\n"),
      sources: files.map((f) => f.name),
    };
  }

  const sources = Array.from(new Set(top.map((c) => c.file)));
  const context = top.map((c) => c.section).join("\n\n---\n\n");

  return { context, sources };
}
