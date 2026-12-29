import { Canvas } from "doomed";
import { framesOf, parseExhibit } from "../exhibit";
import { drawExhibit } from "../exhibit-draw";
import type { TimedWord } from "../subtitles";

export interface StageProps {
  title: string;
  exhibitJson: string;
  words: readonly TimedWord[];
  atMs: number;
  width: number;
  height: number;
}

/** The thing the narrator talks about. */
export function Stage({ title, exhibitJson, words, atMs, width, height }: StageProps) {
  const exhibit = parseExhibit(exhibitJson);
  const shapes = exhibit ? drawExhibit(exhibit, framesOf(exhibit, words), width, height, atMs) : [];
  return <Canvas plain label={title} width={width} height={height} shapes={shapes} />;
}
