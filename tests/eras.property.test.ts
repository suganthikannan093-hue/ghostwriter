import { describe, it, expect } from "vitest";
import fc from "fast-check";
import {
  ERA_RULES,
  ERA_VALUES,
  GALLERY,
  detectEra,
  eraClass,
  matchesKeyword,
  matchingEras,
  resolveEra,
} from "@/lib/eras";
import { eraArb, galleryEntryArb, modeArb, noGalleryMatch } from "./arbitraries";

const allKeywords = [
  ...new Set(ERA_RULES.flatMap((r) => [...r.keywords, ...(r.ctxKeywords ?? []).map((c) => c.keyword)])),
];
const WORD_EDGE = /[A-Za-z0-9_]/;

describe("detectEra properties", () => {
  // REQ-3.8: For any string, detectEra shall not throw and shall return a member of ERA_VALUES.
  it("P1: is total and returns a known era for any string", () => {
    const known = new Set<string>(ERA_VALUES);
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.string({ unit: "binary" })), (s) => {
        expect(known.has(detectEra(s))).toBe(true);
      }),
    );
  });

  // REQ-3.8: same totality for 100 000-character strings. numRuns is 5 because long strings are slow.
  it("P1: is total for strings of 100 000 characters", () => {
    const known = new Set<string>(ERA_VALUES);
    fc.assert(
      fc.property(fc.string({ minLength: 100000, maxLength: 100000 }), (s) => {
        expect(s).toHaveLength(100000);
        expect(known.has(detectEra(s))).toBe(true);
      }),
      { numRuns: 5 },
    );
  });

  // REQ-1.7, 2.2, 3.9: Each gallery snippet is detected as its own era; the 3 new snippets match no other era.
  it("P2: each snippet belongs to its own era", () => {
    fc.assert(
      fc.property(galleryEntryArb, (entry) => {
        expect(detectEra(entry.snippet)).toBe(entry.era);
        if (["parse-cloud-code", "yahoo-pipes", "pebble-watchface"].includes(entry.id)) {
          expect(matchingEras(entry.snippet)).toEqual([entry.era]);
        }
      }),
    );
  });
});

describe("matchesKeyword properties", () => {
  const wordArb = fc.stringMatching(/^[A-Za-z0-9_]{1,6}$/);

  // REQ-3.1, 3.2, 3.10: A keyword embedded in a longer word does not match; surrounded by spaces it does.
  it("P3: keywords are whole-word", () => {
    fc.assert(
      fc.property(fc.constantFrom(...allKeywords), wordArb, (k, w) => {
        if (WORD_EDGE.test(k[0])) expect(matchesKeyword(w + k, k)).toBe(false);
        if (WORD_EDGE.test(k[k.length - 1])) expect(matchesKeyword(k + w, k)).toBe(false);
        expect(matchesKeyword(" " + k + " ", k)).toBe(true);
      }),
    );
  });
});

describe("resolveEra properties", () => {
  // REQ-6.1-6.4: Without a gallery match idea mode is generic and legacy mode is detectEra;
  // with a gallery match the entry's era wins in either mode.
  it("P4: is mode-aware", () => {
    fc.assert(
      fc.property(fc.string().filter(noGalleryMatch), (s) => {
        expect(resolveEra(s, "idea")).toEqual({ era: "generic", match: null });
        expect(resolveEra(s, "legacy")).toEqual({ era: detectEra(s), match: null });
      }),
    );
    fc.assert(
      fc.property(galleryEntryArb, modeArb, (entry, mode) => {
        expect(resolveEra(entry.snippet, mode).era).toBe(entry.era);
      }),
    );
  });
});

describe("gallery shape properties", () => {
  // REQ-1.1, 1.3: Every entry has born < died, a kebab-case id and a known era; new snippets are 10-25 lines, <= 1200 chars.
  it("P8: every entry is well formed", () => {
    fc.assert(
      fc.property(galleryEntryArb, (entry) => {
        expect(entry.born).toBeLessThan(entry.died);
        expect(entry.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        expect(ERA_VALUES).toContain(entry.era);
        if (["parse-cloud-code", "yahoo-pipes", "pebble-watchface"].includes(entry.id)) {
          const lines = entry.snippet.split("\n").length;
          expect(lines).toBeGreaterThanOrEqual(10);
          expect(lines).toBeLessThanOrEqual(25);
          expect(entry.snippet.length).toBeLessThanOrEqual(1200);
        }
      }),
    );
    expect(GALLERY).toHaveLength(8);
  });
});

describe("eraClass properties", () => {
  // REQ-2.1, 2.3: The CSS class is safe for selectors and different eras never share a class.
  it("P9: is safe and injective", () => {
    fc.assert(
      fc.property(eraArb, eraArb, (a, b) => {
        expect(eraClass(a)).toMatch(/^era-[a-z0-9-]+$/);
        if (eraClass(a) === eraClass(b)) expect(a).toBe(b);
      }),
    );
  });
});
