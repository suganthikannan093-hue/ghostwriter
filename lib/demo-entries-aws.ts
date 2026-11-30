import type { GalleryId } from "./eras";

/**
 * `src/validate.ts` for the `aws-sam` stack, one per gallery id plus the generic fallback.
 * Pure data: the text is written into the zip and never evaluated here. Each file exports
 * `validate(item: unknown): string | null` and, for scheduled plans, `runJob(items)` (the items to keep).
 * `src/core.ts` is untouched, so it stays byte-identical to the Proof panel's reference core.
 */

const OBJECT_GUARD = (what: string) =>
  `  if (typeof item !== "object" || item === null) return "${what} must be an object";\n  const o = item as Record<string, unknown>;\n`;

const PARSE = `import { beforeSave, purge } from "./core";

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

/** Port of Parse.Cloud.beforeSave("GameScore"): the error message, or null when the score may be stored. */
export function validate(item: unknown): string | null {
${OBJECT_GUARD("A score")}  if (typeof o.score !== "number" || !Number.isFinite(o.score)) return "score must be a number";
  const playerName = typeof o.playerName === "string" ? o.playerName : undefined;
  if (o.playerName !== undefined && playerName === undefined) return "playerName must be a string";
  const verdict = beforeSave({ playerName, score: o.score });
  return verdict.ok ? null : verdict.error;
}

/** Port of the nightly purgeOldScores job: the items to keep. Items without a numeric createdAt are kept. */
export function runJob(items: Record<string, unknown>[], now: number = Date.now()): Record<string, unknown>[] {
  const cutoff = now - RETENTION_MS;
  return items.filter((i) => typeof i.createdAt !== "number" || purge([{ createdAt: i.createdAt }], cutoff).length > 0);
}
`;

const PIPES = `/** A feed item needs a title and a numeric publication date, the two fields the pipe filters and sorts on. */
export function validate(item: unknown): string | null {
${OBJECT_GUARD("A feed item")}  if (typeof o.title !== "string" || !o.title.trim()) return "title is required";
  if (typeof o.pubDate !== "number" || !Number.isFinite(o.pubDate)) return "pubDate must be a number";
  return null;
}
`;

const PEBBLE = `import { parseTime } from "./core";

/** Watchface settings: a 24-hour flag and an optional HH:MM time string. */
export function validate(item: unknown): string | null {
${OBJECT_GUARD("Settings")}  if (typeof o.use24h !== "boolean") return "use24h must be true or false";
  if (o.time !== undefined && (typeof o.time !== "string" || parseTime(o.time) === null)) return "time must look like HH:MM";
  return null;
}
`;

const GEOCITIES = `import { sign } from "./core";

/** A guestbook entry needs a name and a message, exactly as the original CGI script demanded. */
export function validate(item: unknown): string | null {
${OBJECT_GUARD("An entry")}  if (typeof o.name !== "string" || typeof o.message !== "string") return "name and message must be strings";
  const result = sign([], o.name, o.message, 0);
  return "error" in result ? result.error : null;
}
`;

const WINAMP = `import { formatM3u, parseM3u, type Track } from "./core";

/** A track must survive an .m3u round trip, so titles and paths stay on one line. */
export function validate(item: unknown): string | null {
${OBJECT_GUARD("A track")}  if (typeof o.title !== "string" || !o.title.trim()) return "title is required";
  if (typeof o.path !== "string" || !o.path.trim()) return "path is required";
  if (typeof o.seconds !== "number" || !Number.isFinite(o.seconds)) return "seconds must be a number";
  const track: Track = { title: o.title.trim(), path: o.path.trim(), seconds: o.seconds };
  const back = parseM3u(formatM3u([track]));
  const ok = back.length === 1 && back[0].path === track.path && back[0].title === track.title;
  return ok ? null : "title and path must be single lines, and the path must not start with #";
}
`;

const FLASH = `import { START_LIVES } from "./core";

/** A saved game state: a non-negative whole score and lives between 0 and the starting number. */
export function validate(item: unknown): string | null {
${OBJECT_GUARD("A game state")}  if (typeof o.score !== "number" || !Number.isInteger(o.score) || o.score < 0) return "score must be a whole number, 0 or more";
  if (typeof o.lives !== "number" || !Number.isInteger(o.lives) || o.lives < 0 || o.lives > START_LIVES) return \`lives must be a whole number from 0 to \${START_LIVES}\`;
  return null;
}
`;

const ICQ = `const STATUSES = ["online", "away", "offline"];

/** A buddy needs a positive whole UIN, a nick and a known presence status. */
export function validate(item: unknown): string | null {
${OBJECT_GUARD("A buddy")}  if (typeof o.uin !== "number" || !Number.isInteger(o.uin) || o.uin < 1) return "uin must be a positive whole number";
  if (typeof o.nick !== "string" || !o.nick.trim()) return "nick is required";
  if (typeof o.status !== "string" || !STATUSES.includes(o.status)) return "status must be online, away or offline";
  return null;
}
`;

const SNAKE = `const MAX_SIDE = 64;

const isPoint = (p: unknown, width: number, height: number): boolean => {
  if (typeof p !== "object" || p === null) return false;
  const { x, y } = p as Record<string, unknown>;
  return typeof x === "number" && typeof y === "number" && Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < width && y < height;
};

/** A saved session: grid size, a snake whose cells are inside the grid and never repeat, a score and an alive flag. */
export function validate(item: unknown): string | null {
${OBJECT_GUARD("A session")}  const { width, height, snake } = o;
  if (typeof width !== "number" || typeof height !== "number" || !Number.isInteger(width) || !Number.isInteger(height)) return "width and height must be whole numbers";
  if (width < 1 || height < 1 || width > MAX_SIDE || height > MAX_SIDE) return \`width and height must be from 1 to \${MAX_SIDE}\`;
  if (!Array.isArray(snake) || snake.length === 0 || !snake.every((p) => isPoint(p, width, height))) return "snake must be a list of cells inside the grid";
  const cells = snake.map((p: { x: number; y: number }) => \`\${p.x},\${p.y}\`);
  if (new Set(cells).size !== cells.length) return "snake must not occupy a cell twice";
  if (typeof o.score !== "number" || !Number.isInteger(o.score) || o.score < 0) return "score must be a whole number, 0 or more";
  if (typeof o.alive !== "boolean") return "alive must be true or false";
  return null;
}
`;

export const AWS_VALIDATE: Readonly<Record<GalleryId, string>> = {
  "parse-cloud-code": PARSE,
  "yahoo-pipes": PIPES,
  "pebble-watchface": PEBBLE,
  "geocities-guestbook": GEOCITIES,
  "winamp-playlist": WINAMP,
  "flash-game": FLASH,
  "icq-buddy-list": ICQ,
  "wap-snake": SNAKE,
};

/** Validator for the generic item tracker; `withJob` adds a `runJob` that clears finished items. */
export function genericAwsValidate(withJob: boolean): string {
  const base = `import { addItem } from "./core";

/** An item needs a non-empty title, the same rule the item tracker applies. */
export function validate(item: unknown): string | null {
${OBJECT_GUARD("An item")}  if (typeof o.title !== "string") return "title must be a string";
  const result = addItem([], o.title);
  return "error" in result ? result.error : null;
}
`;
  return withJob
    ? `${base}
/** Scheduled job: the items to keep. Finished items are cleared. */
export function runJob(items: Record<string, unknown>[]): Record<string, unknown>[] {
  return items.filter((i) => i.done !== true);
}
`
    : base;
}
