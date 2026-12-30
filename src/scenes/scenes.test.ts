import type { Drawing } from "doomed";
import { test } from "doomed/test";
import { LESSONS, starterLibrary } from "../../lessons";
import type { TheaterBeat } from "../components/theater";
import { approve, durationOfBeat, hasControls, seek, toggle } from "../player";
import { approvedOf, askOf, drawScene, holdOf, SCENES, type Setting, shotOf } from "./index";
import { flow } from "./passage";
import { placeCues } from "./scene";
import { timedPart } from "./shot";

const ROOMS = [
  { room: { width: 1280, height: 720 }, stage: { x: 538, y: 56, width: 742, height: 584 }, isNarrow: false },
  { room: { width: 375, height: 812 }, stage: { x: 0, y: 56, width: 375, height: 304 }, isNarrow: true },
];

/** Every part that is a scene, as the player shows it. */
const PARTS = LESSONS.flatMap(({ id, parts }) =>
  parts.flatMap((part, index) => {
    if (!("scene" in part)) return [];
    const beat = starterLibrary("/media").beats.find((row) => row.bookId === id && row.order === index)!;
    return [{ name: part.scene, beat, part: { index, count: parts.length }, ...timedPart(beat.text, beat.timingsJson, beat.durationMs) }];
  }),
);

const at = (part: (typeof PARTS)[number], room: (typeof ROOMS)[number], atMs: number, more: Partial<Setting> = {}): Drawing[] =>
  drawScene(SCENES[part.name]!, { atMs, durationMs: part.durationMs, words: part.words, part: part.part, audioUrl: part.beat.audioUrl, ...room, ...more });

test("Every scene finds the words it moves on", (t) => {
  for (const { name, words } of PARTS) t.equal([name, placeCues(SCENES[name]!.cues, words).missing], [name, []]);
});

test("Every scene draws from start to end, in a wide and in a narrow window", (t) => {
  for (const part of PARTS) for (const room of ROOMS) for (const isStill of [false, true]) for (let i = 0; i <= 120; i++) {
    const drawn = JSON.stringify(at(part, room, (part.durationMs * i) / 120, { isStill }));
    // A number that isn't one is written as null.
    if (drawn.includes("null")) t.equal([part.name, i, drawn.slice(Math.max(0, drawn.indexOf("null") - 120), drawn.indexOf("null") + 20)], []);
  }
});

test("The same time always gives the same picture", (t) => {
  for (const part of PARTS) {
    const middle = part.durationMs * 0.6;
    const before = JSON.stringify(at(part, ROOMS[0]!, middle));
    at(part, ROOMS[0]!, 0);
    t.equal(JSON.stringify(at(part, ROOMS[0]!, middle)) === before, true);
  }
});

test("A message that is played again comes back with the same letters at the same times", (t) => {
  const part = PARTS.find(({ name }) => name === "dont-overthink-the-prompt/1")!;
  const { t: said } = shotOf(SCENES[part.name]!, { atMs: 0, durationMs: 1, words: part.words, part: part.part, audioUrl: "", ...ROOMS[0]! });
  const typed = (atMs: number) => at(part, ROOMS[0]!, atMs).flatMap((shape) => ("text" in shape ? [shape.text] : [])).slice(1).join(" ").trim();
  // Counted back from the two moments she stops it.
  for (const back of [30, 400, 900, 1500, 2000]) t.equal(typed(said.no! - back), typed(said.stop! - back));
  t.equal(typed(said.no! + 100), typed(said.stop! + 100));
  t.equal(typed(said.stop! + 100).endsWith("understand h"), true);
});

test("A text keeps every word when it is put on lines", (t) => {
  const text = "Okay, I’m not sure what’s going on, but we want Vane to fully replace GitHub.";
  const placed = flow(text, 20);
  t.equal(placed.map((word) => word.text).join(" "), text);
  t.equal(placed.every((word) => word.column + word.text.length <= 20), true);
});

test("Play ends the silence instead of pausing in it, and only there", (t) => {
  const part = PARTS.find(({ name }) => name === "one-thing-per-test/1")!;
  const beat = part.beat as unknown as TheaterBeat;
  const { from, to } = holdOf(beat)!;
  t.equal(to - from > 3000, true);
  const player = { controls: false, controlsUntil: 0, beatIndex: 0, atMs: from + 500, isPlaying: true, isApproved: false };
  toggle(player, beat, 0);
  t.equal([player.atMs, player.isPlaying], [to, true]);
  toggle(player, beat, 0);
  t.equal([player.atMs, player.isPlaying], [to, false]);
});

test("The button works while the lesson waits, and the words fit the other recording", (t) => {
  const part = PARTS.find(({ name }) => name === "automate-yourself-out/1")!;
  const beat = part.beat as unknown as TheaterBeat;
  const { from, to } = askOf(beat)!;
  const player = { controls: false, controlsUntil: 0, beatIndex: 0, atMs: from - 100, isPlaying: true, isApproved: false };
  approve(player, beat);
  t.equal(player.isApproved, false);
  player.atMs = from + 1000;
  approve(player, beat);
  t.equal([player.atMs, player.isApproved], [to, true]);
  const approved = approvedOf(beat)!;
  const words = timedPart(approved.text, approved.timingsJson, approved.durationMs).words;
  t.equal(words.find(({ start }) => start >= to)?.display, "Thank");
  t.equal(words.length, part.words.length);
  seek(player, beat, 0);
  t.equal(player.isApproved, false);
});

test("The course ends with nothing on the page but the button, until the viewer moves", (t) => {
  const beat = PARTS.find(({ name }) => name === "remove-laws-and-gates/2")!.beat as unknown as TheaterBeat;
  const player = { controls: false, controlsUntil: 0, beatIndex: 1, atMs: durationOfBeat(beat), isPlaying: false, isApproved: false };
  t.equal(hasControls(player, beat), false);
  t.equal(hasControls({ ...player, controls: true }, beat), true);
  t.equal(hasControls({ ...player, atMs: 1000 }, beat), true);
});
