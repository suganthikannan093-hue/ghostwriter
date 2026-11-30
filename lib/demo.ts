import type { ResurrectInput, Spec } from "./schema";
import { slugify } from "./safe";
import { galleryMatch, type GalleryEntry, type GalleryId } from "./eras";
import { ENTRY_BLUEPRINTS } from "./demo-entries";
import { GENERIC_PY_PROPERTIES, genericPyFiles, pyVariant } from "./demo-entries-py";

/** Replace the Node/TypeScript wording of a blueprint with its Python equivalent. */
const pyText = (t: string) =>
  t.replace(/src\/core\.ts/g, "app/core.py").replace(/src\/index\.ts/g, "app/main.py").replace(/tests\/core\.test\.ts/g, "tests/test_properties.py")
    .replace(/\bcore\.ts\b/g, "core.py").replace(/\bindex\.ts\b/g, "main.py").replace(/\bstore\.ts\b/g, "store.py")
    .replace(/TypeScript/g, "Python").replace(/Node\.js/g, "Python").replace(/Vitest/g, "pytest").replace(/fast-check/g, "hypothesis");

const PY_TECH = "- Python 3.12, FastAPI\n- pytest and hypothesis for tests\n- No runtime dependencies beyond FastAPI";
const PY_STRUCTURE = "- app/core.py: pure logic, no I/O\n- app/main.py: small FastAPI entry point\n- tests/test_properties.py: property tests";

/** Offline demo: deterministic resurrection so the UI works with no API key. */
export function demoSpec(i: ResurrectInput): Spec {
  const matched = galleryMatch(i.text);
  if (matched) return buildEntrySpec(matched, i);
  return buildGenericSpec(i);
}

/** Build the tailored spec for a matched gallery entry from its blueprint. */
function buildEntrySpec(entry: GalleryEntry, i: ResurrectInput): Spec {
  const bp = ENTRY_BLUEPRINTS[entry.id as GalleryId];
  const projectName = `${bp.shortName} Reborn`;
  const years = `${entry.born}–${entry.died}`;
  const spec = {
    projectName,
    slug: slugify(projectName),
    tagline: `${entry.name} (${years}) risen again as typed, tested TypeScript.`,
    epitaph: `Here lies ${entry.name} (${years}). ${entry.causeOfDeath}`,
    revivalPlan: `GhostWriter read the ${entry.name} snippet, kept its behaviour as small pure functions, and wrote EARS requirements so Kiro can implement and test each piece one task at a time.`,
    intro: `${bp.intro}\n\n> ${i.text.slice(0, 280).replace(/\n/g, " ")}`,
    stories: bp.stories,
    design: bp.design,
    tasks: bp.tasks,
    steering: bp.steering,
    files: bp.files,
    properties: bp.properties,
  };
  if (i.stack !== "python-fastapi") return spec;
  const py = pyVariant(entry.id as GalleryId, entry.causeOfDeath);
  return pythonize(spec, py.files, py.properties);
}

/** Turn a TypeScript-flavoured spec into its Python (FastAPI + hypothesis) twin. */
function pythonize(spec: Spec, files: Spec["files"], properties: Spec["properties"]): Spec {
  return {
    ...spec,
    tagline: pyText(spec.tagline),
    revivalPlan: pyText(spec.revivalPlan),
    intro: pyText(spec.intro),
    design: {
      ...spec.design,
      overview: pyText(spec.design.overview),
      architecture: pyText(spec.design.architecture),
      components: spec.design.components.map((c) => ({ name: pyText(c.name), responsibility: pyText(c.responsibility) })),
      dataModel: pyText(spec.design.dataModel),
      errorHandling: pyText(spec.design.errorHandling),
      testing: pyText(spec.design.testing),
    },
    tasks: spec.tasks.map((t) => ({ ...t, title: pyText(t.title), details: t.details.map(pyText) })),
    steering: { product: spec.steering.product, tech: PY_TECH, structure: PY_STRUCTURE },
    files,
    properties,
  };
}

const GENERIC_ITEMS = "fc.array(fc.record({ id: fc.string(), title: fc.string(), done: fc.boolean(), createdAt: fc.string() }))";
const GENERIC_PROPERTIES: Spec["properties"] = [
  {
    id: "sort-never-loses-items", title: "Sorting never loses or adds items",
    statement: "For any list of items, sorting returns the same number of items.", requirements: ["2.2"],
    arbitraries: GENERIC_ITEMS, check: "(items) => core.sorted(items).length === items.length",
  },
  {
    id: "toggle-twice-is-identity", title: "Toggling an item twice restores it",
    statement: "For any list of items and any id, toggling the same id twice gives back the original list.", requirements: ["2.1"],
    arbitraries: `${GENERIC_ITEMS}, fc.string()`,
    check: "(items, id) => JSON.stringify(core.toggle(core.toggle(items, id), id)) === JSON.stringify(items)",
  },
];

/** Build the generic fallback spec for unrecognised input. */
function buildGenericSpec(i: ResurrectInput): Spec {
  const first = i.text.split(/\n/).map((l) => l.trim()).find(Boolean) ?? "Lost Idea";
  const name = first.replace(/[#*>`-]/g, "").trim().split(/\s+/).slice(0, 4).join(" ").replace(/\s+(for|a|an|the|of|to|and|with)$/i, "") || "Lost Idea";
  const projectName = `${name} Reborn`;
  const slug = slugify(projectName);
  const base: Spec = {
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
    properties: GENERIC_PROPERTIES,
    files: [
      { path: "package.json", content: JSON.stringify({ name: slug, version: "0.1.0", type: "module", scripts: { start: "tsx src/index.ts", test: "vitest run" }, devDependencies: { tsx: "^4.19.0", typescript: "^5.6.0", vitest: "^2.1.0" } }, null, 2) },
      { path: "README.md", content: `# ${projectName}\n\nResurrected by GhostWriter (demo mode).\n\n\`\`\`bash\nnpm install\nnpm start -- add "my first item"\nnpm test\n\`\`\`\n\nOpen this folder in Kiro: the spec lives in \`.kiro/specs/${slug}\`.\n` },
      { path: "src/core.ts", content: `export interface Item { id: string; title: string; done: boolean; createdAt: string }\n\nexport function addItem(items: Item[], title: string, now = new Date()): Item[] | { error: string } {\n  const t = title.trim();\n  if (!t) return { error: "Title is required" };\n  return [...items, { id: String(items.length + 1), title: t, done: false, createdAt: now.toISOString() }];\n}\n\nexport function toggle(items: Item[], id: string): Item[] {\n  return items.map((i) => (i.id === id ? { ...i, done: !i.done } : i));\n}\n\nexport function sorted(items: Item[]): Item[] {\n  return [...items.filter((i) => !i.done), ...items.filter((i) => i.done)];\n}\n` },
      { path: "src/store.ts", content: `import { existsSync, readFileSync, writeFileSync } from "node:fs";\nimport type { Item } from "./core";\n\nconst FILE = "items.json";\n\nexport function load(): Item[] {\n  if (!existsSync(FILE)) return [];\n  try { return JSON.parse(readFileSync(FILE, "utf8")); }\n  catch { console.warn("Corrupt store, starting fresh"); return []; }\n}\n\nexport function save(items: Item[]): void {\n  writeFileSync(FILE, JSON.stringify(items, null, 2));\n}\n` },
      { path: "src/index.ts", content: `import { addItem, sorted, toggle } from "./core";\nimport { load, save } from "./store";\n\nconst [cmd, ...rest] = process.argv.slice(2);\nlet items = load();\nif (cmd === "add") {\n  const r = addItem(items, rest.join(" "));\n  if ("error" in r) { console.error(r.error); process.exit(1); }\n  items = r;\n} else if (cmd === "done") items = toggle(items, rest[0]);\nsave(items);\nfor (const i of sorted(items)) console.log(\`\${i.done ? "[x]" : "[ ]"} \${i.id}. \${i.title}\`);\n` },
      { path: "tests/core.test.ts", content: `import { describe, expect, it } from "vitest";\nimport { addItem, sorted, toggle, type Item } from "../src/core";\n\ndescribe("core", () => {\n  it("rejects empty titles", () => expect(addItem([], "  ")).toEqual({ error: "Title is required" }));\n  it("adds and toggles", () => {\n    const items = addItem([], "ghost") as Item[];\n    expect(toggle(items, "1")[0].done).toBe(true);\n  });\n  it("sort never loses items", () => {\n    let items: Item[] = [];\n    for (let n = 0; n < 20; n++) items = addItem(items, "x" + n) as Item[];\n    items = toggle(items, "3");\n    expect(sorted(items)).toHaveLength(20);\n  });\n});\n` },
    ],
  };
  return i.stack === "python-fastapi" ? pythonize(base, genericPyFiles(projectName), GENERIC_PY_PROPERTIES) : base;
}
