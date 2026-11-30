import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { runProof, resultLabel, verdictText } from "@/lib/proof";
import { REBORN } from "@/lib/reborn";
import type { RebornCore } from "@/lib/reborn/types";
import { outcomeArb } from "./arbitraries";

const noYield = async () => {};

/** A synthetic core whose property i behaves as outcomes[i]. */
const coreOf = (outcomes: ("pass" | "fail" | "throw")[]): RebornCore => ({
  id: "synthetic",
  properties: outcomes.map((o, i) => ({
    id: `p${i}`,
    arbitraries: (f) => [f.integer()],
    holds: () => {
      if (o === "throw") throw new Error("boom");
      return o === "pass";
    },
  })),
});

describe("runProof", () => {
  // REQ-5.4 to 5.8: For any list of outcomes, there is one result per property in order, "verified" holds exactly when
  // at least one property ran and all passed, passed rows report numRuns, failed rows carry a counterexample,
  // thrown rows are errors, and the verdict says "Verified" only when verified.
  it("P13: the verdict is honest", async () => {
    await fc.assert(
      fc.asyncProperty(outcomeArb, async (outcomes) => {
        const seen: string[] = [];
        const report = await runProof(coreOf(outcomes), { numRuns: 20, yieldToUi: noYield, onResult: (r) => seen.push(r.id) });
        expect(report.results).toHaveLength(outcomes.length);
        expect(seen).toEqual(outcomes.map((_, i) => `p${i}`));
        expect(report.verified).toBe(outcomes.length > 0 && outcomes.every((o) => o === "pass"));
        report.results.forEach((r, i) => {
          if (outcomes[i] === "pass") expect(r).toMatchObject({ state: "passed", runs: 20 });
          if (outcomes[i] === "fail") {
            expect(r.state).toBe("failed");
            if (r.state === "failed") expect(r.counterexample.length).toBeGreaterThan(0);
          }
          if (outcomes[i] === "throw") expect(r).toMatchObject({ state: "error", message: "boom" });
        });
        expect(verdictText(report).includes("Verified")).toBe(report.verified);
      }),
    );
  });

  it("verdictText is 'Not run' without a report", () => {
    expect(verdictText(null)).toBe("Not run");
  });

  // REQ-5.12: When the engine cannot be loaded, runProof rejects and never reports a pass.
  it("P14: a broken engine never produces a pass", async () => {
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(...Object.values(REBORN)), async (core) => {
        const result = await runProof(core, { loadFc: () => Promise.reject(new Error("no engine")) }).then(
          (r) => r,
          () => null,
        );
        if (result) {
          expect(result.verified).toBe(false);
          expect(result.results.some((r) => r.state === "passed")).toBe(false);
        }
      }),
    );
  });

  // REQ-5.4, 5.5, 5.7: Running the real Parse core with the default 100 runs and seed 42 verifies it.
  it("runs a real core with 100 runs", async () => {
    const report = await runProof(REBORN["parse-cloud-code"], { yieldToUi: noYield });
    expect(report.verified).toBe(true);
    expect(report.results.map(resultLabel)).toEqual(Array(3).fill("✓ 100 runs passed"));
    expect(verdictText(report)).toBe("Verified against the reference core");
  });

  it("labels failures with the counterexample", async () => {
    const report = await runProof(coreOf(["fail", "pass"]), { yieldToUi: noYield });
    expect(resultLabel(report.results[0])).toMatch(/^✗ failed after \d+ runs: \[/);
    expect(verdictText(report)).toBe("Not verified: 1 of 2 failed");
  });
});
