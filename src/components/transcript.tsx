import { Press, Stack, Text } from "doomed";
import type { TimedWord } from "../subtitles";

export interface TranscriptProps {
  words: readonly TimedWord[];
  atMs: number;
  isLarge: boolean;
  /** What Space does now, when the lesson waits for people. */
  prompt: string | undefined;
  onPrompt: () => void;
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
export function Transcript({ words, atMs, isLarge, prompt, onPrompt }: TranscriptProps) {
  const paragraphs = Map.groupBy(words, ({ paragraph }) => paragraph);
  return (
    <Stack label="Transcript" gap="lg" width="fill" maxWidth={WIDEST}>
      {[...paragraphs].map(([paragraph, spoken]) => (
        <Text key={paragraph} size={isLarge ? "md" : "sm"} mono lineHeight={isLarge ? LINE.large : LINE.small}>
          {spoken.map((word, i) => (
            <Text key={word.index} color={inkOf(word, spoken[i + 1], atMs)} weight={word.strong ? "bold" : undefined}>
              {i === spoken.length - 1 ? word.display : `${word.display} `}
            </Text>
          ))}
        </Text>
      ))}
      <Stack direction="row" gap="md" align="center" minHeight={40}>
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
