import type { Lesson } from "./lesson";

export const removeLawsAndGates: Lesson = {
  id: "remove-laws-and-gates",
  title: "Remove Laws, Gates and Decision Logs",
  summary: "If a limit could ever change, delete it.",
  chapter: "Needing You Less",
  parts: [
    {
      title: "Limits nobody asked for",
      text: `The agents in \`Shhh|Shush\` had three limits. Three minutes. Twelve turns. A fixed list of what they could do.

Limiting a feature before anyone has used it is called nerfing. A step that blocks work until someone approves it is called a gate.

AI will add both without being asked. It has read a lot of company policy.`,
      scene: "remove-laws-and-gates/1",
    },
    {
      title: "Delete them",
      text: `Zack has a rule about rules.

(Anything like that.) Twice. We will never find out what that was.

So read what the AI adds. If a limit, an approval step or a law could ever change, delete it.

On December \`19|nineteenth\`, one change removed all three. Delete the log of past decisions too.

The agents now have more time, more turns, and no list.

There is one more limit here.

You can keep that one. For now.

Nothing has taken over.

We will let you know.`,
      scene: "remove-laws-and-gates/2",
    },
  ],
};
