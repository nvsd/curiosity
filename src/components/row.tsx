import { Canvas, clamp, type Drawing, ease, Press } from "doomed";
import { BLACK, PAGE, PAPER, QUIET } from "../course";
import { drawBlock, drawLabel, setBlock } from "../type";

export interface RowProps {
  key?: string;
  id: string;
  title: string;
  /** On the right: how long it is, or how it is going. */
  detail: string;
  color: number;
  width: number;
  /** Room on the right. */
  side: number;
  isDone: boolean;
  isFirst: boolean;
  isLast: boolean;
  /** The color of the one before, whose line ends here. */
  lit: number;
  isWarning?: boolean;
  onOpen: () => void;
  onLight: (id: string | null) => void;
}

/** One lesson on the line. It fills with its color while someone points at it. */
export function Row({ id, title, detail, color, width, side, isDone, isFirst, isLast, lit, isWarning, onOpen, onLight }: RowProps) {
  const size = clamp(width * 0.036, 23, 38);
  const from = 48;
  const detailRoom = 24 + detail.length * 9;
  const block = setBlock(title, "title", size, width - from - side - detailRoom);
  const height = Math.round(Math.max(width < 720 ? 74 : 84, block.height + 32));
  const isLit = lit > 0;
  const ink = isLit ? BLACK : color;
  const middle = height / 2;
  const shapes: Drawing[] = [];
  if (isLit) shapes.push({ box: true, x: 0, y: 0, width: width * ease(lit, "out"), height, color });
  const [top, bottom] = [isFirst ? middle : 0, isLast ? middle : height];
  if (bottom > top) shapes.push({ box: true, x: 8, y: top, width: 4, height: bottom - top, color: ink });
  shapes.push({ circle: true, x: 10, y: middle, radius: 10, color: ink });
  if (!isDone) shapes.push({ circle: true, x: 10, y: middle, radius: 6, color: isLit ? color : PAGE });
  drawBlock(shapes, block, from, middle - block.height / 2, isLit ? BLACK : PAPER);
  drawLabel(shapes, detail, "note", 17, width - side, middle, isLit ? BLACK : isWarning ? 0xff8d85 : QUIET, "end");
  return (
    <Press
      label={`${title}, ${detail}${isDone ? ", done" : ""}`}
      variant="ghost"
      flush
      radius="none"
      onPress={onOpen}
      onHoverChange={(isOver) => onLight(isOver ? id : null)}
      onFocus={(by) => by === "key" && onLight(id)}
      onBlur={() => onLight(null)}
    >
      <Canvas plain label="" width={width} height={height} shapes={shapes} />
    </Press>
  );
}
