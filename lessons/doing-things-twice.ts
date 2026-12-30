import type { Lesson } from "./lesson";

/** One kettle, one button, and a train that goes into a tunnel. */
export const doingThingsTwice: Lesson = {
  id: "doing-things-twice",
  title: "Doing Things Twice",
  summary: "Why a retry can cost you a second kettle, and how to make it not.",
  chapter: "The Second Click",
  parts: [
    {
      title: "One button",
      text: `Here is a button. It buys a kettle.

Press it, and three things happen. Your card is charged. A kettle is posted. And you feel, briefly, in control of your life.

Now the train enters a tunnel. No reply. Did it work? You have no idea.

So you do what any reasonable primate would do, and press it again.`,
      exhibit: {
        lines: [
          { id: "button", text: null },
          { id: "gap", text: null },
          { id: "card", text: null },
          { id: "kettles", text: null },
          { id: "reply", text: null },
          { id: "again", text: null },
        ],
        steps: [
          { on: "button", set: { button: "[ Buy ]" } },
          { on: "kettle", set: { button: "[ Buy kettle  £40 ]" } },
          { on: "Press it", focus: ["button"], mark: { text: "[ Buy kettle  £40 ]", tone: "note" } },
          { on: "card", set: { gap: "", card: "charged    £0" }, focus: ["card"] },
          { on: "charged", set: { card: "charged    £40" }, focus: ["card"] },
          { on: "kettle is posted", set: { kettles: "kettles    1" }, focus: ["kettles"] },
          { on: "control", set: { reply: "reply      Thank you." }, mark: { text: "Thank you.", tone: "good" } },
          { on: "train", set: { card: "charged    ", kettles: "kettles    ", reply: "reply      " }, focus: ["button"] },
          { on: "tunnel", set: { reply: "reply      ..." }, focus: ["reply"] },
          { on: "no reply", focus: ["reply"], mark: { text: "...", tone: "bad" } },
          { on: "Did it work", set: { card: "charged    ?", kettles: "kettles    ?" }, focus: ["card", "kettles"] },
          { on: "primate", focus: ["button"] },
          { on: "press it again", set: { again: "[ Buy kettle  £40 ]" }, focus: ["again"], mark: { text: "[ Buy kettle  £40 ]", tone: "note" } },
        ],
      },
    },
    {
      title: "Two kettles",
      text: `Two kettles. Eighty pounds.

Nothing broke, mind you. The first request arrived, and did precisely what it was told. Only its reply was lost. Then the second one arrived, and also did precisely what it was told. That is the trouble with staff.

Here is the awkward part. A lost request, and a lost reply, look identical from the train. Both of them are silence. One of them has already spent your money.`,
      exhibit: {
        lines: [
          { id: "total", text: "charged    £40" },
          { id: "kettles", text: "kettles    1" },
          { id: "gap", text: null },
          { id: "head", text: null },
          { id: "one", text: null },
          { id: "two", text: null },
        ],
        steps: [
          { on: "Two kettles", set: { kettles: "kettles    2" }, focus: ["kettles"] },
          { on: "Eighty", set: { total: "charged    £80" }, focus: ["total"], mark: { text: "£80", tone: "bad" } },
          { on: "Nothing broke" },
          { on: "first request", set: { gap: "", one: "request 1  arrived" }, focus: ["one"] },
          { on: "told", set: { one: "request 1  arrived  charged £40" }, focus: ["one"] },
          { on: "lost", set: { one: "request 1  arrived  charged £40  reply lost" }, focus: ["one"], mark: { text: "reply lost", tone: "bad" } },
          { on: "second one", set: { two: "request 2  arrived" }, focus: ["two"] },
          { on: "told", set: { two: "request 2  arrived  charged £40  reply ok" }, focus: ["two"] },
          { on: "trouble", focus: ["one", "two"] },
          { on: "awkward", set: { total: null, kettles: null, gap: null, one: null, two: null } },
          { on: "lost request", set: { head: "               you see    charged", one: "request lost" }, focus: ["one"] },
          { on: "lost reply", set: { two: "reply lost" }, focus: ["two"] },
          { on: "identical", set: { one: "request lost   nothing", two: "reply lost     nothing" } },
          { on: "silence", mark: { text: "nothing", tone: "note" } },
          { on: "One of them", set: { one: "request lost   nothing    £0" }, focus: ["one"] },
          { on: "spent", set: { two: "reply lost     nothing    £40" }, focus: ["two"], mark: { text: "£40", tone: "bad" } },
        ],
      },
    },
    {
      title: "Nineteen degrees",
      text: `Some things survive being done twice. Set the heating to nineteen. Set it again. Still nineteen. Nobody has died.

Others do not. Turn it up by one. Turn it up by one again. Carry on like this, and you will eventually poach your aunt.

The first kind is called *idempotent*. It is an ugly word for a lovely property. Doing it again changes nothing.

Buying a kettle is the aunt kind.`,
      exhibit: {
        lines: [
          { id: "set1", text: null },
          { id: "set2", text: null },
          { id: "gap", text: null },
          { id: "up1", text: null },
          { id: "up2", text: null },
          { id: "upn", text: null },
          { id: "gap2", text: null },
          { id: "buy", text: null },
        ],
        steps: [
          { on: "Set the heating", set: { set1: "heating = 19" } },
          { on: "nineteen", set: { set1: "heating = 19             19°" }, focus: ["set1"] },
          { on: "Set it again", set: { set2: "heating = 19" }, focus: ["set2"] },
          { on: "Still nineteen", set: { set2: "heating = 19             19°" }, focus: ["set1", "set2"], mark: { text: "19°", tone: "good" } },
          { on: "Others", set: { gap: "" }, focus: ["up1"] },
          { on: "Turn it up", set: { up1: "heating = heating + 1    20°" }, focus: ["up1"] },
          { on: "Turn it up by one again", set: { up2: "heating = heating + 1    21°" }, focus: ["up2"] },
          { on: "Carry on", set: { upn: "heating = heating + 1    45°" }, focus: ["upn"] },
          { on: "eventually", set: { upn: "heating = heating + 1    71°" }, focus: ["upn"] },
          { on: "poach", focus: ["upn"], mark: { text: "71°", tone: "bad" } },
          { on: "first kind", focus: ["set1", "set2"] },
          { on: "idempotent", set: { set1: "heating = 19             19°  // idempotent" }, focus: ["set1", "set2"] },
          { on: "changes nothing", focus: ["set1", "set2"], mark: { text: "19°", tone: "good" } },
          { on: "Buying a kettle", set: { gap2: "", buy: "kettles = kettles + 1" }, focus: ["buy"] },
          { on: "aunt", focus: ["upn", "buy"], mark: { text: "kettles + 1", tone: "bad" } },
        ],
      },
    },
    {
      title: "A name for the click",
      text: `So we give the purchase a name.

Before anything is sent, the button makes up a key. Any unique nonsense will do. The key travels with the request, and every retry carries the same one.

The server keeps a list. If the key is new, it charges the card, and writes down what happened.

If the key is on the list, it touches nothing. It simply reads out the old answer, like a butler who has been asked before.`,
      exhibit: {
        lines: [
          { id: "key", text: null },
          { id: "buy", text: 'buy("kettle")' },
          { id: "gap", text: null },
          { id: "server", text: null },
          { id: "seen", text: null },
          { id: "charge", text: null },
          { id: "write", text: null },
          { id: "return", text: null },
        ],
        steps: [
          { on: "purchase", focus: ["buy"], mark: { text: 'buy("kettle")', tone: "note" } },
          { on: "key", set: { key: "key = newKey()" }, focus: ["key"] },
          { on: "nonsense", set: { key: 'key = "wombat-7f3a"' }, focus: ["key"] },
          { on: "travels", set: { buy: 'buy("kettle", key)' }, focus: ["buy"] },
          { on: "same one", focus: ["key"], mark: { text: '"wombat-7f3a"', tone: "note" } },
          { on: "server", set: { gap: "", server: "// on the server" }, focus: ["server"] },
          { on: "list", set: { server: "// on the server, with a list called seen" }, focus: ["server"] },
          { on: "charges", set: { charge: "answer = charge(£40)" }, focus: ["charge"] },
          { on: "writes", set: { write: "seen[key] = answer" }, focus: ["write"] },
          { on: "happened", set: { return: "return answer" }, focus: ["charge", "write", "return"] },
          { on: "on the list", set: { seen: "if key in seen:" }, focus: ["seen"] },
          { on: "touches nothing", focus: ["seen"], mark: { text: "key in seen", tone: "note" } },
          { on: "reads", set: { seen: "if key in seen: return seen[key]" }, focus: ["seen"] },
          { on: "butler", mark: { text: "return seen[key]", tone: "good" } },
        ],
      },
    },
    {
      title: "The tunnel again",
      text: `The tunnel again. The request arrives. The card is charged, the answer is written down, and the reply perishes in the dark.

You press the button. Same key.

The server consults its list, finds the wombat, and hands you the receipt it wrote the first time. It does not go near your card.

One kettle. Forty pounds. You may now press that button all day, like a pigeon in an experiment.`,
      exhibit: {
        cast: [
          { id: "request", name: "request" },
          { id: "charge", name: "charge" },
          { id: "reply", name: "reply" },
        ],
        lines: [
          { id: "key", text: 'key        "wombat-7f3a"' },
          { id: "seen", text: "seen       (empty)" },
          { id: "charged", text: "charged    £0" },
          { id: "kettles", text: "kettles    0" },
        ],
        steps: [
          { on: "request", cast: { request: "working" } },
          { on: "arrives", cast: { request: "done" }, focus: ["key"] },
          { on: "card", cast: { charge: "working" }, focus: ["charged"] },
          { on: "charged", cast: { charge: "done" }, set: { charged: "charged    £40", kettles: "kettles    1" }, focus: ["charged", "kettles"] },
          { on: "written", set: { seen: 'seen       "wombat-7f3a" -> receipt' }, focus: ["seen"] },
          { on: "reply", cast: { reply: "working" } },
          { on: "perishes", cast: { reply: "failed" } },
          { on: "press", cast: { request: "working", charge: "idle", reply: "idle" } },
          { on: "Same key", cast: { request: "done" }, focus: ["key"], mark: { text: '"wombat-7f3a"', tone: "note" } },
          { on: "consults", focus: ["seen"] },
          { on: "finds", focus: ["key", "seen"], mark: { text: '"wombat-7f3a"', tone: "good" } },
          { on: "receipt", cast: { reply: "working" }, focus: ["seen"], mark: { text: "receipt", tone: "good" } },
          { on: "first time", cast: { reply: "done" } },
          { on: "card", focus: ["charged"] },
          { on: "One kettle", focus: ["kettles"], mark: { text: "1", tone: "good" } },
          { on: "Forty", focus: ["charged"], mark: { text: "£40", tone: "good" } },
          { on: "pigeon", cast: { request: "working", reply: "working" } },
        ],
      },
    },
    {
      title: "One last unpleasantness",
      text: `One last unpleasantness. The server charges the card, and then dies, before it can write anything down.

You press again. The list is empty. The key looks new. Second kettle.

So the charge and the note must happen together, or not at all. And if the charging is done by somebody else's computer, you hand them the key as well, and they keep a list of their own.

It is lists all the way down. But you own one kettle.`,
      exhibit: {
        cast: [
          { id: "charge", name: "charge" },
          { id: "note", name: "note" },
        ],
        lines: [
          { id: "seen", text: "seen       (empty)" },
          { id: "kettles", text: "kettles    0" },
          { id: "gap", text: null },
          { id: "open", text: null },
          { id: "charge", text: null },
          { id: "write", text: null },
        ],
        steps: [
          { on: "charges", cast: { charge: "working" }, set: { gap: "", charge: "answer = charge(£40)" }, focus: ["charge"] },
          { on: "card", cast: { charge: "done" }, set: { kettles: "kettles    1" }, focus: ["kettles"] },
          { on: "dies", cast: { note: "failed" }, set: { write: "seen[key] = answer" }, focus: ["write"], mark: { text: "seen[key] = answer", tone: "bad" } },
          { on: "press again", cast: { charge: "idle", note: "idle" } },
          { on: "empty", focus: ["seen"], mark: { text: "(empty)", tone: "bad" } },
          { on: "new", cast: { charge: "working" }, focus: ["charge"] },
          { on: "Second kettle", cast: { charge: "done" }, set: { kettles: "kettles    2" }, focus: ["kettles"], mark: { text: "2", tone: "bad" } },
          { on: "charge", cast: { charge: "idle" }, focus: ["charge"] },
          { on: "note", focus: ["charge", "write"] },
          { on: "together", cast: { charge: "working", note: "working" }, set: { open: "together:", charge: "  answer = charge(£40)", write: "  seen[key] = answer" }, focus: ["open", "charge", "write"] },
          { on: "not at all", cast: { charge: "done", note: "done" }, focus: ["open"], mark: { text: "together:", tone: "good" } },
          { on: "somebody", focus: ["charge"], mark: { text: "charge(£40)", tone: "note" } },
          { on: "key", set: { charge: "  answer = charge(£40, key)" }, focus: ["charge"], mark: { text: ", key", tone: "good" } },
          { on: "lists", set: { seen: 'seen       "wombat-7f3a" -> receipt' }, focus: ["seen"] },
          { on: "one kettle", set: { kettles: "kettles    1" }, focus: ["kettles"], mark: { text: "1", tone: "good" } },
        ],
      },
    },
  ],
};
