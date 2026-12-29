import { Canvas } from "doomed";
import type { Exhibit, Frame } from "../exhibit";
import { drawExhibit } from "../exhibit-draw";

export interface StageProps {
  title: string;
  exhibit: Exhibit | null;
  frames: readonly Frame[];
  atMs: number;
  width: number;
  height: number;
}

/** The thing the narrator talks about. */
export function Stage({ title, exhibit, frames, atMs, width, height }: StageProps) {
  const shapes = exhibit ? drawExhibit(exhibit, frames, width, height, atMs) : [];
  return <Canvas plain label={title} width={width} height={height} shapes={shapes} />;
}
