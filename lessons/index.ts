import { parseScriptWords } from "../src/subtitles";
import { doingThingsTwice } from "./doing-things-twice";
import doingThingsTwiceVoice from "./doing-things-twice.voice.json";
import { dontOverthinkThePrompt } from "./dont-overthink-the-prompt";
import dontOverthinkThePromptVoice from "./dont-overthink-the-prompt.voice.json";
import { lookAtWhatAlreadyExists } from "./look-at-what-already-exists";
import lookAtWhatAlreadyExistsVoice from "./look-at-what-already-exists.voice.json";
import { mockItUpThenShipIt } from "./mock-it-up-then-ship-it";
import mockItUpThenShipItVoice from "./mock-it-up-then-ship-it.voice.json";
import { haveTheAiCheckItsOwnWork } from "./have-the-ai-check-its-own-work";
import haveTheAiCheckItsOwnWorkVoice from "./have-the-ai-check-its-own-work.voice.json";
import { oneThingPerTest } from "./one-thing-per-test";
import oneThingPerTestVoice from "./one-thing-per-test.voice.json";
import { finishItThenShowIt } from "./finish-it-then-show-it";
import finishItThenShowItVoice from "./finish-it-then-show-it.voice.json";
import { automateYourselfOut } from "./automate-yourself-out";
import automateYourselfOutVoice from "./automate-yourself-out.voice.json";
import { keepAgentsMdSlim } from "./keep-agents-md-slim";
import keepAgentsMdSlimVoice from "./keep-agents-md-slim.voice.json";
import { removeLawsAndGates } from "./remove-laws-and-gates";
import removeLawsAndGatesVoice from "./remove-laws-and-gates.voice.json";
import type { Lesson, Voiced } from "./lesson";
import { startWithTheOutcome } from "./start-with-the-outcome";
import startWithTheOutcomeVoice from "./start-with-the-outcome.voice.json";

/** The lessons that come with the app, from first to last. */
export const LESSONS: readonly Lesson[] = [
  startWithTheOutcome,
  dontOverthinkThePrompt,
  lookAtWhatAlreadyExists,
  mockItUpThenShipIt,
  haveTheAiCheckItsOwnWork,
  oneThingPerTest,
  finishItThenShowIt,
  automateYourselfOut,
  keepAgentsMdSlim,
  removeLawsAndGates,
  doingThingsTwice,
];
const VOICES: Record<string, Voiced> = {
  ...startWithTheOutcomeVoice,
  ...dontOverthinkThePromptVoice,
  ...lookAtWhatAlreadyExistsVoice,
  ...mockItUpThenShipItVoice,
  ...haveTheAiCheckItsOwnWorkVoice,
  ...oneThingPerTestVoice,
  ...finishItThenShowItVoice,
  ...automateYourselfOutVoice,
  ...keepAgentsMdSlimVoice,
  ...removeLawsAndGatesVoice,
  ...doingThingsTwiceVoice,
};

export const partId = (lessonId: string, index: number) => `${lessonId}-ch1-b${index + 1}`;

/** What a new library starts with. */
export function starterLibrary(mediaUrl: string) {
  return {
    books: LESSONS.map(({ id, title, summary }, i) => ({
      id,
      query: title,
      title,
      author: "",
      summary,
      characterBible: "",
      worldStyle: "",
      castImageUrl: "",
      thoughtLog: "",
      voice: "",
      status: "ready" as const,
      progress: "",
      error: "",
      // The library shows the newest first.
      createdAt: LESSONS.length - i,
    })),
    chapters: LESSONS.map(({ id, chapter }) => ({
      id: `${id}-ch1`,
      bookId: id,
      number: 1,
      title: chapter,
      summary: "",
      thoughtLog: "",
      status: "ready" as const,
      progress: "",
      error: "",
    })),
    beats: LESSONS.flatMap(({ id, parts }) =>
      parts.map((part, order) => {
        const voice = VOICES[partId(id, order)];
        return {
          id: partId(id, order),
          chapterId: `${id}-ch1`,
          bookId: id,
          order,
          title: part.title,
          text: part.text,
          imagePrompt: "",
          imageUrl: "",
          layersJson: JSON.stringify("scene" in part ? { scene: part.scene } : part.exhibit),
          audioUrl: voice ? `${mediaUrl}/${partId(id, order)}.mp3` : "",
          timingsJson: JSON.stringify(voice?.timings ?? []),
          durationMs: voice?.durationMs ?? parseScriptWords(part.text).durationMs,
          status: "ready" as const,
          done: false,
        };
      }),
    ),
  };
}
