import { Canvas, clamp, type Drawing, Press, Stack, Surface, Text } from "doomed";
import { activeSubtitleLine, buildSubtitleLines, parseScriptWords } from "../subtitles";
import { AnimatedStage } from "./stage";
import { Subtitles } from "./subtitles";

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
  bookTitle: string;
  chapterTitle: string;
  chapterStatus: string;
  chapterProgress: string;
  chapterError: string;
  thoughtLog: string;
  showThoughts: boolean;
  beats: readonly TheaterBeat[];
  beatIndex: number;
  atMs: number;
  isPlaying: boolean;
  speed: number;
  roomWidth: number;
  roomHeight: number;
  onBack: () => void;
  onToggleThoughts: () => void;
  onToggle: () => void;
  onRestart: () => void;
  onPickBeat: (index: number) => void;
  onSeekRatio: (ratio: number) => void;
  onSpeed: () => void;
}

const deckShadow = ({ width, height }: { width: number; height: number }): Drawing[] => [
  { box: true, x: 0, y: 0, width, height, radius: 22, color: "surface", shadow: "lg" },
  { box: true, x: 22, y: 1, width: Math.max(0, width - 44), height: 1, color: 0xffffff, alpha: 0.1 },
];

const barShadow = ({ width, height }: { width: number; height: number }): Drawing[] => [
  { box: true, x: 0, y: 0, width, height, radius: 14, color: "surface", shadow: "md" },
  { box: true, x: 14, y: 1, width: Math.max(0, width - 28), height: 1, color: 0xffffff, alpha: 0.1 },
];

const wellRim = ({ width, height }: { width: number; height: number }): Drawing[] => [
  { box: true, x: 0, y: 0, width, height, radius: 14, color: "surfaceLow" },
  { box: true, x: 14, y: Math.max(0, height - 1), width: Math.max(0, width - 28), height: 1, color: 0xffffff, alpha: 0.06 },
];

/** Teenage Engineering precision scrub track with a crisp Signal Orange indicator notch. */
function drawTapeTrack(width: number, ratio: number): Drawing[] {
  const r = clamp(ratio, 0, 1);
  const filled = Math.round(width * r);
  const notchX = clamp(filled - 2, 0, Math.max(0, width - 4));
  return [
    { box: true, x: 0, y: 6, width, height: 2, color: 0x2b2f37, radius: 1 },
    ...(filled > 0 ? [{ box: true as const, x: 0, y: 6, width: filled, height: 2, color: 0xe04416, radius: 1 }] : []),
    { box: true, x: notchX, y: 3, width: 4, height: 8, color: 0xf1f1ec, radius: 2 },
  ];
}

/** Teenage Engineering OP-XY / TP-7 inspired hardware deck with concentric 22->8 & 14->8 corners. */
export function Theater({
  bookTitle,
  chapterTitle,
  chapterStatus,
  chapterProgress,
  chapterError,
  thoughtLog,
  showThoughts,
  beats,
  beatIndex,
  atMs,
  isPlaying,
  speed,
  roomWidth,
  roomHeight,
  onBack,
  onToggleThoughts,
  onToggle,
  onRestart,
  onPickBeat,
  onSeekRatio,
  onSpeed,
}: TheaterProps) {
  const beat = beats[beatIndex];
  const maxW = Math.max(360, Math.min(860, roomWidth - 96));
  const maxH = Math.max(200, Math.min(450, roomHeight - (showThoughts ? 380 : 290)));
  const stageW = Math.round(Math.min(maxW, maxH * (16 / 9)));
  const stageH = Math.round(stageW * (9 / 16));
  const tailThought = thoughtLog.length > 750 ? `…${thoughtLog.slice(-750)}` : thoughtLog;

  if (!beat) {
    return (
      <Stack gap={12} padding="md" height="fill" width="fill">
        <Surface label="Header bar" color="surface" radius="md" padding={6} border="strong" backdrop={barShadow} width="fill">
          <Stack direction="row" spread align="center" width="fill">
            <Press label="Chapters" variant="outline" onPress={onBack} />
            <Text size="xs" color="muted" mono>
              {bookTitle.toUpperCase()}
            </Text>
          </Stack>
        </Surface>
        <Stack gap={14} align="center" justify="center" height="fill" width="fill">
          <Surface label="Research deck" color="surface" radius="lg" padding={14} border="strong" backdrop={deckShadow} width="fill" maxWidth={640}>
            <Stack gap={10} width="fill">
              <Text size="xs" color="accent" mono weight="bold">
                {chapterStatus === "error" ? "● ERROR" : `● ${(chapterProgress || "RESEARCHING CHAPTER…").toUpperCase()}`}
              </Text>
              <Text size="lg" role="heading">
                {chapterTitle}
              </Text>
              {chapterError && (
                <Text size="sm" color="danger" role="alert">
                  {chapterError}
                </Text>
              )}
              {tailThought && (
                <Text size="xs" color="muted" mono>
                  {tailThought}
                </Text>
              )}
            </Stack>
          </Surface>
        </Stack>
      </Stack>
    );
  }

  const parsed = parseScriptWords(beat.text, beat.timingsJson);
  const durationMs = Math.max(beat.durationMs, parsed.durationMs);
  const lines = buildSubtitleLines(parsed.words);
  const currentLine = activeSubtitleLine(lines, atMs);
  const ratio = durationMs > 0 ? atMs / durationMs : 0;
  const isOver = atMs >= durationMs;
  const hasNextBeat = beatIndex < beats.length - 1;

  return (
    <Stack gap={12} padding="md" height="fill" width="fill">
      {/* Top Elevated Status Strip: radius md (14) - padding (6) = sm (8) concentric keycaps */}
      <Surface label="Header bar" color="surface" radius="md" padding={6} border="strong" backdrop={barShadow} width="fill">
        <Stack direction="row" spread align="center" width="fill">
          <Stack direction="row" gap={10} align="center">
            <Press label="Chapters" variant="outline" onPress={onBack} />
            <Text size="xs" color="accent" mono weight="bold">
              {isPlaying ? "●" : "○"}
            </Text>
            <Text size="xs" color="text" mono role="heading">
              {chapterTitle.toUpperCase()}
            </Text>
          </Stack>
          <Stack direction="row" gap={6} align="center">
            {thoughtLog && (
              <Press
                label={showThoughts ? "Hide thinking" : "Thinking"}
                variant={showThoughts ? "solid" : "outline"}
                selected={showThoughts}
                onPress={onToggleThoughts}
              />
            )}
            <Press label={`${speed}x`} variant="outline" onPress={onSpeed} />
          </Stack>
        </Stack>
      </Surface>

      {/* Main Elevated OLED Deck: radius lg (22) - padding (14) = sm (8) exact concentric stage well */}
      <Stack gap={12} align="center" justify="center" height="fill" width="fill">
        {showThoughts && tailThought && (
          <Surface
            label="Model thinking"
            color="surfaceLow"
            radius="md"
            padding={14}
            border="default"
            backdrop={wellRim}
            width="fill"
            maxWidth={stageW + 28}
          >
            <Stack gap={6} width="fill">
              <Text size="xs" color="accent" mono weight="bold">
                ● NEON RESEARCH LOG
              </Text>
              <Text size="xs" color="muted" mono>
                {tailThought}
              </Text>
            </Stack>
          </Surface>
        )}

        <Surface
          label="OLED display deck"
          color="surface"
          radius="lg"
          padding={14}
          border="strong"
          backdrop={deckShadow}
          width="fill"
          maxWidth={stageW + 28}
        >
          <Stack gap={10} align="center" width="fill">
            <AnimatedStage
              title={beat.title}
              status={beat.status}
              layersJson={beat.layersJson}
              fallbackImageUrl={beat.imageUrl}
              words={parsed.words}
              durationMs={durationMs}
              atMs={atMs}
              width={stageW}
              height={stageH}
            />

            <Canvas
              plain
              label="Progress"
              width={stageW}
              height={14}
              shapes={drawTapeTrack(stageW, ratio)}
              onStart={({ x }) => onSeekRatio(clamp(x / stageW, 0, 1))}
              onMove={({ x }) => onSeekRatio(clamp(x / stageW, 0, 1))}
            />

            <Subtitles
              line={currentLine}
              atMs={atMs}
              isPlaying={isPlaying}
              isOver={isOver}
              hasNextBeat={hasNextBeat}
              onContinue={onToggle}
            />
          </Stack>
        </Surface>
      </Stack>

      {/* Bottom Elevated Transport Deck: radius md (14) - padding (6) = sm (8) exact concentric keycaps */}
      <Surface label="Transport deck" color="surface" radius="md" padding={6} border="strong" backdrop={barShadow} width="fill">
        <Stack direction="row" spread align="center" width="fill">
          <Stack direction="row" gap={6} align="center">
            <Press
              label={isOver ? (hasNextBeat ? "NEXT" : "DONE") : isPlaying ? "PAUSE" : "PLAY"}
              color="accent"
              onPress={onToggle}
            />
            <Press label="REW" variant="outline" onPress={onRestart} />
          </Stack>

          <Stack direction="row" gap={6} align="center">
            {beats.map((b, idx) => (
              <Press
                key={b.id}
                label={`Part ${idx + 1}: ${b.title}`}
                variant={idx === beatIndex ? "solid" : "outline"}
                selected={idx === beatIndex}
                onPress={() => onPickBeat(idx)}
              >
                <Text size="xs" mono color={idx === beatIndex ? "text" : b.done ? "success" : "muted"}>
                  {String(idx + 1).padStart(2, "0")}
                </Text>
              </Press>
            ))}
          </Stack>
        </Stack>
      </Surface>
    </Stack>
  );
}
