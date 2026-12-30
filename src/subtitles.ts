export interface TimedWord {
  index: number;
  display: string;
  spoken: string;
  strong: boolean;
  start: number;
  end: number;
  /** Which paragraph of the narration it is in. */
  paragraph: number;
}

const LEAD_MS = 120;
const WORD_RE = /(?:`[^`]*`|[^\s`])+/g;

export function normalizeWordKey(raw: string): string {
  return raw.toLowerCase().replace(/^["'(]+|[.,:;!?"')]+$/g, "");
}

function estimateWordMs(spoken: string): number {
  let total = 0;
  for (const piece of spoken.trim().split(/\s+/)) {
    if (!piece) continue;
    const clean = piece.replace(/[^a-zA-Z0-9]/g, "");
    const vowels = clean.toLowerCase().match(/[aeiouy]+/g);
    const syllables = Math.max(1, vowels ? vowels.length : 1);
    total += Math.max(150, 115 + syllables * 82 + Math.min(clean.length, 10) * 14);
    if (/[,;:]$/.test(piece)) total += 130;
  }
  return total || 200;
}

export function parseScriptWords(script: string, timingsJson?: string): { words: TimedWord[]; durationMs: number } {
  const paragraphs = script.trim().split(/\n\s*\n/).filter(Boolean);

  let rawTimings: number[] = [];
  if (timingsJson) {
    try {
      const parsed = JSON.parse(timingsJson);
      if (Array.isArray(parsed)) rawTimings = parsed.filter((n): n is number => typeof n === "number");
    } catch {
      rawTimings = [];
    }
  }

  const items: Array<{ display: string; spoken: string; strong: boolean; paragraph: number; paraEnd: boolean }> = [];

  for (const [paragraph, para] of paragraphs.entries()) {
    const expanded = para.replace(/\*([^*]+)\*/g, (_, inner: string) => inner.replace(/\S+/g, "*$&"));
    const matches = [...expanded.matchAll(WORD_RE)];
    matches.forEach(([token], idx) => {
      const strong = token.startsWith("*");
      const src = strong ? token.slice(1) : token;
      let display = "";
      let spoken = "";
      for (const piece of src.split(/(`[^`]*`)/)) {
        if (!piece) continue;
        if (piece.startsWith("`")) {
          const [shown = "", say = shown] = piece.slice(1, -1).split("|");
          display += shown;
          spoken += say;
        } else {
          display += piece;
          spoken += piece;
        }
      }
      items.push({ display, spoken, strong, paragraph, paraEnd: idx === matches.length - 1 });
    });
  }

  const aligned = rawTimings.length >= items.length * 2 && items.length > 0;
  let clock = 240;
  const words: TimedWord[] = items.map((w, index) => {
    let start: number;
    let end: number;
    if (aligned) {
      start = Math.max(0, (rawTimings[index * 2] ?? clock) - LEAD_MS);
      end = Math.max(start + 60, (rawTimings[index * 2 + 1] ?? start + 220) - LEAD_MS);
      clock = end;
    } else {
      const dur = estimateWordMs(w.spoken);
      start = clock;
      end = clock + dur;
      clock = end + 42;
      if (/[.!?]$/.test(w.spoken)) clock += 220;
      else if (/[,;:]$/.test(w.spoken)) clock += 120;
      if (w.paraEnd) clock += 300;
    }
    return { index, display: w.display, spoken: w.spoken, strong: w.strong, start, end, paragraph: w.paragraph };
  });

  const lastEnd = words.at(-1)?.end ?? 0;
  return { words, durationMs: Math.max(2000, Math.round(lastEnd + 450)) };
}

/** The place where a phrase is said, at or after a word, or -1. */
export function matchPhrase(words: readonly TimedWord[], phrase: string, from = 0): number {
  const keys = phrase.trim().split(/\s+/).map(normalizeWordKey).filter(Boolean);
  if (keys.length === 0) return -1;
  for (let i = from; i <= words.length - keys.length; i++) {
    if (keys.every((key, k) => normalizeWordKey(words[i + k]!.display) === key)) return i;
  }
  return -1;
}

export interface PlacedWord {
  word: TimedWord;
  /** In characters, from the start of its line. */
  column: number;
  line: number;
}

/** Puts a paragraph on lines of this many characters. */
export function placeWords(words: readonly TimedWord[], columns: number): PlacedWord[] {
  let line = 0;
  let column = 0;
  return words.map((word) => {
    if (column > 0 && column + word.display.length > columns) [line, column] = [line + 1, 0];
    const placed = { word, column, line };
    column += word.display.length + 1;
    return placed;
  });
}

/** The paragraph that is said now, for words over a film. */
export function subtitleAt(words: readonly TimedWord[], atMs: number): TimedWord[] {
  for (const paragraph of Map.groupBy(words, (word) => word.paragraph).values()) {
    if (atMs >= paragraph[0]!.start - 150 && atMs <= paragraph[paragraph.length - 1]!.end + 900) return paragraph;
  }
  return [];
}
