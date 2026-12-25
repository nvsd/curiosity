export interface TimedWord {
  index: number;
  display: string;
  spoken: string;
  strong: boolean;
  start: number;
  end: number;
  sentenceIndex: number;
}

export interface SubtitleLine {
  sentenceIndex: number;
  words: readonly TimedWord[];
  start: number;
  end: number;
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

  const items: Array<{ display: string; spoken: string; strong: boolean; sentenceIndex: number; paraEnd: boolean }> = [];
  let sentenceIndex = 0;

  for (const para of paragraphs) {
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
      items.push({ display, spoken, strong, sentenceIndex, paraEnd: idx === matches.length - 1 });
      if (/[.!?]$/.test(spoken) || idx === matches.length - 1) sentenceIndex++;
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
    return { index, display: w.display, spoken: w.spoken, strong: w.strong, start, end, sentenceIndex: w.sentenceIndex };
  });

  const lastEnd = words.at(-1)?.end ?? 0;
  return { words, durationMs: Math.max(2000, Math.round(lastEnd + 450)) };
}

export function buildSubtitleLines(words: readonly TimedWord[]): SubtitleLine[] {
  const bySentence = new Map<number, TimedWord[]>();
  for (const w of words) {
    let list = bySentence.get(w.sentenceIndex);
    if (!list) bySentence.set(w.sentenceIndex, (list = []));
    list.push(w);
  }
  const lines: SubtitleLine[] = [];
  for (const [sentenceIndex, group] of bySentence.entries()) {
    // Lines of about the same length, so that a long sentence doesn't end with one word alone.
    const size = Math.ceil(group.length / Math.ceil(group.length / 14));
    for (let i = 0; i < group.length; i += size) {
      const slice = group.slice(i, i + size);
      if (slice.length === 0) continue;
      lines.push({ sentenceIndex, words: slice, start: slice[0]!.start, end: slice[slice.length - 1]!.end });
    }
  }
  return lines;
}

export function activeSubtitleLine(lines: readonly SubtitleLine[], atMs: number): SubtitleLine | undefined {
  if (lines.length === 0) return undefined;
  for (let i = lines.length - 1; i >= 0; i--) {
    if (atMs >= lines[i]!.start - 80) return lines[i];
  }
  return lines[0];
}
