import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { demoSpec } from "@/lib/demo";
import { ENTRY_BLUEPRINTS } from "@/lib/demo-entries";
import { requirementIds } from "@/lib/markdown";
import { SpecSchema } from "@/lib/schema";
import { galleryEntryArb, noGalleryMatch, stackArb } from "./arbitraries";

describe("gallery demo specs", () => {
  // REQ-4.1, 4.2, 4.8, 4.9: For every gallery entry and stack, demoSpec is valid, deterministic,
  // named after the blueprint and its epitaph states the born and died years.
  it("P5: are valid, deterministic and tailored", () => {
    fc.assert(
      fc.property(galleryEntryArb, stackArb, (entry, stack) => {
        const input = { text: entry.snippet, mode: "legacy" as const, stack };
        const spec = demoSpec(input);
        expect(() => SpecSchema.parse(spec)).not.toThrow();
        expect(spec).toEqual(demoSpec(input));
        expect(spec.projectName).toContain(ENTRY_BLUEPRINTS[entry.id].shortName);
        expect(spec.epitaph).toContain(String(entry.born));
        expect(spec.epitaph).toContain(String(entry.died));
      }),
    );
  });

  // REQ-4.7: Every task requirement id refers to an existing "story.criterion" id.
  it("P6: task requirement ids exist", () => {
    fc.assert(
      fc.property(galleryEntryArb, (entry) => {
        const spec = demoSpec({ text: entry.snippet, mode: "legacy", stack: "node-cli" });
        const ids = requirementIds(spec);
        for (const task of spec.tasks) for (const r of task.requirements) expect(ids.has(r)).toBe(true);
      }),
    );
  });

  // REQ-4.1, 4.10: Text that matches no gallery entry never gets a tailored spec.
  it("P7: non-gallery input gets the generic fallback", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 20 }).filter(noGalleryMatch), (text) => {
        const spec = demoSpec({ text, mode: "legacy", stack: "nextjs" });
        expect(spec.steering.product).toContain("a resurrected idea");
        expect(SpecSchema.safeParse(spec).success).toBe(true);
      }),
    );
  });

  // REQ-1.2, 5.6: No gallery demo spec mentions a dropped platform.
  it("P10: dropped platforms stay out of the copy", () => {
    fc.assert(
      fc.property(galleryEntryArb, (entry) => {
        const spec = demoSpec({ text: entry.snippet, mode: "legacy", stack: "nextjs" });
        expect(JSON.stringify(spec)).not.toMatch(/clippy|myspace|google reader/i);
      }),
    );
  });
});
