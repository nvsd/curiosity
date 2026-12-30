import { GoogleGenAI } from "@google/genai";
import type { Exhibit } from "../src/exhibit";
import { parseOffsetMs, type RawWordTiming } from "./align";
import { type PartialCourse, readPartialCourse } from "./partial";
import { CHAPTER_SCHEMA, chapterPrompt, coursePrompt, NARRATOR } from "./teach";

export interface ResearchedChapter {
  number: number;
  title: string;
  summary: string;
}

export interface ResearchedCourse {
  title: string;
  summary: string;
  conceptGlossary: string;
  chapters: ResearchedChapter[];
}

export interface PlannedBeat {
  title: string;
  text: string;
  exhibit: Exhibit;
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

const COURSE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "A short, plain title for what they want to learn: 2 to 8 words." },
    summary: { type: "string", description: "One plain sentence on what people can do or see afterwards." },
    conceptGlossary: {
      type: "string",
      description: "3 to 5 terms that the source or the subject itself uses, separated by ' · '.",
    },
    chapters: {
      type: "array",
      description: "The chapters, in the order that teaches best. As few as the subject needs: 1 for a single idea, at most 14.",
      items: {
        type: "object",
        properties: {
          number: { type: "number" },
          title: { type: "string" },
          summary: { type: "string", description: "One plain sentence on what this chapter shows." },
        },
        required: ["number", "title", "summary"],
      },
    },
  },
  required: ["title", "summary", "conceptGlossary", "chapters"],
};

async function streamNeonJson<T>(
  ai: GoogleGenAI,
  input: string,
  schema: Record<string, unknown>,
  onThought: (thoughtLog: string) => void,
  signal: AbortSignal,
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
    // Leaving the loop closes the connection.
    signal.throwIfAborted();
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

export async function researchCourseWithNeon(
  ai: GoogleGenAI,
  query: string,
  onThought: (thoughtLog: string) => void,
  onPlan: (plan: PartialCourse) => void,
  signal: AbortSignal,
): Promise<ResearchedCourse> {
  return streamNeonJson<ResearchedCourse>(ai, coursePrompt(query), COURSE_SCHEMA, onThought, signal, (json) => onPlan(readPartialCourse(json)));
}

export async function researchChapterWithNeon(
  ai: GoogleGenAI,
  course: { asked: string; title: string; conceptGlossary: string },
  chapter: { number: number; title: string; summary: string },
  onThought: (thoughtLog: string) => void,
  signal: AbortSignal,
  /** What was wrong with the last try. */
  problems: readonly string[] = [],
): Promise<PlannedChapter> {
  const prompt = chapterPrompt(course, chapter, problems);
  return streamNeonJson<PlannedChapter>(ai, prompt, CHAPTER_SCHEMA, onThought, signal);
}

export async function generateGoogleVoice(
  ai: GoogleGenAI,
  spokenText: string,
  voice: string,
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
                style: NARRATOR,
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
