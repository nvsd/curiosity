import type { ResearchedBook, ResearchedChapter } from "./gemini";

export type PartialBook = Pick<ResearchedBook, "title" | "author" | "summary" | "conceptGlossary" | "chapters">;

function stringField(json: string, name: string): string {
  const match = json.match(new RegExp(`"${name}"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*")`));
  if (!match) return "";
  try {
    return String(JSON.parse(match[1]!));
  } catch {
    return "";
  }
}

/** The complete objects at the start of an array that may still be streaming. */
function completeObjects(json: string): unknown[] {
  const found: unknown[] = [];
  let depth = 0;
  let start = 0;
  let inString = false;
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") {
      if (depth++ === 0) start = i;
    } else if (c === "}") {
      if (--depth === 0) {
        try {
          found.push(JSON.parse(json.slice(start, i + 1)));
        } catch {
          return found;
        }
      }
    } else if (c === "]" && depth === 0) break;
  }
  return found;
}

/** Reads what is already certain in a book plan that the model is still writing, so people can follow it. */
export function readPartialBook(json: string): PartialBook {
  const list = json.match(/"chapters"\s*:\s*\[/);
  const head = list ? json.slice(0, list.index) : json;
  const chapters = list ? completeObjects(json.slice(list.index! + list[0].length)) : [];
  return {
    title: stringField(head, "title"),
    author: stringField(head, "author"),
    summary: stringField(head, "summary"),
    conceptGlossary: stringField(head, "conceptGlossary"),
    chapters: chapters.filter((ch): ch is ResearchedChapter => typeof (ch as ResearchedChapter)?.title === "string"),
  };
}
