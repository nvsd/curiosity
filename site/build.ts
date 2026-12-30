// Makes the website: the ten lessons as plain files, without a server.
//
//   bun run site [folder]    for zack.md/curiosity, in dist/site
//
// Set SITE_BASE for another address, such as SITE_BASE=/ for the top of a site.
import { cpSync, mkdirSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import config from "../doomed.config";
import { COURSE } from "../src/course";

const ROOT = join(import.meta.dir, "..");
const OUT = resolve(process.argv[2] ?? join(ROOT, "dist/site"));
const BASE = `/${(process.env.SITE_BASE ?? "/curiosity").replace(/^\/+|\/+$/g, "")}/`.replace("//", "/");
const TITLE = "Curiosity: Working with AI";
const ABOUT = "Ten short narrated lessons on working with AI.";
const HASH = 10;

const DOOMED = realpathSync(join(ROOT, "node_modules/doomed"));
const { designCss, withoutFonts } = await import(Bun.resolveSync("@doomed/web", DOOMED));
const { webShmStubPlugin } = await import(Bun.resolveSync("@doomed/cli/web", DOOMED));
const { stripChecksPlugin } = await import(Bun.resolveSync("@doomed/cli/strip-checks", DOOMED));

const hashOf = (...parts: (string | Uint8Array)[]) => {
  const hash = new Bun.CryptoHasher("sha256");
  for (const part of parts) hash.update(part);
  return hash.digest("hex").slice(0, HASH);
};
const bytes = async (path: string) => new Uint8Array(await Bun.file(path).arrayBuffer());

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// Sounds and pictures. Files never change under the same address, so browsers can keep them.
const MEDIA = join(ROOT, "lessons/media");
const isUsed = (name: string) => !name.endsWith(".mp3") || COURSE.some((id) => name.startsWith(`${id}-ch`));
const media = readdirSync(MEDIA).filter((name) => [".mp3", ".webp"].includes(extname(name)) && isUsed(name)).sort();
const mediaHash = hashOf(...(await Promise.all(media.map(async (name) => [name, await bytes(join(MEDIA, name))]))).flat());
for (const name of media) cpSync(join(MEDIA, name), join(OUT, "media", mediaHash, name));

// The fonts, as files of their own.
const fonts = structuredClone(config.design!.fonts!) as Record<string, Record<string, string>>;
for (const family of Object.values(fonts)) {
  for (const [weight, path] of Object.entries(family)) {
    const file = await bytes(join(ROOT, path));
    const name = `${basename(path, extname(path))}.${hashOf(file)}${extname(path)}`;
    await Bun.write(join(OUT, "assets", name), file);
    family[weight] = `${BASE}assets/${name}`;
  }
}
const css: string = designCss({ ...config.design, fonts });
const cssName = `styles.${hashOf(css)}.css`;
await Bun.write(join(OUT, "assets", cssName), css);

const entry = join(ROOT, "dist/site-entry.ts");
await Bun.write(
  entry,
  `import app from ${JSON.stringify(join(ROOT, config.entry))};
import { mountWebApp } from ${JSON.stringify(Bun.resolveSync("@doomed/web", DOOMED))};
import { siteLibrary } from ${JSON.stringify(join(import.meta.dir, "library.ts"))};
import { readySounds } from ${JSON.stringify(join(import.meta.dir, "sound.ts"))};

let shelf;
try { shelf = globalThis.localStorage; } catch {}
readySounds(document);
mountWebApp(app, {
  root: document.getElementById("app"),
  design: ${JSON.stringify(withoutFonts(config.design))},
  storage: siteLibrary(${JSON.stringify(`${BASE}media/${mediaHash}`)}, shelf),
  storageKey: "curiosity-site",
  syncUrl: false,
  webMcp: false,
});
`,
);
const built = await Bun.build({
  entrypoints: [entry],
  target: "browser",
  minify: true,
  tsconfig: join(ROOT, "tsconfig.json"),
  define: { __DOOMED_STRIP_CHECKS__: "true", __DOOMED_CHANNEL__: JSON.stringify("stable") },
  plugins: [webShmStubPlugin, stripChecksPlugin(ROOT)],
});
rmSync(entry, { force: true });
const js = await built.outputs[0]!.text();
const jsName = `app.${hashOf(js)}.js`;
await Bun.write(join(OUT, "assets", jsName), js);

const hex = (color: number) => `#${color.toString(16).padStart(6, "0")}`;
await Bun.write(
  join(OUT, "index.html"),
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
<meta name="description" content="${ABOUT}">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${ABOUT}">
<meta name="theme-color" content="${hex(config.design!.color!.background!.dark)}">
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="${BASE}assets/${cssName}">
</head>
<body>
<div id="app"></div>
<noscript>The lessons need JavaScript.</noscript>
<script type="module" src="${BASE}assets/${jsName}"></script>
</body>
</html>
`,
);
console.log(`Made ${media.length} sounds and pictures and the page, for ${BASE}, in ${OUT}`);
