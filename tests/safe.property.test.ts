import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { safePath, sanitize } from "@/lib/safe";
import { allFiles, requirementIds } from "@/lib/markdown";
import { contractFiles } from "@/lib/contract";
import { contractStackArb, pathArb, specArb } from "./arbitraries";

describe("sanitiser", () => {
  // REQ-7.2, 7.3: For any path built from `..`, `.`, empty and arbitrary segments, safePath is null or has no
  // `..` segment, no leading "/", no backslash and does not start with ".kiro/".
  it("P1: sanitised paths are safe", () => {
    fc.assert(
      fc.property(pathArb, (p) => {
        const s = safePath(p);
        if (s === null) return;
        expect(s.split("/")).not.toContain("..");
        expect(s.startsWith("/")).toBe(false);
        expect(s.includes("\\")).toBe(false);
        expect(s.startsWith(".kiro/")).toBe(false);
      }),
    );
  });

  // REQ-1.3, 1.4, 1.6, 7.3: sanitising twice equals sanitising once; every surviving property has valid
  // requirement ids; at most 6 survive; ids are unique.
  it("P2: sanitize is idempotent and keeps requirements valid", () => {
    fc.assert(
      fc.property(specArb, (spec) => {
        const once = sanitize(spec);
        expect(sanitize(once)).toEqual(once);
        const valid = requirementIds(once);
        expect(once.properties.length).toBeLessThanOrEqual(6);
        expect(new Set(once.properties.map((p) => p.id)).size).toBe(once.properties.length);
        for (const p of once.properties) {
          expect(p.requirements.length).toBeGreaterThan(0);
          for (const r of p.requirements) expect(valid.has(r)).toBe(true);
        }
      }),
    );
  });

  // REQ-3.7: When a model file has the path of a generated test file, the generated content wins and the path appears once.
  it("P7: the generated test file wins over a model file", () => {
    fc.assert(
      fc.property(specArb, fc.string(), contractStackArb, (spec, junk, stack) => {
        const withJunk = { ...spec, files: [...spec.files, { path: "tests/properties.test.ts", content: junk }, { path: "tests/test_properties.py", content: junk }] };
        const out = allFiles(withJunk, stack);
        const generated = contractFiles(withJunk, stack);
        expect(Object.keys(generated).length).toBeGreaterThan(0);
        for (const path of Object.keys(generated)) expect(out[path]).toBe(generated[path]);
      }),
    );
  });
});
