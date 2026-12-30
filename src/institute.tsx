import { choice, clamp, feature, flag, number, optional, record, Sound, Stack, text } from "doomed";
import { CourseView, type CourseChapterItem } from "./components/course";
import { Home, type HomeCourse } from "./components/home";
import { Theater, type TheaterBeat } from "./components/theater";
import { parseScriptWords } from "./subtitles";
import { wantsLessMotion } from "./motion";
import { instituteSync } from "./sync";
import { isTraceShown } from "./trace";

/** How long the controls of a lesson stay after someone moves the pointer or presses a key. */
const CONTROLS_MS = 2200;
const NARROW = 900;
const SPEEDS = [1, 1.25, 1.5, 2, 0.75];

function durationOfBeat(beat: TheaterBeat | undefined): number {
  if (!beat) return 1000;
  return Math.max(beat.durationMs, parseScriptWords(beat.text, beat.timingsJson).durationMs);
}

/** Shows the controls of a lesson, and hides them again a moment later if it plays. */
function wake(s: { controls: boolean; controlsUntil: number }, now: number): void {
  s.controls = true;
  s.controlsUntil = now + CONTROLS_MS;
}

export const Institute = feature("institute", {
  sync: instituteSync,
  state: {
    query: text(),
    activeBookId: optional(text()),
    activeChapterId: optional(text()),
    trace: choice(["auto", "shown", "hidden"]),
    controls: flag(true),
    controlsUntil: number(0),
    beatIndex: number(0),
    atMs: number(0),
    isPlaying: flag(),
    speed: number(1),
    lastTick: number(0),
    room: record({ width: number(1200), height: number(820) }),
  },
  derived: {
    books: (_s, db): HomeCourse[] =>
      [...db.books.all()]
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((b) => ({
          id: b.id,
          title: b.title,
          chapterCount: db.chapters.by("byBook", b.id).length,
          status: b.status,
          progress: b.progress,
          error: b.error,
        })),
    activeChapters: (s, db): CourseChapterItem[] => {
      if (!s.activeBookId) return [];
      return [...db.chapters.by("byBook", s.activeBookId)]
        .sort((a, b) => a.number - b.number)
        .map((ch) => {
          const beats = db.beats.by("byChapter", ch.id);
          return {
            id: ch.id,
            number: ch.number,
            title: ch.title,
            summary: ch.summary,
            status: ch.status,
            progress: ch.progress,
            error: ch.error,
            doneCount: beats.filter((b) => b.done).length,
            beatCount: beats.length,
          };
        });
    },
    activeBeats: (s, db): TheaterBeat[] => {
      if (!s.activeChapterId) return [];
      const rows = db.beats.by("byChapter", s.activeChapterId) as unknown as TheaterBeat[];
      return [...rows].sort((a, b) => a.order - b.order);
    },
  },
  actions: {
    setQuery: { input: { value: text() }, run: (s, { value }) => { s.query = value; } },
    generateBook: {
      run: (s, _input, { mutate, uid, now }) => {
        const clean = s.query.trim();
        if (!clean) return;
        const id = `book-${uid()}`;
        mutate.requestBook({ id, query: clean, voice: "Kore", createdAt: now });
        s.query = "";
        s.activeBookId = id;
        s.activeChapterId = null;
        s.trace = "auto";
        s.isPlaying = false;
      },
    },
    openBook: {
      input: { bookId: text() },
      run: (s, { bookId }) => {
        s.activeBookId = bookId;
        s.trace = "auto";
        s.activeChapterId = null;
        s.isPlaying = false;
        s.atMs = 0;
      },
    },
    openChapter: {
      input: { chapterId: text() },
      run: (s, { chapterId }, { mutate, db }) => {
        if (!s.activeBookId) return;
        const ch = db.chapters.get(chapterId);
        if (ch && (ch.status === "outlined" || ch.status === "error")) {
          mutate.requestChapter({ chapterId, bookId: s.activeBookId });
        }
        s.activeChapterId = chapterId;
        s.trace = "auto";
        s.beatIndex = 0;
        s.atMs = 0;
        s.isPlaying = false;
      },
    },
    back: {
      run: (s) => {
        s.isPlaying = false;
        s.atMs = 0;
        s.trace = "auto";
        if (s.activeChapterId) s.activeChapterId = null;
        else s.activeBookId = null;
      },
    },
    toggleTrace: {
      run: (s, _input, { db, derived }) => {
        const status = s.activeChapterId ? db.chapters.get(s.activeChapterId)?.status : s.activeBookId ? db.books.get(s.activeBookId)?.status : undefined;
        s.trace = isTraceShown(s.trace, status, derived.activeBeats.length > 0) ? "hidden" : "shown";
      },
    },
    wake: { run: (s, _input, { now }) => wake(s, now) },
    togglePlay: {
      run: (s, _input, { derived, now }) => {
        if (!s.activeChapterId) return;
        wake(s, now);
        const beats = derived.activeBeats;
        const beat = beats[s.beatIndex];
        if (!beat) return;
        if (s.atMs >= durationOfBeat(beat)) {
          if (s.beatIndex < beats.length - 1) {
            s.beatIndex += 1;
            s.atMs = 0;
            s.isPlaying = true;
          } else {
            s.activeChapterId = null;
            s.trace = "auto";
            s.isPlaying = false;
            s.atMs = 0;
          }
          return;
        }
        s.isPlaying = !s.isPlaying;
      },
    },
    restart: { run: (s, _input, { now }) => { if (s.activeChapterId) { s.atMs = 0; s.isPlaying = true; wake(s, now); } } },
    pickBeat: {
      input: { index: number() },
      run: (s, { index }, { derived, now }) => {
        wake(s, now);
        const count = derived.activeBeats.length;
        if (count === 0) return;
        s.beatIndex = clamp(Math.round(index), 0, count - 1);
        s.atMs = 0;
        s.isPlaying = true;
      },
    },
    stepBeat: {
      input: { by: number() },
      run: (s, { by }, { derived, now }) => {
        wake(s, now);
        const count = derived.activeBeats.length;
        if (count === 0) return;
        const next = clamp(s.beatIndex + Math.sign(by), 0, count - 1);
        if (next !== s.beatIndex) { s.beatIndex = next; s.atMs = 0; s.isPlaying = true; }
      },
    },
    seekRatio: {
      input: { ratio: number() },
      run: (s, { ratio }, { derived, now }) => {
        wake(s, now);
        const beat = derived.activeBeats[s.beatIndex];
        if (beat) s.atMs = Math.round(clamp(ratio, 0, 1) * durationOfBeat(beat));
      },
    },
    seekBy: {
      input: { ms: number() },
      run: (s, { ms }, { derived, now }) => {
        wake(s, now);
        const beat = derived.activeBeats[s.beatIndex];
        if (beat) s.atMs = Math.round(clamp(s.atMs + ms, 0, durationOfBeat(beat)));
      },
    },
    cycleSpeed: { run: (s) => { s.speed = SPEEDS[(SPEEDS.indexOf(s.speed) + 1) % SPEEDS.length] ?? 1; } },
    resize: { input: { width: number(), height: number() }, run: (s, room) => { s.room = room; } },
  },
  timers: {
    tick: {
      every: (s) => (s.activeChapterId && s.isPlaying ? "frame" : null),
      run: (s, { now, derived, mutate, db }) => {
        const delta = s.lastTick > 0 ? clamp(now - s.lastTick, 0, 100) : 16;
        s.lastTick = now;
        s.controls = now < s.controlsUntil;
        const beat = derived.activeBeats[s.beatIndex];
        if (!beat) { s.isPlaying = false; return; }
        const dur = durationOfBeat(beat);
        s.atMs = Math.min(dur, s.atMs + delta * s.speed);
        if (s.atMs >= dur) {
          s.isPlaying = false;
          if (db.beats.has(beat.id)) mutate.markBeatDone({ id: beat.id, done: true });
        }
      },
    },
  },
  shortcuts: {
    space: (s, a) => { if (s.activeChapterId) a.togglePlay(); },
    r: (s, a) => { if (s.activeChapterId) a.restart(); },
    t: (s, a) => { if (s.activeBookId) a.toggleTrace(); },
    arrowup: (s, a) => { if (s.activeChapterId) a.stepBeat({ by: -1 }); },
    arrowdown: (s, a) => { if (s.activeChapterId) a.stepBeat({ by: 1 }); },
    arrowleft: (s, a) => { if (s.activeChapterId) a.seekBy({ ms: -2500 }); },
    arrowright: (s, a) => { if (s.activeChapterId) a.seekBy({ ms: 2500 }); },
    escape: (s, a) => { if (s.activeBookId) a.back(); },
  },
  checks: {
    "Playhead is never negative": (s) => s.atMs >= 0,
    "Nothing plays outside a chapter": (s) => s.activeChapterId !== null || !s.isPlaying,
  },
  view: (s, a, db, _uses, d) => {
    const book = s.activeBookId ? db.books.get(s.activeBookId) : undefined;
    const chapter = s.activeChapterId ? db.chapters.get(s.activeChapterId) : undefined;
    const beat = s.activeChapterId ? d.activeBeats[s.beatIndex] : undefined;

    return (
      <Stack gap="none" height="fill" width="fill" onSize={(room) => a.resize(room)}>
        {book && chapter ? (
          <Theater
            chapterTitle={`${chapter.number}. ${chapter.title}`}
            chapterStatus={chapter.status}
            chapterProgress={chapter.progress}
            chapterError={chapter.error}
            thoughtLog={chapter.thoughtLog}
            isTraceShown={isTraceShown(s.trace, chapter.status, d.activeBeats.length > 0)}
            hasControls={s.controls || !s.isPlaying}
            beats={d.activeBeats}
            beatIndex={s.beatIndex}
            atMs={s.atMs}
            isPlaying={s.isPlaying}
            speed={s.speed}
            isStill={wantsLessMotion()}
            roomWidth={s.room.width}
            roomHeight={s.room.height}
            onBack={() => a.back()}
            onToggleTrace={() => a.toggleTrace()}
            onRetry={() => a.openChapter({ chapterId: chapter.id })}
            onPointer={() => { if (s.isPlaying) a.wake(); }}
            onToggle={() => a.togglePlay()}
            onRestart={() => a.restart()}
            onPickBeat={(index) => a.pickBeat({ index })}
            onSeekRatio={(ratio) => a.seekRatio({ ratio })}
            onSpeed={() => a.cycleSpeed()}
          />
        ) : book ? (
          <CourseView
            title={book.title}
            summary={book.summary}
            concepts={book.characterBible}
            thoughtLog={book.thoughtLog}
            status={book.status}
            progress={book.progress}
            error={book.error}
            isTraceShown={isTraceShown(s.trace, book.status, false)}
            isNarrow={s.room.width < NARROW}
            chapters={d.activeChapters}
            onBack={() => a.back()}
            onToggleTrace={() => a.toggleTrace()}
            onOpenChapter={(chapterId) => a.openChapter({ chapterId })}
          />
        ) : (
          <Home
            query={s.query}
            courses={d.books}
            onQuery={(value) => a.setQuery({ value })}
            onGenerate={() => a.generateBook()}
            onOpen={(courseId) => a.openBook({ bookId: courseId })}
          />
        )}
        {beat && beat.audioUrl && (
          <Sound key={beat.id} src={beat.audioUrl} playing={s.isPlaying} at={s.atMs / 1000} rate={s.speed} />
        )}
      </Stack>
    );
  },
});
