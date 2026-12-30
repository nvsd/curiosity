import { clamp } from "doomed";
import { type CardState, dropCard, leaveCard, showCard } from "./card";
import { COURSE } from "./course";
import { beatsOf, chaptersOf, type Library, whatsNext } from "./library";
import type { TheaterBeat } from "./components/theater";
import { durationOfBeat, type Player, seek, start, wake } from "./player";
import { placeOn } from "./timeline";

interface Place extends Player, CardState {
  activeBookId: string | null;
  activeChapterId: string | null;
  trace: "auto" | "shown" | "hidden";
}

function rest(s: Place): void {
  s.isPlaying = false;
  s.isApproved = false;
  s.atMs = 0;
  s.beatIndex = 0;
  s.trace = "auto";
}

/** Opens what the card is for, while the card goes away. Says which chapter still has to be made. */
export function openFromCard(s: Place, db: Library, now: number): string | undefined {
  const chapter = s.cardChapterId ? db.chapters.get(s.cardChapterId) : undefined;
  leaveCard(s);
  rest(s);
  s.activeBookId = chapter?.bookId ?? null;
  s.activeChapterId = chapter?.id ?? null;
  if (chapter?.status === "ready") start(s, beatsOf(db, chapter.id), 0, now);
  return chapter && (chapter.status === "outlined" || chapter.status === "error") ? chapter.id : undefined;
}

/** What happens when a lesson is over. */
export function goOnAfter(s: Place, db: Library): void {
  if (!s.activeChapterId || !s.activeBookId) return;
  s.isPlaying = false;
  const next = whatsNext(db, s.activeChapterId);
  if (next) showCard(s, "next", next.bookId, next.chapterId);
  else if (s.activeBookId === COURSE.at(-1)) showCard(s, "end", s.activeBookId, null);
  else goBack(s, db);
}

/** To the plan, if there is one to see, and otherwise to the first page. */
export function goBack(s: Place, db: Library): void {
  const hasPlan = s.card === "none" && s.activeBookId !== null && s.activeChapterId !== null && chaptersOf(db, s.activeBookId).length > 1;
  dropCard(s);
  rest(s);
  s.activeChapterId = null;
  if (!hasPlan) s.activeBookId = null;
}

/** Whether there is a lesson that people can move around in. It hasn't begun at 0. */
const canMove = (s: Place): boolean => s.card === "none" && s.activeChapterId !== null && s.atMs > 0;

/** Plays the part before or after this one. */
export function stepBy(s: Place, beats: readonly TheaterBeat[], by: number, now: number): void {
  if (!canMove(s) || beats.length === 0) return;
  wake(s, now);
  const next = clamp(s.beatIndex + Math.sign(by), 0, beats.length - 1);
  if (next !== s.beatIndex) start(s, beats, next, now);
}

/** Goes to a place on the line of the whole lesson, which is this wide. */
export function goTo(s: Place, beats: readonly TheaterBeat[], x: number, width: number, now: number): void {
  const { index, ratio } = placeOn(beats.map(durationOfBeat), width, x);
  const beat = beats[index];
  if (!beat || !canMove(s)) return;
  wake(s, now);
  if (index !== s.beatIndex) [s.beatIndex, s.isApproved] = [index, false];
  seek(s, beat, ratio * durationOfBeat(beat));
}

export function nudge(s: Place, beats: readonly TheaterBeat[], ms: number, now: number): void {
  const beat = beats[s.beatIndex];
  if (!beat || !canMove(s)) return;
  wake(s, now);
  seek(s, beat, s.atMs + ms);
}
