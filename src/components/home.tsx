import { Canvas, type Drawing, Input, Scroll, Stack, Text } from "doomed";
import { clock, colorOf, COURSE, isInCourse, PAPER, QUIET } from "../course";
import { isPhone, marginOf, type PosterText, type Room } from "../poster";
import { drawLabel } from "../type";
import { Pill, Title } from "./drawn";
import { Hero } from "./poster";
import { Row } from "./row";

/** What the field is called. */
export const ASK = "What do you want to learn?";

export interface HomeCourse {
  id: string;
  title: string;
  summary: string;
  /** What its first chapter is called. In the course, that is the group it's in. */
  group: string;
  chapterCount: number;
  /** How long it is, if all of it is there. */
  durationMs: number;
  isReady: boolean;
  isDone: boolean;
  status: "researching" | "ready" | "error";
}

export interface HomeProps {
  query: string;
  courses: readonly HomeCourse[];
  room: Room;
  /** What people point at, and how far its color has come, from 0 to 1. */
  lit: { id: string | null; far: number };
  onQuery: (value: string) => void;
  onGenerate: () => void;
  onOpen: (courseId: string, isTop: boolean) => void;
  onLight: (id: string | null) => void;
  onShortcuts: () => void;
}

function detailOf({ status, chapterCount, durationMs, isReady }: HomeCourse): string {
  if (status === "error") return "Didn’t work";
  if (status === "researching") return "Researching";
  if (chapterCount > 1) return `${chapterCount} chapters`;
  return isReady ? clock(durationMs) : "Not made yet";
}

/** What the top of the page says. */
export function heroText(courses: readonly HomeCourse[]): PosterText & { bookId?: string } {
  const lessons = COURSE.flatMap((id) => courses.find((course) => course.id === id) ?? []);
  if (lessons.length === 0) return { title: "One second", note: "Getting the lessons. If this doesn’t go away, the server isn’t running. Start it with bun start.", color: colorOf(COURSE[0]) };
  const next = lessons.find(({ isDone }) => !isDone);
  if (!next) return { bookId: COURSE[0], title: "That’s all ten", note: "Hooray.", color: colorOf(COURSE[9]), action: "Play them again" };
  return { bookId: next.id, title: next.title, note: next.summary, color: colorOf(next.id), action: `${lessons.some(({ isDone }) => isDone) ? "Continue" : "Start"}, ${clock(next.durationMs)}` };
}

/** The next lesson, all of them, and a place to ask for something else. */
export function Home({ query, courses, room, lit, onQuery, onGenerate, onOpen, onLight, onShortcuts }: HomeProps) {
  const side = marginOf(room);
  const isNarrow = isPhone(room);
  const lessons = COURSE.flatMap((id) => courses.find((course) => course.id === id) ?? []);
  const more = courses.filter(({ id }) => !isInCourse(id));
  const done = lessons.filter(({ isDone }) => isDone).length;
  const minutes = Math.round(lessons.reduce((sum, { durationMs }) => sum + durationMs, 0) / 60000);
  const top = heroText(courses);
  const groups = [...Map.groupBy(lessons, ({ group }) => group)];
  const column = isNarrow ? side : Math.round(room.width * 0.25);
  const heading = Math.min(52, Math.max(32, room.width * 0.034));

  const list = (name: string, items: readonly HomeCourse[], isLine: boolean) => {
    const rows = items.map((course, i) => (
      <Row
        key={course.id}
        id={course.id}
        title={course.title}
        detail={detailOf(course)}
        color={colorOf(course.id)}
        width={room.width - column}
        side={side}
        isDone={course.isDone}
        isFirst={!isLine || course === lessons[0]}
        isLast={!isLine || course === lessons.at(-1)}
        isWarning={course.status === "error"}
        lit={lit.id === course.id ? Math.max(0.01, lit.far) : 0}
        onOpen={() => onOpen(course.id, false)}
        onLight={onLight}
      />
    ));
    const head: Drawing[] = [];
    drawLabel(head, name, "note", 17, side, 42, QUIET);
    return isNarrow ? (
      <Stack key={name} label={name} gap="none" width="fill" padding={{ left: side }}>
        <Stack key="head" padding={{ top: 28, bottom: "sm" }}><Text color="muted">{name}</Text></Stack>
        <Stack key="rows" gap="none" width="fill">{rows}</Stack>
      </Stack>
    ) : (
      <Stack key={name} label={name} direction="row" gap="none" align="start" width="fill">
        <Canvas key="head" plain label={name} width={column} height={84} shapes={head} />
        <Stack key="rows" gap="none" width="fill">{rows}</Stack>
      </Stack>
    );
  };

  return (
    <Scroll label="Curiosity" height="fill" width="fill">
      <Stack gap="none" width="fill">
        <Hero text={top} room={room} onStart={() => top.bookId && onOpen(top.bookId, true)} onShortcuts={onShortcuts} />
        {lessons.length > 0 && (
          <Stack gap="none" width="fill" padding={{ top: Math.round(Math.min(112, Math.max(56, room.height * 0.09))) }}>
            <Stack gap="sm" width="fill" padding={{ x: side, bottom: isNarrow ? 8 : 36 }}>
              <Title text="Working with AI" size={heading} width={room.width - 2 * side} />
              <Text color="muted">{done > 0 ? `${done} of ${lessons.length} done` : `${lessons.length} lessons, ${minutes} minutes`}</Text>
            </Stack>
            {groups.map(([name, items]) => list(name, items, true))}
          </Stack>
        )}
        <Stack gap="lg" width="fill" padding={{ x: side, top: Math.round(Math.min(150, Math.max(80, room.height * 0.13))), bottom: 56 }}>
          <Title text="Learn something else" size={Math.min(92, Math.max(40, room.width * 0.06))} width={room.width - 2 * side} />
          <Stack direction={isNarrow ? "column" : "row"} gap="md" align={isNarrow ? "start" : "center"} width="fill">
            <Stack width="fill" padding={{ y: 10 }} backdrop={(size) => [{ box: true, x: 0, y: size.height - 3, width: size.width, height: 3, color: PAPER }]}>
              <Input variant="plain" label={ASK} placeholder="Why bread rises" value={query} width="fill" onChange={onQuery} onSubmit={onGenerate} />
            </Stack>
            <Pill label="Make it" disabled={query.trim().length === 0} onPress={onGenerate} />
          </Stack>
        </Stack>
        {more.length > 0 && <Stack padding={{ bottom: 88 }}>{list("More", more, false)}</Stack>}
      </Stack>
    </Scroll>
  );
}
