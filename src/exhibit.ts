import { clamp, ease, lerp } from "doomed";
import { matchPhrase, type TimedWord } from "./subtitles";

/** What a step points at with color. */
export type Tone = "good" | "bad" | "note";
export type CastState = "idle" | "working" | "done" | "failed";
/** How a line goes wrong: its characters scramble, its result keeps changing, or it is deleted. */
export type Act = "scramble" | "flip" | "delete";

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
  /** Everything in these lines fades out, except these pieces of them. */
  keep?: Record<string, string[]>;
  /** The pieces that were kept move together onto this line, in order. */
  join?: string;
  /** These lines go wrong, until they get a new text. */
  act?: Record<string, Act>;
  /** This many bugs crawl over the exhibit until the next step that says how many. */
  bugs?: number;
  /** How red the screen is when this is said, from 0 to 1. It gets there slowly, and stays until a step says otherwise. */
  alarm?: number;
}

/** The thing the lesson is about, as text on the screen, and how it changes. */
export interface Exhibit {
  /** A line that is a `card` has a border, like a ticket. */
  lines: { id: string; text: string | null; card?: boolean }[];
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
  /** The pieces still showing in lines that lost the rest of their text. */
  kept: Record<string, readonly string[]>;
  /** The line that pieces move onto in this frame. */
  join: string | undefined;
  acts: Record<string, { act: Act; atMs: number }>;
  bugs: { count: number; atMs: number };
  alarm: number;
}

const TONES = ["good", "bad", "note"];
const ACTS = ["scramble", "flip", "delete"];
const STATES = ["idle", "working", "done", "failed"];
const MOST_LINES = 14;
const MOST_CHARACTERS = 58;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isLine = (value: unknown): value is string | null => value === null || typeof value === "string";

function isStep(value: unknown): value is Step {
  if (!isRecord(value) || typeof value.on !== "string") return false;
  const { set, focus, mark, cast, keep, join, act, bugs, alarm } = value;
  return (
    (set === undefined || (isRecord(set) && Object.values(set).every(isLine))) &&
    (focus === undefined || (Array.isArray(focus) && focus.every((id) => typeof id === "string"))) &&
    (mark === undefined || (isRecord(mark) && typeof mark.text === "string" && TONES.includes(mark.tone as string))) &&
    (cast === undefined || (isRecord(cast) && Object.values(cast).every((state) => STATES.includes(state as string)))) &&
    (keep === undefined || (isRecord(keep) && Object.values(keep).every((pieces) => Array.isArray(pieces) && pieces.every((piece) => typeof piece === "string")))) &&
    (join === undefined || typeof join === "string") &&
    (act === undefined || (isRecord(act) && Object.values(act).every((name) => ACTS.includes(name as string)))) &&
    (bugs === undefined || typeof bugs === "number") &&
    (alarm === undefined || typeof alarm === "number")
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

/** The lines after the kept pieces moved together: one line has them all, and the lines they came from are gone. */
function joined(lines: Frame["lines"], kept: Frame["kept"], onto: string): Frame["lines"] {
  const from = Object.keys(lines).filter((id) => kept[id]);
  const text = from.flatMap((id) => kept[id]!).join(" ");
  return { ...lines, ...Object.fromEntries(from.map((id) => [id, null])), [onto]: text };
}

function frameAfter(last: Frame, { set = {}, cast, focus = [], mark, keep, join, act = {}, bugs, alarm }: Step, atMs: number): Frame {
  const lines = { ...(join ? joined(last.lines, last.kept, join) : last.lines), ...set };
  const kept = join ? {} : { ...Object.fromEntries(Object.entries(last.kept).filter(([id]) => !(id in set))), ...keep };
  const acts = {
    ...Object.fromEntries(Object.entries(last.acts).filter(([id]) => !(id in set))),
    ...Object.fromEntries(Object.entries(act).map(([id, name]) => [id, { act: name, atMs }])),
  };
  return {
    atMs,
    lines,
    cast: { ...last.cast, ...cast },
    focus,
    mark,
    kept,
    join,
    acts,
    bugs: bugs === undefined ? last.bugs : { count: bugs, atMs },
    alarm: clamp(alarm ?? last.alarm, 0, 1),
  };
}

/** Where each piece is in a text, one after the other. A piece that isn't there is left out. */
export function piecesOf(text: string, pieces: readonly string[]): { from: number; to: number }[] {
  let after = 0;
  return pieces.flatMap((piece) => {
    const from = text.indexOf(piece, after);
    if (from < 0) return [];
    after = from + piece.length;
    return [{ from, to: after }];
  });
}

/** Every state of the exhibit, each with the time that its word is said. A step whose words are never said is left out. */
export function framesOf(exhibit: Exhibit, words: readonly TimedWord[]): Frame[] {
  let last: Frame = {
    atMs: 0,
    lines: Object.fromEntries(exhibit.lines.map(({ id, text }) => [id, text])),
    cast: Object.fromEntries((exhibit.cast ?? []).map(({ id }) => [id, "idle" as const])),
    focus: [],
    mark: undefined,
    kept: {},
    join: undefined,
    acts: {},
    bugs: { count: 0, atMs: 0 },
    alarm: 0,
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

const CALM_MS = 800;

/** How red the screen is, from 0 to 1. It rises until the word that asks for more, and falls after the word that asks for less. It never flickers. */
export function alarmAt(frames: readonly Frame[], atMs: number): number {
  const now = Math.max(0, frames.findLastIndex((frame) => atMs >= frame.atMs));
  const frame = frames[now]!;
  const next = frames[now + 1];
  if (next && next.alarm > frame.alarm) return lerp(frame.alarm, next.alarm, clamp((atMs - frame.atMs) / Math.max(1, next.atMs - frame.atMs), 0, 1));
  const last = frames[now - 1]?.alarm ?? 0;
  return last > frame.alarm ? lerp(last, frame.alarm, ease(clamp((atMs - frame.atMs) / CALM_MS, 0, 1), "inOut")) : frame.alarm;
}

/** What is wrong with an exhibit for this narration, in words that its author can act on. */
export function problemsOf(exhibit: Exhibit, words: readonly TimedWord[]): string[] {
  const problems: string[] = [];
  const lines = new Set(exhibit.lines.map(({ id }) => id));
  const cast = new Set((exhibit.cast ?? []).map(({ id }) => id));
  let kept: Record<string, readonly string[]> = {};
  let shown: Record<string, string | null> = Object.fromEntries(exhibit.lines.map(({ id, text }) => [id, text]));
  const tooLong = (text: string | null) => {
    if (text && text.length > MOST_CHARACTERS) problems.push(`"${text}" is longer than ${MOST_CHARACTERS} characters.`);
  };
  const tooMany = (when: string) => {
    const count = Object.values(shown).filter((text) => text !== null).length;
    if (count > MOST_LINES) problems.push(`There are ${count} lines ${when}. ${MOST_LINES} is the most that fits.`);
  };
  exhibit.lines.forEach(({ text }) => tooLong(text));
  tooMany("at the start");
  let from = 0;
  for (const { on, set = {}, focus = [], mark, cast: states = {}, keep = {}, join, act = {} } of exhibit.steps) {
    const index = matchPhrase(words, on, from);
    if (index < 0) problems.push(`"${on}" isn't said after the step before it.`);
    else from = index;
    for (const id of [...Object.keys(set), ...focus, ...Object.keys(keep), ...Object.keys(act), ...(join ? [join] : [])]) if (!lines.has(id)) problems.push(`The step on "${on}" uses the line "${id}", which doesn't exist.`);
    for (const id of Object.keys(states)) if (!cast.has(id)) problems.push(`The step on "${on}" uses the cast member "${id}", which doesn't exist.`);
    Object.values(set).forEach(tooLong);
    if (join) {
      if (Object.keys(kept).length === 0) problems.push(`The step on "${on}" joins pieces, but no step before it kept any.`);
      shown = joined(shown, kept, join);
      tooLong(shown[join] ?? null);
      kept = {};
    }
    Object.assign(shown, set);
    tooMany(`on "${on}"`);
    for (const [id, pieces] of Object.entries(keep)) {
      if (piecesOf(shown[id] ?? "", pieces).length < pieces.length) problems.push(`The step on "${on}" keeps pieces that aren't in the line "${id}", in that order.`);
    }
    Object.assign(kept, keep);
    if (mark && !Object.values(shown).some((text) => text?.includes(mark.text))) problems.push(`The step on "${on}" marks "${mark.text}", which isn't on the screen.`);
  }
  return problems;
}
