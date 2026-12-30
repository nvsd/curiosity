import { colorOf } from "../course";
import type { Room } from "../poster";
import { type CourseChapterItem, Plan, type PlanAction } from "./plan";

interface Shared {
  room: Room;
  isTraceShown: boolean;
  onBack: () => void;
  onToggleTrace: () => void;
}

export interface PlanOfProps extends Shared {
  book: { id: string; title: string; summary: string; thoughtLog: string; status: "researching" | "ready" | "error"; progress: string; error: string };
  chapters: readonly CourseChapterItem[];
  onOpenChapter: (chapterId: string) => void;
  onStop: () => void;
  onRetry: () => void;
}

/** The plan for something that people asked for. */
export function PlanOf({ book, chapters, onOpenChapter, onStop, onRetry, ...shared }: PlanOfProps) {
  const isLive = book.status === "researching";
  const next = chapters.find(({ status, doneCount, beatCount }) => status !== "ready" || doneCount < beatCount) ?? chapters[0];
  const hasBegun = chapters.some(({ doneCount }) => doneCount > 0);
  const actions: PlanAction[] = isLive
    ? [{ label: "Stop", isPlain: true, onPress: onStop }]
    : book.status === "error"
      ? [{ label: "Remove it", isPlain: true, onPress: onStop }, { label: "Try again", onPress: onRetry }]
      : next
        ? [{ label: next.status === "error" ? "Try again" : hasBegun ? "Continue" : "Start", onPress: () => onOpenChapter(next.id) }]
        : [];
  const count = chapters.length === 1 ? "1 chapter" : `${chapters.length} chapters`;
  return (
    <Plan
      title={book.title}
      summary={book.summary}
      color={colorOf(book.id)}
      status={isLive ? (chapters.length > 0 ? `${count} so far` : book.progress || "Researching") : count}
      error={book.error || (next?.status === "error" ? next.error || "This chapter couldn’t be made." : "")}
      log={book.thoughtLog}
      isLive={isLive}
      back="Lessons"
      chapters={chapters}
      actions={actions}
      onOpenChapter={onOpenChapter}
      {...shared}
    />
  );
}

export interface MakingProps extends Shared {
  chapter: CourseChapterItem & { bookId: string; thoughtLog: string };
  isOnly: boolean;
  onStart: () => void;
}

/** Before a chapter can play, people follow how it's made. */
export function Making({ chapter, isOnly, onStart, ...shared }: MakingProps) {
  const { status, progress, error } = chapter;
  const isLive = status === "researching" || status === "generating";
  const actions: PlanAction[] = status === "ready" ? [{ label: "Start", onPress: onStart }] : status === "error" ? [{ label: "Try again", onPress: onStart }] : [];
  return (
    <Plan
      title={chapter.title}
      summary={chapter.summary}
      color={colorOf(chapter.bookId)}
      status={isLive ? progress || "Researching" : "Ready"}
      error={status === "error" ? error || "This chapter couldn’t be made." : ""}
      log={chapter.thoughtLog}
      isLive={isLive}
      back={isOnly ? "Lessons" : "Chapters"}
      chapters={[]}
      actions={actions}
      onOpenChapter={() => {}}
      {...shared}
    />
  );
}
