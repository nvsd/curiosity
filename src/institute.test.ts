import { type AppTest, test } from "doomed/test";
import { alignScriptTimings, parseOffsetMs } from "../server/align";
import { readPartialBook } from "../server/partial";
import { charactersToWordTimings } from "../server/voice";
import { buildMotionShapes, parseMotionScene, resolveCueMs } from "./motion";
import { activeSubtitleLine, buildSubtitleLines, parseScriptWords } from "./subtitles";
import { parseTrace } from "./trace";

test("Subtitles parse script words and build clean cinema lines", (t) => {
  const parsed = parseScriptWords("Growth isn't a loyalty game. It's a *reach* game.");
  const lines = buildSubtitleLines(parsed.words);
  t.equal(lines.length, 2);
  const first = activeSubtitleLine(lines, parsed.words[0]!.start);
  t.equal(first?.words.length, 5);
});

test("Word alignment maps Gemini Transcribe offsets cleanly", (t) => {
  t.equal(parseOffsetMs("1.2s"), 1200);
  const aligned = alignScriptTimings(
    "Reach *all* buyers.",
    [
      { word: "Reach", startMs: 100, endMs: 400 },
      { word: "all", startMs: 420, endMs: 600 },
      { word: "buyers", startMs: 630, endMs: 1020 },
    ],
    1200,
  );
  t.equal(aligned.timings.length, 6);
  t.equal(aligned.timings[0], 100);
});

test("ElevenLabs character alignment maps cleanly to word timings", (t) => {
  const { words, durationMs } = charactersToWordTimings({
    characters: ["H", "i", " ", "A", "I"],
    character_start_times_seconds: [0.0, 0.08, 0.16, 0.2, 0.3],
    character_end_times_seconds: [0.08, 0.16, 0.2, 0.3, 0.45],
  });
  t.equal(words.length, 2);
  t.equal(words[0]?.word, "Hi");
  t.equal(words[0]?.startMs, 0);
  t.equal(words[1]?.word, "AI");
  t.equal(words[1]?.startMs, 200);
  t.equal(durationMs, 600);
});

test("Kinetic simulation scenes parse and render shapes across time", (t) => {
  const parsed = parseScriptWords("Watch the agent hit the *wall* and *route* around to *oversight*.");
  const scene = parseMotionScene(JSON.stringify({ kind: "sim", id: "guardrail-bypass", kicker: "GATES VS OVERSIGHT", cues: { wall: "wall", route: "route", oversight: "oversight" } }));
  t.equal(scene !== null, true);
  const early = buildMotionShapes(scene!, 760, 428, parsed.words, parsed.durationMs, 500);
  const late = buildMotionShapes(scene!, 760, 428, parsed.words, parsed.durationMs, parsed.durationMs);
  t.equal(early.length > 5 && late.length > 5, true);
});

const SIM_IDS = ["guardrail-bypass", "test-vs-screen", "wide-fanout", "plan-pruning", "model-router", "mockup-morph", "agent-doorway", "film-harness", "root-cause-tree", "daily-retro", "bwf-git-river", "fg-coach-loop"];

test("Every illustrated scene draws from start to end, the same each time, with any recording", (t) => {
  const { words, durationMs } = parseScriptWords("A recording that has none of the words the scenes wait for.");
  for (const id of SIM_IDS) {
    const scene = parseMotionScene(JSON.stringify({ kind: "sim", id, kicker: "" }))!;
    for (const [spoken, length] of [[words, durationMs], [[], 55_000]] as const) {
      for (let i = 0; i <= 20; i++) {
        const draw = () => JSON.stringify(buildMotionShapes(scene, 1200, 580, spoken, length, (length * i) / 20));
        const drawn = draw();
        t.equal(drawn.length > 200, true);
        // A number that isn't one is written as null.
        t.equal(drawn.includes("null"), false);
        t.equal(draw() === drawn, true);
      }
    }
  }
});

const FIRST_LABELS = ["REACH", "LOYALTY MYTH", "LIGHT BUYERS", "MARKET LEADER", "PHYSICAL", "BASELINE"];

test("Every kind of scene parses and shows its first item from the start", (t) => {
  const parsed = parseScriptWords("Penetration drives *loyalty*, not the reverse.");
  const cue = resolveCueMs(parsed.words, "loyalty", 9999);
  t.equal(cue < 9999 && cue > 0, true);

  const samples = [
    { kind: "flow", kicker: "DOUBLE JEOPARDY", steps: [{ label: "Reach" }, { label: "Penetration" }], loopLabel: "COMPOUNDS" },
    {
      kind: "contrast",
      kicker: "MYTH VS DATA",
      left: { label: "Loyalty Myth", items: [{ text: "Focus on superfans" }] },
      right: { label: "Panel Reality", items: [{ text: "Grow light buyers" }] },
    },
    { kind: "bars", kicker: "BUYER SHARE", bars: [{ label: "Light Buyers", value: 78, tone: "accent" }] },
    {
      kind: "matrix",
      kicker: "AVAILABILITY",
      xLow: "Low",
      xHigh: "High",
      yLow: "Low",
      yHigh: "High",
      points: [{ quadrant: "tr", label: "Market Leader" }],
    },
    { kind: "stack", kicker: "GROWTH STACK", layers: [{ label: "Physical" }, { label: "Mental" }] },
    { kind: "timeline", kicker: "STUDY", stops: [{ marker: "01", label: "Baseline" }, { marker: "02", label: "Reach" }] },
  ];

  for (const sample of samples) {
    const scene = parseMotionScene(JSON.stringify(sample));
    t.equal(scene !== null, true);
    const shapes = buildMotionShapes(scene!, 760, 428, parsed.words, parsed.durationMs, 0);
    const shown = shapes.flatMap((shape) => ("text" in shape ? [shape.text.toUpperCase()] : []));
    t.equal(shown.includes(sample.kicker), true);
    t.equal(shown.some((text) => FIRST_LABELS.includes(text)), true);
  }
});

test("A long sentence breaks into lines of about the same length", (t) => {
  const lines = buildSubtitleLines(parseScriptWords(`${"word ".repeat(14)}end.`).words);
  t.equal(lines.map(({ words }) => words.length), [8, 7]);
});

test("A plan that is still being written gives only its complete chapters", (t) => {
  const plan = readPartialBook(
    '{"title":"How Brands Grow","author":"Byron Sharp","summary":"Grow by \\"reach\\".","chapters":[{"number":1,"title":"Evidence {1}","summary":"a"},{"number":2,"title":"Not fin',
  );
  t.equal(plan.title, "How Brands Grow");
  t.equal(plan.summary, 'Grow by "reach".');
  t.equal(plan.chapters.map(({ title }) => title), ["Evidence {1}"]);
  t.equal(readPartialBook('{"tit').chapters, []);
});

test("The research log splits into thoughts and searches", (t) => {
  t.equal(parseTrace("**Finding the book**\n\nLooking for the contents.\nSearching: how brands grow · byron sharp\n**Checking**Two editions."), [
    { kind: "thought", title: "Finding the book", detail: "Looking for the contents." },
    { kind: "search", title: "how brands grow", detail: "" },
    { kind: "search", title: "byron sharp", detail: "" },
    { kind: "thought", title: "Checking", detail: "Two editions." },
  ]);
});

/** Starts a book, and gives it what the server found out so far. */
function research(t: AppTest, change: Record<string, unknown>) {
  t.type("A book or a topic", "How Brands Grow");
  t.press("Start");
  t.server = { ...t.server, books: t.server.books!.map((book) => ({ ...book, ...change })) };
  t.pull();
  return t.server.books![0]!.id as string;
}

const chapter = (bookId: string, number: number, status: string) => ({
  id: `${bookId}-ch${number}`,
  bookId,
  number,
  title: `Chapter title ${number}`,
  summary: "What it shows.",
  thoughtLog: "**Planning the parts**",
  status,
  progress: "",
  error: "",
});

test("Research shows next to the plan while it runs, and goes away when the plan is ready", (t) => {
  const id = research(t, { thoughtLog: "**Finding the book**\nSearching: byron sharp chapters" });
  t.sees("Finding the book", "Research");
  t.sees("byron sharp chapters", "Research");

  t.server = { ...t.server, chapters: [chapter(id, 1, "outlined")] };
  t.pull();
  t.sees("Chapter title 1", "Study plan");
  t.sees("Finding the book", "Research");

  t.shortcut("t");
  t.seesNo("Finding the book");
  t.shortcut("t");
  t.sees("Finding the book");
  t.shortcut("t");
  t.shortcut("escape");
  t.press("How Brands Grow, Researching…");
  t.sees("Finding the book");

  t.server = { ...t.server, books: t.server.books!.map((book) => ({ ...book, status: "ready" })) };
  t.pull();
  t.seesNo("Finding the book");
  t.press("Show research");
  t.sees("Finding the book");
});

test("A lesson that plays is only the subtitles and the animation", (t) => {
  const id = research(t, { status: "ready" });
  const beats = [1, 2].map((order) => ({
    id: `${id}-b${order}`,
    chapterId: `${id}-ch1`,
    bookId: id,
    order,
    title: `Beat ${order}`,
    text: "Growth isn't a loyalty game. It's a reach game, and it always was.",
    imagePrompt: "",
    imageUrl: "",
    layersJson: JSON.stringify({ kind: "flow", steps: [{ label: "Reach" }, { label: "Growth" }] }),
    audioUrl: "",
    timingsJson: "[]",
    durationMs: 6000,
    status: "ready",
    done: false,
  }));
  t.server = { ...t.server, chapters: [chapter(id, 1, "ready")], beats };
  t.pull();
  t.press("Chapter 1: Chapter title 1, 0 of 2 done");
  t.sees("Show research");
  t.press("Start");
  t.sees("Growth isn't");
  t.wait(3);
  t.seesNo("Show research");
  t.seesNo("Timeline");
  t.seesNo("Speed");
  t.sees("reach game");

  t.shortcut("arrowleft");
  t.sees("Timeline");
  t.wait(3);
  t.seesNo("Timeline");

  t.shortcut("space");
  t.sees("Timeline");
  t.shortcut("space");
  t.wait(6);
  t.press("Continue");
  t.wait(7);
  t.press("Finish");
  t.sees("2 of 2 done");
});
