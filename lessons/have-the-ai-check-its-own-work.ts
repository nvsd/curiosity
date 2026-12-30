import type { Lesson } from "./lesson";

export const haveTheAiCheckItsOwnWork: Lesson = {
  id: "have-the-ai-check-its-own-work",
  title: "Have the AI Check Its Own Work",
  summary: "Ask for the list of what nobody checked.",
  chapter: "Making",
  parts: [
    {
      title: "It says it is done",
      text: `This lesson is complete.

Nobody has watched it yet. That is how it is usually done.

Claude had finished some new pages for \`zack.md|zack dot M D\`. It said they were live. It also mentioned one detail.

The pages were announced before anyone had looked at them.

Zack found the problem in four minutes, using a technique called looking. It had not come up before.`,
      scene: "have-the-ai-check-its-own-work/1",
    },
    {
      title: "Stop the film",
      text: `Here is an agent that checks its own page. It tries a light theme. It tries a narrow window. It tries Spanish. It tries search. It found an empty page, and fixed it.

Then it handed back three pictures, two films, and a list of what was still missing.

Films are useful. I'll show you. This is Zack's app, with made-up people in it.

Stop. Go up a little. It says done. It also says that.

You would not have seen it in the code. A passing test only tells you that the test passed. The list tells you what nobody checked.

So ask for the list. People in software rarely volunteer it.`,
      scene: "have-the-ai-check-its-own-work/2",
    },
  ],
};
