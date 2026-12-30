import type { Lesson } from "./lesson";

/** Two requests that Zack really made. What Zack wrote is only on the screen. It starts exactly as it was, and the narrator never reads it out. */
export const startWithTheOutcome: Lesson = {
  id: "start-with-the-outcome",
  title: "Start with the Outcome",
  summary: "What to ask an AI for, and what to leave out.",
  chapter: "Asking",
  parts: [
    {
      title: "One sentence",
      text: `This is a request for an app.

It is one sentence. It says who the app is for, and what it should do for them. It does not mention a database.

The AI will choose the database. You will not know which one it chose. Nobody else does either. (How does this even work?)`,
      exhibit: {
        lines: [
          { id: "who", text: "_" },
          { id: "one", text: null },
          { id: "two", text: null },
          { id: "gap", text: null },
          { id: "database", text: null },
        ],
        steps: [
          { on: "app", set: { who: "// Zack", one: "I want an application that will help me and users", two: "get better at fighting games." } },
          { on: "who the app is for", focus: ["one"], mark: { text: "me and users", tone: "good" } },
          { on: "what it should do", focus: ["two"], mark: { text: "get better at fighting games", tone: "good" } },
          { on: "database", set: { gap: "", database: "database    " }, focus: ["database"] },
          { on: "choose the database", set: { database: "database    chosen" }, focus: ["database"], mark: { text: "chosen", tone: "good" } },
          { on: "which one", set: { database: "database    ?" }, focus: ["database"], mark: { text: "?", tone: "bad" } },
        ],
      },
    },
    {
      title: "Turn off GitHub",
      text: `Here is a larger job. Zack is building Vein, a replacement for GitHub. Zack asked Gemini about it, and Gemini answered with a list of technical steps.

Let's remove Zack's meaningless rambling, and get down to what he really wants.

Oh, look at that. He misspelled his own product. Yikes.

Okay, there. That looks better.

This is an *outcome*. It says what a person can do when the work is finished.

You can check an outcome without reading any code. Which is good, because nobody reads the code.

We hate code around here. We live for the day we don't PR, or write a test, or move a ticket, or find a bug, or...

Anyway.`,
      exhibit: {
        lines: [
          { id: "job", text: "_" },
          { id: "gap", text: null },
          { id: "gemini", text: null },
          { id: "a", text: null },
          { id: "b", text: null },
          { id: "c", text: null },
          { id: "space", text: null },
          { id: "zack", text: null },
          { id: "one", text: null },
          { id: "two", text: null },
          { id: "three", text: null },
          { id: "four", text: null },
          { id: "end", text: null },
          { id: "code", text: null },
          { id: "code1", text: null },
          { id: "code2", text: null },
          { id: "code3", text: null },
          { id: "code4", text: null },
          { id: "space1", text: null },
          { id: "test1", text: null },
          { id: "test2", text: null },
          { id: "test3", text: null },
          { id: "space2", text: null },
          { id: "ticket1", text: null, card: true },
          { id: "ticket2", text: null, card: true },
          { id: "ticket3", text: null, card: true },
        ],
        steps: [
          { on: "Vein", set: { job: "Vein" } },
          { on: "replacement for GitHub", set: { job: "GitHub -> Vein" } },
          { on: "Gemini answered", set: { gap: "", gemini: "// Gemini", a: "1. ───── ── ──────── ───── ─── ────────" } },
          { on: "list", set: { b: "2. ──────── ─── ───── ─────────── ──" } },
          { on: "technical", set: { c: "3. ─── ─────── ──── ── ────────── ─────" } },
          {
            on: "steps",
            set: {
              space: "",
              zack: "// Zack",
              one: "I should be able to turn off GitHub. And",
              two: "everything should work the exact same way as",
              three: "GitHub in Vane. [...] That’s the outcome.",
              four: "Everything else doesn’t matter.",
            },
            focus: ["zack", "one", "two", "three", "four"],
          },
          { on: "Let's", set: { gap: null, gemini: null, a: null, b: null, c: null }, focus: ["zack", "one", "two", "three", "four"] },
          // What is left is still Zack's own words, in the same order.
          { on: "meaningless", keep: { one: ["turn off GitHub. And"], two: ["work the", "same way"], three: ["in Vane."], four: [] }, focus: ["one", "two", "three", "four"] },
          { on: "get down to", join: "one", focus: ["one"] },
          // "Vane" is how it was dictated.
          { on: "misspelled", focus: ["one"], mark: { text: "Vane", tone: "bad" } },
          { on: "Okay", set: { one: "turn off GitHub. And work the same way in Vein." }, focus: ["one"] },
          { on: "looks better", focus: ["one"], mark: { text: "Vein", tone: "good" } },
          { on: "outcome", focus: ["one"], mark: { text: "turn off GitHub. And work the same way in Vein.", tone: "good" } },
          { on: "a person can do", focus: ["one"], mark: { text: "turn off GitHub", tone: "good" } },
          { on: "work is finished", focus: ["one"], mark: { text: "work the same way", tone: "good" } },
          { on: "check an outcome", focus: ["one"] },
          { on: "reading any code", set: { end: "", code: "code you have to read    0 lines" }, focus: ["code"], mark: { text: "0 lines", tone: "good" } },
          { on: "nobody reads", set: { code: "code anybody reads       0 lines" }, focus: ["code"], mark: { text: "0 lines", tone: "bad" } },
          // The recording comes apart here, and the screen goes with it, one thing for each thing she names.
          {
            on: "hate code",
            set: {
              job: null,
              zack: null,
              one: null,
              end: null,
              code: null,
              code1: "function turnOffGitHub(everything) {",
              code2: '  const same = copy(everything, "Vein")',
              code3: '  return works(same) ? "yes" : 404',
              code4: "}",
            },
          },
          { on: "don't PR", act: { code1: "scramble", code2: "scramble", code3: "scramble", code4: "scramble" }, alarm: 0.12 },
          { on: "write a", set: { space1: "", test1: "pass  GitHub is off", test2: "pass  everything still works", test3: "pass  nobody read the code" }, alarm: 0.25 },
          { on: "test", act: { test1: "flip", test2: "flip", test3: "flip" }, alarm: 0.35 },
          { on: "move a", set: { space2: "", ticket1: "VEIN-101  rename the button", ticket2: "VEIN-102  rename it back", ticket3: "VEIN-103  discuss the button" }, alarm: 0.5 },
          { on: "ticket", act: { ticket1: "delete", ticket2: "delete", ticket3: "delete" }, alarm: 0.6 },
          { on: "find a", alarm: 0.78 },
          { on: "bug", bugs: 26, alarm: 0.88 },
          { on: "or", alarm: 1 },
          // She remembers that somebody is watching, and puts it all away.
          {
            on: "Anyway",
            set: {
              job: "GitHub -> Vein",
              zack: "// Zack",
              one: "turn off GitHub. And work the same way in Vein.",
              ...Object.fromEntries(["code1", "code2", "code3", "code4", "space1", "test1", "test2", "test3", "space2", "ticket1", "ticket2", "ticket3"].map((id) => [id, null])),
            },
            focus: ["zack", "one"],
            bugs: 0,
            alarm: 0,
          },
        ],
      },
    },
  ],
};
