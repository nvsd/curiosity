import { choice, clamp, feature, flag, number, optional, record, text } from "doomed";
import { isMoving, showCard, tickCard } from "./card";
import { ASK, Home, type HomeCourse } from "./components/home";
import { Making, PlanOf } from "./components/pages";
import type { CourseChapterItem } from "./components/plan";
import { Shell } from "./components/shell";
import { Theater, type TheaterBeat } from "./components/theater";
import { colorOf } from "./course";
import { goBack, goOnAfter, goTo, nudge, openFromCard, stepBy } from "./flow";
import { beatsOf, cardText, chapterItems, chaptersOf, coursesOf, onlyChapter } from "./library";
import { wantsLessMotion } from "./motion";
import { approve, durationOfBeat, hasControls, isAlone, SPEEDS, start, toggle, wake } from "./player";
import { approvedOf } from "./scenes";
import { instituteSync } from "./sync";
import { isTraceShown } from "./trace";

/** How long the color takes to fill a lesson in the list. */
const LIGHT_MS = 340;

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
    isApproved: flag(),
    speed: number(1),
    lastTick: number(0),
    room: record({ width: number(1200), height: number(820) }),
    card: choice(["none", "play", "next", "end"]),
    cardStage: choice(["in", "wait", "out"]),
    cardMs: number(0),
    cardTick: number(0),
    cardFromTop: flag(),
    cardBookId: optional(text()),
    cardChapterId: optional(text()),
    litId: optional(text()),
    litAt: number(0),
    litFar: number(0),
    hasShortcuts: flag(),
  },
  derived: {
    books: (_s, db): HomeCourse[] => coursesOf(db),
    activeChapters: (s, db): CourseChapterItem[] => (s.activeBookId ? chapterItems(db, s.activeBookId) : []),
    activeBeats: (s, db): TheaterBeat[] => (s.activeChapterId ? beatsOf(db, s.activeChapterId) : []),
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
    /** Asks for the same thing again, after it didn't work. */
    retryBook: {
      run: (s, _input, { mutate, db, now }) => {
        const book = s.activeBookId ? db.books.get(s.activeBookId) : undefined;
        if (book?.status === "error") mutate.requestBook({ id: book.id, query: book.query, voice: book.voice, createdAt: now });
      },
    },
    /** Ends the research and takes it away. What people typed is there again, so that they can change it. */
    stopBook: {
      run: (s, _input, { mutate, db, ui }) => {
        const book = s.activeBookId ? db.books.get(s.activeBookId) : undefined;
        if (!book || book.status === "ready") return;
        s.query = book.query;
        s.activeBookId = null;
        s.activeChapterId = null;
        s.isPlaying = false;
        s.atMs = 0;
        mutate.stopBook({ id: book.id });
        ui.focus(ASK);
      },
    },
    /** Something that is only one chapter plays at once. For everything else, people see the plan first. */
    openBook: {
      input: { bookId: text(), isTop: flag() },
      run: (s, { bookId, isTop }, { db }) => {
        if (s.card !== "none") return;
        s.litId = null;
        const only = onlyChapter(db, bookId);
        if (only) return showCard(s, "play", bookId, only, isTop);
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
        const ch = db.chapters.get(chapterId);
        if (!ch) return;
        if (ch.status === "ready") return showCard(s, "play", ch.bookId, chapterId);
        if (ch.status === "outlined" || ch.status === "error") mutate.requestChapter({ chapterId, bookId: ch.bookId });
        s.activeBookId = ch.bookId;
        s.activeChapterId = chapterId;
        s.trace = "auto";
        s.beatIndex = 0;
        s.atMs = 0;
        s.isApproved = false;
        s.isPlaying = false;
      },
    },
    /** What the button on a card does. Space and a click do it sooner than the card would. */
    goOn: {
      run: (s, _input, { mutate, db, now }) => {
        if (s.card === "none" || s.cardStage === "out") return;
        const chapterId = openFromCard(s, db, now);
        if (chapterId) mutate.requestChapter({ chapterId, bookId: s.activeBookId! });
      },
    },
    back: { run: (s, _input, { db }) => goBack(s, db) },
    toggleTrace: {
      run: (s, _input, { db }) => {
        const status = s.activeChapterId ? db.chapters.get(s.activeChapterId)?.status : s.activeBookId ? db.books.get(s.activeBookId)?.status : undefined;
        s.trace = isTraceShown(s.trace, status, false) ? "hidden" : "shown";
      },
    },
    light: {
      input: { id: optional(text()) },
      run: (s, { id }, { now }) => {
        if (s.litId === id) return;
        s.litId = id;
        s.litAt = now;
        s.litFar = wantsLessMotion() ? 1 : 0;
      },
    },
    showShortcuts: { input: { isOpen: flag() }, run: (s, { isOpen }) => { s.hasShortcuts = isOpen; } },
    wake: { run: (s, _input, { now }) => wake(s, now) },
    togglePlay: {
      run: (s, _input, { derived, now, db }) => {
        const beats = derived.activeBeats;
        const beat = beats[s.beatIndex];
        if (!s.activeChapterId || !beat || s.card !== "none" || db.chapters.get(s.activeChapterId)?.status !== "ready") return;
        if (s.atMs < durationOfBeat(beat)) {
          wake(s, now);
          return toggle(s, beat, now);
        }
        if (s.beatIndex < beats.length - 1) start(s, beats, s.beatIndex + 1, now);
        else goOnAfter(s, db);
      },
    },
    approve: {
      run: (s, _input, { derived }) => {
        const beat = derived.activeBeats[s.beatIndex];
        if (s.activeChapterId && beat) approve(s, beat);
      },
    },
    restart: { run: (s, _input, { derived, now }) => { if (s.activeChapterId && s.card === "none" && s.atMs > 0) start(s, derived.activeBeats, s.beatIndex, now); } },
    stepBeat: { input: { by: number() }, run: (s, { by }, { derived, now }) => stepBy(s, derived.activeBeats, by, now) },
    seekTo: { input: { x: number(), width: number() }, run: (s, { x, width }, { derived, now }) => goTo(s, derived.activeBeats, x, width, now) },
    seekBy: { input: { ms: number() }, run: (s, { ms }, { derived, now }) => nudge(s, derived.activeBeats, ms, now) },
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
        if (s.atMs < dur) return;
        s.isPlaying = false;
        if (db.beats.has(beat.id)) mutate.markBeatDone({ id: beat.id, done: true });
        if (s.beatIndex < derived.activeBeats.length - 1) start(s, derived.activeBeats, s.beatIndex + 1, now, true);
        else if (!isAlone(beat)) goOnAfter(s, db);
      },
    },
    card: {
      every: (s) => (isMoving(s) ? "frame" : null),
      run: (s, { now, db, mutate }) => {
        if (tickCard(s, now, wantsLessMotion()) !== "leave") return;
        const chapterId = openFromCard(s, db, now);
        if (chapterId) mutate.requestChapter({ chapterId, bookId: s.activeBookId! });
      },
    },
    light: {
      every: (s) => (s.litId && s.litFar < 1 ? "frame" : null),
      run: (s, { now }) => { s.litFar = clamp((now - s.litAt) / LIGHT_MS, 0, 1); },
    },
  },
  shortcuts: {
    space: (s, a) => { if (s.card !== "none") a.goOn(); else if (s.activeChapterId) a.togglePlay(); },
    r: (s, a) => { if (s.activeChapterId) a.restart(); },
    t: (s, a) => { if (s.activeBookId) a.toggleTrace(); },
    arrowup: (s, a) => { if (s.activeChapterId) a.stepBeat({ by: -1 }); },
    arrowdown: (s, a) => { if (s.activeChapterId) a.stepBeat({ by: 1 }); },
    arrowleft: (s, a) => { if (s.activeChapterId) a.seekBy({ ms: -2500 }); },
    arrowright: (s, a) => { if (s.activeChapterId) a.seekBy({ ms: 2500 }); },
    escape: (s, a) => { if (s.activeBookId || s.card !== "none") a.back(); },
  },
  checks: {
    "Playhead is never negative": (s) => s.atMs >= 0,
    "Nothing plays outside a chapter": (s) => s.activeChapterId !== null || !s.isPlaying,
    "Nothing plays under a card that waits": (s) => s.card === "none" || s.cardStage === "out" || !s.isPlaying,
  },
  view: (s, a, db, _uses, d) => {
    const book = s.activeBookId ? db.books.get(s.activeBookId) : undefined;
    const chapter = s.activeChapterId ? db.chapters.get(s.activeChapterId) : undefined;
    const beat = chapter?.status === "ready" ? d.activeBeats[s.beatIndex] : undefined;
    const approved = beat && approvedOf(beat);
    const isStill = wantsLessMotion();
    const item = chapter && d.activeChapters.find(({ id }) => id === chapter.id);
    const isOnly = d.activeChapters.length === 1;
    const shared = {
      room: s.room,
      isTraceShown: isTraceShown(s.trace, chapter?.status ?? book?.status, false),
      onBack: () => a.back(),
      onToggleTrace: () => a.toggleTrace(),
    };
    const page = book && chapter && beat && (s.atMs > 0 || s.isPlaying) ? (
      <Theater
        key="lesson"
        title={isOnly ? book.title : chapter.title}
        back={isOnly ? "Lessons" : "Chapters"}
        color={colorOf(book.id)}
        hasControls={hasControls(s, beat)}
        beats={approved && s.isApproved ? d.activeBeats.with(s.beatIndex, approved) : d.activeBeats}
        beatIndex={s.beatIndex}
        atMs={s.atMs}
        isPlaying={s.isPlaying}
        speed={s.speed}
        isStill={isStill}
        roomWidth={s.room.width}
        roomHeight={s.room.height}
        onBack={() => a.back()}
        onPointer={() => { if (s.isPlaying || !hasControls(s, beat)) a.wake(); }}
        onToggle={() => a.togglePlay()}
        onApprove={() => a.approve()}
        onRestart={() => a.restart()}
        onSeek={(x, width) => a.seekTo({ x, width })}
        onSpeed={() => a.cycleSpeed()}
      />
    ) : book && chapter && item ? (
      <Making key="making" chapter={{ ...item, bookId: book.id, thoughtLog: chapter.thoughtLog }} isOnly={isOnly} onStart={() => a.openChapter({ chapterId: chapter.id })} {...shared} />
    ) : book ? (
      <PlanOf key="plan" book={book} chapters={d.activeChapters} onOpenChapter={(chapterId) => a.openChapter({ chapterId })} onStop={() => a.stopBook()} onRetry={() => a.retryBook()} {...shared} />
    ) : (
      <Home
        key="home"
        query={s.query}
        courses={d.books}
        room={s.room}
        lit={{ id: s.litId, far: s.litFar }}
        onQuery={(value) => a.setQuery({ value })}
        onGenerate={() => a.generateBook()}
        onOpen={(bookId, isTop) => a.openBook({ bookId, isTop })}
        onLight={(id) => a.light({ id })}
        onShortcuts={() => a.showShortcuts({ isOpen: true })}
      />
    );
    return (
      <Shell
        text={s.card === "none" ? undefined : cardText(s, db)}
        card={s}
        room={s.room}
        hasShortcuts={s.hasShortcuts}
        voices={beat ? [{ beat, isOn: s.isPlaying && !s.isApproved }, ...(approved ? [{ beat: approved, isOn: s.isPlaying && s.isApproved }] : [])] : []}
        atMs={s.atMs}
        speed={s.speed}
        onRoom={(room) => a.resize(room)}
        onGoOn={() => a.goOn()}
        onBack={() => a.back()}
        onCloseShortcuts={() => a.showShortcuts({ isOpen: false })}
      >
        {page}
      </Shell>
    );
  },
});
