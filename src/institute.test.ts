import { test } from "doomed/test";
import { alignScriptTimings, parseOffsetMs } from "../server/align";
import { buildMotionShapes, parseMotionScene, resolveCueMs } from "./motion";
import { activeSubtitleLine, buildSubtitleLines, parseScriptWords } from "./subtitles";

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

test("Motion grammar parses all 6 relational scene archetypes and builds OLED shapes", (t) => {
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
    const shapes = buildMotionShapes(scene!, 760, 428, parsed.words, parsed.durationMs, 1800);
    t.equal(shapes.length > 10, true);
  }
});

test("Entering a book opens book research view with thinking revealed", (t) => {
  t.sees("OP-INSTITUTE");
  t.type("Give it a book or topic", "How Brands Grow by Byron Sharp");
  t.press("RUN");
  t.sees("How Brands Grow by Byron Sharp");
  t.sees("Hide thinking");
  t.press("Hide thinking");
  t.sees("Thinking");
  t.press("Back");
  t.sees("How Brands Grow by Byron Sharp");
});
