import { Canvas, type Drawing, Press, Stack } from "doomed";
import { BLACK } from "../course";
import { barOf, drawPoster, heroHeight, isPhone, marginOf, PILL, placePoster, type PosterText, type Room } from "../poster";
import { drawLabel, widthOf } from "../type";
import { Pill } from "./drawn";

/** A button that is only words, on a color. */
export function Plain({ label, says = label, height = 44, onPress }: { key?: string; label: string; says?: string; height?: number; onPress: () => void }) {
  const width = Math.ceil(widthOf(says, "note", PILL.size));
  const shapes: Drawing[] = [];
  drawLabel(shapes, says, "note", PILL.size, 0, height / 2, BLACK);
  return (
    <Press label={label} variant="ghost" flush onPress={onPress}>
      <Canvas plain label="" width={width} height={height} shapes={shapes} />
    </Press>
  );
}

/** The top of the first page: the next lesson. All of it starts the lesson. */
export function Hero({ text, room, onStart, onShortcuts }: { text: PosterText; room: Room; onStart: () => void; onShortcuts: () => void }) {
  const bar = barOf(room);
  const height = heroHeight(room);
  const brand: Drawing[] = [];
  drawLabel(brand, "Curiosity", "note", PILL.size, 0, 22, BLACK);
  const poster = <Canvas plain label={`${text.title}\n${text.note}`} width={room.width} height={height - bar} shapes={drawPoster(text, room, height, -bar)} />;
  return (
    <Stack gap="none" width="fill">
      <Stack direction="row" spread align="center" minHeight={bar} padding={{ x: marginOf(room) }} width="fill" backdrop={(size) => [{ box: true, x: 0, y: 0, width: size.width, height: size.height + 1, color: text.color }]}>
        <Canvas plain label="Curiosity" width={100} height={44} shapes={brand} />
        <Plain label="Shortcuts" onPress={onShortcuts} />
      </Stack>
      <Stack a11y={{ role: "heading", label: text.title, level: 1 }}>
        {text.action ? (
          <Press label={text.action} variant="ghost" flush radius="none" onPress={onStart}>
            {poster}
          </Press>
        ) : (
          poster
        )}
      </Stack>
    </Stack>
  );
}

/** A poster as large as the window, that waits for people. */
export function Card({ text, room, onAction, onOther }: { key?: string; text: PosterText; room: Room; onAction: () => void; onOther: () => void }) {
  const { action, other } = placePoster(text, room, room.height);
  const main = action && <Pill key="action" label={text.action!} on="color" icon={text.color} onPress={onAction} />;
  const second = other && <Plain key="other" label={text.other!} height={PILL.height} onPress={onOther} />;
  const buttons = (
    <Stack key="buttons" direction="row" gap={isPhone(room) ? 24 : 28} align="center" padding={{ left: Math.min(action?.x ?? room.width, other?.x ?? room.width), bottom: marginOf(room) }} width="fill">
      {isPhone(room) ? [main, second] : [second, main]}
    </Stack>
  );
  return (
    <Stack label={text.title} gap="none" width="fill" height="fill" dock={buttons}>
      <Canvas plain label={`${text.title}\n${text.note}`} width={room.width} height={room.height} shapes={drawPoster({ ...text, action: undefined, other: undefined }, room, room.height, 0, text)} />
    </Stack>
  );
}
