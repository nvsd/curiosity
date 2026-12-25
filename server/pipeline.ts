import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SyncServer } from "doomed/server";
import { parseMotionScene } from "../src/motion";
import { parseScriptWords } from "../src/subtitles";
import type { instituteSync } from "../src/sync";
import { alignScriptTimings } from "./align";
import {
  createGeminiClient,
  generateGoogleVoice,
  researchBookWithNeon,
  type ResearchedChapter,
  researchChapterWithNeon,
  transcribeWordTimings,
} from "./gemini";

const MEDIA_DIR = join(import.meta.dir, "..", "dist", "media");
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

/** Stage 1: Researches the real book chapters and canonical concept glossary via Gemini Neon. */
export async function runBookResearchPipeline(
  syncServer: SyncServer<typeof instituteSync>,
  bookId: string,
  query: string,
  baseUrl: string,
): Promise<void> {
  mkdirSync(MEDIA_DIR, { recursive: true });
  let title = query;
  let author = "";
  let summary = "";
  let conceptGlossary = "";
  let thoughtLog = "";

  const commitBook = (status: "researching" | "ready" | "error", progress = "", error = "") =>
    commit(syncServer, "updateBook", {
      id: bookId,
      title,
      author,
      summary,
      characterBible: conceptGlossary,
      worldStyle: "OP-OLED Motion System",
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
    const ai = createGeminiClient();
    const researched = await researchBookWithNeon(
      ai,
      query,
      (thoughts) => {
        thoughtLog = thoughts;
        commitBook("researching", "Researching…");
      },
      (plan) => {
        title = plan.title || title;
        author = plan.author || author;
        summary = plan.summary || summary;
        conceptGlossary = plan.conceptGlossary || conceptGlossary;
        outlineChapters(plan.chapters);
        commitBook("researching", "Writing the study plan…");
      },
    );

    title = researched.title || query;
    author = researched.author || "";
    summary = researched.summary || "";
    conceptGlossary = researched.conceptGlossary || "";
    outlineChapters(researched.chapters);
    commitBook("ready");

    const first = syncServer.backend.getRecord("chapters", chapterId(0)) as { status?: string } | undefined;
    if (first?.status === "outlined") void runChapterPipeline(syncServer, bookId, chapterId(0), baseUrl);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    commitBook("error", "", message);
  }
}

/** Stage 2: Deep-researches a chapter, emits relational MotionScenes immediately, then voices & word-aligns in parallel. */
export async function runChapterPipeline(
  syncServer: SyncServer<typeof instituteSync>,
  bookId: string,
  chapterId: string,
  baseUrl: string,
): Promise<void> {
  mkdirSync(MEDIA_DIR, { recursive: true });
  const book = syncServer.backend.getRecord("books", bookId) as Record<string, any> | undefined;
  const chapter = syncServer.backend.getRecord("chapters", chapterId) as Record<string, any> | undefined;
  if (!book || !chapter) return;

  let summary = String(chapter.summary || "");
  let thoughtLog = "";

  try {
    const ai = createGeminiClient();
    commit(syncServer, "upsertChapter", {
      id: chapterId,
      bookId,
      number: Number(chapter.number) || 1,
      title: String(chapter.title),
      summary,
      thoughtLog: "",
      status: "researching",
      progress: "Researching…",
      error: "",
    });

    const planned = await researchChapterWithNeon(
      ai,
      {
        title: String(book.title || book.query),
        author: String(book.author || ""),
        conceptGlossary: String(book.characterBible || ""),
      },
      { number: Number(chapter.number) || 1, title: String(chapter.title), summary },
      (thoughts) => {
        thoughtLog = thoughts;
        commit(syncServer, "upsertChapter", {
          id: chapterId,
          bookId,
          number: Number(chapter.number) || 1,
          title: String(chapter.title),
          summary,
          thoughtLog,
          status: "researching",
          progress: "Researching…",
          error: "",
        });
      },
    );

    if (planned.chapterSummary) summary = planned.chapterSummary;

    const beats = planned.beats.map((b, order) => {
      const sanitized = parseMotionScene(JSON.stringify(b.scene));
      const sceneJson = sanitized
        ? JSON.stringify(sanitized)
        : JSON.stringify({
            kind: "flow",
            kicker: b.title.toUpperCase(),
            steps: [
              { label: b.title, sub: summary.slice(0, 48), tone: "accent" },
              { label: "Key Takeaway", sub: "Synced to narration", tone: "info" },
            ],
          });
      return {
        id: `${chapterId}-b${order + 1}`,
        order,
        title: b.title,
        text: b.text,
        sceneJson,
        durationMs: parseScriptWords(b.text).durationMs,
      };
    });

    // Commit every beat's MotionScene right away so the 120fps OLED stage is immediately playable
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
        layersJson: b.sceneJson,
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
      progress: `Voicing 0 / ${beats.length}…`,
      error: "",
    });

    // Synthesize Google Voice + Transcribe word alignment in parallel across beats
    let completed = 0;
    const voiceName = String(book.voice || "Kore");

    await Promise.all(
      beats.map(async (b) => {
        const spokenText = parseScriptWords(b.text)
          .words.map((w) => w.spoken)
          .join(" ");

        let audioUrl = "";
        let timingsJson = "[]";
        let durationMs = b.durationMs;

        try {
          const tts = await generateGoogleVoice(ai, spokenText, voiceName);
          const fileName = `${b.id}.wav`;
          writeFileSync(join(MEDIA_DIR, fileName), tts.wavBytes);
          audioUrl = `${baseUrl}/media/${fileName}`;

          const asrWords = await transcribeWordTimings(ai, tts.wavBytes);
          const aligned = alignScriptTimings(b.text, asrWords, tts.durationMs);
          timingsJson = JSON.stringify(aligned.timings);
          durationMs = aligned.durationMs;
        } catch {
          // Keep estimated word timings if TTS fails
        }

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
          layersJson: b.sceneJson,
          audioUrl,
          timingsJson,
          durationMs,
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
          progress: completed === beats.length ? "" : `${completed} / ${beats.length} voiced…`,
          error: "",
        });
      }),
    );
  } catch (err) {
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
