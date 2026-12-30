import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { createSyncServer, sqliteSyncBackend, SYNC_CORS_HEADERS } from "doomed/server";
import { starterLibrary } from "./lessons";
import { runCourseResearchPipeline, runChapterPipeline } from "./server/pipeline";
import { hasElevenLabsKey } from "./server/voice";
import { instituteSync } from "./src/sync";

// Read 1Password local .env FIFO named pipe directly into process.env without logging values.
const envFile = join(import.meta.dir, ".env");
if (!process.env.GEMINI_API_KEY && existsSync(envFile)) {
  try {
    for (const rawLine of readFileSync(envFile, "utf8").split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !process.env[key]) process.env[key] = val;
    }
  } catch {
    // 1Password prompt declined or unavailable
  }
}

const PORT = Number(process.env.PORT || 4200);
const BASE_URL = `http://localhost:${PORT}`;
const DIST_DIR = join(import.meta.dir, "dist");
const MEDIA_DIR = join(DIST_DIR, "media");
/** Voices of the lessons that come with the app. */
const LESSON_MEDIA_DIR = join(import.meta.dir, "lessons", "media");
mkdirSync(MEDIA_DIR, { recursive: true });

/** What is being made now, and how to stop it. */
const active = new Map<string, AbortController>();
function work(id: string, run: (signal: AbortSignal) => Promise<void>): void {
  if (active.has(id)) return;
  const stop = new AbortController();
  active.set(id, stop);
  queueMicrotask(() => {
    void run(stop.signal).finally(() => {
      if (active.get(id) === stop) active.delete(id);
    });
  });
}
function stopWork(id: string): void {
  active.get(id)?.abort();
  active.delete(id);
}

const backend = sqliteSyncBackend(process.env.CURIOSITY_DB || join(DIST_DIR, "curiosity.db"));
// A library that is older than a lesson gets that lesson too. What people already have stays as it is.
backend.transaction(() => {
  for (const [name, rows] of Object.entries(starterLibrary(`${BASE_URL}/media`))) {
    for (const row of rows) if (!backend.getRecord(name, row.id)) backend.putRecord(name, row, backend.nextVersion());
  }
  // Nothing works on these anymore. Without this, they would look busy forever.
  for (const name of ["books", "chapters"]) {
    for (const row of backend.getAllRecords(name) as { id: string; status: string }[]) {
      if (row.status === "researching" || row.status === "generating") backend.putRecord(name, { ...row, status: "error", progress: "", error: "Curiosity was closed before this was done." }, backend.nextVersion());
    }
  }
});

const syncServer = createSyncServer(instituteSync, {
  backend,
  mutators: {
    requestBook: (tx, input, ctx) => {
      instituteSync.mutators.requestBook.run(tx, input, ctx);
      work(input.id, (signal) => runCourseResearchPipeline(syncServer, input.id, input.query, BASE_URL, signal));
    },
    requestChapter: (tx, input, ctx) => {
      instituteSync.mutators.requestChapter.run(tx, input, ctx);
      work(input.chapterId, (signal) => runChapterPipeline(syncServer, input.bookId, input.chapterId, BASE_URL, signal));
    },
    stopBook: (tx, input, ctx) => {
      const chapters = [...tx.chapters.by("byBook", input.id)].map(({ id }) => id);
      const isGoing = tx.books.get(input.id)?.status !== "ready";
      instituteSync.mutators.stopBook.run(tx, input, ctx);
      if (isGoing) for (const id of [input.id, ...chapters]) stopWork(id);
    },
  },
});

const MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".webp": "image/webp",
};

const server = Bun.serve({
  port: PORT,
  hostname: "localhost",
  fetch(req, srv) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: SYNC_CORS_HEADERS });
    if (url.pathname.startsWith("/media/")) {
      const fileName = basename(url.pathname);
      const filePath = [MEDIA_DIR, LESSON_MEDIA_DIR].map((dir) => join(dir, fileName)).find((path) => existsSync(path));
      if (filePath) {
        const ext = fileName.slice(fileName.lastIndexOf(".")).toLowerCase();
        return new Response(Bun.file(filePath), {
          headers: { "Content-Type": MIME[ext] ?? "application/octet-stream", ...SYNC_CORS_HEADERS },
        });
      }
      return new Response("Not found", { status: 404, headers: SYNC_CORS_HEADERS });
    }
    return syncServer.fetch(req, srv);
  },
  websocket: syncServer.websocket,
});

console.log(
  `Curiosity's server is at ${server.url} (GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? "loaded" : "missing"}, Voice: ${hasElevenLabsKey() ? "ElevenLabs" : "Google fallback — set ELEVENLABS_API_KEY for ElevenLabs"})`,
);
