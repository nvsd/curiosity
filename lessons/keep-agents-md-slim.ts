import type { Lesson } from "./lesson";

export const keepAgentsMdSlim: Lesson = {
  id: "keep-agents-md-slim",
  title: "Keep AGENTS.md Slim",
  summary: "Every chat loads all of it, so point to the details instead.",
  chapter: "Needing You Less",
  parts: [
    {
      title: "The long file",
      text: `This is \`AGENTS.md|agents dot M D\`, from \`Shhh|Shush\`. Coding agents read this file at the start of every chat.

This is the same file, four days later. Every chat now loads all of it.

This will take a while.

A chat about one button loads all of it. A chat about the color of the button loads all of it. A chat about whether to have the button loads all of it.

There. Keeping this file short is Zack's advice. This is Zack's file.`,
      scene: "keep-agents-md-slim/1",
    },
    {
      title: "The short file",
      text: `This one is from \`zack.md|zack dot M D\`. The writing rules are not in it. They are in another file, and this line says where.

The agent can open that file when there is something to write. When there isn't, it stays closed.

This is called progressive disclosure. You show a short pointer first, and the detail only when it is needed.

Companies also use it for layoffs.`,
      scene: "keep-agents-md-slim/2",
    },
  ],
};
