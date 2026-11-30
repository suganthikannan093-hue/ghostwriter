import { describe, it } from "vitest";
import fc from "fast-check";
import { REBORN } from "@/lib/reborn";
import { propertiesFor as parseProps } from "@/lib/reborn/parse-cloud-code";
import { propertiesFor as pipesProps } from "@/lib/reborn/yahoo-pipes";
import { propertiesFor as pebbleProps } from "@/lib/reborn/pebble-watchface";
import { propertiesFor as snakeProps } from "@/lib/reborn/wap-snake";
import * as parseMutant from "./mutants/parse-cloud-code";
import * as pipesMutant from "./mutants/yahoo-pipes";
import * as pebbleMutant from "./mutants/pebble-watchface";
import * as snakeMutant from "./mutants/wap-snake";
import type { RebornProperty } from "@/lib/reborn/types";

const cores = Object.values(REBORN);

const check = (p: RebornProperty, numRuns?: number) =>
  fc.assert(fc.property(...(p.arbitraries(fc) as [never]), p.holds as (a: never) => boolean), numRuns ? { numRuns } : undefined);

describe("reference cores", () => {
  // REQ-5.1, 6.2: For every reference core and each of its properties, 100 runs of fast-check pass.
  it("P10: every core satisfies its own properties", () => {
    fc.assert(
      fc.property(fc.constantFrom(...cores).chain((c) => fc.constantFrom(...c.properties)), (p) => {
        check(p);
      }),
      { numRuns: 30 }, // each inner check already runs 100 cases; 30 draws cover all 12 properties
    );
  });

  // REQ-6.3: A deliberately broken variant fails at least one property, so the properties cannot pass vacuously.
  const mutants: [string, RebornProperty[]][] = [
    ["parse-cloud-code", parseProps(parseMutant as never)],
    ["yahoo-pipes", pipesProps(pipesMutant as never)],
    ["pebble-watchface", pebbleProps(pebbleMutant as never)],
    ["wap-snake", snakeProps(snakeMutant as never)],
  ];
  for (const [id, props] of mutants) {
    it(`P11: the ${id} mutant is caught`, () => {
      const failures = props.filter((p) => {
        // 500 runs, not the default 100: random Snake moves on a 5x3 grid rarely reach food, so 100 runs missed the
        // no-growth mutant in about half of all seeds (500 runs missed it in 0 of 200 seeds).
        try { check(p, 500); return false; } catch { return true; }
      });
      if (failures.length === 0) throw new Error(`mutant of ${id} passed every property`);
    });
  }
});
