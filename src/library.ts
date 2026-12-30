import type { CourseChapterItem } from "./components/plan";
import type { HomeCourse } from "./components/home";
import type { TheaterBeat } from "./components/theater";
import { clock, colorOf, lessonAfter } from "./course";
import type { CardState } from "./card";
import { durationOfBeat } from "./player";
import type { PosterText } from "./poster";

type Status = CourseChapterItem["status"];
interface ChapterRow {
  id: string;
  bookId: string;
  number: number;
  title: string;
  summary: string;
  status: Status;
  progress: string;
  error: string;
}
interface BookRow {
  id: string;
  title: string;
  summary: string;
  status: HomeCourse["status"];
  createdAt: number;
}
/** What this file reads from the database. */
export interface Library {
  books: { get(id: string): BookRow | undefined; all(): Iterable<BookRow> };
  chapters: { get(id: string): ChapterRow | undefined; by(index: "byBook", id: string): Iterable<ChapterRow> };
  beats: { by(index: "byChapter", id: string): Iterable<{ order: number; done: boolean }> };
}

export const chaptersOf = (db: Library, bookId: string): ChapterRow[] => [...db.chapters.by("byBook", bookId)].sort((a, b) => a.number - b.number);
export const beatsOf = (db: Library, chapterId: string): TheaterBeat[] => ([...db.beats.by("byChapter", chapterId)] as TheaterBeat[]).sort((a, b) => a.order - b.order);
const lengthOf = (beats: readonly TheaterBeat[]): number => beats.reduce((sum, beat) => sum + durationOfBeat(beat), 0);

export const coursesOf = (db: Library): HomeCourse[] =>
  [...db.books.all()]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(({ id, title, summary, status }) => {
      const chapters = chaptersOf(db, id);
      const beats = chapters.flatMap((chapter) => beatsOf(db, chapter.id));
      const isReady = chapters.length > 0 && chapters.every((chapter) => chapter.status === "ready");
      return { id, title, summary, status, group: chapters[0]?.title ?? "", chapterCount: chapters.length, durationMs: lengthOf(beats), isReady, isDone: isReady && beats.length > 0 && beats.every(({ done }) => done) };
    });

export const chapterItems = (db: Library, bookId: string): CourseChapterItem[] =>
  chaptersOf(db, bookId).map(({ id, number, title, summary, status, progress, error }) => {
    const beats = beatsOf(db, id);
    return { id, number, title, summary, status, progress, error, durationMs: lengthOf(beats), doneCount: beats.filter(({ done }) => done).length, beatCount: beats.length };
  });

/** The chapter that plays at once, for something that is only one chapter. */
export function onlyChapter(db: Library, bookId: string): string | undefined {
  const book = db.books.get(bookId);
  const chapters = chaptersOf(db, bookId);
  return book?.status === "ready" && chapters.length === 1 && chapters[0]!.status === "ready" ? chapters[0]!.id : undefined;
}

/** What comes after a chapter: the next one, the next lesson of the course, or nothing. */
export function whatsNext(db: Library, chapterId: string): { bookId: string; chapterId: string } | undefined {
  const chapter = db.chapters.get(chapterId);
  if (!chapter) return undefined;
  const chapters = chaptersOf(db, chapter.bookId);
  const after = chapters[chapters.findIndex(({ id }) => id === chapterId) + 1];
  if (after) return { bookId: chapter.bookId, chapterId: after.id };
  const lesson = lessonAfter(chapter.bookId);
  const first = lesson && onlyChapter(db, lesson);
  return first ? { bookId: lesson, chapterId: first } : undefined;
}

/** What the card says. */
export function cardText({ card, cardBookId, cardChapterId }: CardState, db: Library): PosterText {
  if (card === "end") return { title: "That’s all ten", note: "Hooray.", color: colorOf(cardBookId ?? ""), action: "Finish" };
  const book = cardBookId ? db.books.get(cardBookId) : undefined;
  const chapter = cardChapterId ? db.chapters.get(cardChapterId) : undefined;
  const isOnly = cardBookId !== null && chaptersOf(db, cardBookId).length === 1;
  const text = { title: (isOnly ? book?.title : chapter?.title) ?? "", note: (isOnly ? book?.summary : chapter?.summary) ?? "", color: colorOf(cardBookId ?? "") };
  if (card !== "next") return text;
  const isReady = chapter?.status === "ready";
  return { ...text, action: isReady ? `Play, ${clock(lengthOf(beatsOf(db, chapter.id)))}` : "Open it", other: "All lessons" };
}
