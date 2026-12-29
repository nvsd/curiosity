/**
 * How a lesson teaches. This is the only place that says so.
 *
 * 1. Show the thing itself, not a picture about it. If the lesson is about a contract, the contract is on the screen.
 * 2. One example, carried through. It changes one piece at a time, on the word that names the change.
 * 3. Trouble first. People watch it go wrong before they are given the thing that fixes it.
 * 4. A name comes last. Something has to have happened before it is worth a word.
 */
export const NARRATOR =
  "an American woman who sounds like a calm recorded announcement that has started to have opinions: even, pleasant, precise and unhurried; bad news is said as pleasantly as good news; full stop pauses of about a second; never sings a joke, never sneers, never chuckles";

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

How the narrator talks: an American woman with the calm of an official announcement. She is helpful, she is precise, and she has been watching.
- Mostly short, complete sentences, as in a notice. Now and then a longer one, then a very short one. American spelling, words and dollars.
- She is a person with opinions, not a robot. No beeps, no "human", no "processing", no science-fiction laboratory, and no lines or running jokes from any game or film.
- About one joke in each part, and it carries the idea: people remember the fact because of it. The usual shape is a polite, ordinary sentence whose last few words turn it around. Understate it. Say what went wrong in the words of customer service. Never explain it.
- She teases what everybody does, such as pressing a button twice. Never how somebody looks, or how clever they are.
- She starts a chapter helpful, and lets a little more slip in each part. When the idea itself is explained, she is completely straight and correct.
- A tiny celebration with no joy in it, such as "Hooray." right after something has gone wrong, at most once in a chapter. A joke that comes back too often stops being one.
- No greetings, no "let's dive in", no sincere praise, no exclamation marks, no summary at the end.
${problems.length > 0 ? `\nYour last try had these problems. Fix all of them:\n${problems.map((problem) => `- ${problem}`).join("\n")}\n` : ""}`;
}
