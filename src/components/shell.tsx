import { Canvas, type Node, Press, Sound, Stack } from "doomed";
import { type CardState, drawCard } from "../card";
import type { PosterText, Room } from "../poster";
import { Card } from "./poster";
import { Shortcuts } from "./shortcuts";

export interface ShellProps {
  /** What the card says, while there is one. */
  text: PosterText | undefined;
  card: CardState;
  room: Room;
  hasShortcuts: boolean;
  voices: readonly { beat: { id: string; audioUrl: string }; isOn: boolean }[];
  atMs: number;
  speed: number;
  onRoom: (room: Room) => void;
  onGoOn: () => void;
  onBack: () => void;
  onCloseShortcuts: () => void;
  children?: Node;
}

/** What is around every page: the card over it, the shortcuts, and the voice. */
export function Shell({ text, card, room, hasShortcuts, voices, atMs, speed, onRoom, onGoOn, onBack, onCloseShortcuts, children }: ShellProps) {
  const isWaiting = card.card !== "play" && card.cardStage === "wait";
  const moving = text && !isWaiting && (
    <Press key="card" label="Skip" variant="ghost" flush radius="none" skipTab onPress={onGoOn}>
      <Canvas plain label={text.title} width={room.width} height={room.height} shapes={drawCard(card, text, room)} />
    </Press>
  );
  return (
    <Stack gap="none" height="fill" width="fill" onSize={onRoom}>
      {text && isWaiting ? (
        <Card key="card" text={text} room={room} onAction={onGoOn} onOther={onBack} />
      ) : (
        <Stack key="page" gap="none" height="fill" width="fill" dock={moving}>
          {children}
        </Stack>
      )}
      <Shortcuts isOpen={hasShortcuts} onClose={onCloseShortcuts} />
      {voices.map(({ beat, isOn }, i) => beat.audioUrl && <Sound key={`${beat.id}-${i}`} src={beat.audioUrl} playing={isOn} at={atMs / 1000} rate={speed} />)}
    </Stack>
  );
}
