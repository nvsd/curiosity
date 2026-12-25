import { Canvas, clamp, type Drawing, IconButton, Press, Stack, Text } from "doomed";
import { activeSubtitleLine, buildSubtitleLines, parseScriptWords } from "../subtitles";
import { Bar } from "./bar";
import "./icons";
import { AnimatedStage } from "./stage";
import { Subtitles } from "./subtitles";
import { Trace } from "./trace";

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
  roomWidth: number;
  roomHeight: number;
  onBack: () => void;
  onToggleTrace: () => void;
  onRetry: () => void;
  onToggle: () => void;
  onRestart: () => void;
  onPickBeat: (index: number) => void;
  onSeekRatio: (ratio: number) => void;
  onSpeed: () => void;
  onPointer: () => void;
}

/** These keep their height when they're empty, so the picture never moves when the controls go away. */
const TOP = 56;
const BOTTOM = 80;
const SUBTITLES = 104;
const SIDE = 24;
const TRACE = 380;
const NARROW = 900;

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

/** The lesson: subtitles over the animation. Everything else is only there when people look for it. */
export function Theater(props: TheaterProps) {
  const { beats, beatIndex, atMs, isPlaying, speed, roomWidth, roomHeight, isTraceShown, hasControls } = props;
  const beat = beats[beatIndex];
  if (!beat) return <Preparing {...props} />;

  const { words, durationMs: scriptMs } = parseScriptWords(beat.text, beat.timingsJson);
  const durationMs = Math.max(beat.durationMs, scriptMs);
  const isOver = atMs >= durationMs;
  const hasNext = beatIndex < beats.length - 1;
  const prompt = isOver ? (hasNext ? "Continue" : "Finish") : atMs === 0 && !isPlaying ? "Start" : undefined;

  const isNarrow = roomWidth < NARROW;
  const isBeside = isTraceShown && !isNarrow;
  const width = Math.max(280, roomWidth - (isBeside ? TRACE : 0));
  const stageHeight = Math.max(160, roomHeight - TOP - SUBTITLES - BOTTOM);
  const trackWidth = width - 2 * SIDE;
  const seek = ({ x }: { x: number }) => props.onSeekRatio(clamp(x / trackWidth, 0, 1));
  const trace = <Trace log={props.thoughtLog} isLive={false} />;

  const lesson = (
    <Stack key="lesson" label="Lesson" gap="none" height="fill" width="fill" onHoverMove={(at) => void (at && props.onPointer())}>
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
      ) : (
        <AnimatedStage title={beat.title} layersJson={beat.layersJson} words={words} durationMs={durationMs} atMs={atMs} width={width} height={stageHeight} />
      )}
      <Stack direction="row" align="start" minHeight={SUBTITLES} padding={{ x: SIDE }} width="fill">
        <Subtitles line={activeSubtitleLine(buildSubtitleLines(words), atMs)} atMs={atMs} isLarge={width >= 1000} prompt={prompt} onPrompt={props.onToggle} />
      </Stack>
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
