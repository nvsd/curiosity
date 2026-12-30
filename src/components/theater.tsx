import { Canvas, clamp, type Drawing, IconButton, Press, Stack, Text } from "doomed";
import { alarmAt, framesOf, parseExhibit } from "../exhibit";
import { buttonOf, drawScene, sceneOf, wordsOf } from "../scenes";
import { pageAt, parseScriptWords, subtitleAt } from "../subtitles";
import { Bar } from "./bar";
import "./icons";
import { Stage } from "./stage";
import { Trace } from "./trace";
import { measureTranscript, Transcript } from "./transcript";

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
  chapterTitle: string;
  chapterStatus: string;
  chapterProgress: string;
  chapterError: string;
  thoughtLog: string;
  isTraceShown: boolean;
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
  onToggleTrace: () => void;
  onRetry: () => void;
  onToggle: () => void;
  onApprove: () => void;
  onRestart: () => void;
  onPickBeat: (index: number) => void;
  onSeekRatio: (ratio: number) => void;
  onSpeed: () => void;
  onPointer: () => void;
}

/** These keep their height when they're empty, so the picture never moves when the controls go away. */
const TOP = 56;
const BOTTOM = 80;
const SIDE = 24;
const TRACE = 380;
/** How much of a wide window the words get. */
const WORDS = 0.42;
const NARROW = 900;
/** The screen's color when a lesson goes completely wrong. The words stay readable on it. */
const ALARM = { color: 0xc01414, alpha: 0.62 } as const;

const timeline = (width: number, ratio: number): Drawing[] => {
  const x = width * clamp(ratio, 0, 1);
  return [
    { box: true, x: 0, y: 8, width, height: 3, radius: 1.5, color: "border" },
    { box: true, x: 0, y: 8, width: x, height: 3, radius: 1.5, color: "text" },
    { circle: true, x: clamp(x, 6, width - 6), y: 9.5, radius: 6, color: "text" },
  ];
};

/** Before the first part is there, people follow the research for this chapter. */
function Preparing({ chapterTitle, chapterStatus, chapterProgress, chapterError, thoughtLog, isTraceShown, onBack, onToggleTrace, onRetry }: TheaterProps) {
  const hasFailed = chapterStatus === "error";
  return (
    <Stack gap="none" padding={{ x: "lg", y: "sm" }} height="fill" width="fill">
      <Bar back="Chapters" isTraceShown={isTraceShown} onBack={onBack} onToggleTrace={onToggleTrace} />
      <Stack align="center" height="fill" width="fill">
        <Stack gap="lg" padding={{ y: "lg" }} height="fill" width="fill" maxWidth={640}>
          <Stack gap="sm" width="fill">
            <Text size="xl" role="heading">
              {chapterTitle}
            </Text>
            {hasFailed ? (
              <Text color="danger" role="alert">
                {chapterError || "This chapter couldn't be made."}
              </Text>
            ) : (
              <Text size="sm" color="accent" role="status">
                {chapterProgress || "Researching…"}
              </Text>
            )}
            {hasFailed && (
              <Stack direction="row">
                <Press label="Try again" color="accent" onPress={onRetry} />
              </Stack>
            )}
          </Stack>
          {isTraceShown && <Trace log={thoughtLog} isLive={!hasFailed} />}
        </Stack>
      </Stack>
    </Stack>
  );
}

/** The lesson: what the narrator says, beside the thing it is about. Everything else is only there when people look for it. */
export function Theater(props: TheaterProps) {
  const { beats, beatIndex, atMs, isPlaying, speed, roomWidth, roomHeight, isTraceShown, hasControls } = props;
  const beat = beats[beatIndex];
  if (!beat) return <Preparing {...props} />;

  const { words, durationMs: scriptMs } = parseScriptWords(beat.text, beat.timingsJson);
  const durationMs = Math.max(beat.durationMs, scriptMs);
  const scene = sceneOf(beat.layersJson);
  const exhibit = scene ? null : parseExhibit(beat.layersJson);
  const frames = exhibit ? framesOf(exhibit, words) : [];
  const alarm = frames.length > 0 ? alarmAt(frames, atMs) : 0;
  const isOver = atMs >= durationMs;
  const hasNext = beatIndex < beats.length - 1;
  const prompt = isOver ? (hasNext ? "Continue" : "Finish") : atMs === 0 && !isPlaying ? "Start" : undefined;

  const isNarrow = roomWidth < NARROW;
  const isBeside = isTraceShown && !isNarrow;
  const width = Math.max(280, roomWidth - (isBeside ? TRACE : 0));
  const roomForLesson = Math.max(320, roomHeight - TOP - BOTTOM);
  const wordsWidth = isNarrow ? width : Math.round(width * WORDS);
  const stageHeight = isNarrow ? Math.round(roomForLesson * 0.45) : roomForLesson;
  const setting = {
    atMs,
    durationMs,
    words,
    room: { width, height: roomHeight },
    stage: isNarrow ? { x: 0, y: TOP, width, height: stageHeight } : { x: wordsWidth, y: TOP, width: width - wordsWidth, height: stageHeight },
    isNarrow,
    isStill: props.isStill,
    part: { index: beatIndex, count: beats.length },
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
    <Stage
      key="stage"
      title={beat.title}
      exhibit={exhibit}
      frames={frames}
      atMs={atMs}
      width={isNarrow ? width : width - wordsWidth}
      height={stageHeight}
    />
  );
  const { columns, lineHeight, gap, prompt: promptHeight } = measureTranscript(wordsWidth - SIDE * 4, !isNarrow);
  const look = scene && wordsOf(scene, setting);
  const isSubtitle = look?.isSubtitle ?? false;
  const shown = isSubtitle ? subtitleAt(words, atMs) : scene ? pageAt(words, atMs, columns, roomForLesson - (isNarrow ? stageHeight : 0) - promptHeight, lineHeight, gap) : words;
  const spoken = (
    <Stack key="words" width="fill" maxWidth={isSubtitle ? width : wordsWidth} align={isSubtitle ? "center" : "start"}>
      <Transcript words={shown} atMs={atMs} isLarge={!isNarrow} prompt={prompt} onPrompt={props.onToggle} side={SIDE * 2} look={look} />
    </Stack>
  );
  const trackWidth = width - 2 * SIDE;
  const seek = ({ x }: { x: number }) => props.onSeekRatio(clamp(x / trackWidth, 0, 1));
  const trace = <Trace log={props.thoughtLog} isLive={false} />;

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
      <Stack direction="row" align="center" minHeight={TOP} padding={{ x: SIDE }} width="fill">
        {hasControls && (
          <Bar back="Chapters" title={props.chapterTitle} isTraceShown={isTraceShown} onBack={props.onBack} onToggleTrace={props.onToggleTrace}>
            {!beat.audioUrl && beat.status === "voicing" && (
              <Text size="sm" color="muted" role="status">
                Voice is on its way
              </Text>
            )}
          </Bar>
        )}
      </Stack>
      {isTraceShown && isNarrow ? (
        <Stack height="fill" width="fill" padding={{ x: SIDE }}>
          {trace}
        </Stack>
      ) : isSubtitle ? (
        <Stack gap="none" justify="end" height="fill" width="fill">
          {spoken}
        </Stack>
      ) : (
        <Stack direction={isNarrow ? "column" : "row"} gap="none" align="center" height="fill" width="fill">
          {isNarrow ? [stage, spoken] : [spoken, stage]}
        </Stack>
      )}
      <Stack direction="row" align="start" minHeight={BOTTOM} padding={{ x: SIDE }} width="fill">
        {hasControls && (
          <Stack gap="xs" width="fill">
            <Canvas plain label="Timeline" width={trackWidth} height={20} shapes={timeline(trackWidth, atMs / durationMs)} onStart={seek} onMove={seek} />
            <Stack direction="row" spread align="center" width="fill">
              <Stack direction="row" gap="xs" align="center">
                <IconButton icon={isPlaying ? "pause" : "play"} label={isPlaying ? "Pause" : "Play"} onPress={props.onToggle} />
                <IconButton icon="restart" label="Restart this part" onPress={props.onRestart} />
              </Stack>
              <Stack direction="row" gap="xs" align="center">
                {beats.map((b, i) => (
                  <Press key={b.id} label={`Part ${i + 1}: ${b.title}`} variant="ghost" compact selected={i === beatIndex} onPress={() => props.onPickBeat(i)}>
                    <Text size="sm" color={i === beatIndex ? "text" : b.done ? "success" : "muted"}>
                      {String(i + 1)}
                    </Text>
                  </Press>
                ))}
                <Press label={`Speed: ${speed}x`} variant="ghost" compact onPress={props.onSpeed}>
                  <Text size="sm" color="muted">{`${speed}×`}</Text>
                </Press>
              </Stack>
            </Stack>
          </Stack>
        )}
      </Stack>
    </Stack>
  );
  // A scene can go anywhere in the window, so it is drawn behind the words and the controls.
  const lesson = scene ? (
    <Stack key="scene" gap="none" height="fill" width="fill" dock={front}>
      <Canvas
        plain
        label={beat.title}
        width={width}
        height={roomHeight}
        shapes={drawScene(scene, setting)}
      />
    </Stack>
  ) : (
    front
  );
  if (!isBeside) return lesson;
  return (
    <Stack direction="row" gap="none" height="fill" width="fill">
      {lesson}
      <Stack key="trace" height="fill" width="fill" maxWidth={TRACE} padding={{ x: SIDE, y: "md" }}>
        {trace}
      </Stack>
    </Stack>
  );
}
