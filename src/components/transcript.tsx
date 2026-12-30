import { clamp, Press, Stack, Text } from "doomed";
import type { WordsLook } from "../scenes/scene";
import type { TimedWord } from "../subtitles";

export interface TranscriptProps {
  words: readonly TimedWord[];
  atMs: number;
  isLarge: boolean;
  /** What Space does now, when the lesson waits for people. */
  prompt: string | undefined;
  onPrompt: () => void;
  /** Room on both sides of the words. */
  side: number;
  /** What a scene does to the words. */
  look?: WordsLook | undefined;
}

const WIDEST = 560;
const LINE = { large: 29, small: 24 };
const GAP = 24;

/** How much text fits in a width, and how high its lines are. */
export const measureTranscript = (width: number, isLarge: boolean) => ({
  columns: Math.floor(Math.min(width, WIDEST) / ((isLarge ? 16 : 14) * 0.602)),
  lineHeight: isLarge ? LINE.large : LINE.small,
  gap: GAP,
  prompt: 40 + GAP,
});

/** Only the color changes while a word is spoken. Another weight would make the text move. */
function inkOf(word: TimedWord, next: TimedWord | undefined, atMs: number): "muted" | "accent" | "text" {
  if (atMs < word.start) return "muted";
  return atMs <= word.end + 80 && !(next && atMs >= next.start) ? "accent" : "text";
}

/** Everything the narrator says in this part. People can read ahead, or find their place again. */
export function Transcript({ words, atMs, isLarge, prompt, onPrompt, side, look }: TranscriptProps) {
  const paragraphs = Map.groupBy(words, ({ paragraph }) => paragraph);
  return (
    <Stack label="Transcript" gap="lg" width={look?.isSubtitle ? undefined : "fill"} maxWidth={WIDEST + side * 2}>
      {[...paragraphs].map(([paragraph, spoken]) => {
        const shift = clamp(look?.shift?.(paragraph) ?? 0, -side, side);
        return (
        <Stack key={paragraph} width={look?.isSubtitle ? undefined : "fill"} padding={{ left: side + shift, right: side - shift }}>
        <Text size={isLarge ? "md" : "sm"} mono lineHeight={isLarge ? LINE.large : LINE.small}>
          {spoken.map((word, i) => (
            <Text key={word.index} color={inkOf(word, spoken[i + 1], atMs)} weight={word.strong ? "bold" : undefined}>
              {i === spoken.length - 1 ? word.display : `${word.display} `}
            </Text>
          ))}
        </Text>
        </Stack>
        );
      })}
      <Stack direction="row" gap="md" align="center" minHeight={40} padding={{ x: side }}>
        {prompt && <Press label={prompt} color="accent" onPress={onPrompt} />}
        {prompt && (
          <Text size="xs" color="muted">
            or press Space
          </Text>
        )}
      </Stack>
    </Stack>
  );
}
