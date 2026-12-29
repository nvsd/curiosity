import { matchPhrase, type TimedWord } from "./subtitles";

/** What a step points at with color. */
export type Tone = "good" | "bad" | "note";
export type CastState = "idle" | "working" | "done" | "failed";

/** What the screen shows changes when the narrator says `on`. */
export interface Step {
  /** One or more words of the narration, in the order they are said. */
  on: string;
  /** New text for lines. `null` takes a line away. */
  set?: Record<string, string | null>;
  /** Only these lines stay bright until the next step. */
  focus?: string[];
  /** Colors this piece of a line until the next step. */
  mark?: { text: string; tone: Tone };
  cast?: Record<string, CastState>;
}

/** The thing the lesson is about, as text on the screen, and how it changes. */
export interface Exhibit {
  lines: { id: string; text: string | null }[];
  /** A few parties that run, succeed or fail. */
  cast?: { id: string; name: string }[];
  steps: Step[];
}

/** The exhibit from one step until the next. */
export interface Frame {
  atMs: number;
  lines: Record<string, string | null>;
  cast: Record<string, CastState>;
  focus: readonly string[];
  mark: Step["mark"];
}

const TONES = ["good", "bad", "note"];
const STATES = ["idle", "working", "done", "failed"];
const MOST_LINES = 14;
const MOST_CHARACTERS = 58;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isLine = (value: unknown): value is string | null => value === null || typeof value === "string";

function isStep(value: unknown): value is Step {
  if (!isRecord(value) || typeof value.on !== "string") return false;
  const { set, focus, mark, cast } = value;
  return (
    (set === undefined || (isRecord(set) && Object.values(set).every(isLine))) &&
    (focus === undefined || (Array.isArray(focus) && focus.every((id) => typeof id === "string"))) &&
    (mark === undefined || (isRecord(mark) && typeof mark.text === "string" && TONES.includes(mark.tone as string))) &&
    (cast === undefined || (isRecord(cast) && Object.values(cast).every((state) => STATES.includes(state as string))))
  );
}

export function parseExhibit(json: string): Exhibit | null {
  try {
    const value: unknown = JSON.parse(json);
    if (!isRecord(value) || !Array.isArray(value.lines) || !Array.isArray(value.steps)) return null;
    const hasLines = value.lines.every((line) => isRecord(line) && typeof line.id === "string" && isLine(line.text));
    const hasCast =
      value.cast === undefined || (Array.isArray(value.cast) && value.cast.every((c) => isRecord(c) && typeof c.id === "string" && typeof c.name === "string"));
    return hasLines && hasCast && value.steps.every(isStep) ? (value as unknown as Exhibit) : null;
  } catch {
    return null;
  }
}

const frameAfter = (last: Frame, step: Step, atMs: number): Frame => ({
  atMs,
  lines: { ...last.lines, ...step.set },
  cast: { ...last.cast, ...step.cast },
  focus: step.focus ?? [],
  mark: step.mark,
});

/** Every state of the exhibit, each with the time that its word is said. A step whose words are never said is left out. */
export function framesOf(exhibit: Exhibit, words: readonly TimedWord[]): Frame[] {
  let last: Frame = {
    atMs: 0,
    lines: Object.fromEntries(exhibit.lines.map(({ id, text }) => [id, text])),
    cast: Object.fromEntries((exhibit.cast ?? []).map(({ id }) => [id, "idle" as const])),
    focus: [],
    mark: undefined,
  };
  const frames = [last];
  let from = 0;
  for (const step of exhibit.steps) {
    const index = matchPhrase(words, step.on, from);
    if (index < 0) continue;
    from = index;
    last = frameAfter(last, step, words[index]!.start);
    frames.push(last);
  }
  return frames;
}

/** What is wrong with an exhibit for this narration, in words that its author can act on. */
export function problemsOf(exhibit: Exhibit, words: readonly TimedWord[]): string[] {
  const problems: string[] = [];
  const lines = new Set(exhibit.lines.map(({ id }) => id));
  const cast = new Set((exhibit.cast ?? []).map(({ id }) => id));
  const shown: Record<string, string | null> = Object.fromEntries(exhibit.lines.map(({ id, text }) => [id, text]));
  if (exhibit.lines.length > MOST_LINES) problems.push(`There are ${exhibit.lines.length} lines. ${MOST_LINES} is the most that fits.`);
  const tooLong = (text: string | null) => {
    if (text && text.length > MOST_CHARACTERS) problems.push(`"${text}" is longer than ${MOST_CHARACTERS} characters.`);
  };
  exhibit.lines.forEach(({ text }) => tooLong(text));
  let from = 0;
  for (const { on, set = {}, focus = [], mark, cast: states = {} } of exhibit.steps) {
    const index = matchPhrase(words, on, from);
    if (index < 0) problems.push(`"${on}" isn't said after the step before it.`);
    else from = index;
    for (const id of [...Object.keys(set), ...focus]) if (!lines.has(id)) problems.push(`The step on "${on}" uses the line "${id}", which doesn't exist.`);
    for (const id of Object.keys(states)) if (!cast.has(id)) problems.push(`The step on "${on}" uses the cast member "${id}", which doesn't exist.`);
    Object.values(set).forEach(tooLong);
    Object.assign(shown, set);
    if (mark && !Object.values(shown).some((text) => text?.includes(mark.text))) problems.push(`The step on "${on}" marks "${mark.text}", which isn't on the screen.`);
  }
  return problems;
}
