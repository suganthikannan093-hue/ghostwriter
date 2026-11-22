import type { ResurrectInput, Spec } from "./schema";
import { slugify } from "./safe";
import { GALLERY } from "./eras";

/** Offline demo: deterministic resurrection so the UI works with no API key. */
export function demoSpec(i: ResurrectInput): Spec {
  // Check if the input matches a gallery entry (by snippet prefix — first 40 chars)
  const matched = GALLERY.find((e) => {
    const prefix = e.snippet.slice(0, 40).trim();
    return prefix.length > 0 && i.text.includes(prefix);
  });

  if (matched) {
    return buildEntrySpec(matched, i);
  }

  return buildGenericSpec(i);
}

/**
 * Returns the eraTag with any trailing " era" (case-insensitive) stripped,
 * so callers can safely append " era" or "-era" without doubling the word.
 * e.g. "Flash Era" → "Flash", "Late 90s" → "Late 90s"
 */
function normaliseEraTag(tag: string): string {
  return tag.replace(/\s+era$/i, "");
}

/** Build a tailored spec for a matched gallery entry. */
function buildEntrySpec(entry: typeof GALLERY[number], i: ResurrectInput): Spec {
  const projectName = `${entry.name} Reborn`;
  const slug = slugify(projectName);
  const eraLabel = normaliseEraTag(entry.eraTag);
  return {
    projectName,
    slug,
    tagline: `Resurrecting ${entry.name} from the ${eraLabel} era into a modern, maintainable codebase.`,
    epitaph: `Here lies ${entry.name} (${entry.born}–${entry.died}). ${entry.causeOfDeath}`,
    revivalPlan: `GhostWriter extracted the original ${entry.eraTag} patterns from the ${entry.name} snippet, translated them into typed modern equivalents, and produced EARS requirements so Kiro can implement each piece one task at a time.`,
    intro: `This spec resurrects ${entry.name} — a relic of the ${eraLabel} era — into a buildable modern project:\n\n> ${i.text.slice(0, 280).replace(/\n/g, " ")}`,
    stories: [
      {
        title: `Revive core ${entry.name} functionality`,
        story: `As a developer, I want to implement the core ${entry.name} features in modern code, so that the original behaviour is preserved without the legacy dependencies.`,
        criteria: [
          `WHEN the system initialises THEN it SHALL load and display the core ${entry.name} data`,
          `IF the original data format is provided THEN the system SHALL parse it correctly`,
          `WHEN the core action is performed THEN the system SHALL respond as the original ${entry.name} would`,
        ],
      },
      {
        title: "Provide a modern data layer",
        story: `As a maker, I want the ${entry.name} data persisted in a modern format, so that it survives restarts and is easy to migrate.`,
        criteria: [
          "WHEN data is saved THEN the system SHALL write a type-safe JSON structure",
          "WHEN the app starts THEN the system SHALL load previously saved data",
          "IF stored data is corrupt THEN the system SHALL start with defaults and log a warning",
        ],
      },
      {
        title: "Expose a usable interface",
        story: `As a user, I want to interact with the revived ${entry.name} through a clean interface, so that it feels modern while honouring its origins.`,
        criteria: [
          "WHEN the user performs the primary action THEN the system SHALL respond within 200 ms",
          "WHEN input is invalid THEN the system SHALL show a clear error message",
          "WHEN the system is idle THEN it SHALL display current state clearly",
        ],
      },
    ],
    design: {
      overview: `${projectName} is a modern TypeScript reimplementation of the ${eraLabel}-era ${entry.name}. It preserves the original core loop while replacing obsolete dependencies with typed, testable equivalents.`,
      architecture: `\`\`\`mermaid\nflowchart LR\n  UI[CLI / Web UI] --> Core[core.ts — ${entry.name} logic]\n  Core --> Store[(JSON store)]\n  Core --> Parser[parser.ts — legacy format reader]\n\`\`\``,
      components: [
        { name: "core.ts", responsibility: `Pure ${entry.name} business logic — the original behaviour, re-implemented in TypeScript.` },
        { name: "parser.ts", responsibility: `Reads the original ${entry.eraTag} data format and converts it to the modern internal type.` },
        { name: "store.ts", responsibility: "Load/save state as JSON with corrupt-data fallback." },
        { name: "index.ts", responsibility: "Entry point wiring the UI to core functions." },
      ],
      dataModel: `\`Item { id: string; title: string; data: unknown; createdAt: string; source: "${entry.eraTag}" }\``,
      errorHandling: "Parse errors return typed error values; storage corruption falls back to empty state with a console warning.",
      testing: `Vitest unit tests for core functions; parser test verifying authentic ${entry.eraTag} snippet round-trips correctly.`,
    },
    tasks: [
      {
        title: `Set up project and define ${entry.name} types`,
        details: [`Create package.json and tsconfig for a typed ${entry.name} revival`, `Define the core data interface based on ${entry.eraTag} patterns`, "Export types from core.ts"],
        requirements: ["1.1"],
      },
      {
        title: `Implement the ${entry.name} parser`,
        details: [`Parse the original ${entry.eraTag} data format`, "Return typed objects or typed errors", "Handle edge cases from the original format"],
        requirements: ["1.1", "1.2"],
      },
      {
        title: "Implement core logic and state management",
        details: ["Pure functions matching the original behaviour", "No legacy runtime dependencies"],
        requirements: ["1.3", "2.1"],
      },
      {
        title: "Add JSON persistence",
        details: ["Atomic write to avoid corrupt state", "Fallback to defaults on corrupt file"],
        requirements: ["2.1", "2.2", "2.3"],
      },
      {
        title: "Write unit and integration tests",
        details: [`Cover the ${entry.name} parser with the authentic snippet`, "Property-style test: parsing never loses items", "Test corrupt-storage fallback"],
        requirements: ["1.1", "2.3", "3.1"],
      },
    ],
    steering: {
      product: `- ${projectName}: a resurrected ${entry.eraTag} classic\n- Users: developers modernising legacy ${entry.eraTag} codebases\n- Preserve the original spirit; ship a working core loop first`,
      tech: "- TypeScript strict, Node 20\n- Vitest for tests\n- No runtime dependencies beyond Node built-ins",
      structure: `- src/core.ts — pure ${entry.name} logic\n- src/parser.ts — legacy format reader\n- src/store.ts — JSON I/O\n- src/index.ts — entry point\n- tests/*.test.ts`,
    },
    files: [
      {
        path: "package.json",
        content: JSON.stringify({
          name: slug,
          version: "0.1.0",
          type: "module",
          scripts: { start: "tsx src/index.ts", test: "vitest run" },
          devDependencies: { tsx: "^4.19.0", typescript: "^5.6.0", vitest: "^2.1.0" },
        }, null, 2),
      },
      {
        path: "README.md",
        content: `# ${projectName}\n\nResurrected by GhostWriter (demo mode) from the ${eraLabel} era.\n\n> ${entry.causeOfDeath}\n\n\`\`\`bash\nnpm install\nnpm start\nnpm test\n\`\`\`\n\nOpen this folder in Kiro: the spec lives in \`.kiro/specs/${slug}\`.\n`,
      },
      {
        path: "src/core.ts",
        content: `export interface Item {\n  id: string;\n  title: string;\n  done: boolean;\n  createdAt: string;\n  source: string;\n}\n\nexport function addItem(items: Item[], title: string, now = new Date()): Item[] | { error: string } {\n  const t = title.trim();\n  if (!t) return { error: "Title is required" };\n  return [...items, { id: String(items.length + 1), title: t, done: false, createdAt: now.toISOString(), source: "${entry.eraTag}" }];\n}\n\nexport function toggle(items: Item[], id: string): Item[] {\n  return items.map((it) => (it.id === id ? { ...it, done: !it.done } : it));\n}\n\nexport function sorted(items: Item[]): Item[] {\n  return [...items.filter((it) => !it.done), ...items.filter((it) => it.done)];\n}\n`,
      },
      {
        path: "src/store.ts",
        content: `import { existsSync, readFileSync, writeFileSync } from "node:fs";\nimport type { Item } from "./core";\n\nconst FILE = "items.json";\n\nexport function load(): Item[] {\n  if (!existsSync(FILE)) return [];\n  try { return JSON.parse(readFileSync(FILE, "utf8")); }\n  catch { console.warn("Corrupt store, starting fresh"); return []; }\n}\n\nexport function save(items: Item[]): void {\n  writeFileSync(FILE, JSON.stringify(items, null, 2));\n}\n`,
      },
      {
        path: "src/index.ts",
        content: `import { addItem, sorted, toggle } from "./core";\nimport { load, save } from "./store";\n\nconst [cmd, ...rest] = process.argv.slice(2);\nlet items = load();\nif (cmd === "add") {\n  const r = addItem(items, rest.join(" "));\n  if ("error" in r) { console.error(r.error); process.exit(1); }\n  items = r;\n} else if (cmd === "done") items = toggle(items, rest[0]);\nsave(items);\nfor (const it of sorted(items)) console.log(\`\${it.done ? "[x]" : "[ ]"} \${it.id}. \${it.title}\`);\n`,
      },
      {
        path: "tests/core.test.ts",
        content: `import { describe, expect, it } from "vitest";\nimport { addItem, sorted, toggle, type Item } from "../src/core";\n\ndescribe("core", () => {\n  it("rejects empty titles", () => expect(addItem([], "  ")).toEqual({ error: "Title is required" }));\n  it("adds and toggles", () => {\n    const items = addItem([], "${entry.name}") as Item[];\n    expect(toggle(items, "1")[0].done).toBe(true);\n  });\n  it("sort never loses items", () => {\n    let items: Item[] = [];\n    for (let n = 0; n < 20; n++) items = addItem(items, "x" + n) as Item[];\n    items = toggle(items, "3");\n    expect(sorted(items)).toHaveLength(20);\n  });\n});\n`,
      },
    ],
  };
}

/** Build the generic fallback spec for unrecognised input. */
function buildGenericSpec(i: ResurrectInput): Spec {
  const first = i.text.split(/\n/).map((l) => l.trim()).find(Boolean) ?? "Lost Idea";
  const name = first.replace(/[#*>`-]/g, "").trim().split(/\s+/).slice(0, 4).join(" ").replace(/\s+(for|a|an|the|of|to|and|with)$/i, "") || "Lost Idea";
  const projectName = `${name} Reborn`;
  const slug = slugify(projectName);
  return {
    projectName, slug,
    tagline: "Back from the dead, now with a spec and a test suite.",
    epitaph: i.mode === "legacy" ? "Here lies a technology the world outgrew before it finished loading." : "Here lies an idea that died in a notes app, waiting for a weekend that never came.",
    revivalPlan: "GhostWriter extracted the core intent from the notes, turned it into EARS requirements, and generated a small typed starter so Kiro can implement the tasks one by one.",
    intro: `This spec resurrects the following notes into a buildable product:\n\n> ${i.text.slice(0, 280).replace(/\n/g, " ")}`,
    stories: [
      { title: "Capture items", story: "As a user, I want to add an item with a title, so that my ideas are saved.", criteria: ["WHEN the user submits a non-empty title THEN the system SHALL store the item and show it in the list", "IF the title is empty THEN the system SHALL reject it and show a validation message"] },
      { title: "List and complete", story: "As a user, I want to mark items done, so that I can track progress.", criteria: ["WHEN the user toggles an item THEN the system SHALL flip its done state", "The system SHALL list open items before completed ones"] },
      { title: "Persist", story: "As a user, I want my items to survive a restart, so that nothing dies again.", criteria: ["WHEN the app starts THEN the system SHALL load previously saved items", "IF stored data is corrupt THEN the system SHALL start with an empty list and log a warning"] },
    ],
    design: {
      overview: `${projectName} is a minimal, typed item tracker generated as a starting point.`,
      architecture: "```mermaid\nflowchart LR\n  UI[CLI / UI] --> Core[core.ts]\n  Core --> Store[(JSON file)]\n```",
      components: [{ name: "core.ts", responsibility: "Pure functions to add, toggle and sort items." }, { name: "store.ts", responsibility: "Load/save items as JSON." }, { name: "index.ts", responsibility: "Entry point wiring input to core." }],
      dataModel: "`Item { id: string; title: string; done: boolean; createdAt: string }`",
      errorHandling: "Validation errors are returned as values; corrupt storage falls back to an empty list.",
      testing: "Vitest unit tests for core functions; property-style test that sorting never loses items.",
    },
    tasks: [
      { title: "Set up project and Item type", details: ["Create package.json and tsconfig", "Define Item interface"], requirements: ["1.1"] },
      { title: "Implement addItem with validation", details: ["Reject empty titles"], requirements: ["1.1", "1.2"] },
      { title: "Implement toggle and sort", details: ["Open items first"], requirements: ["2.1", "2.2"] },
      { title: "Add JSON persistence", details: ["Fallback on corrupt file"], requirements: ["3.1", "3.2"] },
      { title: "Write unit tests", details: ["Cover each acceptance criterion"], requirements: ["1.1", "2.1", "3.2"] },
    ],
    steering: {
      product: `- ${projectName}: a resurrected idea\n- Users: solo makers\n- Keep scope tiny; ship the core loop first`,
      tech: "- TypeScript strict, Node 20\n- Vitest for tests\n- No runtime dependencies",
      structure: "- src/core.ts pure logic\n- src/store.ts I/O\n- src/index.ts entry\n- tests/*.test.ts",
    },
    files: [
      { path: "package.json", content: JSON.stringify({ name: slug, version: "0.1.0", type: "module", scripts: { start: "tsx src/index.ts", test: "vitest run" }, devDependencies: { tsx: "^4.19.0", typescript: "^5.6.0", vitest: "^2.1.0" } }, null, 2) },
      { path: "README.md", content: `# ${projectName}\n\nResurrected by GhostWriter (demo mode).\n\n\`\`\`bash\nnpm install\nnpm start -- add "my first item"\nnpm test\n\`\`\`\n\nOpen this folder in Kiro: the spec lives in \`.kiro/specs/${slug}\`.\n` },
      { path: "src/core.ts", content: `export interface Item { id: string; title: string; done: boolean; createdAt: string }\n\nexport function addItem(items: Item[], title: string, now = new Date()): Item[] | { error: string } {\n  const t = title.trim();\n  if (!t) return { error: "Title is required" };\n  return [...items, { id: String(items.length + 1), title: t, done: false, createdAt: now.toISOString() }];\n}\n\nexport function toggle(items: Item[], id: string): Item[] {\n  return items.map((i) => (i.id === id ? { ...i, done: !i.done } : i));\n}\n\nexport function sorted(items: Item[]): Item[] {\n  return [...items.filter((i) => !i.done), ...items.filter((i) => i.done)];\n}\n` },
      { path: "src/store.ts", content: `import { existsSync, readFileSync, writeFileSync } from "node:fs";\nimport type { Item } from "./core";\n\nconst FILE = "items.json";\n\nexport function load(): Item[] {\n  if (!existsSync(FILE)) return [];\n  try { return JSON.parse(readFileSync(FILE, "utf8")); }\n  catch { console.warn("Corrupt store, starting fresh"); return []; }\n}\n\nexport function save(items: Item[]): void {\n  writeFileSync(FILE, JSON.stringify(items, null, 2));\n}\n` },
      { path: "src/index.ts", content: `import { addItem, sorted, toggle } from "./core";\nimport { load, save } from "./store";\n\nconst [cmd, ...rest] = process.argv.slice(2);\nlet items = load();\nif (cmd === "add") {\n  const r = addItem(items, rest.join(" "));\n  if ("error" in r) { console.error(r.error); process.exit(1); }\n  items = r;\n} else if (cmd === "done") items = toggle(items, rest[0]);\nsave(items);\nfor (const i of sorted(items)) console.log(\`\${i.done ? "[x]" : "[ ]"} \${i.id}. \${i.title}\`);\n` },
      { path: "tests/core.test.ts", content: `import { describe, expect, it } from "vitest";\nimport { addItem, sorted, toggle, type Item } from "../src/core";\n\ndescribe("core", () => {\n  it("rejects empty titles", () => expect(addItem([], "  ")).toEqual({ error: "Title is required" }));\n  it("adds and toggles", () => {\n    const items = addItem([], "ghost") as Item[];\n    expect(toggle(items, "1")[0].done).toBe(true);\n  });\n  it("sort never loses items", () => {\n    let items: Item[] = [];\n    for (let n = 0; n < 20; n++) items = addItem(items, "x" + n) as Item[];\n    items = toggle(items, "3");\n    expect(sorted(items)).toHaveLength(20);\n  });\n});\n` },
    ],
  };
}
