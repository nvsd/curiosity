import { choice, collection, defineSync, flag, number, text } from "doomed";

const MOST_TITLE = 80;

/** What to call something until it has a title. People may have pasted a whole page. */
export function titleOf(query: string): string {
  const line = query.trim().split("\n")[0]!.trim();
  return line.length > MOST_TITLE ? `${line.slice(0, MOST_TITLE).trimEnd()}…` : line;
}

/** Something that people want to learn. The names in the database are from when that could only be a book. */
export const Book = collection("books", {
  query: text(),
  title: text(),
  author: text(),
  summary: text(),
  characterBible: text(),
  worldStyle: text(),
  castImageUrl: text(),
  thoughtLog: text(),
  voice: text("Kore"),
  status: choice(["researching", "ready", "error"]),
  progress: text(),
  error: text(),
  createdAt: number(0),
});

export const Chapter = collection(
  "chapters",
  {
    bookId: text(),
    number: number(1),
    title: text(),
    summary: text(),
    thoughtLog: text(),
    status: choice(["outlined", "researching", "generating", "ready", "error"]),
    progress: text(),
    error: text(),
  },
  {
    indexes: {
      byBook: ["bookId"],
    },
  },
);

export const Beat = collection(
  "beats",
  {
    chapterId: text(),
    bookId: text(),
    order: number(0),
    title: text(),
    text: text(),
    imagePrompt: text(),
    imageUrl: text(),
    layersJson: text("[]"),
    audioUrl: text(),
    timingsJson: text("[]"),
    durationMs: number(22000),
    status: choice(["planned", "illustrating", "voicing", "ready", "error"]),
    done: flag(),
  },
  {
    indexes: {
      byChapter: ["chapterId"],
      byBook: ["bookId"],
    },
  },
);

export const instituteSync = defineSync({
  collections: { books: Book, chapters: Chapter, beats: Beat },
  mutators: {
    requestBook: {
      input: { id: text(), query: text(), voice: text(), createdAt: number() },
      run: (tx, { id, query, voice, createdAt }) => {
        const clean = query.trim();
        if (!clean) return;
        tx.books.put({
          id,
          query: clean,
          title: titleOf(clean),
          author: "",
          summary: "",
          characterBible: "",
          worldStyle: "",
          castImageUrl: "",
          thoughtLog: "",
          voice: voice || "Kore",
          status: "researching",
          progress: "Researching",
          error: "",
          createdAt,
        });
      },
    },
    /** Takes away something that isn't ready, with everything that was made for it. */
    stopBook: {
      input: { id: text() },
      run: (tx, { id }) => {
        const book = tx.books.get(id);
        if (!book || book.status === "ready") return;
        for (const { id: beatId } of tx.beats.by("byBook", id)) tx.beats.delete(beatId);
        for (const { id: chapterId } of tx.chapters.by("byBook", id)) tx.chapters.delete(chapterId);
        tx.books.delete(id);
      },
    },
    updateBook: {
      input: {
        id: text(),
        title: text(),
        author: text(),
        summary: text(),
        characterBible: text(),
        worldStyle: text(),
        castImageUrl: text(),
        thoughtLog: text(),
        status: choice(["researching", "ready", "error"]),
        progress: text(),
        error: text(),
      },
      run: (tx, input) => {
        if (!tx.books.has(input.id)) return;
        tx.books.patch(input.id, input);
      },
    },
    upsertChapter: {
      input: {
        id: text(),
        bookId: text(),
        number: number(),
        title: text(),
        summary: text(),
        thoughtLog: text(),
        status: choice(["outlined", "researching", "generating", "ready", "error"]),
        progress: text(),
        error: text(),
      },
      run: (tx, input) => {
        if (tx.chapters.has(input.id)) tx.chapters.patch(input.id, input);
        else tx.chapters.put(input);
      },
    },
    requestChapter: {
      input: { chapterId: text(), bookId: text() },
      run: (tx, { chapterId }) => {
        const ch = tx.chapters.get(chapterId);
        if (!ch) return;
        if (ch.status === "outlined" || ch.status === "error") {
          tx.chapters.patch(chapterId, { status: "researching", progress: "Researching", error: "" });
        }
      },
    },
    upsertBeat: {
      input: {
        id: text(),
        chapterId: text(),
        bookId: text(),
        order: number(),
        title: text(),
        text: text(),
        imagePrompt: text(),
        imageUrl: text(),
        layersJson: text(),
        audioUrl: text(),
        timingsJson: text(),
        durationMs: number(),
        status: choice(["planned", "illustrating", "voicing", "ready", "error"]),
      },
      run: (tx, input) => {
        if (tx.beats.has(input.id)) tx.beats.patch(input.id, input);
        else tx.beats.put({ ...input, done: false });
      },
    },
    markBeatDone: {
      input: { id: text(), done: flag() },
      run: (tx, { id, done }) => {
        if (tx.beats.has(id)) tx.beats.patch(id, { done });
      },
    },
  },
});
