import type { Exhibit } from "../src/exhibit";

export type Part = {
  title: string;
  /** What the narrator says, in paragraphs. */
  text: string;
} & (
  | { exhibit: Exhibit }
  /** The name of what `src/scenes` draws for this part. */
  | { scene: string }
);

/** A lesson that comes with the app. */
export interface Lesson {
  id: string;
  title: string;
  summary: string;
  chapter: string;
  parts: readonly Part[];
}

/** When each word of a part is said: start and end in milliseconds, one after the other. */
export interface Voiced {
  timings: number[];
  durationMs: number;
}
