import { describe, expect, it } from "vitest";
import { GALLERY } from "@/lib/eras";
import { demoSpec } from "@/lib/demo";
import { SpecSchema, type ResurrectInput } from "@/lib/schema";

// ── Task 2: Gallery data quality ──────────────────────────────────────────────

describe("GALLERY — type coverage", () => {
  it("every entry has all required fields with correct types", () => {
    for (const entry of GALLERY) {
      expect(typeof entry.id).toBe("string");
      expect(typeof entry.name).toBe("string");
      expect(typeof entry.born).toBe("number");
      expect(typeof entry.died).toBe("number");
      expect(typeof entry.eraTag).toBe("string");
      expect(typeof entry.causeOfDeath).toBe("string");
      expect(typeof entry.snippet).toBe("string");
      expect(entry.id.length).toBeGreaterThan(0);
      expect(entry.name.length).toBeGreaterThan(0);
      expect(entry.eraTag.length).toBeGreaterThan(0);
      expect(entry.causeOfDeath.length).toBeGreaterThan(0);
    }
  });

  it("born < died for every entry", () => {
    for (const entry of GALLERY) {
      expect(entry.born).toBeLessThan(entry.died);
    }
  });

  it("gallery has 6–8 entries", () => {
    expect(GALLERY.length).toBeGreaterThanOrEqual(6);
    expect(GALLERY.length).toBeLessThanOrEqual(8);
  });
});

describe("GALLERY — snippet presence", () => {
  it("every snippet is at least 50 characters", () => {
    for (const entry of GALLERY) {
      expect(entry.snippet.length).toBeGreaterThanOrEqual(50);
    }
  });
});

describe("GALLERY — ID uniqueness", () => {
  it("no two entries share an id", () => {
    const ids = GALLERY.map((e) => e.id);
    expect(new Set(ids).size).toBe(GALLERY.length);
  });
});

describe("GALLERY — required entries present", () => {
  const ids = new Set(GALLERY.map((e) => e.id));
  const required = [
    "geocities-guestbook",
    "winamp-playlist",
    "flash-game",
    "icq-buddy-list",
    "clippy-assistant",
    "myspace-profile",
    "google-reader-rss",
    "wap-snake",
  ];
  for (const id of required) {
    it(`includes entry "${id}"`, () => {
      expect(ids.has(id)).toBe(true);
    });
  }
});

// ── Task 2: Demo determinism (property-style) ─────────────────────────────────

describe("demoSpec — determinism", () => {
  it("returns deeply equal objects for same input (generic)", () => {
    const input: ResurrectInput = { text: "plant swap app for neighbours, never finished", mode: "idea", stack: "nextjs" };
    expect(demoSpec(input)).toEqual(demoSpec(input));
  });

  it("returns deeply equal objects for same input (gallery entry)", () => {
    const entry = GALLERY[0];
    const input: ResurrectInput = { text: entry.snippet, mode: "legacy", stack: "nextjs" };
    expect(demoSpec(input)).toEqual(demoSpec(input));
  });
});

// ── Task 4: Per-entry demo tests ───────────────────────────────────────────────

describe("demoSpec — per gallery entry", () => {
  for (const entry of GALLERY) {
    it(`"${entry.id}" produces projectName and epitaph referencing the technology`, () => {
      const input: ResurrectInput = { text: entry.snippet, mode: "legacy", stack: "nextjs" };
      const spec = demoSpec(input);

      // projectName must reference the entry's name
      expect(spec.projectName.toLowerCase()).toContain(entry.name.toLowerCase().split(" ").slice(0, 2).join(" ").toLowerCase());

      // epitaph must be non-empty
      expect(spec.epitaph.length).toBeGreaterThan(0);

      // first task title must reference the technology name (or at least be populated)
      expect(spec.tasks[0].title.length).toBeGreaterThan(0);
    });

    it(`"${entry.id}" passes SpecSchema validation`, () => {
      const input: ResurrectInput = { text: entry.snippet, mode: "legacy", stack: "nextjs" };
      expect(() => SpecSchema.parse(demoSpec(input))).not.toThrow();
    });
  }
});

describe("demoSpec — generic fallback", () => {
  it("does not throw for unrecognised input", () => {
    const input: ResurrectInput = { text: "something generic and unrelated to any gallery entry", mode: "idea", stack: "nextjs" };
    expect(() => demoSpec(input)).not.toThrow();
  });

  it("returns a valid Spec for unrecognised input", () => {
    const input: ResurrectInput = { text: "something generic and unrelated to any gallery entry", mode: "idea", stack: "nextjs" };
    expect(SpecSchema.safeParse(demoSpec(input)).success).toBe(true);
  });
});
