import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const envFile = join(import.meta.dir, "..", ".env");
const hasKeys = () => Boolean((process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) && (process.env.ELEVENLABS_API_KEY || process.env.XI_API_KEY));
/** It was read once and held something. Then there is nothing more to ask for. */
let isRead = false;
let reading: Promise<void> | undefined;

/** Puts what `.env` holds into process.env, without logging it. What is already set stays. */
async function read(): Promise<void> {
  try {
    for (const rawLine of (await readFile(envFile, "utf8")).split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
      if (key && !process.env[key]) process.env[key] = val;
      isRead = true;
    }
  } catch {
    // 1Password prompt declined or unavailable
  } finally {
    reading = undefined;
  }
}

/**
 * Gets the keys the first time something is made. 1Password can hold `.env`, and then reading it waits until someone
 * approves. Nothing else may wait for that. Calls `onWait` when it takes more than a moment.
 */
export async function keysReady(signal: AbortSignal, onWait: () => void): Promise<void> {
  if (isRead || hasKeys() || !existsSync(envFile)) return;
  reading ??= read();
  const stopped = new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));
  const timer = setTimeout(() => !signal.aborted && onWait(), 1500);
  await Promise.race([reading, stopped]);
  clearTimeout(timer);
  signal.throwIfAborted();
}
