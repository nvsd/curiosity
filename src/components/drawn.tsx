import { Canvas, type Drawing, Press, Stack } from "doomed";
import { BLACK, PAGE, PAPER } from "../course";
import { drawPill, PILL, pillWidth } from "../poster";
import { drawBlock, setBlock } from "../type";

/** A title in the large type, which text can't have here. */
export function Title({ text, size, width, color = PAPER, level = 2 }: { key?: string; text: string; size: number; width: number; color?: number; level?: number }) {
  const block = setBlock(text, "title", size, width);
  const shapes: Drawing[] = [];
  drawBlock(shapes, block, size * 0.055, 0, color);
  return (
    <Stack a11y={{ role: "heading", label: text, level }} width="fill">
      <Canvas plain label={text} width={width} height={Math.ceil(block.height + size * 0.12)} shapes={shapes} />
    </Stack>
  );
}

/** The one button that matters on a page. */
export function Pill({ label, onPress, on = "dark", isPlain = false, disabled = false, icon }: { key?: string; label: string; onPress: () => void; on?: "dark" | "color"; isPlain?: boolean; disabled?: boolean; icon?: number }) {
  const shapes: Drawing[] = [];
  const [fill, ink] = on === "dark" ? [PAPER, BLACK] : [BLACK, 0xffffff];
  drawPill(shapes, label, 0, 0, { fill, ink: isPlain ? fill : ink, icon: icon ?? ink, hasIcon: !isPlain, ...(isPlain && { back: on === "dark" ? PAGE : (icon ?? PAPER) }), ...(disabled && { alpha: 0.35 }) });
  return (
    <Stack direction="row">
      <Press label={label} variant="ghost" flush radius="full" disabled={disabled} onPress={onPress}>
        <Canvas plain label="" width={pillWidth(label, !isPlain)} height={PILL.height} shapes={shapes} />
      </Press>
    </Stack>
  );
}
