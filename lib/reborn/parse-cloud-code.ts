export interface ScoreInput {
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
// --- proof properties (not shipped) ---
import type { FastCheck, RebornProperty } from "./types";

type Impl = Pick<typeof import("./parse-cloud-code"), "beforeSave" | "afterSave" | "purge">;
const num = (fc: FastCheck) => fc.integer({ min: -1000, max: 1000 });

/** The properties, parameterised by implementation so tests can run them against a broken variant. */
export const propertiesFor = (c: Impl): RebornProperty[] => [
  { id: "before-save-requires-player-name",
    arbitraries: (fc) => [fc.record({ playerName: fc.option(fc.string(), { nil: undefined }), score: fc.integer() })],
    holds: (o) => c.beforeSave(o).ok === Boolean(o.playerName) },
  { id: "after-save-increments-once",
    arbitraries: (fc) => [fc.record({ totalScore: num(fc) }), fc.record({ score: num(fc) })],
    holds: (p, s) => c.afterSave(p, s).totalScore === p.totalScore + s.score },
  { id: "purge-keeps-recent-scores",
    arbitraries: (fc) => [fc.array(fc.record({ createdAt: fc.integer({ min: 0, max: 1000 }) })), fc.integer({ min: 0, max: 1000 })],
    holds: (xs: { createdAt: number }[], cutoff: number) => { const out = c.purge(xs, cutoff); return out.every((s) => s.createdAt >= cutoff) && out.length === xs.filter((s) => s.createdAt >= cutoff).length; } },
];

export const properties: RebornProperty[] = propertiesFor({ beforeSave, afterSave, purge });
