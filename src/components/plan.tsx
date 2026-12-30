import { Canvas, clamp, type Drawing, Press, Scroll, Stack, Text } from "doomed";
import { BLACK, clock } from "../course";
import { barOf, isPhone, marginOf, PILL, type Room } from "../poster";
import { drawBlock, drawLabel, fitTitle, setBlock } from "../type";
import { Pill } from "./drawn";
import { Trace } from "./trace";

export interface CourseChapterItem {
  id: string;
  number: number;
  title: string;
  summary: string;
  status: "outlined" | "researching" | "generating" | "ready" | "error";
  progress: string;
  error: string;
  durationMs: number;
  doneCount: number;
  beatCount: number;
}

export interface PlanAction {
  label: string;
  isPlain?: boolean;
  onPress: () => void;
}

export interface PlanProps {
  title: string;
  summary: string;
  color: number;
  /** What is going on now, such as "Researching". */
  status: string;
  error: string;
  log: string;
  isLive: boolean;
  isTraceShown: boolean;
  back: string;
  room: Room;
  chapters: readonly CourseChapterItem[];
  /** The last one is the one that matters. */
  actions: readonly PlanAction[];
  onBack: () => void;
  onToggleTrace: () => void;
  onOpenChapter: (chapterId: string) => void;
}

function detailOf({ status, doneCount, beatCount, durationMs }: CourseChapterItem): string {
  if (status === "outlined") return "Not made yet";
  if (status === "researching") return "Researching";
  if (status === "generating") return "Adding the voice";
  if (status === "error") return "Didn’t work";
  return doneCount === beatCount ? "Done" : doneCount > 0 ? `${doneCount} of ${beatCount} parts done` : clock(durationMs);
}

/** One flat drawing of text, for the colored side. */
function Words({ text, face, size, width, max }: { key?: string; text: string; face: "title" | "note"; size: number; width: number; max?: number }) {
  const block = face === "title" ? fitTitle(text, size, width, max ?? 400) : setBlock(text, face, size, width);
  const shapes: Drawing[] = [];
  drawBlock(shapes, block, block.size * (face === "title" ? 0.055 : 0), 0, BLACK);
  return <Canvas plain label={text} width={width} height={Math.ceil(block.height + block.size * 0.1)} shapes={shapes} />;
}

function Chapter({ chapter, width, onOpen }: { key?: string; chapter: CourseChapterItem; width: number; onOpen: () => void }) {
  const detail = detailOf(chapter);
  const size = clamp(width * 0.034, 20, 26);
  const [left, right] = [44, width < 460 ? 0 : 24 + detail.length * 9];
  const title = setBlock(chapter.title, "note", size, width - left - right);
  const said = right ? chapter.summary : [detail, chapter.summary].filter(Boolean).join(". ");
  const note = setBlock(said, "note", 16, width - left - right);
  const height = Math.round(14 + title.height + (said ? 4 + note.height : 0) + 14);
  const shapes: Drawing[] = [{ box: true, x: 0, y: 0, width, height: 3, color: BLACK }];
  drawLabel(shapes, String(chapter.number), "note", size, 0, 14 + size * 0.62, BLACK);
  drawBlock(shapes, title, left, 14, BLACK);
  if (said) drawBlock(shapes, note, left, 18 + title.height, BLACK);
  if (right) drawLabel(shapes, detail, "note", 16, width, 14 + size * 0.62, BLACK, "end");
  return (
    <Press label={`Chapter ${chapter.number}: ${chapter.title}, ${detail}`} variant="ghost" flush radius="none" onPress={onOpen}>
      <Canvas plain label={chapter.summary} width={width} height={height} shapes={shapes} />
    </Press>
  );
}

/** What a lesson is going to be. While it's worked out, the research is beside the plan that it fills in, so people can stop it. */
export function Plan({ title, summary, color, status, error, log, isLive, isTraceShown, back, room, chapters, actions, onBack, onToggleTrace, onOpenChapter }: PlanProps) {
  const isNarrow = isPhone(room);
  const side = marginOf(room);
  const panel = isTraceShown && !isNarrow ? Math.round((room.width * 7) / 12) : room.width;
  const width = panel - 2 * side;
  const bar: Drawing[] = [];
  drawLabel(bar, `‹ ${back}`, "note", 17, 0, 22, BLACK);
  const toggle: Drawing[] = [];
  const research = isTraceShown ? "Hide research" : "Show research";
  drawLabel(toggle, research, "note", 17, 124, 22, BLACK, "end");
  const left = (
    <Stack
      key="plan"
      label="Study plan"
      gap="none"
      height="fill"
      width="fill"
      maxWidth={panel}
      backdrop={(size) => [{ box: true, x: 0, y: 0, width: size.width, height: size.height, color }]}
    >
      <Stack direction="row" spread align="center" minHeight={barOf(room)} padding={{ x: side }} width="fill">
        <Press label={back} variant="ghost" flush onPress={onBack}>
          <Canvas plain label="" width={110} height={44} shapes={bar} />
        </Press>
        {(log || isLive) && (
          <Press label={research} variant="ghost" flush onPress={onToggleTrace}>
            <Canvas plain label="" width={124} height={44} shapes={toggle} />
          </Press>
        )}
      </Stack>
      <Scroll key="body" label="Chapters" height="fill" width="fill">
        <Stack gap="xl" padding={{ x: side, top: 12, bottom: 28 }} width="fill">
          <Stack gap="md" width="fill" a11y={{ role: "heading", label: title, level: 1 }}>
            <Words key="title" text={title} face="title" size={clamp(room.width * 0.074, 46, 116)} width={width} max={room.height * 0.42} />
            {summary && <Words key="summary" text={summary} face="note" size={clamp(room.width * 0.016, 17, 22)} width={Math.min(width, 620)} />}
          </Stack>
          {chapters.length > 0 && (
            <Stack gap="none" width="fill">
              {chapters.map((chapter) => (
                <Chapter key={chapter.id} chapter={chapter} width={width} onOpen={() => onOpenChapter(chapter.id)} />
              ))}
            </Stack>
          )}
        </Stack>
      </Scroll>
      <Stack direction="row" spread align="center" padding={{ x: side, top: 12, bottom: isNarrow ? 16 : side }} minHeight={PILL.height + 28} width="fill">
        <Stack key="status" a11y={{ role: error ? "alert" : "status", label: error || status }} width="fill">
          <Words text={error || status} face="note" size={17} width={Math.max(100, Math.min(560, width - actions.length * 170))} />
        </Stack>
        <Stack key="actions" direction="row" gap="sm">
          {actions.map((action) => (
            <Pill key={action.label} label={action.label} on="color" isPlain={action.isPlain ?? false} icon={color} onPress={action.onPress} />
          ))}
        </Stack>
      </Stack>
    </Stack>
  );
  if (!isTraceShown) return left;
  const trace = <Trace log={log} isLive={isLive} />;
  return isNarrow ? (
    <Stack gap="none" height="fill" width="fill">
      {left}
      <Stack key="trace" minHeight={Math.round(room.height * 0.34)} padding={{ x: side }} width="fill">
        <Scroll label="Research" maxHeight={Math.round(room.height * 0.34)} width="fill" stickToBottom>{trace}</Scroll>
      </Stack>
    </Stack>
  ) : (
    <Stack direction="row" gap="none" height="fill" width="fill">
      {left}
      <Stack key="trace" height="fill" width="fill" maxWidth={room.width - panel} padding={{ x: side, y: 12 }}>
        <Scroll label="Research" height="fill" width="fill" stickToBottom>{trace}</Scroll>
      </Stack>
    </Stack>
  );
}
