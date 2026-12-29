import type { GoogleGenAI } from "@google/genai";
import type { RawWordTiming } from "./align";
import { generateGoogleVoice, transcribeWordTimings } from "./gemini";

const DEFAULT_ELEVENLABS_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"; // George — calm, warm editorial narrator
const DEFAULT_ELEVENLABS_MODEL_ID = "eleven_multilingual_v2";

export interface ElevenLabsAlignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

export interface SynthesizedVoice {
  provider: "elevenlabs" | "google";
  ext: ".mp3" | ".wav";
  bytes: Uint8Array;
  words: RawWordTiming[];
  durationMs?: number;
}

export function hasElevenLabsKey(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY || process.env.XI_API_KEY);
}

/** Converts ElevenLabs character-level alignment arrays into word-level millisecond timings. */
export function charactersToWordTimings(alignment: ElevenLabsAlignment | undefined): {
  words: RawWordTiming[];
  durationMs?: number;
} {
  if (!alignment?.characters?.length) return { words: [] };
  const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = alignment;
  const words: RawWordTiming[] = [];
  let current = "";
  let wordStart = -1;
  let wordEnd = -1;

  const flush = () => {
    const clean = current.trim();
    if (clean && wordStart >= 0) {
      const startMs = Math.max(0, Math.round(wordStart * 1000));
      const endMs = Math.max(startMs + 50, Math.round(wordEnd * 1000));
      words.push({ word: clean, startMs, endMs });
    }
    current = "";
    wordStart = -1;
    wordEnd = -1;
  };

  for (let i = 0; i < characters.length; i++) {
    const ch = characters[i] ?? "";
    const s = starts[i] ?? 0;
    const e = ends[i] ?? s;
    if (/\s/.test(ch)) {
      flush();
    } else {
      if (wordStart < 0) wordStart = s;
      wordEnd = Math.max(wordEnd, e);
      current += ch;
    }
  }
  flush();

  const lastEnd = ends[ends.length - 1];
  const durationMs = typeof lastEnd === "number" && Number.isFinite(lastEnd) ? Math.round(lastEnd * 1000) + 150 : undefined;
  return { words, durationMs };
}

/** Synthesizes narration via ElevenLabs `/with-timestamps` (audio + word alignment in one call). */
export async function generateElevenLabsVoice(
  spokenText: string,
  voiceId = process.env.ELEVENLABS_VOICE_ID || DEFAULT_ELEVENLABS_VOICE_ID,
): Promise<SynthesizedVoice> {
  const apiKey = process.env.ELEVENLABS_API_KEY || process.env.XI_API_KEY;
  if (!apiKey) throw new Error("Missing ELEVENLABS_API_KEY.");

  const modelId = process.env.ELEVENLABS_MODEL_ID || DEFAULT_ELEVENLABS_MODEL_ID;
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: spokenText,
      model_id: modelId,
      voice_settings: {
        stability: 0.55,
        similarity_boost: 0.78,
        style: 0.15,
        use_speaker_boost: true,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`ElevenLabs TTS failed (${res.status}): ${errText.slice(0, 240)}`);
  }

  const payload = (await res.json()) as {
    audio_base64?: string;
    normalized_alignment?: ElevenLabsAlignment;
    alignment?: ElevenLabsAlignment;
  };
  if (!payload.audio_base64) throw new Error("ElevenLabs returned no audio_base64.");

  const bytes = new Uint8Array(Buffer.from(payload.audio_base64, "base64"));
  const { words, durationMs } = charactersToWordTimings(payload.normalized_alignment ?? payload.alignment);
  return { provider: "elevenlabs", ext: ".mp3", bytes, words, durationMs };
}

/** Uses ElevenLabs when `ELEVENLABS_API_KEY` is configured, falling back to Google Voice + Gemini Transcribe. */
export async function synthesizeVoice(
  ai: GoogleGenAI,
  spokenText: string,
  fallbackGoogleVoice = "Kore",
): Promise<SynthesizedVoice> {
  if (hasElevenLabsKey()) {
    return generateElevenLabsVoice(spokenText);
  }
  const tts = await generateGoogleVoice(ai, spokenText, fallbackGoogleVoice);
  const words = await transcribeWordTimings(ai, tts.wavBytes);
  return { provider: "google", ext: ".wav", bytes: tts.wavBytes, words, durationMs: tts.durationMs };
}
