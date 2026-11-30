import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { demoSpec } from "@/lib/demo";
import { ENTRY_BLUEPRINTS } from "@/lib/demo-entries";
import { allFiles, requirementIds } from "@/lib/markdown";
import { SpecSchema } from "@/lib/schema";
import { sanitize } from "@/lib/safe";
import { REBORN } from "@/lib/reborn";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GALLERY } from "@/lib/eras";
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

const MARKER = "// --- proof properties (not shipped) ---\n";
const testFileFor = (stack: string) => (stack === "python-fastapi" ? "tests/test_properties.py" : "tests/properties.test.ts");

describe("gallery demo contracts", () => {
  // REQ-1.2, 1.3, 1.4, 3.1, 3.2, 3.9, 6.4: For every gallery entry and stack, the demo spec carries 2 to 6 valid,
  // unique properties that sanitize keeps unchanged, and allFiles contains the stack's test file.
  it("P8: every gallery demo spec carries a valid contract", () => {
    fc.assert(
      fc.property(galleryEntryArb, stackArb, (entry, stack) => {
        const spec = demoSpec({ text: entry.snippet, mode: "legacy", stack });
        expect(() => SpecSchema.parse(spec)).not.toThrow();
        expect(spec.properties.length).toBeGreaterThanOrEqual(2);
        expect(spec.properties.length).toBeLessThanOrEqual(6);
        expect(new Set(spec.properties.map((p) => p.id)).size).toBe(spec.properties.length);
        const ids = requirementIds(spec);
        for (const p of spec.properties) {
          expect(p.requirements.length).toBeGreaterThan(0);
          for (const r of p.requirements) expect(ids.has(r)).toBe(true);
        }
        expect(sanitize(spec).properties).toEqual(spec.properties);
        const files = allFiles(spec, stack);
        expect(files[testFileFor(stack)]).toContain(spec.properties[0].id.replace(/-/g, stack === "python-fastapi" ? "_" : "-"));
        if (stack === "python-fastapi") {
          expect(files["app/core.py"]).toBeTruthy();
          expect(files["src/core.ts"]).toBeUndefined();
        } else {
          expect(files["src/core.ts"]).toBeTruthy();
        }
      }),
    );
  });

  // REQ-1.2, 3.10: The generic fallback also carries a valid contract on every stack.
  it("generic fallback carries a valid contract", () => {
    fc.assert(
      fc.property(stackArb, (stack) => {
        const spec = demoSpec({ text: "plant swap app for neighbours, never finished", mode: "idea", stack });
        expect(spec.properties).toHaveLength(2);
        expect(sanitize(spec).properties).toEqual(spec.properties);
        expect(allFiles(spec, stack)[testFileFor(stack)]).toBeTruthy();
      }),
    );
  });

  // REQ-6.1, 6.5: For every reference core, its property ids equal the demo spec's property ids, and the demo
  // src/core.ts is byte-identical to the part of lib/reborn/<id>.ts above the marker line.
  it("P12: demo contract and core stay in sync", () => {
    fc.assert(
      fc.property(fc.constantFrom(...Object.keys(REBORN)), stackArb.filter((s) => s !== "python-fastapi"), (id, stack) => {
        const entry = GALLERY.find((e) => e.id === id)!;
        const spec = demoSpec({ text: entry.snippet, mode: "legacy", stack });
        expect(REBORN[id].properties.map((p) => p.id).sort()).toEqual(spec.properties.map((p) => p.id).sort());
        const source = readFileSync(join(__dirname, "..", "lib", "reborn", `${id}.ts`), "utf8");
        expect(source).toContain(MARKER);
        expect(spec.files.find((f) => f.path === "src/core.ts")?.content).toBe(source.split(MARKER)[0]);
      }),
    );
  });

  // REQ-6.6: Reference cores stay pure: no app, react or node imports above the marker, only `import type` for fast-check.
  it("reference cores import nothing at runtime", () => {
    for (const id of Object.keys(REBORN)) {
      const source = readFileSync(join(__dirname, "..", "lib", "reborn", `${id}.ts`), "utf8");
      expect(source).not.toMatch(/from\s+["'](react|node:|@\/app|\.\.\/app)/);
      expect(source).not.toMatch(/Math\.random|new Date|Date\.now/);
      expect(source.split("\n").length).toBeLessThan(80);
    }
  });
});
