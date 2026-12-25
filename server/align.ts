import { normalizeWordKey, parseScriptWords } from "../src/subtitles";

export interface RawWordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

export function parseOffsetMs(offset: string | undefined): number {
  if (!offset) return 0;
  const trimmed = offset.trim();
  if (trimmed.endsWith("ms")) return Math.round(Number.parseFloat(trimmed) || 0);
  if (trimmed.endsWith("s")) return Math.round((Number.parseFloat(trimmed) || 0) * 1000);
  return Math.round((Number.parseFloat(trimmed) || 0) * 1000);
}

export function alignScriptTimings(
  script: string,
  asrWords: readonly RawWordTiming[],
  audioDurationMs?: number,
): { timings: number[]; durationMs: number } {
  const fallback = parseScriptWords(script);
  const scriptWords = fallback.words;
  if (scriptWords.length === 0) return { timings: [], durationMs: 2000 };

  if (asrWords.length === 0) {
    const scale = audioDurationMs && fallback.durationMs > 0 ? audioDurationMs / fallback.durationMs : 1;
    const timings: number[] = [];
    for (const w of scriptWords) timings.push(Math.round(w.start * scale), Math.round(w.end * scale));
    return { timings, durationMs: Math.round((audioDurationMs ?? fallback.durationMs) + 350) };
  }

  const matched: Array<{ startMs: number; endMs: number } | null> = new Array(scriptWords.length).fill(null);
  let cursor = 0;

  for (let i = 0; i < scriptWords.length; i++) {
    const parts = scriptWords[i]!.spoken.trim().split(/\s+/).map(normalizeWordKey).filter(Boolean);
    const firstKey = parts[0] ?? normalizeWordKey(scriptWords[i]!.display);
    const lastKey = parts[parts.length - 1] ?? firstKey;

    let foundStart = -1;
    const lookahead = Math.min(asrWords.length, cursor + 8);
    for (let j = cursor; j < lookahead; j++) {
      if (normalizeWordKey(asrWords[j]!.word) === firstKey) {
        foundStart = j;
        break;
      }
    }
    if (foundStart >= 0) {
      let foundEnd = foundStart;
      if (parts.length > 1) {
        const endLimit = Math.min(asrWords.length - 1, foundStart + parts.length + 2);
        for (let k = foundStart + 1; k <= endLimit; k++) {
          if (normalizeWordKey(asrWords[k]!.word) === lastKey) {
            foundEnd = k;
            break;
          }
        }
      }
      matched[i] = {
        startMs: asrWords[foundStart]!.startMs,
        endMs: Math.max(asrWords[foundStart]!.startMs + 60, asrWords[foundEnd]!.endMs),
      };
      cursor = foundEnd + 1;
    }
  }

  const totalEnd = Math.max(audioDurationMs ?? 0, asrWords[asrWords.length - 1]?.endMs ?? 0, fallback.durationMs);
  const timings: number[] = [];

  for (let i = 0; i < scriptWords.length; i++) {
    const hit = matched[i];
    if (hit) {
      timings.push(Math.round(hit.startMs), Math.round(hit.endMs));
      continue;
    }
    let prevIdx = i - 1;
    while (prevIdx >= 0 && !matched[prevIdx]) prevIdx--;
    let nextIdx = i + 1;
    while (nextIdx < scriptWords.length && !matched[nextIdx]) nextIdx++;

    const prevEnd = prevIdx >= 0 ? matched[prevIdx]!.endMs : 200;
    const nextStart = nextIdx < scriptWords.length ? matched[nextIdx]!.startMs : Math.max(prevEnd + 300, totalEnd - 250);
    const spanCount = Math.max(1, nextIdx - prevIdx - 1);
    const slot = Math.max(80, (nextStart - prevEnd) / spanCount);
    const start = Math.round(prevEnd + (i - prevIdx - 1) * slot);
    timings.push(start, Math.round(start + Math.max(60, slot * 0.88)));
  }

  const finalEnd = timings.at(-1) ?? totalEnd;
  return { timings, durationMs: Math.round(Math.max(finalEnd, audioDurationMs ?? 0) + 450) };
}
