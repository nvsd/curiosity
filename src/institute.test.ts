import { type AppTest, test } from "doomed/test";
import { alignScriptTimings, parseOffsetMs } from "../server/align";
import { readPartialCourse } from "../server/partial";
import { chapterPrompt, coursePrompt } from "../server/teach";
import { charactersToWordTimings } from "../server/voice";
import { LESSONS } from "../lessons";
import { alarmAt, framesOf, parseExhibit, problemsOf } from "./exhibit";
import { drawExhibit, sharedEnds } from "./exhibit-draw";
import { matchPhrase, pageAt, parseScriptWords } from "./subtitles";
import { parseTrace } from "./trace";

const EXHIBITS = LESSONS.flatMap(({ parts }) => parts).flatMap((part) => ("exhibit" in part ? [part] : []));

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

test("The narration keeps its paragraphs, and a phrase is found after the one before it", (t) => {
  const { words } = parseScriptWords("Press it. Press *it* again.\n\nTwo kettles.");
  t.equal(words.map(({ paragraph }) => paragraph), [0, 0, 0, 0, 0, 1, 1]);
  t.equal(matchPhrase(words, "press it"), 0);
  t.equal(matchPhrase(words, "press it again"), 2);
  t.equal(matchPhrase(words, "press", 3), -1);
});

test("A long narration turns pages between paragraphs, and shows every word on one of them", (t) => {
  const { words } = parseScriptWords(Array.from({ length: 9 }, (_, i) => `Paragraph ${i} has a few words that need two lines.`).join("\n\n"));
  const seen = new Set<number>();
  for (const word of words) {
    const page = pageAt(words, word.start, 30, 200, 24, 24);
    t.equal(page.includes(word), true);
    t.equal(new Set(page.map(({ paragraph }) => paragraph)).size <= 3, true);
    for (const { index } of page) seen.add(index);
  }
  t.equal(seen.size, words.length);
});

test("Only the piece of a line that differs changes", (t) => {
  t.equal(sharedEnds("charged    £40", "charged    £80"), { head: 12, tail: 1 });
  t.equal(sharedEnds('buy("kettle")', 'buy("kettle", key)'), { head: 12, tail: 1 });
  t.equal(sharedEnds("aa", "aaa"), { head: 2, tail: 0 });
});

test("An exhibit says what is wrong with it", (t) => {
  const { words } = parseScriptWords("The card is charged.");
  const exhibit = parseExhibit(JSON.stringify({ lines: [{ id: "card", text: "£0" }], steps: [{ on: "charged", set: { cart: "£40" } }, { on: "refund" }] }))!;
  t.equal(problemsOf(exhibit, words).length, 2);
  t.equal(framesOf(exhibit, words).length, 2);
  t.equal(parseExhibit('{"lines":[{"id":1}],"steps":[]}'), null);
  t.equal(parseExhibit("nonsense"), null);
});

test("Kept pieces of a quote move together onto one line, and the rest goes", (t) => {
  const { words } = parseScriptWords("Remove the rambling, all of it, and then get to the point.");
  const lines = [
    { id: "one", text: "I should be able to turn off GitHub. And" },
    { id: "two", text: "everything should work the same" },
    { id: "three", text: "or whatever." },
  ];
  const keep = { one: ["turn off GitHub. And"], two: ["work", "the same"], three: [] };
  const exhibit = parseExhibit(JSON.stringify({ lines, steps: [{ on: "remove", keep }, { on: "get", join: "one" }] }))!;
  t.equal(problemsOf(exhibit, words), []);
  const frames = framesOf(exhibit, words);
  t.equal(frames.at(-1)!.lines, { one: "turn off GitHub. And work the same", two: null, three: null });

  const textAt = (atMs: number) => drawExhibit(exhibit, frames, 640, 600, atMs).flatMap((shape) => ("text" in shape ? [shape] : []));
  t.equal(textAt(frames[2]!.atMs - 1).map(({ text }) => text), ["turn off GitHub. And", "work", "the same"]);
  const settled = textAt(frames[2]!.atMs + 5000);
  t.equal(settled.map(({ text }) => text), ["turn off GitHub. And work the same"]);
  // The last picture of the move is where the line it becomes is.
  const landed = textAt(frames[2]!.atMs + 979);
  t.equal(landed.length, 3);
  for (const { y } of landed) t.equal(Math.round(y!), Math.round(settled[0]!.y!));
  t.equal(Math.round(landed[0]!.x!), Math.round(settled[0]!.x!));
  // Pieces that share a height never overlap.
  for (let ms = 0; ms < 980; ms += 20) {
    const moving = textAt(frames[2]!.atMs + ms);
    const advance = (landed[1]!.x! - landed[0]!.x!) / "turn off GitHub. And ".length;
    for (const a of moving) for (const b of moving) {
      if (a !== b && a.x! <= b.x! && Math.abs(a.y! - b.y!) < 20) t.equal(a.x! + a.text!.length * advance <= b.x! + 1, true);
    }
  }

  const wrong = parseExhibit(JSON.stringify({ lines, steps: [{ on: "remove", join: "one" }, { on: "rambling", keep: { one: ["turn on"] } }] }))!;
  t.equal(problemsOf(wrong, words).length, 2);
});

test("The screen gets red without a flicker, and is calm again at the end", (t) => {
  for (const { text, exhibit } of EXHIBITS) {
    const { words, durationMs } = parseScriptWords(text);
    const frames = framesOf(exhibit, words);
    const levels = Array.from({ length: Math.ceil(durationMs / 20) + 100 }, (_, i) => alarmAt(frames, i * 20));
    const peak = Math.max(...levels);
    const top = levels.indexOf(peak);
    t.equal(levels.every((level) => level >= 0 && level <= 1), true);
    t.equal(levels.slice(1, top + 1).every((level, i) => level >= levels[i]!), true);
    t.equal(levels.slice(top + 1).every((level, i) => level <= levels[top + i]!), true);
    t.equal(levels.at(-1), 0);
  }
});

test("Every part of the lessons that come with the app draws from start to end", (t) => {
  for (const { text, exhibit } of EXHIBITS) {
    const { words, durationMs } = parseScriptWords(text);
    t.equal(problemsOf(exhibit, words), []);
    const frames = framesOf(exhibit, words);
    t.equal(frames.length, exhibit.steps.length + 1);
    for (let i = 0; i <= 40; i++) {
      const drawn = JSON.stringify(drawExhibit(exhibit, frames, 640, 600, (durationMs * i) / 40));
      // A number that isn't one is written as null.
      t.equal(drawn.includes("null"), false);
    }
  }
});

test("A plan that is still being written gives only its complete chapters", (t) => {
  const plan = readPartialCourse(
    '{"title":"How Brands Grow","summary":"Grow by \\"reach\\".","chapters":[{"number":1,"title":"Evidence {1}","summary":"a"},{"number":2,"title":"Not fin',
  );
  t.equal(plan.title, "How Brands Grow");
  t.equal(plan.summary, 'Grow by "reach".');
  t.equal(plan.chapters.map(({ title }) => title), ["Evidence {1}"]);
  t.equal(readPartialCourse('{"tit').chapters, []);
});

test("The research log splits into thoughts and searches", (t) => {
  t.equal(parseTrace("**Finding the source**\n\nLooking for the contents.\nSearching: how brands grow · byron sharp\n**Checking**Two editions."), [
    { kind: "thought", title: "Finding the source", detail: "Looking for the contents." },
    { kind: "search", title: "how brands grow", detail: "" },
    { kind: "search", title: "byron sharp", detail: "" },
    { kind: "thought", title: "Checking", detail: "Two editions." },
  ]);
});

/** Starts a course, and gives it what the server found out so far. */
function research(t: AppTest, change: Record<string, unknown>) {
  t.type("Type or paste anything", "How Brands Grow");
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

test("People can paste a whole page, and all of it is what they want to learn", (t) => {
  const page = `${"How we ship things here. ".repeat(20)}The end.`;
  t.type("Type or paste anything", page);
  t.press("Start");
  const [asked] = t.server.books!;
  t.equal(asked!.query, page);
  t.equal(String(asked!.title).length <= 81, true);
  for (const prompt of [coursePrompt(page), chapterPrompt({ asked: page, title: "Shipping", conceptGlossary: "" }, { number: 1, title: "First", summary: "" }, [])]) t.equal(prompt.includes(page), true);
});

test("Research shows next to the plan while it runs, and goes away when the plan is ready", (t) => {
  const id = research(t, { thoughtLog: "**Finding the source**\nSearching: byron sharp chapters" });
  t.sees("Finding the source", "Research");
  t.sees("byron sharp chapters", "Research");

  t.server = { ...t.server, chapters: [chapter(id, 1, "outlined")] };
  t.pull();
  t.sees("Chapter title 1", "Study plan");
  t.sees("Finding the source", "Research");

  t.shortcut("t");
  t.seesNo("Finding the source");
  t.shortcut("t");
  t.sees("Finding the source");
  t.shortcut("t");
  t.shortcut("escape");
  t.press("How Brands Grow, Researching…");
  t.sees("Finding the source");

  t.server = { ...t.server, books: t.server.books!.map((book) => ({ ...book, status: "ready" })) };
  t.pull();
  t.seesNo("Finding the source");
  t.press("Show research");
  t.sees("Finding the source");
});

test("A lesson that plays is only the words and the exhibit", (t) => {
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
    layersJson: JSON.stringify({ lines: [{ id: "reach", text: "reach 1" }], steps: [{ on: "game", set: { reach: "reach 2" } }] }),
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
