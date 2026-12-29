import { GoogleGenAI } from "@google/genai";
import type { MotionScene } from "../src/motion";
import { parseOffsetMs, type RawWordTiming } from "./align";
import { type PartialBook, readPartialBook } from "./partial";

export interface ResearchedChapter {
  number: number;
  title: string;
  summary: string;
}

export interface ResearchedBook {
  title: string;
  author: string;
  summary: string;
  conceptGlossary: string;
  chapters: ResearchedChapter[];
}

export interface PlannedBeat {
  title: string;
  text: string;
  scene: MotionScene;
}

export interface PlannedChapter {
  chapterSummary: string;
  beats: PlannedBeat[];
}

const PLAN_MODEL = process.env.GEMINI_PLAN_MODEL || "gemini-4-neon";
const TTS_MODEL = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";
const TRANSCRIBE_MODEL = process.env.GEMINI_TRANSCRIBE_MODEL || "gemini-transcribe-1";

export function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY. Make sure the 1Password .env file is mounted.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1beta", timeout: 300_000 },
  });
}

const BOOK_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "Exact published book title (or clean title if a topic)" },
    author: { type: "string", description: "Author name (or empty string)" },
    summary: { type: "string", description: "Quiet one-sentence thesis of the book" },
    conceptGlossary: {
      type: "string",
      description:
        "3 to 5 recurring canonical terms/laws from this book (separated by ' · ') so every chapter uses exact consistent terminology.",
    },
    chapters: {
      type: "array",
      description: "The book's actual table of contents chapters (up to 14 chapters; 4-6 if a general topic).",
      items: {
        type: "object",
        properties: {
          number: { type: "number" },
          title: { type: "string" },
          summary: { type: "string", description: "One crisp sentence on what this actual chapter proves or argues." },
        },
        required: ["number", "title", "summary"],
      },
    },
  },
  required: ["title", "author", "summary", "conceptGlossary", "chapters"],
};

const TONE_ENUM = ["accent", "success", "info", "warning", "danger", "neutral"];

const SCENE_SCHEMA = {
  type: "object",
  description:
    "Relational motion-graphics scene spec. Pick the single best `kind` for this beat's mental model and populate ONLY the fields for that `kind`. Keep all labels crisp (2-5 words) and tie `enterOn`/`focusOn`/`rejectOn` to exact lowercase words from `text`.",
  properties: {
    kind: {
      type: "string",
      enum: ["flow", "contrast", "bars", "matrix", "stack", "timeline"],
      description:
        "flow = 2-4 step causal chain or feedback loop; contrast = Myth vs Reality or A vs B split; bars = 3-5 comparative metrics/distributions; matrix = 2x2 framework with optional quadrant shift; stack = 3-4 layered hierarchy; timeline = 3-4 chronological phases/experiments.",
    },
    kicker: { type: "string", description: "Short uppercase header label (2-4 words, e.g. 'DOUBLE JEOPARDY LAW')" },
    // flow
    steps: {
      type: "array",
      description: "For kind='flow': 2 to 4 sequential steps.",
      items: {
        type: "object",
        properties: {
          label: { type: "string", description: "2-4 words" },
          sub: { type: "string", description: "Short crisp subtitle (<= 7 words)" },
          metric: { type: "string", description: "Optional compact readout like '2.4x' or '+40%'" },
          tone: { type: "string", enum: TONE_ENUM },
          enterOn: { type: "string", description: "Exact lowercase word from beat `text` when this step springs in" },
          focusOn: { type: "string", description: "Optional later word from `text` that spotlights this step" },
          rejectOn: { type: "string", description: "Optional word from `text` if this step is a myth that gets struck out" },
        },
        required: ["label"],
      },
    },
    loopLabel: { type: "string", description: "Optional for kind='flow': short label on a feedback return arc" },
    // contrast
    connector: { type: "string", enum: ["vs", "arrow"], description: "For kind='contrast'" },
    left: {
      type: "object",
      description: "For kind='contrast': left side (myth, naive model, or baseline).",
      properties: {
        label: { type: "string" },
        metric: { type: "string", description: "Optional big readout like '12%' or 'MYTH'" },
        tone: { type: "string", enum: TONE_ENUM },
        rejectOn: { type: "string", description: "Word from `text` when left side gets dimmed and struck out" },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              text: { type: "string", description: "Concise bullet (<= 8 words)" },
              enterOn: { type: "string" },
            },
            required: ["text"],
          },
        },
      },
      required: ["label", "items"],
    },
    right: {
      type: "object",
      description: "For kind='contrast': right side (evidence, reality, or better model).",
      properties: {
        label: { type: "string" },
        metric: { type: "string", description: "Optional big readout like '88%' or 'REALITY'" },
        tone: { type: "string", enum: TONE_ENUM },
        enterOn: { type: "string", description: "Word from `text` when right side surges in" },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              text: { type: "string", description: "Concise bullet (<= 8 words)" },
              enterOn: { type: "string" },
            },
            required: ["text"],
          },
        },
      },
      required: ["label", "items"],
    },
    // bars
    unit: { type: "string", description: "Optional for kind='bars' (e.g. '%', 'x')" },
    bars: {
      type: "array",
      description: "For kind='bars': 3 to 5 horizontal precision meters.",
      items: {
        type: "object",
        properties: {
          label: { type: "string", description: "Short row label (2-4 words)" },
          value: { type: "number", description: "Relative bar fill length from 8 to 100" },
          displayValue: { type: "string", description: "Formatted readout e.g. '80%', '4.2x', '$1.2B'" },
          sub: { type: "string", description: "Optional short micro-caption" },
          tone: { type: "string", enum: TONE_ENUM },
          enterOn: { type: "string" },
          focusOn: { type: "string" },
        },
        required: ["label", "value"],
      },
    },
    // matrix
    xLow: { type: "string", description: "For kind='matrix': left axis label" },
    xHigh: { type: "string", description: "For kind='matrix': right axis label" },
    yLow: { type: "string", description: "For kind='matrix': bottom axis label" },
    yHigh: { type: "string", description: "For kind='matrix': top axis label" },
    points: {
      type: "array",
      description: "For kind='matrix': 2 to 4 quadrant cards.",
      items: {
        type: "object",
        properties: {
          quadrant: { type: "string", enum: ["tl", "tr", "bl", "br"] },
          label: { type: "string" },
          sub: { type: "string" },
          metric: { type: "string" },
          tone: { type: "string", enum: TONE_ENUM },
          enterOn: { type: "string" },
          focusOn: { type: "string" },
        },
        required: ["quadrant", "label"],
      },
    },
    shiftFrom: { type: "string", enum: ["tl", "tr", "bl", "br"] },
    shiftTo: { type: "string", enum: ["tl", "tr", "bl", "br"] },
    shiftOn: { type: "string" },
    // stack
    direction: { type: "string", enum: ["bottom-up", "top-down"] },
    layers: {
      type: "array",
      description: "For kind='stack': 3 to 4 stacked foundation/hierarchy layers.",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          sub: { type: "string" },
          metric: { type: "string" },
          tone: { type: "string", enum: TONE_ENUM },
          enterOn: { type: "string" },
          focusOn: { type: "string" },
        },
        required: ["label"],
      },
    },
    // timeline
    stops: {
      type: "array",
      description: "For kind='timeline': 3 to 4 sequential phases or historical/experimental stages.",
      items: {
        type: "object",
        properties: {
          marker: { type: "string", description: "Compact tag like '01', '1965', 'DAY 1'" },
          label: { type: "string" },
          sub: { type: "string" },
          tone: { type: "string", enum: TONE_ENUM },
          enterOn: { type: "string" },
        },
        required: ["marker", "label"],
      },
    },
  },
  required: ["kind", "kicker"],
};

const CHAPTER_SCHEMA = {
  type: "object",
  properties: {
    chapterSummary: { type: "string", description: "One-sentence takeaway for this chapter." },
    beats: {
      type: "array",
      description: "3 to 4 micro-segmented motion-graphics beats teaching this chapter's real studies, data, and mental models.",
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "Short beat title (2-5 words)" },
          text: {
            type: "string",
            description:
              "Spoken narration: 45-75 words, short conversational sentences (avg <=12 words). Use *word* sparingly for emphasis and `display|spoken` for ratios/symbols. Ground in the real chapter's facts and evidence.",
          },
          scene: SCENE_SCHEMA,
        },
        required: ["title", "text", "scene"],
      },
    },
  },
  required: ["chapterSummary", "beats"],
};

async function streamNeonJson<T>(
  ai: GoogleGenAI,
  input: string,
  schema: Record<string, unknown>,
  onThought: (thoughtLog: string) => void,
  onJson?: (jsonText: string) => void,
): Promise<T> {
  const stream = await ai.interactions.create({
    model: PLAN_MODEL,
    input,
    tools: [{ type: "google_search" }],
    generation_config: {
      thinking_level: "medium",
      thinking_summaries: "auto",
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema,
    },
    stream: true,
  });

  let thoughtLog = "";
  let jsonText = "";
  let lastEmit = 0;
  let lastJsonEmit = 0;

  const emitThought = (force = false) => {
    const now = Date.now();
    if (!force && now - lastEmit < 220) return;
    lastEmit = now;
    onThought(thoughtLog.trim());
  };

  for await (const event of stream as AsyncIterable<any>) {
    if (event.event_type === "step.delta" && event.delta) {
      if (event.delta.type === "thought_summary" && event.delta.content?.type === "text" && event.delta.content.text) {
        thoughtLog += event.delta.content.text;
        emitThought();
      } else if (event.delta.type === "google_search_call" && Array.isArray(event.delta.arguments?.queries)) {
        const queries = event.delta.arguments.queries.join(" · ");
        if (queries) {
          thoughtLog += `\nSearching: ${queries}\n`;
          emitThought(true);
        }
      } else if (event.delta.type === "text" && event.delta.text) {
        // The answer starts, so the thoughts are complete.
        if (!jsonText) emitThought(true);
        jsonText += event.delta.text;
        if (onJson && Date.now() - lastJsonEmit >= 220) {
          lastJsonEmit = Date.now();
          onJson(jsonText);
        }
      }
    }
  }
  emitThought(true);

  if (!jsonText.trim()) throw new Error(`${PLAN_MODEL} returned empty output.`);
  return JSON.parse(jsonText) as T;
}

export async function researchBookWithNeon(
  ai: GoogleGenAI,
  query: string,
  onThought: (thoughtLog: string) => void,
  onPlan: (plan: PartialBook) => void,
): Promise<ResearchedBook> {
  const prompt = `Research this book or topic using Google Search: "${query}".

If it is a real published book, look up its ACTUAL table of contents, real chapter titles, real author, and the core empirical findings or arguments of each chapter. Do not invent fake chapters.

Also extract a concise 3-5 term \`conceptGlossary\` of the book's canonical laws/terms so every chapter's motion graphics stay 100% consistent in terminology.`;

  return streamNeonJson<ResearchedBook>(ai, prompt, BOOK_SCHEMA, onThought, (json) => onPlan(readPartialBook(json)));
}

export async function researchChapterWithNeon(
  ai: GoogleGenAI,
  book: { title: string; author: string; conceptGlossary: string },
  chapter: { number: number; title: string; summary: string },
  onThought: (thoughtLog: string) => void,
): Promise<PlannedChapter> {
  const prompt = `Research Chapter ${chapter.number}: "${chapter.title}" from "${book.title}"${book.author ? ` by ${book.author}` : ""} using Google Search.

Chapter focus: ${chapter.summary}
Book canonical vocabulary: ${book.conceptGlossary || book.title}

Choreograph 3 to 4 crisp voice-narrated motion-graphics beats (like effect.institute on a Teenage Engineering OLED display) teaching the REAL evidence, studies, and mental models from this chapter:
- Write for the ear (45-75 words per beat, punchy short sentences).
- Pick a DIFFERENT \`scene.kind\` across consecutive beats when possible (\`contrast\`, \`bars\`, \`flow\`, \`matrix\`, \`stack\`, \`timeline\`) so the chapter feels dynamic yet visually 100% consistent.
- Every element's \`enterOn\`, \`focusOn\`, or \`rejectOn\` MUST be an exact single lowercase word that actually appears in that beat's \`text\`, ordered chronologically so the graphic animates in lockstep with the voice!
- Use \`tone: "accent"\` for the single most important takeaway element in each scene, \`"success"\` for proven gains, \`"danger"\` for myths/penalties, \`"info"\` for mechanisms, and \`"neutral"\` for baselines.
- Keep labels super terse (2-4 words) and subtitles <= 7 words so the OLED layout breathes.`;

  return streamNeonJson<PlannedChapter>(ai, prompt, CHAPTER_SCHEMA, onThought);
}

const CALM_NARRATOR = "calm, warm, unhurried narrator speaking clearly with natural conversational pauses";

export async function generateGoogleVoice(
  ai: GoogleGenAI,
  spokenText: string,
  voice: string,
  style = CALM_NARRATOR,
): Promise<{ wavBytes: Uint8Array; durationMs?: number }> {
  const response = await ai.interactions.create({
    model: TTS_MODEL,
    input: [
      {
        type: "user_input",
        content: [
          {
            type: "text",
            text: spokenText,
            annotations: [
              {
                type: "speech_metadata",
                style,
              },
            ],
          },
        ],
      },
    ],
    response_format: { type: "audio" },
    generation_config: { speech_config: [{ voice: voice || "Kore" }] },
  });

  const data = response.output_audio?.data;
  if (!data) throw new Error(`${TTS_MODEL} returned no audio.`);
  const wavBytes = new Uint8Array(Buffer.from(data, "base64"));
  return { wavBytes, durationMs: readWavDurationMs(wavBytes) };
}

export async function transcribeWordTimings(ai: GoogleGenAI, wavBytes: Uint8Array): Promise<RawWordTiming[]> {
  try {
    const response = await ai.interactions.create({
      model: TRANSCRIBE_MODEL,
      input: [{ type: "audio", data: Buffer.from(wavBytes).toString("base64"), mime_type: "audio/wav" }],
      generation_config: {
        transcription_config: { mode: { type: "verbatim", timestamp_granularities: ["word"] } },
      },
    });
    const words: RawWordTiming[] = [];
    for (const step of response.steps ?? []) {
      if (step.type !== "model_output") continue;
      for (const content of step.content ?? []) {
        if (content.type !== "text") continue;
        for (const ann of content.annotations ?? []) {
          if (ann.type === "word_info" && ann.text) {
            const startMs = parseOffsetMs(ann.start_offset);
            const endMs = Math.max(startMs + 50, parseOffsetMs(ann.end_offset));
            words.push({ word: ann.text, startMs, endMs });
          }
        }
      }
    }
    return words;
  } catch {
    return [];
  }
}

function readWavDurationMs(bytes: Uint8Array): number | undefined {
  if (bytes.byteLength < 44) return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!) !== "RIFF") return undefined;
  const byteRate = view.getUint32(28, true);
  if (!byteRate) return undefined;
  let offset = 12;
  while (offset + 8 <= bytes.byteLength) {
    const id = String.fromCharCode(bytes[offset]!, bytes[offset + 1]!, bytes[offset + 2]!, bytes[offset + 3]!);
    const size = view.getUint32(offset + 4, true);
    if (id === "data") return Math.round((size / byteRate) * 1000);
    offset += 8 + size + (size % 2);
  }
  return Math.round(((bytes.byteLength - 44) / byteRate) * 1000);
}
