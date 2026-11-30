# Design Document: Proof of Resurrection

## Overview

Product tagline: "The afterlife of sunset platforms." This spec makes the afterlife testable: the spec model gains `properties`. Four consumers read them: the markdown renderer (`## Correctness Properties`), a starter-file generator (a behaviour-preservation test in every zip for every stack), the UI (Contract tab) and a browser proof runner (`fast-check` against pure reference cores). Everything new in `lib/` is pure; the only runtime I/O is the dynamic `import("fast-check")` in the client.

Decisions:

| Decision | Choice | Why |
|---|---|---|
| Where property code comes from | Model (or demo blueprint) writes `arbitraries` and `check` as text | One LLM call, no new request. The text is only inserted into generated files. |
| What the browser runs | Only reference cores committed in `lib/reborn/` | GhostWriter never evaluates model-written code. |
| What "verified" means | All properties of the reference core ran and passed in this session | Prevents a "verified" label on anything that did not run. |
| Link between proof and zip | `src/core.ts` in the demo zip is byte-identical to the reference core above a marker line | The verified code is the shipped code. A test enforces it. |
| `fast-check` in the app | Runtime `dependency`, dynamically imported on button press | Keeps it out of the first page load. |
| `fc.check` in `lib/proof.ts` | Allowed | `pbt.md` forbids `fc.check` in tests; the runner needs a result object, not an exception. |
| Python demo | A `py` variant per blueprint with `hypothesis` | Requirement 3.2 applies to demo mode too. |
| Every zip gets a test file | `contractFiles` always returns the stack's test file; with no valid property it is a placeholder with one skipped test | Owner requirement: tests/properties.test.ts (hypothesis for Python) in every zip for every stack. A skipped test keeps `npm test` green and states honestly that nothing was extracted. |
| `aws-sam` | Same TypeScript renderer; `package.json` comes from `aws-afterlife` and already lists `fast-check` | One renderer, one dependency list; `mergePackageJson` is skipped for this stack. |
| `fast-check` dependency | Added once by `fresh-graveyard` task 1 | Avoids two specs editing `package.json` for the same dependency. |
| nextjs demo starter | Same node layout as today plus the property test | The demo has never emitted an App Router project; changing that is out of scope. |

## Architecture

```mermaid
flowchart LR
  subgraph lib [lib/ pure]
    S["schema.ts\nSpecSchema + specJsonSchema\nproperties[]"]
    P["prompt.ts\nask for 3-5 properties"]
    C["contract.ts\nsanitizeProperties\nrenderPropertiesMd\nrenderTsPropertyTest / renderPyPropertyTest\nmergePackageJson, contractFiles"]
    MD["markdown.ts\ndesignMd + kiroFiles(pbt.md)"]
    DE["demo-entries.ts (+ py variant)\nproperties per blueprint"]
    R["reborn/<id>.ts + index.ts\ncore functions + proof properties"]
    PR["proof.ts\nrunProof, verdictText"]
  end
  subgraph app [app/]
    GW["GhostWriter.tsx\n🧪 Contract tab"]
    PP["ProofPanel.tsx\nRun proof button, live region"]
  end
  FC[("fast-check\ndynamic import")]
  S --> C
  P --> S
  DE --> S
  C --> MD
  MD --> ZIP[("zip: design.md,\ntests/properties.test.ts")]
  R --> PR
  PR --> PP
  FC --> PR
  GW --> PP
  S --> GW
  R -. same code as .-> ZIP
```

## Components and Interfaces

```typescript
// lib/schema.ts
const Property = z.object({
  id: z.string(), title: z.string(), statement: z.string(),
  requirements: z.array(z.string()), arbitraries: z.string(), check: z.string(),
});
export type Property = z.infer<typeof Property>;
// SpecSchema: add  properties: z.array(Property)
// specJsonSchema: add properties: arr(obj({ id: s, title: s, statement: s, requirements: arr(s), arbitraries: s, check: s }))
// InputSchema.stack is unchanged here (aws-afterlife adds "aws-sam").
export type Stack = ResurrectInput["stack"];
```

```typescript
// lib/contract.ts  (pure)
export const MAX_PROPERTIES = 6;
export function isWellFormed(p: Property): boolean;                       // 1.3, 1.5 checks
export function sanitizeProperties(props: Property[], valid: ReadonlySet<string>): Property[]; // 1.6
export function oneLine(s: string): string;                               // 3.6: strips \r\n, "*/", "`", "${"
export function renderPropertiesMd(props: Property[]): string;            // "" when empty
export function renderTsPropertyTest(props: Property[], coreImport?: string): string;   // empty list: placeholder with one it.skip, still imports fast-check
export function renderPyPropertyTest(props: Property[], coreModule?: string): string;  // empty list: placeholder with one pytest.mark.skip, still imports hypothesis
export function mergePackageJson(existing: string | undefined, base: object): string; // adds fast-check, keeps keys
export function contractFiles(spec: Spec, stack: Stack): Record<string, string>;
// always includes tests/properties.test.ts (nextjs, node-cli, aws-sam) or tests/test_properties.py (python-fastapi); placeholder when no properties

// lib/markdown.ts
export function designMd(s: Spec): string;     // inserts renderPropertiesMd after "## Error Handling"
export function kiroFiles(s: Spec): Record<string, string>; // + ".kiro/steering/pbt.md"
export function allFiles(s: Spec, stack?: Stack): Record<string, string>; // merges contractFiles; generated wins

// lib/safe.ts
export function sanitize(spec: Spec): Spec;    // also runs sanitizeProperties with requirementIds(spec)
```

```typescript
// lib/reborn/<id>.ts  (example shape: lib/reborn/parse-cloud-code.ts, under 80 lines)
export interface ScoreInput { playerName?: string; score: number }
export function beforeSave(o: ScoreInput): { ok: true } | { ok: false; error: string };
export function afterSave(player: { totalScore: number }, saved: ScoreInput): { totalScore: number };
export function purge<T extends { createdAt: number }>(scores: T[], cutoff: number): T[];
// --- proof properties (not shipped) ---
import type { RebornProperty } from "./types";
export const properties: RebornProperty[] = [ /* ids equal the demo spec's property ids */ ];

// lib/reborn/types.ts
export type FastCheck = typeof import("fast-check");
export interface RebornProperty<T extends unknown[] = any[]> {   // eslint-disable-line: tuple args are heterogeneous per property
  id: string;
  arbitraries: (fc: FastCheck) => { [K in keyof T]: import("fast-check").Arbitrary<T[K]> };
  holds: (...args: T) => boolean;
}
export interface RebornCore { id: string; properties: readonly RebornProperty[] }

// lib/reborn/index.ts
export const REBORN: Readonly<Record<string, RebornCore>>; // parse-cloud-code, yahoo-pipes, pebble-watchface, wap-snake

// lib/proof.ts
export type PropertyResult =
  | { id: string; state: "passed"; runs: number }
  | { id: string; state: "failed"; runs: number; counterexample: string; seed: number }
  | { id: string; state: "error"; message: string };
export interface ProofReport { entryId: string; results: PropertyResult[]; verified: boolean }
export interface ProofOptions {
  numRuns?: number;                 // default 100
  seed?: number;                    // default 42
  fc?: FastCheck;                   // injected for tests; default dynamic import
  yieldToUi?: () => Promise<void>;  // default: new Promise(r => setTimeout(r, 0))
  onResult?: (r: PropertyResult) => void;
}
export async function runProof(core: RebornCore, opts?: ProofOptions): Promise<ProofReport>;
export function resultLabel(r: PropertyResult): string;     // "✓ 100 runs passed" | "✗ failed after 7 runs: [..]" | "! error: ..."
export function verdictText(report: ProofReport | null): string; // "Not run" | "Verified against the reference core" | "Not verified: 1 of 3 failed"
```

```typescript
// app/components/GhostWriter.tsx
type Tab = "requirements" | "design" | "tasks" | "contract" | "code" | "before-after";
// tabLabel("contract") === "🧪 Contract"

// app/components/ProofPanel.tsx
interface ProofPanelProps { entry: GalleryEntry | null; specSource: "openai" | "demo" }
// state: { phase: "idle" | "running" | "done" | "engine-error"; results: PropertyResult[] }
// renders <button disabled={running}>▶ Run proof</button>,
// <div role="status" aria-live="polite" aria-busy={running}>…rows…</div>
```

## Data Models

Property example (Parse demo spec):

```json
{
  "id": "before-save-requires-player-name",
  "title": "beforeSave rejects a score without playerName",
  "statement": "For any score object, beforeSave accepts it if and only if playerName is a non-empty string.",
  "requirements": ["1.1"],
  "arbitraries": "fc.record({ playerName: fc.option(fc.string(), { nil: undefined }), score: fc.integer() })",
  "check": "(o) => core.beforeSave(o).ok === Boolean(o.playerName)"
}
```

Generated TypeScript test (output of `renderTsPropertyTest`):

```ts
import { describe, it } from "vitest";
import fc from "fast-check";
import * as core from "../src/core";

describe("correctness properties", () => {
  // Validates: Requirements 1.1
  it("before-save-requires-player-name: beforeSave rejects a score without playerName", () => {
    fc.assert(fc.property(
      fc.record({ playerName: fc.option(fc.string(), { nil: undefined }), score: fc.integer() }),
      (o) => core.beforeSave(o).ok === Boolean(o.playerName),
    ));
  });
});
```

Generated Python test (output of `renderPyPropertyTest`):

```python
from hypothesis import given, strategies as st
from app import core

# Validates: Requirements 1.1
@given(st.tuples(st.text(), st.integers()))
def test_before_save_requires_player_name(args):
    assert (lambda name, score: core.before_save(name, score) == bool(name))(*args)
```

Property conventions: an id is `[a-z0-9]+(-[a-z0-9]+)*`; Python test names replace `-` with `_`. Requirement ids use `"{story}.{criterion}"` from `requirementIds`.

Demo property sets (ids are the join key with `lib/reborn`):

| Entry | Property ids |
|---|---|
| `parse-cloud-code` | `before-save-requires-player-name`, `after-save-increments-once`, `purge-keeps-recent-scores` |
| `yahoo-pipes` | `filter-sort-stable-and-subset`, `truncate-bounds-length`, `filter-is-idempotent` |
| `pebble-watchface` | `time-fits-buffer`, `24h-round-trips`, `12h-hour-in-range` |
| `wap-snake` | `grows-by-one-per-food`, `no-cell-twice`, `head-stays-in-grid-or-dies` |
| `geocities-guestbook` (contract only) | `guestbook-newest-first`, `guestbook-rejects-empty-fields` |
| `winamp-playlist` (contract only) | `shuffle-is-permutation`, `m3u-round-trips` |
| `flash-game` (contract only) | `score-never-decreases`, `lives-never-negative` |
| `icq-buddy-list` (contract only) | `buddy-in-exactly-one-group`, `status-change-keeps-count` |

Marker line in each reference core: `// --- proof properties (not shipped) ---`. Everything above it is the shipped `src/core.ts`.

## Error Handling

- **Malformed model properties** are dropped by `sanitizeProperties`; the spec is still returned. An empty list hides the Correctness Properties section and the Contract tab shows "No contract extracted". The zip still contains the placeholder test file (one skipped test), so no stack ever ships without it.
- **Untrusted text in generated files:** `oneLine` removes line breaks, `*/`, backticks and `${` from `title` and `statement`. `arbitraries` and `check` are placed unmodified inside call parentheses; because the file is only written to a zip, a hostile string can at worst make the user's own test file fail to compile. The generator rejects strings longer than 400 characters or containing `import`, `require(`, `process.` or `eval(` (`isWellFormed`).
- **Engine load failure:** `runProof` returns without results and the panel shows "Could not load the test engine"; no row can read "passed".
- **Throwing property:** `try/catch` per property produces a `state: "error"` row and the loop continues.
- **Failing property:** `fc.check` returns `failed: true`; `counterexample` is formatted with `fc.stringify` and truncated at 300 characters.
- **Unknown gallery id:** `REBORN[id]` undefined means "Contract only, not run".
- **Stale results:** changing the input or running a new resurrection resets the panel state to `idle`.

## Correctness Properties

GhostWriter's own tests. Each is `fc.assert(fc.property(...))` with default 100 runs unless noted, in `tests/contract.property.test.ts`, `tests/reborn.property.test.ts`, `tests/proof.property.test.ts`, `tests/safe.property.test.ts` and `tests/demo.property.test.ts`, with shared arbitraries in `tests/arbitraries.ts` (`propertyArb`, `pathArb`, `specArb`, `outcomeArb`).

- **P1. Sanitised paths are safe.** For any string built from the segments `..`, `.`, `a`, `b`, empty, arbitrary text, joined with `/` or `\`, `safePath(p)` is `null` or a string with no `..` segment, no leading `/`, no `\` and not starting with `.kiro/`. _Validates: Requirements 7.2, 7.3_
- **P2. `sanitize` is idempotent and keeps requirements valid.** For any generated spec, `sanitize(sanitize(s))` deep-equals `sanitize(s)`; every surviving property has at least one requirement id and all ids are in `requirementIds`; at most 6 properties survive; ids are unique. Arbitrary: `specArb` with `propertyArb` including bogus ids. _Validates: Requirements 1.3, 1.4, 1.6, 7.3_
- **P3. Properties render one heading each.** For any list of well-formed properties, `renderPropertiesMd` contains exactly `n` lines starting with `### Property ` and exactly `n` lines starting with `_Validates: Requirements `; for the empty list it returns the empty string. _Validates: Requirements 2.2, 2.4_
- **P4. Section placement.** For any spec with at least one valid property, `designMd` contains exactly one `## Correctness Properties`, after `## Error Handling` and before `## Testing Strategy`; for a spec with none it contains none and equals the pre-feature rendering. `bundleMd` of the same spec has exactly one level-1 heading. _Validates: Requirements 2.1, 2.4, 2.5_
- **P5. Generated tests contain no injection.** For any property whose `title` and `statement` are arbitrary strings (including `\n`, `*/`, backticks and `${`), `renderTsPropertyTest` has the same number of lines as the render of the same properties with titles replaced by `"x"`, contains exactly `n` occurrences of `fc.assert(`, and no inserted title contains a line break. `renderPyPropertyTest` has exactly `n` `@given(` lines. For the empty list, both renderers return a placeholder with no `fc.assert(` and no `@given(`, and exactly one skipped test. _Validates: Requirements 3.1, 3.2, 3.5, 3.6, 3.11_
- **P6. `package.json` merge keeps keys.** For any JSON object `base` (string keys, scalar and nested values, optional `devDependencies`), `mergePackageJson(JSON.stringify(base), x)` contains every original key with its value, lists `fast-check` in `devDependencies`, and is idempotent. _Validates: Requirements 3.3_
- **P7. Generated test wins.** For any model `files` list that contains `tests/properties.test.ts` or `tests/test_properties.py` with arbitrary content, `allFiles` returns the generated content for those paths and exactly one entry each. _Validates: Requirements 3.7_
- **P8. Every gallery demo spec carries a valid contract.** For every `GalleryEntry` and each stack, `demoSpec(...)` passes `SpecSchema.parse` with 2 to 6 properties, each with at least one requirement id in `requirementIds(spec)`, unique ids, and `allFiles` contains the stack's property test file (stacks: `nextjs`, `node-cli`, `python-fastapi`, `aws-sam`). _Validates: Requirements 1.2, 1.3, 1.4, 3.1, 3.2, 3.9, 6.4, 7.3_
- **P9. `specJsonSchema` matches `SpecSchema`.** The keys of `SpecSchema.shape`, minus the documented derived fields (none in this spec), equal `specJsonSchema.required`; the `properties` item schema has `additionalProperties: false` and requires exactly the keys of the zod `Property` shape. (Example-based, because the shapes are finite.) _Validates: Requirements 1.2_
- **P10. Reference cores satisfy their own properties.** For every core in `REBORN` and each of its properties, `fc.assert(fc.property(...arbitraries(fc), holds))` passes with 100 runs. Arbitrary: `fc.constantFrom(...cores)` then per-property. _Validates: Requirements 5.1, 6.2_
- **P11. Properties are not vacuous.** For every core with a mutant in `tests/mutants/<id>.ts`, at least one property fails when run against the mutant (`expect(() => fc.assert(...)).toThrow()`). _Validates: Requirements 6.3_
- **P12. Demo contract and core stay in sync.** For every entry in `REBORN`, the property ids of the core equal the property ids of `demoSpec` for that entry, and the demo `src/core.ts` equals the text of `lib/reborn/<id>.ts` above the marker (file read in the test). _Validates: Requirements 6.1, 6.5_
- **P13. `runProof` verdict is honest.** For any array of outcomes `("pass" | "fail" | "throw")[]` (synthetic cores with constant properties), the report has one result per property in order, `verified === (outcomes.length > 0 && outcomes.every(o => o === "pass"))`, passed rows have `runs === numRuns`, failed rows have a non-empty counterexample, thrown rows have state `"error"`, and `verdictText` contains "Verified" if and only if `verified`. For `null` it returns "Not run". Arbitrary: `fc.array(fc.constantFrom("pass","fail","throw"), { maxLength: 6 })`. _Validates: Requirements 5.4, 5.5, 5.6, 5.7, 5.8_
- **P14. A broken engine never produces a pass.** When the injected `fc` import rejects, `runProof` rejects or returns `verified: false` with no `passed` result, for any core. _Validates: Requirements 5.12_
- **P16. Every stack, every spec source, gets a test file.** For any `specArb` spec (with 0 to 6 properties) and each stack in `nextjs`, `node-cli`, `python-fastapi`, `aws-sam`, `allFiles(spec, stack)` contains the stack's property test file exactly once; for the TypeScript stacks its text imports `fast-check`, for Python it imports `hypothesis`; for TypeScript stacks other than `aws-sam`, the merged `package.json` lists `fast-check` in `devDependencies`. _Validates: Requirements 3.1, 3.2, 3.3, 3.10, 3.11_
- **P15. Prompt budget.** `SYSTEM_PROMPT` mentions "properties" and its length grows by at most 400 characters compared with the previous constant (example-based, snapshot of the old length). _Validates: Requirements 1.8, 1.9_

Era totality (`detectEra` never throws and returns a member of `ERA_VALUES`) is property P1 of `fresh-graveyard` and is listed here only to satisfy requirement 7.3.
