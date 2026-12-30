/** The lessons of "Working with AI", from first to last. */
export const COURSE = [
  "start-with-the-outcome",
  "dont-overthink-the-prompt",
  "look-at-what-already-exists",
  "mock-it-up-then-ship-it",
  "have-the-ai-check-its-own-work",
  "one-thing-per-test",
  "finish-it-then-show-it",
  "automate-yourself-out",
  "keep-agents-md-slim",
  "remove-laws-and-gates",
] as const;

export const BLACK = 0x0a0a0b;
export const PAPER = 0xf3f2ec;
export const QUIET = 0x92969f;
export const PAGE = 0x050506;
const COLORS = [0xff4a1c, 0xffd21f, 0x4d8dff, 0xff8fc7, 0x1fc77e];
export const GREEN = 0x1fc77e;

/** Each lesson has one color, everywhere. What people asked for themselves is green. */
export function colorOf(bookId: string): number {
  const index = (COURSE as readonly string[]).indexOf(bookId);
  return index < 0 ? GREEN : COLORS[index % COLORS.length]!;
}

export const isInCourse = (bookId: string): boolean => (COURSE as readonly string[]).includes(bookId);

/** The lesson after this one in the course. */
export const lessonAfter = (bookId: string): string | undefined => (isInCourse(bookId) ? COURSE[(COURSE as readonly string[]).indexOf(bookId) + 1] : undefined);

export function clock(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
