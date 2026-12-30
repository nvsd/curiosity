import { type Drawing, ease } from "doomed";
import { drawPoster, heroHeight, type PosterText, type Room } from "./poster";

/** The color that a lesson starts with, and that comes up when one is over. */
export interface CardState {
  /** `play` goes on to the lesson by itself. `next` and `end` wait. */
  card: "none" | "play" | "next" | "end";
  cardStage: "in" | "wait" | "out";
  cardMs: number;
  /** It grows out of the poster at the top of the first page. */
  cardFromTop: boolean;
  cardBookId: string | null;
  cardChapterId: string | null;
  /** The last time that the timer ran. */
  cardTick: number;
}

const IN_MS = 520;
const HOLD_MS = 1150;
const OUT_MS = 560;

export function showCard(s: CardState, card: "play" | "next" | "end", bookId: string | null, chapterId: string | null, isFromTop = false): void {
  s.card = card;
  s.cardStage = "in";
  s.cardMs = 0;
  s.cardFromTop = isFromTop;
  s.cardBookId = bookId;
  s.cardChapterId = chapterId;
  s.cardTick = 0;
}

export function dropCard(s: CardState): void {
  s.card = "none";
  s.cardStage = "in";
  s.cardMs = 0;
  s.cardBookId = null;
  s.cardChapterId = null;
}

export function leaveCard(s: CardState): void {
  s.cardStage = "out";
  s.cardMs = 0;
  s.cardTick = 0;
}

/** Whether a timer has to run for it. */
export const isMoving = ({ card, cardStage }: CardState): boolean => card !== "none" && (cardStage !== "wait" || card === "play");

/** Moves on by the time since the last frame, and says when the page behind it has to change. */
export function tickCard(s: CardState, now: number, isStill: boolean): "leave" | undefined {
  s.cardMs += s.cardTick > 0 ? Math.min(100, Math.max(0, now - s.cardTick)) : 16;
  s.cardTick = now;
  if (s.cardStage === "in" && s.cardMs >= (isStill ? 0 : IN_MS)) [s.cardStage, s.cardMs] = ["wait", 0];
  else if (s.cardStage === "wait" && s.card === "play" && s.cardMs >= (isStill ? 700 : HOLD_MS)) return "leave";
  else if (s.cardStage === "out" && s.cardMs >= (isStill ? 0 : OUT_MS)) dropCard(s);
  return undefined;
}

/** The card while it moves. */
export function drawCard({ cardStage, cardMs, cardFromTop }: CardState, text: PosterText, room: Room): Drawing[] {
  if (cardStage === "out") return drawPoster(text, room, room.height, -room.height * ease(cardMs / OUT_MS, "inOut"));
  if (cardStage === "wait") return drawPoster(text, room, room.height);
  const far = ease(cardMs / IN_MS, "out");
  if (!cardFromTop) return drawPoster(text, room, room.height, room.height * (1 - far));
  const from = heroHeight(room);
  return drawPoster(text, room, Math.round(from + (room.height - from) * far));
}
