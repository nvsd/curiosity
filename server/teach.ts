/**
 * How a lesson teaches. This is the only place that says so.
 *
 * 1. Show the thing itself, not a picture about it. If the lesson is about a contract, the contract is on the screen.
 * 2. One example, carried through. It changes one piece at a time, on the word that names the change.
 * 3. Trouble first. People watch it go wrong before they are given the thing that fixes it.
 * 4. A name comes last. Something has to have happened before it is worth a word.
 */
export const NARRATOR =
  "a deadpan Englishman who sounds like a very polite machine running an experiment: clinical, flat, faintly sinister, unhurried; good news and bad news get exactly the same tone; full stop pauses of about a second; never warm, never salesy, never chuckles";

export const CHAPTER_SCHEMA = {
  type: "object",
  properties: {
    chapterSummary: { type: "string", description: "One plain sentence on what people can do or see after this chapter." },
    beats: {
      type: "array",
      description: "4 to 7 parts. Each one moves the same example on by one idea.",
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "2 to 4 words" },
          text: { type: "string", description: "What the narrator says: 50 to 95 words, in 2 to 4 paragraphs with an empty line between them." },
          exhibit: {
            type: "object",
            description: "The thing itself, as monospace text, and how it changes while the narrator talks.",
            properties: {
              lines: {
                type: "array",
                description: "At most 14, from top to bottom, including the ones that only show up later.",
                items: {
                  type: "object",
                  properties: { id: { type: "string" }, text: { type: ["string", "null"], description: "At most 58 characters. null while it isn't there yet." } },
                  required: ["id", "text"],
                },
              },
              cast: {
                type: "array",
                description: "Leave out, unless 2 to 4 parties do something, and succeed or fail at it.",
                items: { type: "object", properties: { id: { type: "string" }, name: { type: "string", description: "One word" } }, required: ["id", "name"] },
              },
              steps: {
                type: "array",
                description: "7 to 15 changes, in the order they are said.",
                items: {
                  type: "object",
                  properties: {
                    on: { type: "string", description: "The exact word or words of `text` that start this step. Use 2 or 3 words when one is said more than once." },
                    set: { type: "object", description: "Line id to its new text, or null to take it away.", additionalProperties: { type: ["string", "null"] } },
                    focus: { type: "array", items: { type: "string" }, description: "Ids of the only lines that matter now." },
                    mark: {
                      type: "object",
                      properties: { text: { type: "string", description: "A piece of a line on the screen" }, tone: { type: "string", enum: ["good", "bad", "note"] } },
                      required: ["text", "tone"],
                    },
                    cast: { type: "object", description: "Cast id to its new state.", additionalProperties: { type: "string", enum: ["idle", "working", "done", "failed"] } },
                  },
                  required: ["on"],
                },
              },
            },
            required: ["lines", "steps"],
          },
        },
        required: ["title", "text", "exhibit"],
      },
    },
  },
  required: ["chapterSummary", "beats"],
};

export function chapterPrompt(
  book: { title: string; author: string; conceptGlossary: string },
  chapter: { number: number; title: string; summary: string },
  problems: readonly string[],
): string {
  return `Use Google Search to find out what chapter ${chapter.number}, "${chapter.title}", of "${book.title}"${book.author ? ` by ${book.author}` : ""} really says. ${chapter.summary}
Terms it uses: ${book.conceptGlossary || book.title}

Then write it as a lesson for one intelligent adult who is new to this.

How it teaches:
- Show the thing itself. The screen holds the actual receipt, contract, table, letter, sum or code that the lesson is about, as plain text. Never a diagram of ideas, never a heading, never bullet points that repeat the narration.
- Pick one small, concrete example and keep it for the whole chapter. Each part starts from where the last one left the screen.
- Let it go wrong first. People see the trouble happen on the screen before they get the idea that fixes it.
- Change one thing at a time, on the word that names it. Something changes every 2 to 4 seconds. Keep the rest of a line the same when a piece of it changes.
- Name an idea only after it has happened on the screen.
- Every fact and number is from the source, or is plainly part of the made-up example.

How the narrator talks: a terse, deadpan Englishman with the manners of a polite machine that is running an experiment, and the listener is in it.
- Short sentences. Now and then a longer one, then a very short one.
- About one joke in each part. It is about the example, it is specific, and it is said as if it were a fact. The joke never gets in front of the idea, and is never explained.
- He is courteous in a way that is slightly worrying. He reports what the listener is about to do wrong as if it were already on file. The dig is at what people do, never at how clever they are, and the explanation itself is always straight.
- Now and then a part ends on a tiny celebration with no joy in it, such as "Hooray." right after something has gone wrong. At most one or two in a chapter, or it stops being funny.
- A rare word is welcome when it is the right one, at most one in each part.
- No greetings, no "let's dive in", no praise for the listener, no exclamation marks, no rhetorical build-up, no summary at the end.
${problems.length > 0 ? `\nYour last try had these problems. Fix all of them:\n${problems.map((problem) => `- ${problem}`).join("\n")}\n` : ""}`;
}
