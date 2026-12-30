import { Canvas, clamp, type Drawing, IconButton, Press, Stack, Text } from "doomed";
import { clock } from "../course";
import { alarmAt, framesOf, parseExhibit } from "../exhibit";
import { durationOfBeat, isAlone } from "../player";
import { buttonOf, drawScene, sceneOf, wordsOf } from "../scenes";
import { parseScriptWords, subtitleAt } from "../subtitles";
import { drawTimeline } from "../timeline";
import { Pill } from "./drawn";
import "./icons";
import { Script } from "./script";
import { Stage } from "./stage";
import { Subtitle } from "./subtitle";

export interface TheaterBeat {
  id: string;
  order: number;
  title: string;
  text: string;
  imagePrompt: string;
  imageUrl: string;
  layersJson: string;
  audioUrl: string;
  timingsJson: string;
  durationMs: number;
  status: string;
  done: boolean;
}

export interface TheaterProps {
  title: string;
  /** What the way back is called. */
  back: string;
  color: number;
  /** Off while the lesson plays and nobody moves the pointer. */
  hasControls: boolean;
  beats: readonly TheaterBeat[];
  beatIndex: number;
  atMs: number;
  isPlaying: boolean;
  speed: number;
  /** People asked their computer for less motion. */
  isStill: boolean;
  roomWidth: number;
  roomHeight: number;
  onBack: () => void;
  onToggle: () => void;
  onApprove: () => void;
  onRestart: () => void;
  /** Goes to a place on the line of the whole lesson, which is this wide. */
  onSeek: (x: number, width: number) => void;
  onSpeed: () => void;
  onPointer: () => void;
}

/** These keep their height when they're empty, so the picture never moves when the controls go away. */
const TOP = 56;
const BOTTOM = 80;
const SIDE = 24;
/** How much of a wide window the words get. */
const WORDS = 0.42;
const NARROW = 900;
/** The screen's color when a lesson goes completely wrong. The words stay readable on it. */
const ALARM = { color: 0xc01414, alpha: 0.62 } as const;

/** The lesson: what the narrator says, beside the thing it is about. Everything else is only there when people look for it. */
export function Theater(props: TheaterProps) {
  const { beats, beatIndex, atMs, isPlaying, speed, color, roomWidth: width, roomHeight, hasControls } = props;
  const beat = beats[beatIndex]!;
  const { words, durationMs: scriptMs } = parseScriptWords(beat.text, beat.timingsJson);
  const durationMs = Math.max(beat.durationMs, scriptMs);
  const lengths = beats.map(durationOfBeat);
  const scene = sceneOf(beat.layersJson);
  const exhibit = scene ? null : parseExhibit(beat.layersJson);
  const frames = exhibit ? framesOf(exhibit, words) : [];
  const alarm = frames.length > 0 ? alarmAt(frames, atMs) : 0;
  const isEnd = atMs >= durationMs && beatIndex === beats.length - 1 && isAlone(beat);

  const isNarrow = width < NARROW;
  const roomForLesson = Math.max(320, roomHeight - TOP - BOTTOM);
  const wordsWidth = isNarrow ? width : Math.round(width * WORDS);
  const stageHeight = isNarrow ? Math.round(roomForLesson * 0.45) : roomForLesson;
  const wordsHeight = isNarrow ? roomForLesson - stageHeight : roomForLesson;
  const setting = {
    atMs,
    durationMs,
    words,
    room: { width, height: roomHeight },
    stage: isNarrow ? { x: 0, y: TOP, width, height: stageHeight } : { x: wordsWidth, y: TOP, width: width - wordsWidth, height: stageHeight },
    isNarrow,
    isStill: props.isStill,
    part: { index: beatIndex, count: beats.length, lengths, color },
    audioUrl: beat.audioUrl,
    hasControls,
  };
  const button = scene && buttonOf(scene, setting);
  const stage = button ? (
    <Stack key="stage" gap="none" width="fill" maxWidth={setting.stage.width} minHeight={stageHeight} padding={{ left: button.place.x - setting.stage.x, top: button.place.y - setting.stage.y }}>
      <Stack direction="row">
        <Press label={button.label} color="accent" onPress={props.onApprove} />
      </Stack>
    </Stack>
  ) : (
    <Stage key="stage" title={beat.title} exhibit={exhibit} frames={frames} atMs={atMs} width={setting.stage.width} height={stageHeight} />
  );
  const look = scene ? wordsOf(scene, setting) : undefined;
  const spoken = isEnd ? (
    <Stack key="end" gap="none" align="start" justify="center" width="fill" maxWidth={wordsWidth} minHeight={wordsHeight} padding={{ x: SIDE * 2 }}>
      <Pill label="Finish" icon={color} onPress={props.onToggle} />
    </Stack>
  ) : (
    <Script key="words" words={words} atMs={atMs} width={wordsWidth} height={wordsHeight} side={isNarrow ? SIDE : SIDE * 2} color={color} isStill={props.isStill} look={look} />
  );
  const trackWidth = width - 2 * SIDE;
  const line: Drawing[] = [];
  drawTimeline(line, { lengths, index: beatIndex, ratio: atMs / durationMs, color }, { x: 0, y: 12, width: trackWidth }, { height: hasControls ? 6 : 4 });
  const seek = ({ x }: { x: number }) => props.onSeek(x, trackWidth);
  const before = lengths.slice(0, beatIndex).reduce((sum, length) => sum + length, 0);
  const time = `${clock(before + atMs)} / ${clock(lengths.reduce((sum, length) => sum + length, 0))}`;

  const front = (
    <Stack
      key="lesson"
      label="Lesson"
      gap="none"
      minHeight={scene ? roomHeight : undefined}
      height="fill"
      width="fill"
      onHoverMove={(at) => void (at && props.onPointer())}
      backdrop={(size) => (alarm > 0 ? [{ box: true, x: 0, y: 0, width: size.width, height: size.height, color: ALARM.color, alpha: ALARM.alpha * alarm }] : [])}
    >
      <Stack direction="row" gap="sm" align="center" minHeight={TOP} padding={{ x: SIDE - 8 }} width="fill">
        {hasControls && (
          <Press key="back" label={props.back} variant="ghost" compact onPress={props.onBack}>
            <Text color="muted">{`‹ ${props.back}`}</Text>
          </Press>
        )}
        {hasControls && (
          <Stack key="title" width="fill">
            <Text role="heading" size="md" truncate>
              {props.title}
            </Text>
          </Stack>
        )}
      </Stack>
      {look?.isSubtitle ? (
        <Stack gap="none" justify="end" align="center" height="fill" width="fill">
          <Subtitle words={subtitleAt(words, atMs)} atMs={atMs} />
        </Stack>
      ) : (
        <Stack direction={isNarrow ? "column" : "row"} gap="none" align={isNarrow ? "start" : "center"} height="fill" width="fill">
          {isNarrow ? [stage, spoken] : [spoken, stage]}
        </Stack>
      )}
      <Stack gap="none" minHeight={BOTTOM} padding={{ x: SIDE }} width="fill">
        <Stack key="buttons" direction="row" spread align="center" minHeight={36} width="fill">
          {hasControls && (
            <Stack key="left" direction="row" gap="xs" align="center">
              <IconButton icon={isPlaying ? "pause" : "play"} label={isPlaying ? "Pause" : "Play"} onPress={props.onToggle} />
              <IconButton icon="restart" label="Restart" onPress={props.onRestart} />
              <Text size="sm" color="muted">
                {time}
              </Text>
            </Stack>
          )}
          {hasControls && (
            <Press key="speed" label={`Speed: ${speed}x`} variant="ghost" compact onPress={props.onSpeed}>
              <Text size="sm" color="muted">{`${speed}×`}</Text>
            </Press>
          )}
        </Stack>
        <Stack key="line" padding={{ top: "xs" }}>
          {hasControls ? (
            <Canvas key="timeline" plain label="Timeline" width={trackWidth} height={24} shapes={line} onStart={seek} onMove={seek} />
          ) : (
            <Canvas key="progress" plain label="" width={trackWidth} height={24} shapes={scene ? [] : line} />
          )}
        </Stack>
      </Stack>
    </Stack>
  );
  if (!scene) return front;
  // A scene can go anywhere in the window, so it is drawn behind the words and the controls.
  return (
    <Stack key="scene" gap="none" height="fill" width="fill" dock={front}>
      <Canvas plain label={beat.title} width={width} height={roomHeight} shapes={drawScene(scene, setting)} />
    </Stack>
  );
}
