import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SyncServer } from "doomed/server";
import { parseExhibit, problemsOf } from "../src/exhibit";
import { parseScriptWords } from "../src/subtitles";
import { type instituteSync, titleOf } from "../src/sync";
import { alignScriptTimings } from "./align";
import {
  createGeminiClient,
  type PlannedChapter,
  researchCourseWithNeon,
  type ResearchedChapter,
  researchChapterWithNeon,
} from "./gemini";
import { keysReady } from "./keys";
import { synthesizeVoice } from "./voice";

const MEDIA_DIR = join(import.meta.dir, "..", "dist", "media");
const WAITING = "Waiting for your keys. Unlock 1Password and approve the request.";
let serverMutationSeq = 1;
/** New for each start. The database remembers how far each client counted, and drops what it counted before. */
const PIPELINE_CLIENT = `gemini-pipeline-${crypto.randomUUID()}`;

function commit(
  syncServer: SyncServer<typeof instituteSync>,
  name: "updateBook" | "upsertChapter" | "upsertBeat",
  input: Record<string, unknown>,
): void {
  const ts = Date.now();
  syncServer.push(
    {
      protocolVersion: 1,
      schemaHash: syncServer.schema.schemaHash,
      clientGroupId: "institute-server",
      clientId: PIPELINE_CLIENT,
      mutations: [{ id: ++serverMutationSeq, name, input, timestamp: ts }],
    },
    { actor: "server", now: ts },
  );
}

/** Stage 1: Plans the chapters for what someone typed or pasted. */
export async function runCourseResearchPipeline(
  syncServer: SyncServer<typeof instituteSync>,
  bookId: string,
  query: string,
  baseUrl: string,
  /** Someone stopped it. Then nothing may be written anymore, because it was taken away. */
  signal: AbortSignal,
): Promise<void> {
  mkdirSync(MEDIA_DIR, { recursive: true });
  let title = titleOf(query);
  let summary = "";
  let conceptGlossary = "";
  let thoughtLog = "";

  const commitCourse = (status: "researching" | "ready" | "error", progress = "", error = "") =>
    commit(syncServer, "updateBook", {
      id: bookId,
      title,
      author: "",
      summary,
      characterBible: conceptGlossary,
      worldStyle: "",
      castImageUrl: "",
      thoughtLog,
      status,
      progress,
      error,
    });

  const chapterId = (index: number) => `${bookId}-ch${index + 1}`;
  let outlined = 0;
  // Each chapter is written once. Someone may already have opened it, and that must not be undone.
  const outlineChapters = (chapters: readonly ResearchedChapter[]) => {
    for (; outlined < chapters.length; outlined++) {
      const ch = chapters[outlined]!;
      commit(syncServer, "upsertChapter", {
        id: chapterId(outlined),
        bookId,
        number: ch.number || outlined + 1,
        title: ch.title,
        summary: ch.summary || "",
        thoughtLog: "",
        status: "outlined",
        progress: "",
        error: "",
      });
    }
  };

  try {
    await keysReady(signal, () => commitCourse("researching", WAITING));
    commitCourse("researching", "Researching");
    const ai = createGeminiClient();
    const researched = await researchCourseWithNeon(
      ai,
      query,
      (thoughts) => {
        thoughtLog = thoughts;
        commitCourse("researching", "Researching");
      },
      (plan) => {
        title = plan.title || title;
        summary = plan.summary || summary;
        conceptGlossary = plan.conceptGlossary || conceptGlossary;
        outlineChapters(plan.chapters);
        commitCourse("researching", "Writing the plan");
      },
      signal,
    );
    signal.throwIfAborted();

    title = researched.title || title;
    summary = researched.summary || "";
    conceptGlossary = researched.conceptGlossary || "";
    outlineChapters(researched.chapters);
    commitCourse("ready");

    const first = syncServer.backend.getRecord("chapters", chapterId(0)) as { status?: string } | undefined;
    if (first?.status === "outlined") await runChapterPipeline(syncServer, bookId, chapterId(0), baseUrl, signal);
  } catch (err) {
    if (signal.aborted) return;
    const message = err instanceof Error ? err.message : String(err);
    commitCourse("error", "", message);
  }
}

/** What a planned chapter gets wrong, so that the model can fix it. */
function chapterProblems({ beats }: PlannedChapter): string[] {
  return beats.flatMap(({ title, text, exhibit }) => {
    const parsed = parseExhibit(JSON.stringify(exhibit));
    if (!parsed) return [`"${title}": the exhibit isn't complete.`];
    return problemsOf(parsed, parseScriptWords(text).words).map((problem) => `"${title}": ${problem}`);
  });
}

/** Stage 2: Deep-researches a chapter, writes its parts, then voices and word-aligns them in parallel. */
export async function runChapterPipeline(
  syncServer: SyncServer<typeof instituteSync>,
  bookId: string,
  chapterId: string,
  baseUrl: string,
  signal: AbortSignal,
): Promise<void> {
  mkdirSync(MEDIA_DIR, { recursive: true });
  const book = syncServer.backend.getRecord("books", bookId) as Record<string, any> | undefined;
  const chapter = syncServer.backend.getRecord("chapters", chapterId) as Record<string, any> | undefined;
  if (!book || !chapter) return;

  let summary = String(chapter.summary || "");
  let thoughtLog = "";

  try {
    const commitResearching = (progress: string) =>
      commit(syncServer, "upsertChapter", {
        id: chapterId,
        bookId,
        number: Number(chapter.number) || 1,
        title: String(chapter.title),
        summary,
        thoughtLog,
        status: "researching",
        progress,
        error: "",
      });
    await keysReady(signal, () => commitResearching(WAITING));
    commitResearching("Researching");
    const ai = createGeminiClient();

    const research = (problems: readonly string[]) =>
      researchChapterWithNeon(
        ai,
        {
          asked: String(book.query || book.title),
          title: String(book.title),
          conceptGlossary: String(book.characterBible || ""),
        },
        { number: Number(chapter.number) || 1, title: String(chapter.title), summary },
        (thoughts) => {
          thoughtLog = thoughts;
          commitResearching("Researching");
        },
        signal,
        problems,
      );
    let planned = await research([]);
    const problems = chapterProblems(planned);
    if (problems.length > 0) {
      const again = await research(problems);
      if (chapterProblems(again).length < problems.length) planned = again;
    }

    signal.throwIfAborted();

    if (planned.chapterSummary) summary = planned.chapterSummary;

    const beats = planned.beats.map((b, order) => ({
      id: `${chapterId}-b${order + 1}`,
      order,
      title: b.title,
      text: b.text,
      exhibitJson: JSON.stringify(b.exhibit),
      durationMs: parseScriptWords(b.text).durationMs,
    }));

    // Commit every part right away, so people can read it before it has a voice
    for (const b of beats) {
      commit(syncServer, "upsertBeat", {
        id: b.id,
        chapterId,
        bookId,
        order: b.order,
        title: b.title,
        text: b.text,
        imagePrompt: "",
        imageUrl: "",
        layersJson: b.exhibitJson,
        audioUrl: "",
        timingsJson: "[]",
        durationMs: b.durationMs,
        status: "voicing",
      });
    }

    commit(syncServer, "upsertChapter", {
      id: chapterId,
      bookId,
      number: Number(chapter.number) || 1,
      title: String(chapter.title),
      summary,
      thoughtLog,
      status: "generating",
      progress: `Adding the voice, 0 of ${beats.length}`,
      error: "",
    });

    // Voice every part and time its words, all at once
    let completed = 0;
    let failure: Error | undefined;
    const voiceName = String(book.voice || "Kore");

    await Promise.all(
      beats.map(async (b) => {
        const spokenText = parseScriptWords(b.text)
          .words.map((w) => w.spoken)
          .join(" ");

        const speak = () => synthesizeVoice(ai, spokenText, voiceName);
        // A busy voice service often works a moment later. A second failure fails the chapter, so nobody gets a silent one.
        const voice = await speak()
          .catch(() => Bun.sleep(3000).then(() => (signal.aborted || failure ? undefined : speak())))
          .catch((err: unknown) => {
            console.error(`No voice for "${b.title}":`, err);
            failure ??= err instanceof Error ? err : new Error(String(err));
            return undefined;
          });
        if (!voice || failure || signal.aborted) return;

        const fileName = `${b.id}${voice.ext}`;
        writeFileSync(join(MEDIA_DIR, fileName), voice.bytes);
        const aligned = alignScriptTimings(b.text, voice.words, voice.durationMs);
        completed++;
        commit(syncServer, "upsertBeat", {
          id: b.id,
          chapterId,
          bookId,
          order: b.order,
          title: b.title,
          text: b.text,
          imagePrompt: "",
          imageUrl: "",
          layersJson: b.exhibitJson,
          audioUrl: `${baseUrl}/media/${fileName}`,
          timingsJson: JSON.stringify(aligned.timings),
          durationMs: aligned.durationMs,
          status: "ready",
        });

        commit(syncServer, "upsertChapter", {
          id: chapterId,
          bookId,
          number: Number(chapter.number) || 1,
          title: String(chapter.title),
          summary,
          thoughtLog,
          status: completed === beats.length ? "ready" : "generating",
          progress: completed === beats.length ? "" : `Adding the voice, ${completed} of ${beats.length}`,
          error: "",
        });
      }),
    );
    if (failure) throw failure;
  } catch (err) {
    if (signal.aborted) return;
    const message = err instanceof Error ? err.message : String(err);
    commit(syncServer, "upsertChapter", {
      id: chapterId,
      bookId,
      number: Number(chapter.number) || 1,
      title: String(chapter.title),
      summary,
      thoughtLog,
      status: "error",
      progress: "",
      error: message,
    });
  }
}
