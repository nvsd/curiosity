import { Stack, Text } from "doomed";
import type { TimedWord } from "../subtitles";

/** What is said now, over a film that fills the window. */
export function Subtitle({ words, atMs }: { key?: string; words: readonly TimedWord[]; atMs: number }) {
  const ink = (word: TimedWord, next: TimedWord | undefined) => (atMs < word.start ? "muted" : atMs <= word.end + 80 && !(next && atMs >= next.start) ? "accent" : "text");
  return (
    <Stack label="Transcript" maxWidth={656} padding={{ x: 48, bottom: "lg" }}>
      <Text mono lineHeight={29}>
        {words.map((word, i) => (
          <Text key={word.index} color={ink(word, words[i + 1])} weight={word.strong ? "bold" : undefined}>
            {`${word.display}${i === words.length - 1 ? "" : " "}`}
          </Text>
        ))}
      </Text>
    </Stack>
  );
}
