import { type AppTest, test } from "doomed/test";
import { alignScriptTimings, parseOffsetMs } from "../server/align";
import { readPartialCourse } from "../server/partial";
import { chapterPrompt, coursePrompt } from "../server/teach";
import { charactersToWordTimings } from "../server/voice";
import { LESSONS, starterLibrary } from "../lessons";
import { COURSE } from "./course";
import { placeOn, segmentsOf } from "./timeline";
import { fitTitle, setBlock, typeset, widthOf } from "./type";
import { alarmAt, framesOf, parseExhibit, problemsOf } from "./exhibit";
import { drawExhibit, sharedEnds } from "./exhibit-draw";
import { matchPhrase, parseScriptWords, placeWords } from "./subtitles";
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

test("The transcript keeps every word, in order, on lines that fit", (t) => {
  const { words } = parseScriptWords("Paragraph one has a few words that need more than two lines, extraordinarily.");
  const placed = placeWords(words, 24);
  t.equal(placed.map(({ word }) => word.index), words.map(({ index }) => index));
  t.equal(placed.every(({ word, column }) => column + word.display.length <= 24), true);
  t.equal(placed.at(-1)!.line > 1, true);
});

test("Titles fit, keep their words, and don't leave one alone", (t) => {
  for (const { title } of LESSONS) for (const [size, width, height] of [[146, 1190, 420], [57, 350, 300], [52, 280, 200]] as const) {
    const block = fitTitle(title, size, width, height);
    t.equal(block.lines.join(" "), typeset(title));
    t.equal([block.height <= height, block.lines.every((line) => widthOf(line, "title", block.size) <= width + 0.01)], [true, true]);
  }
  t.equal(setBlock("Donaudampfschifffahrtsgesellschaft", "title", 80, 300).lines.length > 1, true);
  t.equal(setBlock("パンはなぜ膨らむのか", "title", 80, 200).lines.join(""), "パンはなぜ膨らむのか");
});

test("A place on the line is in the part that is drawn there", (t) => {
  const lengths = [30000, 10000, 60000];
  segmentsOf(lengths, 1000).forEach(({ x, width }, index) => {
    t.equal(placeOn(lengths, 1000, x).index, index);
    t.equal(Math.round(placeOn(lengths, 1000, x + width / 2).ratio * 100), 50);
  });
  t.equal(placeOn(lengths, 1000, 5000), { index: 2, ratio: 1 });
});

test("The course is the first ten lessons, in their order", (t) => {
  t.equal(LESSONS.slice(0, 10).map(({ id }) => id), [...COURSE]);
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

/** The home page has only the course. Making something else has no button there now, but it still has to work. */
function ask(t: AppTest, query: string) {
  t.do("institute.setQuery", { value: query });
  t.do("institute.generateBook");
  t.flushSync();
}
const open = (t: AppTest, bookId: string) => t.do("institute.openBook", { bookId, isTop: false });

/** Starts a course, and gives it what the server found out so far. */
function research(t: AppTest, change: Record<string, unknown>) {
  ask(t, "How Brands Grow");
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
  ask(t, page);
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
  open(t, id);
  t.sees("Finding the source");

  t.server = { ...t.server, books: t.server.books!.map((book) => ({ ...book, status: "ready" })) };
  t.pull();
  t.seesNo("Finding the source");
  t.press("Show research");
  t.sees("Finding the source");
});

test("Stop ends the research, and what people typed is there again", (t) => {
  const id = research(t, {});
  t.server = { ...t.server, chapters: [chapter(id, 1, "outlined")] };
  t.pull();
  t.press("Stop");
  t.equal([t.server.books!.length, t.server.chapters!.length], [0, 0]);
  t.do("institute.generateBook");
  t.flushSync();
  t.equal(t.server.books![0]!.query, "How Brands Grow");
  t.equal(t.server.books!.length, 1);
});

test("Something that failed can be tried again, or taken away", (t) => {
  research(t, { status: "error", error: "The model is asleep." });
  t.sees("The model is asleep.");
  t.press("Try again");
  t.equal(t.server.books![0]!.status, "researching");
  t.pull();
  t.seesNo("The model is asleep.");
  t.press("Stop");
  t.equal(t.server.books!.length, 0);
});

const beatsFor = (chapterId: string, bookId: string, change = {}) =>
  [1, 2].map((order) => ({
    id: `${chapterId}-b${order}`,
    chapterId,
    bookId,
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
    ...change,
  }));

test("A lesson that plays is only the words and the exhibit, and its parts follow each other", (t) => {
  const id = research(t, { status: "ready" });
  t.server = { ...t.server, chapters: [chapter(id, 1, "ready"), chapter(id, 2, "ready")], beats: [...beatsFor(`${id}-ch1`, id), ...beatsFor(`${id}-ch2`, id)] };
  t.pull();
  t.press("Start");
  // The color comes up, says what this is, and goes on by itself.
  t.sees("Skip");
  t.wait(3);
  t.seesNo("Skip");
  t.sees("Growth isn't");
  t.wait(2);
  t.seesNo("Timeline");
  t.seesNo("Speed");
  t.sees("reach game");

  t.shortcut("arrowleft");
  t.sees("Timeline");
  t.wait(3);
  t.seesNo("Timeline");

  t.shortcut("space");
  t.sees("Timeline");
  t.wait(8);
  t.sees("Growth isn't");
  t.shortcut("space");
  t.wait(13);
  // The next chapter waits for people.
  t.sees("Chapter title 2");
  t.sees("Play, 0:12");
  t.wait(5);
  t.press("All lessons");
  open(t, id);
  t.press("Chapter 1: Chapter title 1, Done");
  t.shortcut("space");
  t.wait(1);
  t.sees("Growth isn't");
  t.shortcut("escape");
  t.sees("Chapter title 2, 0:12");
});

test("A chapter that isn't there yet is made when people open it", (t) => {
  const id = research(t, { status: "ready" });
  t.server = { ...t.server, chapters: [chapter(id, 1, "outlined")] };
  t.pull();
  t.press("Start");
  t.equal(t.server.chapters![0]!.status, "researching");
  t.sees("Planning the parts", "Research");
  t.server = { ...t.server, chapters: [chapter(id, 1, "ready")], beats: beatsFor(`${id}-ch1`, id) };
  t.pull();
  t.press("Start");
  t.wait(3);
  t.sees("Growth isn't");
});

test("The course goes from lesson to lesson, and ends", (t) => {
  const library = starterLibrary("/media");
  t.server = library as unknown as typeof t.server;
  t.pull();
  t.sees("10 lessons, 12 minutes");
  t.press("Start, 1:05");
  t.wait(75);
  t.sees("All lessons");
  t.press("All lessons");
  t.sees("1 of 10 done");
  t.seesNo("Doing Things Twice");
  t.seesNo("Learn something else");

  // Everything but the last lesson is done.
  t.server = { ...t.server, beats: t.server.beats!.map((beat) => ({ ...beat, done: beat.bookId !== COURSE[9] })) };
  t.pull();
  t.press(/Continue, \d+:\d+/.exec(t.screen())![0]);
  t.wait(150);
  t.press("Finish");
  t.wait(2);
  t.sees("Hooray.");
  t.press("Finish");
  t.wait(1);
  t.sees("10 of 10 done");
  t.press("Play them again");
});
