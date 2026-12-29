import { parseScriptWords } from "../src/subtitles";
import { doingThingsTwice } from "./doing-things-twice";
import voiced from "./doing-things-twice.voice.json";
import type { Voiced } from "./lesson";

export const partId = (lessonId: string, index: number) => `${lessonId}-ch1-b${index + 1}`;

/** What a new library starts with. */
export function starterLibrary(mediaUrl: string) {
  const { id, title, summary, chapter, parts } = doingThingsTwice;
  const voices = voiced as Record<string, Voiced>;
  return {
    books: [
      { id, query: title, title, author: "", summary, characterBible: "", worldStyle: "", castImageUrl: "", thoughtLog: "", voice: "", status: "ready" as const, progress: "", error: "", createdAt: 0 },
    ],
    chapters: [{ id: `${id}-ch1`, bookId: id, number: 1, title: chapter, summary, thoughtLog: "", status: "ready" as const, progress: "", error: "" }],
    beats: parts.map((part, order) => {
      const voice = voices[partId(id, order)];
      return {
        id: partId(id, order),
        chapterId: `${id}-ch1`,
        bookId: id,
        order,
        title: part.title,
        text: part.text,
        imagePrompt: "",
        imageUrl: "",
        layersJson: JSON.stringify(part.exhibit),
        audioUrl: voice ? `${mediaUrl}/${partId(id, order)}.mp3` : "",
        timingsJson: JSON.stringify(voice?.timings ?? []),
        durationMs: voice?.durationMs ?? parseScriptWords(part.text).durationMs,
        status: "ready" as const,
        done: false,
      };
    }),
  };
}
