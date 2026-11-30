import type { Spec } from "./schema";
import { GALLERY, type GalleryId } from "./eras";
import { slugify } from "./safe";

/**
 * Tailored offline demo content, one blueprint per gallery id. Pure data: no dates,
 * no randomness, no jokes in generated code. `lib/demo.ts` turns a blueprint into a Spec.
 */
export interface EntryBlueprint {
  shortName: string; // "Parse Cloud Code"
  intro: string;
  stories: Spec["stories"];
  design: Spec["design"];
  tasks: Spec["tasks"];
  steering: Spec["steering"];
  files: Spec["files"]; // package.json, README.md, src/core.ts, src/index.ts, tests/core.test.ts
  properties: Spec["properties"]; // the behavioural contract, TypeScript (fast-check) flavour
}

const mermaid = (body: string) => "```mermaid\n" + body + "\n```";

const TECH = "- TypeScript strict, Node 20\n- Vitest for tests\n- No runtime dependencies beyond Node built-ins";
const STRUCTURE = "- src/core.ts: pure logic, no I/O\n- src/index.ts: small demo entry point\n- tests/core.test.ts: unit tests";

/** The five starter files every blueprint ships. */
function starter(id: GalleryId, shortName: string, core: string, index: string, test: string): Spec["files"] {
  const projectName = `${shortName} Reborn`;
  const slug = slugify(projectName);
  const cause = GALLERY.find((e) => e.id === id)?.causeOfDeath ?? "";
  return [
    {
      path: "package.json",
      content: JSON.stringify(
        {
          name: slug,
          version: "0.1.0",
          type: "module",
          scripts: { start: "tsx src/index.ts", test: "vitest run" },
          devDependencies: { tsx: "^4.19.0", typescript: "^5.6.0", vitest: "^2.1.0" },
        },
        null,
        2,
      ),
    },
    {
      path: "README.md",
      content: `# ${projectName}\n\nResurrected by GhostWriter (demo mode).\n\n> ${cause}\n\n\`\`\`bash\nnpm install\nnpm start\nnpm test\n\`\`\`\n\nOpen this folder in Kiro: the spec lives in \`.kiro/specs/${slug}\`.\n`,
    },
    { path: "src/core.ts", content: core },
    { path: "src/index.ts", content: index },
    { path: "tests/core.test.ts", content: test },
  ];
}

type Prop = Spec["properties"][number];
const prop = (id: string, title: string, statement: string, requirements: string[], arbitraries: string, check: string): Prop => ({
  id, title, statement, requirements, arbitraries, check,
});

// ── Behavioural contracts (fast-check, TypeScript). Ids match lib/reborn for the four reference cores. ──

const PARSE_PROPS = [
  prop("before-save-requires-player-name", "beforeSave rejects a score without playerName",
    "For any score object, beforeSave accepts it if and only if playerName is a non-empty string.", ["1.1", "1.2"],
    "fc.record({ playerName: fc.option(fc.string(), { nil: undefined }), score: fc.integer() })",
    "(o) => core.beforeSave(o).ok === Boolean(o.playerName)"),
  prop("after-save-increments-once", "afterSave adds the score to the total exactly once",
    "For any player total and saved score, afterSave returns the total plus the score.", ["2.1"],
    "fc.record({ totalScore: fc.integer({ min: -1000, max: 1000 }) }), fc.record({ score: fc.integer({ min: -1000, max: 1000 }) })",
    "(p, s) => core.afterSave(p, s).totalScore === p.totalScore + s.score"),
  prop("purge-keeps-recent-scores", "The purge job never deletes scores newer than its cutoff",
    "For any list of scores and any cutoff, purge keeps exactly the scores created at or after the cutoff.", ["3.1", "3.2"],
    "fc.array(fc.record({ createdAt: fc.integer({ min: 0, max: 1000 }) })), fc.integer({ min: 0, max: 1000 })",
    "(xs, cutoff) => { const out = core.purge(xs, cutoff); return out.every((s) => s.createdAt >= cutoff) && out.length === xs.filter((s) => s.createdAt >= cutoff).length; }"),
];

const PIPES_PROPS = [
  prop("filter-sort-stable-and-subset", "Filter then sort is order-stable and never adds items",
    "For any feed, filtering then sorting returns only items of the feed, newest first, with equal dates in their original order.", ["1.2", "2.2"],
    'fc.array(fc.record({ title: fc.constantFrom("cat a", "dog", "cat b", "hacker cat"), pubDate: fc.integer({ min: 0, max: 5 }) }))',
    '(items) => { const t = items.map((it, i) => ({ ...it, i })); const out = core.sortByDateDesc(core.filterItems(t, "cat")); return out.length <= t.length && out.every((o) => t.includes(o)) && out.every((o, k) => k === 0 || out[k - 1].pubDate > o.pubDate || (out[k - 1].pubDate === o.pubDate && out[k - 1].i < o.i)); }'),
  prop("truncate-bounds-length", "Truncate returns at most count items",
    "For any list and any count, truncate returns min(length, max(0, count)) items.", ["3.1", "3.2"],
    "fc.array(fc.integer()), fc.integer({ min: -5, max: 50 })",
    "(xs, n) => core.truncate(xs, n).length === Math.min(xs.length, Math.max(0, n))"),
  prop("filter-is-idempotent", "Filtering twice equals filtering once",
    "For any feed and any filter text, applying the filter twice gives the same items as applying it once.", ["1.1"],
    "fc.array(fc.record({ title: fc.string(), pubDate: fc.integer() })), fc.string()",
    "(items, text) => JSON.stringify(core.filterItems(core.filterItems(items, text), text)) === JSON.stringify(core.filterItems(items, text))"),
];

const PEBBLE_PROPS = [
  prop("time-fits-buffer", "Formatted time fits the six-byte buffer",
    "For every valid time and either clock style, the formatted text fits the display buffer with its terminator.", ["3.1"],
    "fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 }), fc.boolean()",
    "(h, m, is24) => core.fitsBuffer(core.formatTime(h, m, is24))"),
  prop("24h-round-trips", "24-hour format parses back to the same time",
    "For every valid time, parsing the 24-hour text returns the original hours and minutes.", ["1.1", "1.2"],
    "fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 })",
    "(h, m) => { const t = core.parseTime(core.formatTime(h, m, true)); return t !== null && t.hours === h && t.minutes === m; }"),
  prop("12h-hour-in-range", "The 12-hour hour is between 01 and 12",
    "For every valid time, the 12-hour text shows an hour from 1 to 12.", ["2.1", "2.2"],
    "fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 })",
    "(h, m) => { const hh = Number(core.formatTime(h, m, false).slice(0, 2)); return hh >= 1 && hh <= 12; }"),
];

const SNAKE_MOVES = 'fc.array(fc.constantFrom("up", "down", "left", "right"), { maxLength: 60 })';
const SNAKE_PROPS = [
  prop("grows-by-one-per-food", "The snake grows by exactly one cell per food",
    "For any sequence of moves, each live tick changes the snake length by exactly the score gained.", ["2.1"], SNAKE_MOVES,
    "(ms) => { const s = core.simulate(core.initial(5, 3), ms); return s.every((g, i) => i === 0 || !g.alive || g.snake.length === s[i - 1].snake.length + (g.score - s[i - 1].score)); }"),
  prop("no-cell-twice", "The snake never occupies a cell twice",
    "For any sequence of moves, no state has two snake segments in the same cell.", ["3.2"], SNAKE_MOVES,
    "(ms) => core.simulate(core.initial(5, 3), ms).every((g) => g.snake.every((p, i) => g.snake.findIndex((q) => q.x === p.x && q.y === p.y) === i))"),
  prop("head-stays-in-grid-or-dies", "The snake stays in the grid or the game ends",
    "For any sequence of moves, every live state keeps all segments inside the grid.", ["3.1"], SNAKE_MOVES,
    "(ms) => core.simulate(core.initial(5, 3), ms).every((g) => !g.alive || g.snake.every((p) => p.x >= 0 && p.y >= 0 && p.x < g.width && p.y < g.height))"),
];

const GEO_PROPS = [
  prop("guestbook-newest-first", "The guestbook lists entries newest first",
    "For any signing times, the listing contains every entry once and never has an older entry before a newer one.", ["3.1", "3.2"],
    "fc.array(fc.integer({ min: 0, max: 1000 }))",
    '(times) => { let e: core.Entry[] = []; times.forEach((t, i) => { const r = core.sign(e, "n" + i, "m", t); if (Array.isArray(r)) e = r; }); const out = core.newestFirst(e); return out.length === times.length && out.every((x, i) => i === 0 || out[i - 1].at >= x.at); }'),
  prop("guestbook-rejects-empty-fields", "An empty name or message is rejected",
    "For any text, signing with a blank name or a blank message returns an error.", ["2.1", "2.2"],
    'fc.constantFrom("", " ", "\\t"), fc.string()',
    '(blank, other) => "error" in core.sign([], blank, other, 0) && "error" in core.sign([], other, blank, 0)'),
];

const WORD = "fc.stringMatching(/^[A-Za-z0-9]{1,12}$/)";
const WINAMP_PROPS = [
  prop("shuffle-is-permutation", "Shuffle returns a permutation of the playlist",
    "For any playlist and any seed, shuffle returns the same items in some order.", ["3.1", "3.2"],
    "fc.array(fc.integer()), fc.nat()",
    "(xs, seed) => JSON.stringify([...core.shuffle(xs, seed)].sort((a, b) => a - b)) === JSON.stringify([...xs].sort((a, b) => a - b))"),
  prop("m3u-round-trips", "Formatting then parsing an .m3u gives back the tracks",
    "For any list of tracks, parsing the formatted playlist returns the same titles, lengths and paths.", ["2.2"],
    `fc.array(fc.record({ path: ${WORD}, title: ${WORD}, seconds: fc.integer({ min: 0, max: 9999 }) }))`,
    "(t) => { const back = core.parseM3u(core.formatM3u(t)); return back.length === t.length && back.every((x, i) => x.title === t[i].title && x.seconds === t[i].seconds && x.path === t[i].path); }"),
];

const FLASH_PROPS = [
  prop("score-never-decreases", "The score never decreases",
    "For any sequence of point values, the score after each hit is at least the score before it.", ["2.2"],
    "fc.array(fc.integer({ min: -20, max: 20 }))",
    "(ev) => { let s = core.start(); return ev.every((e) => { const n = core.hit(s, e); const ok = n.score >= s.score; s = n; return ok; }); }"),
  prop("lives-never-negative", "Lives never go below zero",
    "For any number of misses, lives equal the starting lives minus the misses, but never less than zero.", ["3.2", "3.3"],
    "fc.integer({ min: 0, max: 20 })",
    "(n) => { let s = core.start(); for (let i = 0; i < n; i++) s = core.miss(s); return s.lives === Math.max(0, core.START_LIVES - n); }"),
];

const BUDDY_ADDS = 'fc.array(fc.record({ g: fc.constantFrom("A", "B", "C"), uin: fc.integer({ min: 1, max: 5 }) }))';
const BUDDY_BUILD = 'let gs: core.Group[] = []; for (const a of adds) gs = core.addBuddy(gs, a.g, { uin: a.uin, nick: "n", status: "online" });';
const ICQ_PROPS = [
  prop("buddy-in-exactly-one-group", "A buddy appears in exactly one group",
    "For any sequence of adds, no UIN is listed twice across all groups.", ["1.2", "2.1"], BUDDY_ADDS,
    `(adds) => { ${BUDDY_BUILD} const uins = gs.flatMap((g) => g.buddies.map((b) => b.uin)); return new Set(uins).size === uins.length; }`),
  prop("status-change-keeps-count", "A status change keeps the buddy count",
    "For any buddy list and any UIN, changing a status leaves the number of buddies unchanged.", ["3.2"],
    `${BUDDY_ADDS}, fc.integer({ min: 1, max: 5 })`,
    `(adds, uin) => { ${BUDDY_BUILD} return core.countBuddies(core.setStatus(gs, uin, "away")) === core.countBuddies(gs); }`),
];

// ── Parse.com Cloud Code ──────────────────────────────────────────────────────

const PARSE_CORE = String.raw`export interface ScoreInput {
  playerName?: string;
  score: number;
}

/** Port of Parse.Cloud.beforeSave("GameScore"): a score needs a non-empty playerName. */
export function beforeSave(o: ScoreInput): { ok: true } | { ok: false; error: string } {
  if (!o.playerName) return { ok: false, error: "playerName is required" };
  return { ok: true };
}

/** Port of Parse.Cloud.afterSave("GameScore"): add the saved score to the player total once. */
export function afterSave(player: { totalScore: number }, saved: ScoreInput): { totalScore: number } {
  return { totalScore: player.totalScore + saved.score };
}

/** Port of the nightly purgeOldScores job: drop scores created before the cutoff. */
export function purge<T extends { createdAt: number }>(scores: T[], cutoff: number): T[] {
  return scores.filter((s) => s.createdAt >= cutoff);
}
`;

const PARSE_INDEX = String.raw`import { afterSave, beforeSave, purge } from "./core";

const incoming = [{ playerName: "ada", score: 40 }, { score: 10 }];
let player = { totalScore: 100 };
for (const s of incoming) {
  const verdict = beforeSave(s);
  if (!verdict.ok) { console.log("rejected:", verdict.error); continue; }
  player = afterSave(player, s);
}
console.log("total:", player.totalScore);
console.log("kept:", purge([{ createdAt: 1 }, { createdAt: 5 }], 3).length);
`;

const PARSE_TEST = String.raw`import { describe, expect, it } from "vitest";
import { afterSave, beforeSave, purge } from "../src/core";

describe("parse cloud code", () => {
  it("beforeSave rejects a score without playerName", () => {
    expect(beforeSave({ score: 5 })).toEqual({ ok: false, error: "playerName is required" });
    expect(beforeSave({ playerName: "", score: 5 }).ok).toBe(false);
  });
  it("beforeSave accepts a score with playerName", () => {
    expect(beforeSave({ playerName: "ada", score: 5 })).toEqual({ ok: true });
  });
  it("afterSave adds the score to the total exactly once", () => {
    expect(afterSave({ totalScore: 100 }, { playerName: "ada", score: 40 }).totalScore).toBe(140);
  });
  it("purge keeps scores at or after the cutoff", () => {
    const kept = purge([{ createdAt: 1 }, { createdAt: 3 }, { createdAt: 9 }], 3);
    expect(kept.map((s) => s.createdAt)).toEqual([3, 9]);
  });
});
`;

const parse: EntryBlueprint = {
  properties: PARSE_PROPS,
  shortName: "Parse Cloud Code",
  intro:
    "This spec resurrects Parse.com Cloud Code: the beforeSave and afterSave hooks and the nightly job that backed Parse apps until the 2017 shutdown. Each hook becomes a pure, tested TypeScript function that runs on any Node host.",
  stories: [
    {
      title: "Validate scores before saving",
      story: "As a game developer, I want every GameScore checked before it is stored, so that anonymous scores never reach the leaderboard.",
      criteria: [
        "WHEN a GameScore is saved without a playerName THEN the system SHALL reject it with the error \"playerName is required\"",
        "WHEN a GameScore is saved with a non-empty playerName THEN the system SHALL accept it",
      ],
    },
    {
      title: "Keep player totals up to date",
      story: "As a player, I want my total score to grow when I save a score, so that the leaderboard reflects my play.",
      criteria: [
        "WHEN a GameScore is saved THEN the system SHALL add its score to the player's totalScore exactly once",
        "WHEN the same player saves another score THEN the system SHALL add it on top of the existing total",
      ],
    },
    {
      title: "Purge old scores nightly",
      story: "As an operator, I want old scores removed on a schedule, so that storage stays small.",
      criteria: [
        "WHEN the nightly purge job runs THEN the system SHALL delete every score created before the cutoff",
        "IF a score is newer than the cutoff THEN the system SHALL keep it",
        "WHEN the purge job finishes THEN the system SHALL return the scores that remain",
      ],
    },
    {
      title: "Run without the Parse SDK",
      story: "As a maintainer, I want the handlers free of Parse dependencies, so that the app survives the platform shutdown.",
      criteria: [
        "The system SHALL run on plain Node.js with no Parse SDK and no Parse server",
        "WHEN a Cloud Code handler is ported THEN the system SHALL expose it as a pure function",
      ],
    },
  ],
  design: {
    overview:
      "Parse Cloud Code Reborn is a small TypeScript library with one pure function per Parse hook. A thin entry point shows how a host calls them in the order Parse did: validate, save, update totals, purge.",
    architecture: mermaid("flowchart LR\n  Host[Host app] --> Before[beforeSave]\n  Before --> Save[(Score store)]\n  Save --> After[afterSave]\n  After --> Player[(Player totals)]\n  Cron[Nightly job] --> Purge[purge]\n  Purge --> Save"),
    components: [
      { name: "beforeSave", responsibility: "Rejects a GameScore without a playerName, as Parse.Cloud.beforeSave did." },
      { name: "afterSave", responsibility: "Adds the saved score to the player's totalScore once." },
      { name: "purge", responsibility: "Removes scores older than a cutoff, as the purgeOldScores job did." },
      { name: "index.ts", responsibility: "Demo entry point that runs the three handlers in order." },
    ],
    dataModel: "`ScoreInput { playerName?: string; score: number }`, `Player { totalScore: number }`, `StoredScore { createdAt: number }`",
    errorHandling: "Validation failures are returned as values: `{ ok: false, error }`. The handlers never throw on malformed scores.",
    testing: "Vitest unit tests for each handler: rejection without playerName, a single increment per save, and purge keeping scores at or after the cutoff.",
  },
  tasks: [
    { title: "Set up the project and the score types", details: ["Create package.json and tsconfig", "Define ScoreInput and Player"], requirements: ["4.1"] },
    { title: "Port the beforeSave validator", details: ["Reject a missing or empty playerName", "Return a typed result"], requirements: ["1.1", "1.2"] },
    { title: "Port the afterSave total update", details: ["Add the score once per save", "Return a new player object"], requirements: ["2.1", "2.2"] },
    { title: "Port the nightly purge job", details: ["Keep scores at or after the cutoff", "Return the remaining scores"], requirements: ["3.1", "3.2", "3.3"] },
    { title: "Add a demo entry point", details: ["Run the three handlers in order"], requirements: ["4.1", "4.2"] },
    { title: "Write unit tests", details: ["One test per acceptance criterion group"], requirements: ["1.1", "2.1", "3.2"] },
  ],
  steering: {
    product: "- Parse Cloud Code Reborn: the beforeSave, afterSave and purge logic of a Parse app, off the dead platform\n- Users: teams that still carry Parse-era business rules\n- Keep the hooks pure and portable",
    tech: TECH,
    structure: STRUCTURE,
  },
  files: starter("parse-cloud-code", "Parse Cloud Code", PARSE_CORE, PARSE_INDEX, PARSE_TEST),
};

// ── Yahoo Pipes ───────────────────────────────────────────────────────────────

const PIPES_CORE = String.raw`export interface FeedItem {
  title: string;
  pubDate: number;
}

/** "filter" module in permit mode: keep items whose title contains the text. */
export function filterItems<T extends FeedItem>(items: T[], text: string): T[] {
  const needle = text.toLowerCase();
  return items.filter((it) => it.title.toLowerCase().includes(needle));
}

/** "sort" module, pubDate descending. Array.prototype.sort is stable, so ties keep input order. */
export function sortByDateDesc<T extends FeedItem>(items: T[]): T[] {
  return [...items].sort((a, b) => b.pubDate - a.pubDate);
}

/** "truncate" module: at most count items. */
export function truncate<T>(items: T[], count: number): T[] {
  return items.slice(0, Math.max(0, Math.floor(count)));
}

/** The whole pipe: fetch (the caller supplies items) -> filter -> sort -> truncate. */
export function run<T extends FeedItem>(items: T[], text: string, count: number): T[] {
  return truncate(sortByDateDesc(filterItems(items, text)), count);
}
`;

const PIPES_INDEX = String.raw`import { run } from "./core";

const feed = [
  { title: "Cat names", pubDate: 3 },
  { title: "Rust news", pubDate: 9 },
  { title: "More cats", pubDate: 7 },
];
for (const it of run(feed, "cat", 10)) console.log(it.pubDate, it.title);
`;

const PIPES_TEST = String.raw`import { describe, expect, it } from "vitest";
import { filterItems, run, sortByDateDesc, truncate } from "../src/core";

const feed = [
  { title: "Cat names", pubDate: 3 },
  { title: "Rust news", pubDate: 9 },
  { title: "More cats", pubDate: 7 },
  { title: "Cat again", pubDate: 7 },
];

describe("yahoo pipes", () => {
  it("filter keeps only matching titles and never adds items", () => {
    const out = filterItems(feed, "CAT");
    expect(out).toHaveLength(3);
    expect(out.every((it) => feed.includes(it))).toBe(true);
  });
  it("sort is newest first and stable for ties", () => {
    expect(sortByDateDesc(feed).map((it) => it.title)).toEqual(["Rust news", "More cats", "Cat again", "Cat names"]);
  });
  it("truncate returns at most count items", () => {
    expect(truncate(feed, 2)).toHaveLength(2);
    expect(truncate(feed, 0)).toEqual([]);
  });
  it("run chains filter, sort and truncate", () => {
    expect(run(feed, "cat", 2).map((it) => it.title)).toEqual(["More cats", "Cat again"]);
  });
});
`;

const pipes: EntryBlueprint = {
  properties: PIPES_PROPS,
  shortName: "Yahoo Pipes",
  intro:
    "This spec resurrects Yahoo Pipes: the fetch, filter, sort and truncate modules that mashups chained together before the 2015 shutdown. Each module becomes a typed pure function and the pipe becomes their composition.",
  stories: [
    {
      title: "Filter feed items",
      story: "As a reader, I want only the items I care about, so that a noisy feed becomes useful.",
      criteria: [
        "WHEN a filter text is given THEN the system SHALL keep only items whose title contains it, ignoring case",
        "The system SHALL NOT add items that were not in the input feed",
      ],
    },
    {
      title: "Sort items by date",
      story: "As a reader, I want the newest items first, so that I see fresh news at the top.",
      criteria: [
        "WHEN items are sorted THEN the system SHALL order them by publication date, newest first",
        "WHEN two items share a date THEN the system SHALL keep their original relative order",
      ],
    },
    {
      title: "Limit the output",
      story: "As a reader, I want a bounded list, so that the pipe never floods my reader.",
      criteria: [
        "WHEN a count is given THEN the system SHALL return at most that many items",
        "IF the count is zero or negative THEN the system SHALL return an empty list",
      ],
    },
    {
      title: "Chain modules into a pipe",
      story: "As a maker, I want to run the whole pipe in one call, so that I can reproduce an old mashup.",
      criteria: [
        "WHEN the pipe runs THEN the system SHALL apply filter, then sort, then truncate",
        "WHEN the input feed is empty THEN the system SHALL return an empty list",
      ],
    },
  ],
  design: {
    overview:
      "Yahoo Pipes Reborn is a library of pure feed-transform functions that mirror the original modules, plus one function that chains them like a pipe definition did.",
    architecture: mermaid("flowchart LR\n  Fetch[Feed items] --> Filter[filterItems]\n  Filter --> Sort[sortByDateDesc]\n  Sort --> Trunc[truncate]\n  Trunc --> Out[Output]"),
    components: [
      { name: "filterItems", responsibility: "Permit-mode filter on the title field." },
      { name: "sortByDateDesc", responsibility: "Stable newest-first sort on pubDate." },
      { name: "truncate", responsibility: "Caps the list length." },
      { name: "run", responsibility: "Composes the modules in pipe order." },
    ],
    dataModel: "`FeedItem { title: string; pubDate: number }`",
    errorHandling: "The functions are total: an empty feed or a non-positive count yields an empty list, and nothing throws.",
    testing: "Vitest unit tests: filter never adds items, sort is newest first and stable, truncate bounds the length, run composes the three.",
  },
  tasks: [
    { title: "Set up the project and the FeedItem type", details: ["Create package.json and tsconfig", "Define FeedItem"], requirements: ["4.1"] },
    { title: "Implement the filter module", details: ["Case-insensitive title match", "Never add items"], requirements: ["1.1", "1.2"] },
    { title: "Implement the stable sort module", details: ["Newest first", "Keep order for equal dates"], requirements: ["2.1", "2.2"] },
    { title: "Implement the truncate module", details: ["Bound the length", "Empty list for non-positive counts"], requirements: ["3.1", "3.2"] },
    { title: "Compose the pipe", details: ["filter, then sort, then truncate"], requirements: ["4.1", "4.2"] },
    { title: "Write unit tests", details: ["Cover each module and the composition"], requirements: ["1.2", "2.2", "3.1"] },
  ],
  steering: {
    product: "- Yahoo Pipes Reborn: the filter, sort and truncate modules of a classic pipe as typed functions\n- Users: makers rebuilding feed mashups that died with Pipes\n- Keep each module small and composable",
    tech: TECH,
    structure: STRUCTURE,
  },
  files: starter("yahoo-pipes", "Yahoo Pipes", PIPES_CORE, PIPES_INDEX, PIPES_TEST),
};

// ── Pebble watchface ──────────────────────────────────────────────────────────

const PEBBLE_CORE = String.raw`/** The C watchface used static char buffer[] = "00:00": five characters plus the terminator. */
export const BUFFER_SIZE = 6;

function two(n: number): string {
  return (n < 10 ? "0" : "") + String(n);
}

/** Port of the strftime call: "%H:%M" in 24-hour style, "%I:%M" otherwise. */
export function formatTime(hours: number, minutes: number, use24h: boolean): string {
  if (!Number.isInteger(hours) || hours < 0 || hours > 23) throw new RangeError("hours must be 0-23");
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 59) throw new RangeError("minutes must be 0-59");
  const h = use24h ? hours : hours % 12 === 0 ? 12 : hours % 12;
  return two(h) + ":" + two(minutes);
}

/** Does the text fit the display buffer, terminator included? */
export function fitsBuffer(text: string): boolean {
  return text.length + 1 <= BUFFER_SIZE;
}

/** Parse "HH:MM" (24-hour) back into numbers, or null when the text is not a valid time. */
export function parseTime(text: string): { hours: number; minutes: number } | null {
  const m = /^(\d{2}):(\d{2})$/.exec(text);
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  return hours <= 23 && minutes <= 59 ? { hours, minutes } : null;
}
`;

const PEBBLE_INDEX = String.raw`import { formatTime } from "./core";

console.log("24h:", formatTime(15, 7, true));
console.log("12h:", formatTime(15, 7, false));
`;

const PEBBLE_TEST = String.raw`import { describe, expect, it } from "vitest";
import { fitsBuffer, formatTime, parseTime } from "../src/core";

describe("pebble watchface", () => {
  it("formats 24-hour time with leading zeros", () => {
    expect(formatTime(0, 5, true)).toBe("00:05");
    expect(formatTime(23, 59, true)).toBe("23:59");
  });
  it("formats 12-hour time with the hour in 01-12", () => {
    expect(formatTime(0, 0, false)).toBe("12:00");
    expect(formatTime(15, 7, false)).toBe("03:07");
    expect(formatTime(12, 30, false)).toBe("12:30");
  });
  it("always fits the 6-byte buffer", () => {
    for (let h = 0; h < 24; h++) expect(fitsBuffer(formatTime(h, 59, h % 2 === 0))).toBe(true);
  });
  it("24-hour format round-trips", () => {
    expect(parseTime(formatTime(9, 41, true))).toEqual({ hours: 9, minutes: 41 });
  });
  it("rejects invalid times", () => {
    expect(() => formatTime(24, 0, true)).toThrow(RangeError);
    expect(parseTime("99:99")).toBeNull();
  });
});
`;

const pebble: EntryBlueprint = {
  properties: PEBBLE_PROPS,
  shortName: "Pebble Watchface",
  intro:
    "This spec resurrects a Pebble SDK watchface: the tick handler that formatted the time for a 144 by 168 e-paper display until Pebble ended in 2016. The formatting becomes a pure, tested function that respects the 12 and 24-hour setting and the fixed-size display buffer.",
  stories: [
    {
      title: "Show the time in 24-hour style",
      story: "As a wearer, I want HH:MM in 24-hour style, so that I can read the time at a glance.",
      criteria: [
        "WHEN the watch uses 24-hour style THEN the system SHALL format the time as HH:MM with leading zeros",
        "WHEN the formatted 24-hour text is parsed THEN the system SHALL return the original hours and minutes",
      ],
    },
    {
      title: "Show the time in 12-hour style",
      story: "As a wearer, I want a 12-hour clock when my watch is set that way, so that the face matches my preference.",
      criteria: [
        "WHEN the watch uses 12-hour style THEN the system SHALL show an hour between 01 and 12",
        "WHEN the hour is 0 or 12 THEN the system SHALL show 12",
      ],
    },
    {
      title: "Fit the display buffer",
      story: "As a firmware developer, I want the text to fit the fixed buffer, so that the watchface never overflows memory.",
      criteria: [
        "The system SHALL produce text of at most five characters, so it fits a six-byte buffer with its terminator",
        "IF the hours or minutes are out of range THEN the system SHALL reject them with an error",
      ],
    },
  ],
  design: {
    overview:
      "Pebble Watchface Reborn extracts the time formatting from the C tick handler into a pure TypeScript module. Drawing and the event loop stay out: only the logic that can be tested without a watch moves over.",
    architecture: mermaid("flowchart LR\n  Tick[Minute tick] --> Format[formatTime]\n  Format --> Fit[fitsBuffer]\n  Fit --> Layer[Text layer]\n  Format --> Parse[parseTime]"),
    components: [
      { name: "formatTime", responsibility: "Formats hours and minutes in 12 or 24-hour style." },
      { name: "fitsBuffer", responsibility: "Checks the text against the 6-byte display buffer." },
      { name: "parseTime", responsibility: "Reads HH:MM back into numbers." },
    ],
    dataModel: "`formatTime(hours: 0-23, minutes: 0-59, use24h: boolean): string` and `BUFFER_SIZE = 6`",
    errorHandling: "Out-of-range hours or minutes throw a RangeError. parseTime returns null for text that is not a valid HH:MM.",
    testing: "Vitest unit tests: leading zeros, 12-hour range, buffer size for every hour, and the 24-hour round trip.",
  },
  tasks: [
    { title: "Set up the project and the buffer constant", details: ["Create package.json and tsconfig", "Export BUFFER_SIZE"], requirements: ["3.1"] },
    { title: "Implement 24-hour formatting", details: ["Leading zeros", "Range checks"], requirements: ["1.1", "3.2"] },
    { title: "Implement 12-hour formatting", details: ["Hour in 01-12", "0 and 12 both show 12"], requirements: ["2.1", "2.2"] },
    { title: "Implement the buffer check", details: ["Text plus terminator fits six bytes"], requirements: ["3.1"] },
    { title: "Implement parseTime", details: ["Parse HH:MM", "Return null on invalid text"], requirements: ["1.2"] },
    { title: "Write unit tests", details: ["Cover each acceptance criterion group"], requirements: ["1.1", "2.1", "3.1"] },
  ],
  steering: {
    product: "- Pebble Watchface Reborn: the time-formatting logic of a Pebble watchface, testable without a watch\n- Users: makers keeping Pebble-era watchface logic alive\n- Keep drawing out of core; logic only",
    tech: TECH,
    structure: STRUCTURE,
  },
  files: starter("pebble-watchface", "Pebble Watchface", PEBBLE_CORE, PEBBLE_INDEX, PEBBLE_TEST),
};

// ── GeoCities guestbook ───────────────────────────────────────────────────────

const GEO_CORE = String.raw`export interface Entry {
  name: string;
  message: string;
  at: number;
}

/** Sign the guestbook. An empty name or message (after trimming) is rejected. */
export function sign(entries: Entry[], name: string, message: string, at: number): Entry[] | { error: string } {
  const n = name.trim();
  const m = message.trim();
  if (!n) return { error: "Name is required" };
  if (!m) return { error: "Message is required" };
  return [...entries, { name: n, message: m, at }];
}

/** Newest entries first. Entries signed at the same time keep their signing order. */
export function newestFirst(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => b.at - a.at);
}
`;

const GEO_INDEX = String.raw`import { newestFirst, sign } from "./core";

let book: ReturnType<typeof newestFirst> = [];
for (const [name, msg, at] of [["ada", "first!", 1], ["bob", "cool page", 2], ["", "anon", 3]] as const) {
  const r = sign(book, name, msg, at);
  if ("error" in r) console.log("rejected:", r.error);
  else book = r;
}
for (const e of newestFirst(book)) console.log(e.at, e.name + ": " + e.message);
`;

const GEO_TEST = String.raw`import { describe, expect, it } from "vitest";
import { newestFirst, sign, type Entry } from "../src/core";

describe("geocities guestbook", () => {
  it("rejects an empty name or message", () => {
    expect(sign([], "  ", "hi", 1)).toEqual({ error: "Name is required" });
    expect(sign([], "ada", "", 1)).toEqual({ error: "Message is required" });
  });
  it("adds a valid entry", () => {
    expect(sign([], " ada ", " hello ", 5)).toEqual([{ name: "ada", message: "hello", at: 5 }]);
  });
  it("lists entries newest first", () => {
    const book: Entry[] = [{ name: "a", message: "x", at: 1 }, { name: "b", message: "y", at: 3 }, { name: "c", message: "z", at: 2 }];
    expect(newestFirst(book).map((e) => e.name)).toEqual(["b", "c", "a"]);
  });
});
`;

const geocities: EntryBlueprint = {
  properties: GEO_PROPS,
  shortName: "GeoCities Guestbook",
  intro:
    "This spec resurrects a 1999 GeoCities guestbook CGI that appended name and message pairs to guestbook.txt until GeoCities closed in 2009. The behaviour becomes a pure TypeScript module: sign the book, reject empty fields, list newest first.",
  stories: [
    {
      title: "Sign the guestbook",
      story: "As a visitor, I want to leave my name and a message, so that the page owner knows I was here.",
      criteria: [
        "WHEN a visitor submits a non-empty name and message THEN the system SHALL add an entry with the time it was signed",
        "WHEN an entry is added THEN the system SHALL trim surrounding whitespace from the name and message",
      ],
    },
    {
      title: "Reject empty entries",
      story: "As the page owner, I want blank entries refused, so that the book stays readable.",
      criteria: [
        "IF the name is empty after trimming THEN the system SHALL reject the entry with the error \"Name is required\"",
        "IF the message is empty after trimming THEN the system SHALL reject the entry with the error \"Message is required\"",
      ],
    },
    {
      title: "List entries newest first",
      story: "As a visitor, I want the latest signatures on top, so that I see recent activity first.",
      criteria: [
        "WHEN the guestbook is listed THEN the system SHALL order entries by signing time, newest first",
        "WHEN the guestbook is listed THEN the system SHALL return every entry exactly once",
      ],
    },
  ],
  design: {
    overview:
      "GeoCities Guestbook Reborn replaces a Perl CGI and a flat file with two pure functions. Storage is left to the host, so the same logic can sit behind any web framework.",
    architecture: mermaid("flowchart LR\n  Form[Sign form] --> Sign[sign]\n  Sign --> Book[(Entries)]\n  Book --> List[newestFirst]\n  List --> Page[Guestbook page]"),
    components: [
      { name: "sign", responsibility: "Validates and appends an entry; returns an error value for blank fields." },
      { name: "newestFirst", responsibility: "Returns the entries ordered by signing time, newest first." },
    ],
    dataModel: "`Entry { name: string; message: string; at: number }`",
    errorHandling: "Blank fields return `{ error }` as a value. The original CGI wrote blank lines to the file.",
    testing: "Vitest unit tests for rejection of blank fields, trimming, and newest-first ordering.",
  },
  tasks: [
    { title: "Set up the project and the Entry type", details: ["Create package.json and tsconfig", "Define Entry"], requirements: ["1.1"] },
    { title: "Implement sign with validation", details: ["Trim fields", "Return errors for blank fields"], requirements: ["1.1", "1.2", "2.1", "2.2"] },
    { title: "Implement newestFirst", details: ["Sort by time, newest first", "Keep every entry"], requirements: ["3.1", "3.2"] },
    { title: "Add a demo entry point", details: ["Sign three entries and print the list"], requirements: ["3.1"] },
    { title: "Write unit tests", details: ["Cover validation and ordering"], requirements: ["2.1", "2.2", "3.1"] },
  ],
  steering: {
    product: "- GeoCities Guestbook Reborn: sign a guestbook, reject blank entries, list newest first\n- Users: makers rebuilding 1990s personal-page features\n- Keep storage out of core",
    tech: TECH,
    structure: STRUCTURE,
  },
  files: starter("geocities-guestbook", "GeoCities Guestbook", GEO_CORE, GEO_INDEX, GEO_TEST),
};

// ── Winamp playlist ───────────────────────────────────────────────────────────

const WINAMP_CORE = String.raw`export interface Track {
  title: string;
  seconds: number;
  path: string;
}

/** Parse an extended .m3u playlist. Titles and paths are single-line. */
export function parseM3u(text: string): Track[] {
  const tracks: Track[] = [];
  let pending: { title: string; seconds: number } | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line === "#EXTM3U") continue;
    if (line.startsWith("#EXTINF:")) {
      const rest = line.slice("#EXTINF:".length);
      const comma = rest.indexOf(",");
      const seconds = Number(comma < 0 ? rest : rest.slice(0, comma));
      pending = { seconds: Number.isFinite(seconds) ? seconds : -1, title: comma < 0 ? "" : rest.slice(comma + 1).trim() };
    } else if (!line.startsWith("#")) {
      tracks.push({ path: line, title: pending ? pending.title : line, seconds: pending ? pending.seconds : -1 });
      pending = null;
    }
  }
  return tracks;
}

/** Write tracks as an extended .m3u playlist. */
export function formatM3u(tracks: Track[]): string {
  const body = tracks.map((t) => "#EXTINF:" + t.seconds + "," + t.title + "\n" + t.path);
  return ["#EXTM3U", ...body].join("\n") + "\n";
}

/** Deterministic Fisher-Yates shuffle: the same seed gives the same order, and it is always a permutation. */
export function shuffle<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  let s = seed >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
`;

const WINAMP_INDEX = String.raw`import { formatM3u, parseM3u, shuffle } from "./core";

const list = "#EXTM3U\n#EXTINF:429,Daft Punk - Around the World\nC:\\mp3s\\around.mp3\n#EXTINF:234,Fatboy Slim - Praise You\nC:\\mp3s\\praise.mp3\n";
const tracks = parseM3u(list);
console.log(shuffle(tracks, 7).map((t) => t.title));
console.log(formatM3u(tracks) === list);
`;

const WINAMP_TEST = String.raw`import { describe, expect, it } from "vitest";
import { formatM3u, parseM3u, shuffle, type Track } from "../src/core";

const tracks: Track[] = [
  { title: "Daft Punk - Around the World", seconds: 429, path: "C:\\mp3s\\around.mp3" },
  { title: "Fatboy Slim - Praise You", seconds: 234, path: "C:\\mp3s\\praise.mp3" },
  { title: "Prodigy - Firestarter, live", seconds: 304, path: "C:\\mp3s\\fire.mp3" },
];

describe("winamp playlist", () => {
  it("parses an extended m3u", () => {
    expect(parseM3u("#EXTM3U\n#EXTINF:12,A, B\nx.mp3\n")).toEqual([{ title: "A, B", seconds: 12, path: "x.mp3" }]);
  });
  it("parse then format round-trips", () => {
    expect(parseM3u(formatM3u(tracks))).toEqual(tracks);
  });
  it("shuffle returns a permutation of the playlist", () => {
    const out = shuffle(tracks, 42);
    expect(out).toHaveLength(tracks.length);
    expect([...out].sort((a, b) => a.seconds - b.seconds)).toEqual([...tracks].sort((a, b) => a.seconds - b.seconds));
  });
  it("shuffle is deterministic for a seed", () => {
    expect(shuffle(tracks, 5)).toEqual(shuffle(tracks, 5));
  });
});
`;

const winamp: EntryBlueprint = {
  properties: WINAMP_PROPS,
  shortName: "Winamp Playlist",
  intro:
    "This spec resurrects Winamp playlists: the .m3u and .pls files that listed tracks until Winamp went offline in 2013. Parsing, writing and shuffling become pure functions with a lossless round trip.",
  stories: [
    {
      title: "Read a playlist",
      story: "As a listener, I want my old .m3u file read, so that my track list survives the player.",
      criteria: [
        "WHEN an extended .m3u text is parsed THEN the system SHALL return each track with its title, length in seconds and path",
        "IF a track has no #EXTINF line THEN the system SHALL use its path as the title",
      ],
    },
    {
      title: "Write a playlist",
      story: "As a listener, I want to save a playlist back to .m3u, so that other players can open it.",
      criteria: [
        "WHEN tracks are formatted THEN the system SHALL write a #EXTM3U header and one #EXTINF line per track",
        "WHEN a formatted playlist is parsed THEN the system SHALL return the original tracks",
      ],
    },
    {
      title: "Shuffle tracks",
      story: "As a listener, I want a shuffled order, so that I hear my music in a new sequence.",
      criteria: [
        "WHEN a playlist is shuffled THEN the system SHALL return every track exactly once",
        "WHEN the same seed is used THEN the system SHALL return the same order",
      ],
    },
  ],
  design: {
    overview:
      "Winamp Playlist Reborn is a pure module with a parser, a writer and a seeded shuffle for the extended .m3u format. The seed keeps shuffles reproducible in tests.",
    architecture: mermaid("flowchart LR\n  File[.m3u text] --> Parse[parseM3u]\n  Parse --> Tracks[(Track list)]\n  Tracks --> Shuffle[shuffle]\n  Tracks --> Format[formatM3u]\n  Format --> Out[.m3u text]"),
    components: [
      { name: "parseM3u", responsibility: "Reads #EXTINF and path lines into Track objects." },
      { name: "formatM3u", responsibility: "Writes Track objects as extended .m3u." },
      { name: "shuffle", responsibility: "Seeded Fisher-Yates shuffle that returns a permutation." },
    ],
    dataModel: "`Track { title: string; seconds: number; path: string }`",
    errorHandling: "Lines that are not recognised are skipped; a missing #EXTINF falls back to the path as title and -1 seconds.",
    testing: "Vitest unit tests: parse of an extended list, parse-format round trip, shuffle permutation and determinism.",
  },
  tasks: [
    { title: "Set up the project and the Track type", details: ["Create package.json and tsconfig", "Define Track"], requirements: ["1.1"] },
    { title: "Implement parseM3u", details: ["Handle #EXTINF with commas in titles", "Fallback title from the path"], requirements: ["1.1", "1.2"] },
    { title: "Implement formatM3u", details: ["Header plus one pair of lines per track"], requirements: ["2.1", "2.2"] },
    { title: "Implement the seeded shuffle", details: ["Fisher-Yates", "Deterministic per seed"], requirements: ["3.1", "3.2"] },
    { title: "Add a demo entry point", details: ["Parse, shuffle and re-format a playlist"], requirements: ["2.2"] },
    { title: "Write unit tests", details: ["Round trip and permutation checks"], requirements: ["2.2", "3.1", "3.2"] },
  ],
  steering: {
    product: "- Winamp Playlist Reborn: read, write and shuffle .m3u playlists\n- Users: listeners with a folder of old playlists\n- Keep the round trip lossless",
    tech: TECH,
    structure: STRUCTURE,
  },
  files: starter("winamp-playlist", "Winamp Playlist", WINAMP_CORE, WINAMP_INDEX, WINAMP_TEST),
};

// ── Flash game ────────────────────────────────────────────────────────────────

const FLASH_CORE = String.raw`export interface GameState {
  score: number;
  lives: number;
}

export const START_LIVES = 3;

export function start(): GameState {
  return { score: 0, lives: START_LIVES };
}

/** An enemy was shot: add points. Negative points are ignored, so the score never decreases. */
export function hit(s: GameState, points: number): GameState {
  if (s.lives === 0) return s;
  return { ...s, score: s.score + Math.max(0, points) };
}

/** An enemy reached the bottom (the lives-- in the original): lose one life, never below zero. */
export function miss(s: GameState): GameState {
  return { ...s, lives: Math.max(0, s.lives - 1) };
}

export function isGameOver(s: GameState): boolean {
  return s.lives === 0;
}
`;

const FLASH_INDEX = String.raw`import { hit, isGameOver, miss, start } from "./core";

let s = start();
s = hit(s, 10);
s = miss(miss(miss(s)));
console.log("score:", s.score, "lives:", s.lives, "game over:", isGameOver(s));
`;

const FLASH_TEST = String.raw`import { describe, expect, it } from "vitest";
import { hit, isGameOver, miss, start } from "../src/core";

describe("flash game", () => {
  it("starts with score 0 and 3 lives", () => {
    expect(start()).toEqual({ score: 0, lives: 3 });
  });
  it("score never decreases", () => {
    const s = hit(hit(start(), 10), -50);
    expect(s.score).toBe(10);
  });
  it("lives never go below zero", () => {
    let s = start();
    for (let i = 0; i < 10; i++) s = miss(s);
    expect(s.lives).toBe(0);
    expect(isGameOver(s)).toBe(true);
  });
  it("no points after game over", () => {
    let s = hit(start(), 5);
    for (let i = 0; i < 3; i++) s = miss(s);
    expect(hit(s, 100).score).toBe(5);
  });
});
`;

const flash: EntryBlueprint = {
  properties: FLASH_PROPS,
  shortName: "Flash Game",
  intro:
    "This spec resurrects a Macromedia Flash shooter written in ActionScript 2.0, which lost its runtime when Adobe ended Flash on 31 December 2020. The score and lives rules become a pure state machine that any renderer can drive.",
  stories: [
    {
      title: "Start a game",
      story: "As a player, I want a fresh game with three lives, so that every round starts fairly.",
      criteria: [
        "WHEN a game starts THEN the system SHALL set the score to 0 and the lives to 3",
        "The system SHALL create each new game state without sharing it with the previous one",
      ],
    },
    {
      title: "Score points",
      story: "As a player, I want points for each enemy I hit, so that I can beat my high score.",
      criteria: [
        "WHEN an enemy is hit THEN the system SHALL add the points to the score",
        "The system SHALL NOT let the score decrease",
        "IF the game is over THEN the system SHALL ignore further points",
      ],
    },
    {
      title: "Lose lives",
      story: "As a player, I want to lose a life when an enemy gets past me, so that the game has stakes.",
      criteria: [
        "WHEN an enemy reaches the bottom THEN the system SHALL remove one life",
        "The system SHALL NOT let lives go below zero",
        "WHEN lives reach zero THEN the system SHALL report the game as over",
      ],
    },
  ],
  design: {
    overview:
      "Flash Game Reborn extracts the score and lives rules from the ActionScript timeline into immutable state transitions. Rendering and enemy spawning stay in whatever front end the maker chooses.",
    architecture: mermaid("flowchart LR\n  Input[Player input] --> Hit[hit]\n  Enemy[Enemy escapes] --> Miss[miss]\n  Hit --> State[(GameState)]\n  Miss --> State\n  State --> Over[isGameOver]"),
    components: [
      { name: "start", responsibility: "Creates the initial state: score 0, lives 3." },
      { name: "hit", responsibility: "Adds points; the score never decreases." },
      { name: "miss", responsibility: "Removes a life, never below zero." },
      { name: "isGameOver", responsibility: "True when no lives remain." },
    ],
    dataModel: "`GameState { score: number; lives: number }`",
    errorHandling: "The transitions are total. Negative points are ignored and extra misses stay at zero lives.",
    testing: "Vitest unit tests: initial state, non-decreasing score, lives floor at zero, no points after game over.",
  },
  tasks: [
    { title: "Set up the project and the GameState type", details: ["Create package.json and tsconfig", "Define GameState"], requirements: ["1.1"] },
    { title: "Implement start", details: ["Score 0, lives 3"], requirements: ["1.1", "1.2"] },
    { title: "Implement hit", details: ["Add points", "Ignore negative points and play after game over"], requirements: ["2.1", "2.2", "2.3"] },
    { title: "Implement miss and isGameOver", details: ["Lives floor at zero"], requirements: ["3.1", "3.2", "3.3"] },
    { title: "Add a demo entry point", details: ["Play a short scripted round"], requirements: ["3.3"] },
    { title: "Write unit tests", details: ["Cover score and lives rules"], requirements: ["2.2", "3.2"] },
  ],
  steering: {
    product: "- Flash Game Reborn: the score and lives rules of a Flash shooter as a pure state machine\n- Users: makers porting Flash games to the modern web\n- Keep rendering out of core",
    tech: TECH,
    structure: STRUCTURE,
  },
  files: starter("flash-game", "Flash Game", FLASH_CORE, FLASH_INDEX, FLASH_TEST),
};

// ── ICQ buddy list ────────────────────────────────────────────────────────────

const ICQ_CORE = String.raw`export type Status = "online" | "away" | "offline";

export interface Buddy {
  uin: number;
  nick: string;
  status: Status;
}

export interface Group {
  name: string;
  buddies: Buddy[];
}

/** Add a buddy to a group. A buddy already in another group is moved, so each UIN appears in exactly one group. */
export function addBuddy(groups: Group[], groupName: string, buddy: Buddy): Group[] {
  const cleaned = groups.map((g) => ({ ...g, buddies: g.buddies.filter((b) => b.uin !== buddy.uin) }));
  const base = cleaned.some((g) => g.name === groupName) ? cleaned : [...cleaned, { name: groupName, buddies: [] }];
  return base.map((g) => (g.name === groupName ? { ...g, buddies: [...g.buddies, buddy] } : g));
}

/** Change a buddy's presence. The number of buddies does not change. */
export function setStatus(groups: Group[], uin: number, status: Status): Group[] {
  return groups.map((g) => ({ ...g, buddies: g.buddies.map((b) => (b.uin === uin ? { ...b, status } : b)) }));
}

export function countBuddies(groups: Group[]): number {
  return groups.reduce((n, g) => n + g.buddies.length, 0);
}
`;

const ICQ_INDEX = String.raw`import { addBuddy, countBuddies, setStatus, type Group } from "./core";

let list: Group[] = [];
list = addBuddy(list, "Best Friends", { uin: 87654321, nick: "sk8r_boi_99", status: "online" });
list = addBuddy(list, "School", { uin: 99887766, nick: "steve", status: "offline" });
list = setStatus(list, 99887766, "away");
console.log(countBuddies(list), JSON.stringify(list));
`;

const ICQ_TEST = String.raw`import { describe, expect, it } from "vitest";
import { addBuddy, countBuddies, setStatus, type Group } from "../src/core";

const sk8r = { uin: 1, nick: "sk8r", status: "online" as const };
const steve = { uin: 2, nick: "steve", status: "offline" as const };

describe("icq buddy list", () => {
  it("creates a group on first use", () => {
    expect(addBuddy([], "Friends", sk8r)).toEqual([{ name: "Friends", buddies: [sk8r] }]);
  });
  it("keeps a buddy in exactly one group", () => {
    let list: Group[] = addBuddy([], "Friends", sk8r);
    list = addBuddy(list, "School", sk8r);
    expect(countBuddies(list)).toBe(1);
    expect(list.find((g) => g.name === "School")?.buddies).toHaveLength(1);
    expect(list.find((g) => g.name === "Friends")?.buddies).toHaveLength(0);
  });
  it("a status change keeps the buddy count", () => {
    const list = addBuddy(addBuddy([], "Friends", sk8r), "School", steve);
    const next = setStatus(list, 2, "away");
    expect(countBuddies(next)).toBe(countBuddies(list));
    expect(next[1].buddies[0].status).toBe("away");
  });
});
`;

const icq: EntryBlueprint = {
  properties: ICQ_PROPS,
  shortName: "ICQ Buddy List",
  intro:
    "This spec resurrects an ICQ/AIM buddy list export: UIN-numbered buddies sorted into named groups with presence status, as kept by clients until ICQ's decline through 2017. Group membership and presence become pure, typed operations.",
  stories: [
    {
      title: "Organise buddies into groups",
      story: "As a user, I want my buddies in named groups, so that I can find friends quickly.",
      criteria: [
        "WHEN a buddy is added to a group that does not exist THEN the system SHALL create the group",
        "WHEN a buddy is added THEN the system SHALL keep that buddy's UIN in exactly one group",
      ],
    },
    {
      title: "Move a buddy",
      story: "As a user, I want to move a buddy between groups, so that my list matches how I know people.",
      criteria: [
        "WHEN a buddy that is already listed is added to another group THEN the system SHALL remove it from the old group",
        "WHEN a buddy is moved THEN the system SHALL keep the total number of buddies unchanged",
      ],
    },
    {
      title: "Show presence",
      story: "As a user, I want to see who is online, away or offline, so that I know who to message.",
      criteria: [
        "WHEN a buddy's status changes THEN the system SHALL update only that buddy's status",
        "WHEN a status changes THEN the system SHALL keep the buddy count unchanged",
      ],
    },
  ],
  design: {
    overview:
      "ICQ Buddy List Reborn models the list as an array of groups of buddies and offers three pure operations: add (which also moves), set status and count.",
    architecture: mermaid("flowchart LR\n  Add[addBuddy] --> List[(Groups)]\n  Status[setStatus] --> List\n  List --> Count[countBuddies]"),
    components: [
      { name: "addBuddy", responsibility: "Adds or moves a buddy so its UIN appears in exactly one group." },
      { name: "setStatus", responsibility: "Updates presence for one UIN." },
      { name: "countBuddies", responsibility: "Counts buddies across all groups." },
    ],
    dataModel: "`Buddy { uin: number; nick: string; status: \"online\" | \"away\" | \"offline\" }`, `Group { name: string; buddies: Buddy[] }`",
    errorHandling: "Operations return new lists and never mutate their input. A status change for an unknown UIN leaves the list unchanged.",
    testing: "Vitest unit tests: group creation, single membership after a move, and a constant buddy count across status changes.",
  },
  tasks: [
    { title: "Set up the project and the Buddy and Group types", details: ["Create package.json and tsconfig", "Define Status, Buddy and Group"], requirements: ["1.1"] },
    { title: "Implement addBuddy with single membership", details: ["Create missing groups", "Remove the buddy from other groups"], requirements: ["1.1", "1.2", "2.1", "2.2"] },
    { title: "Implement setStatus", details: ["Update one buddy", "Keep the count"], requirements: ["3.1", "3.2"] },
    { title: "Implement countBuddies", details: ["Sum across groups"], requirements: ["2.2", "3.2"] },
    { title: "Add a demo entry point", details: ["Build a small list and change a status"], requirements: ["3.1"] },
    { title: "Write unit tests", details: ["Cover membership and presence"], requirements: ["1.2", "2.2", "3.2"] },
  ],
  steering: {
    product: "- ICQ Buddy List Reborn: groups of UIN buddies with presence status\n- Users: makers rebuilding contact-list features from early instant messengers\n- Keep operations pure and immutable",
    tech: TECH,
    structure: STRUCTURE,
  },
  files: starter("icq-buddy-list", "ICQ Buddy List", ICQ_CORE, ICQ_INDEX, ICQ_TEST),
};

// ── WAP / Nokia Snake ─────────────────────────────────────────────────────────

const SNAKE_CORE = String.raw`export type Dir = "up" | "down" | "left" | "right";
export interface Point {
  x: number;
  y: number;
}
export interface Game {
  width: number;
  height: number;
  snake: Point[]; // head first
  dir: Dir;
  food: Point | null;
  score: number;
  alive: boolean;
}

const DELTA: Record<Dir, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

/** First free cell in row-major order, or null when the snake fills the grid. Deterministic on purpose. */
export function nextFood(width: number, height: number, snake: Point[]): Point | null {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!snake.some((p) => same(p, { x, y }))) return { x, y };
    }
  }
  return null;
}

/** A three-cell snake in the middle row, heading right. Needs width >= 4 and height >= 1. */
export function initial(width: number, height: number): Game {
  const y = Math.floor(height / 2);
  const x = Math.min(3, width - 1);
  const snake = [{ x, y }, { x: x - 1, y }, { x: x - 2, y }];
  return { width, height, snake, dir: "right", food: nextFood(width, height, snake), score: 0, alive: true };
}

/** Advance one tick. Eating grows the snake by one; a wall or the snake's own body ends the game. */
export function step(g: Game, requested: Dir): Game {
  if (!g.alive) return g;
  const dir = requested === OPPOSITE[g.dir] ? g.dir : requested;
  const head = { x: g.snake[0].x + DELTA[dir].x, y: g.snake[0].y + DELTA[dir].y };
  const outside = head.x < 0 || head.y < 0 || head.x >= g.width || head.y >= g.height;
  const eats = g.food !== null && same(head, g.food);
  const body = eats ? g.snake : g.snake.slice(0, -1);
  if (outside || body.some((p) => same(p, head))) return { ...g, dir, alive: false };
  const snake = [head, ...body];
  return { ...g, dir, snake, score: g.score + (eats ? 1 : 0), food: eats ? nextFood(g.width, g.height, snake) : g.food };
}

/** Every state from the start through each move, in order. */
export function simulate(g: Game, moves: Dir[]): Game[] {
  const states = [g];
  for (const m of moves) states.push(step(states[states.length - 1], m));
  return states;
}
`;

const SNAKE_INDEX = String.raw`import { initial, step, type Dir } from "./core";

let g = initial(8, 5);
const moves: Dir[] = ["right", "right", "down", "down", "left"];
for (const m of moves) g = step(g, m);
console.log("alive:", g.alive, "length:", g.snake.length, "head:", JSON.stringify(g.snake[0]));
`;

const SNAKE_TEST = String.raw`import { describe, expect, it } from "vitest";
import { initial, step } from "../src/core";

describe("wap snake", () => {
  it("starts with three cells and a free food cell", () => {
    const g = initial(8, 5);
    expect(g.snake).toHaveLength(3);
    expect(g.snake.some((p) => g.food && p.x === g.food.x && p.y === g.food.y)).toBe(false);
  });
  it("grows by exactly one cell per food", () => {
    const g0 = initial(8, 5);
    const head = g0.snake[0];
    const g1 = step({ ...g0, food: { x: head.x + 1, y: head.y } }, "right");
    expect(g1.snake).toHaveLength(g0.snake.length + 1);
    expect(g1.score).toBe(1);
  });
  it("never occupies a cell twice while alive", () => {
    let g = initial(8, 5);
    for (const d of ["down", "left", "up", "right", "down"] as const) {
      g = step(g, d);
      if (!g.alive) break;
      const keys = g.snake.map((p) => p.x + "," + p.y);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
  it("dies at the wall instead of leaving the grid", () => {
    let g = initial(5, 3);
    for (let i = 0; i < 10; i++) g = step(g, "right");
    expect(g.alive).toBe(false);
    expect(g.snake.every((p) => p.x >= 0 && p.x < 5)).toBe(true);
  });
  it("ignores a reversal", () => {
    const g = step(initial(8, 5), "left");
    expect(g.dir).toBe("right");
    expect(g.alive).toBe(true);
  });
});
`;

const snake: EntryBlueprint = {
  properties: SNAKE_PROPS,
  shortName: "WAP Snake",
  intro:
    "This spec resurrects a WAP/Nokia Snake written as linked WML cards, served over a WAP gateway until the iPhone arrived in 2007. The grid, movement, food and growth rules become a pure game-step function.",
  stories: [
    {
      title: "Move the snake on a grid",
      story: "As a player, I want the snake to move one cell per tick, so that I can steer it.",
      criteria: [
        "WHEN a tick happens THEN the system SHALL move the head one cell in the current direction and drop the tail",
        "IF the player asks to reverse direction THEN the system SHALL keep the current direction",
      ],
    },
    {
      title: "Eat food and grow",
      story: "As a player, I want to grow when I eat, so that the game gets harder as I score.",
      criteria: [
        "WHEN the head reaches the food THEN the system SHALL grow the snake by exactly one cell and add one to the score",
        "WHEN food is eaten THEN the system SHALL place new food on the first free cell in row-major order",
      ],
    },
    {
      title: "End the game on a collision",
      story: "As a player, I want a clear game over, so that I know when the round ended.",
      criteria: [
        "WHEN the head would leave the grid THEN the system SHALL end the game and keep the snake inside the grid",
        "WHEN the head would enter a cell the snake already occupies THEN the system SHALL end the game",
        "IF the game is over THEN the system SHALL ignore further ticks",
      ],
    },
  ],
  design: {
    overview:
      "WAP Snake Reborn is a pure step function over an immutable game state. The WML cards and the gateway disappear; any renderer can draw the state.",
    architecture: mermaid("flowchart LR\n  Input[Direction key] --> Step[step]\n  Step --> State[(Game state)]\n  State --> Render[Any renderer]\n  Step --> Food[nextFood]"),
    components: [
      { name: "initial", responsibility: "Builds the starting game: three cells, heading right." },
      { name: "step", responsibility: "Advances one tick: move, eat, grow or die." },
      { name: "nextFood", responsibility: "Deterministic food placement: first free cell in row-major order." },
    ],
    dataModel: "`Game { width, height, snake: Point[], dir, food: Point | null, score, alive }`",
    errorHandling: "Collisions end the game and return a state with `alive: false`. step on a finished game returns it unchanged.",
    testing: "Vitest unit tests: initial state, growth by one per food, no repeated cells, wall collision and reversal handling.",
  },
  tasks: [
    { title: "Set up the project and the Game types", details: ["Create package.json and tsconfig", "Define Point, Dir and Game"], requirements: ["1.1"] },
    { title: "Implement initial and nextFood", details: ["Three-cell snake", "First free cell in row-major order"], requirements: ["1.1", "2.2"] },
    { title: "Implement movement and reversal handling", details: ["Move head, drop tail", "Ignore reversals"], requirements: ["1.1", "1.2"] },
    { title: "Implement eating and growth", details: ["Grow by one", "Increase score"], requirements: ["2.1", "2.2"] },
    { title: "Implement collisions", details: ["Walls end the game", "Body ends the game", "Finished games ignore ticks"], requirements: ["3.1", "3.2", "3.3"] },
    { title: "Write unit tests", details: ["Cover growth, collisions and reversal"], requirements: ["2.1", "3.1", "3.2"] },
  ],
  steering: {
    product: "- WAP Snake Reborn: the grid, food and growth rules of a Nokia-era Snake as a pure step function\n- Users: makers porting WAP and feature-phone games\n- Keep food placement deterministic so tests stay stable",
    tech: TECH,
    structure: STRUCTURE,
  },
  files: starter("wap-snake", "WAP Snake", SNAKE_CORE, SNAKE_INDEX, SNAKE_TEST),
};

export const ENTRY_BLUEPRINTS: Readonly<Record<GalleryId, EntryBlueprint>> = {
  "parse-cloud-code": parse,
  "yahoo-pipes": pipes,
  "pebble-watchface": pebble,
  "geocities-guestbook": geocities,
  "winamp-playlist": winamp,
  "flash-game": flash,
  "icq-buddy-list": icq,
  "wap-snake": snake,
};
