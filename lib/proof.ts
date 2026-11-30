import type { FastCheck, RebornCore } from "./reborn/types";

export type PropertyResult =
  | { id: string; state: "passed"; runs: number }
  | { id: string; state: "failed"; runs: number; counterexample: string; seed: number }
  | { id: string; state: "error"; message: string };

export interface ProofReport {
  entryId: string;
  results: PropertyResult[];
  /** True only when at least one property ran and every one of them passed. */
  verified: boolean;
}

export interface ProofOptions {
  numRuns?: number; // default 100
  seed?: number; // default 42
  fc?: FastCheck; // injected for tests
  loadFc?: () => Promise<FastCheck>; // default: dynamic import("fast-check"); a rejection rejects runProof
  yieldToUi?: () => Promise<void>; // default: setTimeout(0)
  onResult?: (r: PropertyResult) => void;
}

const MAX_COUNTEREXAMPLE = 300;
const defaultLoad = (): Promise<FastCheck> => import("fast-check");
const defaultYield = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * Run every property of a reference core with fast-check. Uses `fc.check` (not `fc.assert`) because the
 * panel needs a result object. Properties run one at a time with a yield in between so the page stays responsive.
 */
export async function runProof(core: RebornCore, opts: ProofOptions = {}): Promise<ProofReport> {
  const numRuns = opts.numRuns ?? 100;
  const seed = opts.seed ?? 42;
  const fc = opts.fc ?? (await (opts.loadFc ?? defaultLoad)());
  const yieldToUi = opts.yieldToUi ?? defaultYield;
  const results: PropertyResult[] = [];

  for (let i = 0; i < core.properties.length; i++) {
    const p = core.properties[i];
    let thrown: unknown = undefined;
    let result: PropertyResult;
    try {
      const guarded = (...args: unknown[]) => {
        try {
          return p.holds(...args);
        } catch (e) {
          thrown = e;
          throw e;
        }
      };
      const run = fc.check(fc.property(...(p.arbitraries(fc) as [never]), guarded as (a: never) => boolean), { numRuns, seed });
      if (!run.failed) result = { id: p.id, state: "passed", runs: run.numRuns };
      else if (thrown !== undefined) result = { id: p.id, state: "error", message: messageOf(thrown) };
      else result = { id: p.id, state: "failed", runs: run.numRuns, counterexample: fc.stringify(run.counterexample).slice(0, MAX_COUNTEREXAMPLE), seed };
    } catch (e) {
      result = { id: p.id, state: "error", message: messageOf(e) };
    }
    results.push(result);
    opts.onResult?.(result);
    if (i < core.properties.length - 1) await yieldToUi();
  }
  return { entryId: core.id, results, verified: results.length > 0 && results.every((r) => r.state === "passed") };
}

export function resultLabel(r: PropertyResult): string {
  if (r.state === "passed") return `✓ ${r.runs} runs passed`;
  if (r.state === "failed") return `✗ failed after ${r.runs} runs: ${r.counterexample}`;
  return `! error: ${r.message}`;
}

export function verdictText(report: ProofReport | null): string {
  if (!report) return "Not run";
  if (report.verified) return "Verified against the reference core";
  if (report.results.length === 0) return "Not verified: no properties ran";
  const bad = report.results.filter((r) => r.state !== "passed").length;
  return `Not verified: ${bad} of ${report.results.length} failed`;
}
