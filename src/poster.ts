import { clamp, type Drawing, iconDrawing } from "doomed";
import "./components/icons";
import { BLACK } from "./course";
import { type Block, drawBlock, drawLabel, fitTitle, setBlock, widthOf } from "./type";

export interface Room {
  width: number;
  height: number;
}
export const isPhone = ({ width }: Room): boolean => width < 760;
/** The room at the sides of every page. */
export const marginOf = ({ width }: Room): number => Math.round(clamp(width * 0.034, 20, 52));
export const barOf = (room: Room): number => (isPhone(room) ? 60 : 72);

export interface PosterText {
  title: string;
  note: string;
  color: number;
  /** The black button. */
  action?: string | undefined;
  /** The one beside it, in plain text. */
  other?: string | undefined;
}

export const PILL = { height: 60, size: 17, side: 28 };
export const pillWidth = (label: string, hasIcon = true): number => Math.round(widthOf(label, "note", PILL.size) + 2 * PILL.side + (hasIcon ? 22 : 0));

/** A button in the shape of a pill, with its top left at a place. With a `back`, only its edge is drawn on that color. */
export function drawPill(shapes: Drawing[], label: string, x: number, y: number, { fill, ink, icon, hasIcon = true, alpha, back }: { back?: number; fill: number; ink: number; icon: number; hasIcon?: boolean; alpha?: number }): void {
  shapes.push({ box: true, x, y, width: pillWidth(label, hasIcon), height: PILL.height, radius: PILL.height / 2, color: fill, ...(back !== undefined && { color: back, border: fill, borderWidth: 3 }), ...(alpha !== undefined && { alpha }) });
  if (hasIcon) for (const part of iconDrawing("play", x + PILL.side - 6, y + PILL.height / 2 - 10, 20, icon)) shapes.push(part);
  drawLabel(shapes, label, "note", PILL.size, x + PILL.side + (hasIcon ? 22 : 0), y + PILL.height / 2, ink);
}

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Poster {
  title: Block;
  titleY: number;
  note: Block;
  noteY: number;
  action?: Area;
  other?: Area;
}

/** Where everything on a poster of this height is, in a window. */
export function placePoster(text: PosterText, room: Room, height: number): Poster {
  const { width } = room;
  const side = marginOf(room);
  const isNarrow = isPhone(room);
  const inner = width - 2 * side;
  const titleY = barOf(room) + clamp(room.height * 0.05, 16, 64);
  const noteSize = clamp(width * 0.017, 18, 24);
  const actionWidth = text.action ? pillWidth(text.action) : 0;
  const otherWidth = text.other ? Math.round(widthOf(text.other, "note", PILL.size)) : 0;
  const buttons = actionWidth + (otherWidth ? otherWidth + 28 : 0);
  const note = setBlock(text.note, "note", noteSize, Math.min(noteSize * 26, isNarrow ? inner : inner - buttons - 32));
  const buttonY = height - side - PILL.height;
  const noteY = isNarrow && buttons ? buttonY - 22 - note.height : height - side - Math.max(note.height, isNarrow ? 0 : note.lines.length > 1 ? 0 : (PILL.height + note.height) / 2);
  const size = isNarrow ? clamp(width * 0.146, 46, 92) : clamp(Math.min(width * 0.114, room.height * 0.19), 52, 184);
  const title = fitTitle(text.title, size, inner, Math.max(60, Math.min(noteY, isNarrow ? noteY : buttonY) - titleY - 24));
  const actionX = isNarrow ? side : width - side - actionWidth;
  return {
    title,
    titleY,
    note,
    noteY,
    ...(text.action && { action: { x: actionX, y: buttonY, width: actionWidth, height: PILL.height } }),
    ...(text.other && { other: { x: isNarrow ? (text.action ? actionX + actionWidth + 24 : side) : actionX - (text.action ? 28 : 0) - otherWidth, y: buttonY + 8, width: otherWidth, height: PILL.height - 16 } }),
  };
}

/** One flat color with a large title. It is the top of the first page, and the start of every lesson. `placedAs` leaves room for buttons that are drawn elsewhere. */
export function drawPoster(text: PosterText, room: Room, height: number, top = 0, placedAs = text): Drawing[] {
  const side = marginOf(room);
  const place = placePoster(placedAs, room, height);
  const shapes: Drawing[] = [{ box: true, x: 0, y: top, width: room.width, height, color: text.color }];
  const middle = top + barOf(room) / 2;
  drawLabel(shapes, "Curiosity", "note", 17, side, middle, BLACK);
  drawBlock(shapes, place.title, side, top + place.titleY, BLACK);
  drawBlock(shapes, place.note, side, top + place.noteY, BLACK);
  if (text.other && place.other) drawLabel(shapes, text.other, "note", PILL.size, place.other.x, top + place.other.y + place.other.height / 2, BLACK);
  if (text.action && place.action) drawPill(shapes, text.action, place.action.x, top + place.action.y, { fill: BLACK, ink: 0xffffff, icon: text.color });
  return shapes;
}

/** How high the poster on the first page is. */
export const heroHeight = (room: Room): number => Math.round(Math.max(520, room.height * (isPhone(room) ? 0.78 : 0.74)));
