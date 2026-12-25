import { Press, Scroll, Stack, Text } from "doomed";
import { Bar } from "./bar";
import { Trace } from "./trace";

export interface BookChapterItem {
  id: string;
  number: number;
  title: string;
  summary: string;
  status: "outlined" | "researching" | "generating" | "ready" | "error";
  progress: string;
  error: string;
  doneCount: number;
  beatCount: number;
}

export interface BookViewProps {
  title: string;
  author: string;
  summary: string;
  concepts: string;
  thoughtLog: string;
  status: "researching" | "ready" | "error";
  progress: string;
  error: string;
  isTraceShown: boolean;
  isNarrow: boolean;
  chapters: readonly BookChapterItem[];
  onBack: () => void;
  onToggleTrace: () => void;
  onOpenChapter: (chapterId: string) => void;
}

/** As wide as a number, so that 9 and 10 end at the same place. */
const FIGURE_SPACE = "\u2007";

function statusOf({ status, doneCount, beatCount }: BookChapterItem): string {
  if (status === "outlined") return "Not started";
  if (status === "researching") return "Researching…";
  if (status === "error") return "Failed";
  if (status === "generating") return "Adding voice…";
  return `${doneCount} of ${beatCount} done`;
}

function Chapter({ chapter, digits, onOpen }: { key?: string; chapter: BookChapterItem; digits: number; onOpen: () => void }) {
  return (
    <Press label={`Chapter ${chapter.number}: ${chapter.title}, ${statusOf(chapter)}`} variant="ghost" width="fill" padding={{ x: "none", y: "md" }} onPress={onOpen}>
      <Stack direction="row" gap="md" align="start" width="fill">
        <Text color="muted" mono>
          {String(chapter.number).padStart(digits, FIGURE_SPACE)}
        </Text>
        <Stack gap="xs" width="fill">
          <Text>{chapter.title}</Text>
          {chapter.summary && (
            <Text size="sm" color="muted">
              {chapter.summary}
            </Text>
          )}
        </Stack>
        <Text size="sm" color={chapter.status === "error" ? "danger" : "muted"}>
          {statusOf(chapter)}
        </Text>
      </Stack>
    </Press>
  );
}

/** The study plan. While the model works on it, its research is next to the plan that it fills in. */
export function BookView({
  title,
  author,
  summary,
  concepts,
  thoughtLog,
  status,
  progress,
  error,
  isTraceShown,
  isNarrow,
  chapters,
  onBack,
  onToggleTrace,
  onOpenChapter,
}: BookViewProps) {
  const isLive = status === "researching";
  const byline = [author, chapters.length > 0 && `${chapters.length} chapter${chapters.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
  const plan = (
    <Scroll key="plan" label="Study plan" height="fill" width="fill">
      <Stack gap="lg" padding={{ top: "lg", bottom: 64 }} width="fill">
        <Stack gap="sm" width="fill">
          <Text size="xl" role="heading">
            {title}
          </Text>
          {byline && (
            <Text size="sm" color="muted">
              {byline}
            </Text>
          )}
          {summary && <Text>{summary}</Text>}
          {concepts && (
            <Text size="sm" color="muted">
              {`Key ideas: ${concepts}`}
            </Text>
          )}
          {error && (
            <Text color="danger" role="alert">
              {error}
            </Text>
          )}
          {isLive && (
            <Text size="sm" color="accent" role="status">
              {progress || "Researching…"}
            </Text>
          )}
        </Stack>
        {chapters.length > 0 && (
          <Stack label="Chapters" divided width="fill">
            {chapters.map((chapter) => (
              <Chapter key={chapter.id} chapter={chapter} digits={String(chapters.length).length} onOpen={() => onOpenChapter(chapter.id)} />
            ))}
          </Stack>
        )}
      </Stack>
    </Scroll>
  );
  const trace = isTraceShown && <Trace key="trace" log={thoughtLog} isLive={isLive} />;

  return (
    <Stack gap="none" padding={{ x: "lg", y: "sm" }} height="fill" width="fill">
      <Bar back="Library" isTraceShown={isTraceShown} onBack={onBack} onToggleTrace={onToggleTrace} />
      <Stack align="center" height="fill" width="fill">
        {isNarrow ? (
          <Stack gap="md" height="fill" width="fill">
            {plan}
            {trace}
          </Stack>
        ) : (
          <Stack direction="row" gap={56} height="fill" width="fill" maxWidth={isTraceShown ? 1120 : 680}>
            <Stack height="fill" width="fill">
              {plan}
            </Stack>
            {trace && (
              <Stack height="fill" width="fill" maxWidth={400} padding={{ top: "lg" }}>
                {trace}
              </Stack>
            )}
          </Stack>
        )}
      </Stack>
    </Stack>
  );
}
