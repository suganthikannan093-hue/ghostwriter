# Requirements Document

## Introduction

Proof of Resurrection adds a **behavioural contract** to every resurrection, in service of the product tagline **"The afterlife of sunset platforms."** (the secondary line "When a platform dies, its behaviour shouldn't." may appear in the README and pitch). Each `Spec` gains a `properties` list. A property is a correctness property extracted from the dead artefact (for example Parse: "`beforeSave` rejects a score object without `playerName`"; Pipes: "filter then sort is order-stable and never adds items"; Snake: "length grows by exactly 1 per food and the snake never occupies a cell twice"), linked to the EARS requirement ids it validates.

The contract appears in four places: the generated `design.md` (`## Correctness Properties`), a behaviour-preservation test in **every generated zip for every stack** (`tests/properties.test.ts` with `fast-check` as a devDependency; `tests/test_properties.py` with `hypothesis` for `python-fastapi`), a new `🧪 Contract` tab in the UI, and a **Proof of Resurrection** panel that runs the properties in the browser with `fast-check` against a small pure reference implementation (`lib/reborn/<id>.ts`). The panel only claims "verified" for properties that really ran. GhostWriter's own tests also move from hand-rolled loops to real `fast-check` properties.

Depends on `.kiro/specs/fresh-graveyard` (8 gallery ids, `requirementIds`, `lib/demo-entries.ts`, and the `fast-check` dependency and `tests/arbitraries.ts`, which that spec adds once). Reference cores are required for `parse-cloud-code`, `yahoo-pipes`, `pebble-watchface` and `wap-snake`; the other four gallery entries (`geocities-guestbook`, `winamp-playlist`, `flash-game`, `icq-buddy-list`) ship a contract without a core and are labelled "contract only, not run".

Honesty boundary: GhostWriter never executes model-written code. The browser runs only reference cores that are committed in this repository. Property code in generated zips is text that the user runs on their own machine.

## Requirements

### Requirement 1: Properties in the Spec model

**User Story:** As a maker, I want the spec to include testable behaviour, so that a rewrite can be checked against the original's rules and not only against a feature list.

#### Acceptance Criteria

1.1. `Spec` SHALL contain `properties: { id: string; title: string; statement: string; requirements: string[]; arbitraries: string; check: string }[]`.
1.2. `SpecSchema` (zod), `specJsonSchema` (OpenAI strict schema) and every demo spec SHALL be updated in the same change, with every property field required and no additional properties.
1.3. `property.id` SHALL be kebab-case and unique within a spec; `title` SHALL be at most 80 characters; `statement` SHALL be one plain-English sentence starting with "For any" or "For every".
1.4. `property.requirements` SHALL contain at least one id, and every id SHALL exist in `requirementIds(spec)`.
1.5. `property.arbitraries` SHALL be a comma-separated list of `fast-check` arbitrary expressions (TypeScript stacks) or `hypothesis` strategy expressions (`python-fastapi`), and `property.check` SHALL be a function expression over the generated values that returns a boolean.
1.6. WHEN `sanitize` runs THEN it SHALL drop any property that fails 1.3 to 1.5, SHALL cap the list at 6 properties, and SHALL remove unknown requirement ids from `requirements`, dropping the property if none remain.
1.7. IF the model returns no valid property THEN the system SHALL still return the spec, SHALL omit the `## Correctness Properties` section, SHALL show "No contract extracted" in the Contract tab, SHALL NOT show any "verified" claim, and the zip SHALL still contain the property test file as a placeholder (see 3.11).
1.8. WHEN the LLM is called THEN the system prompt SHALL ask for 3 to 5 properties tied to requirement ids, written in the starter's language, in the same single call (no second request).
1.9. `lib/prompt.ts` SHALL stay short: the property instruction SHALL add at most 3 lines to `SYSTEM_PROMPT`.

### Requirement 2: Contract rendered in design.md

**User Story:** As a Kiro user, I want the properties in `design.md` in the same shape Kiro uses for its own specs, so that Kiro can implement against them.

#### Acceptance Criteria

2.1. WHEN a spec has at least one property THEN `designMd` SHALL emit a `## Correctness Properties` section after `## Error Handling` and before `## Testing Strategy`.
2.2. Each property SHALL render as `### Property N: {title}`, then the statement, then a line `_Validates: Requirements 1.1, 2.3_`.
2.3. The section SHALL start with one sentence saying that each property is checked with a property-based test in `tests/properties.test.ts`.
2.4. WHEN a spec has no property THEN `designMd` SHALL render exactly as before this feature.
2.5. `bundleMd` SHALL include the section through `designMd` with no separate code path, and the bundle SHALL still contain exactly one level-1 heading.

### Requirement 3: Behaviour-preservation tests in every generated zip

**User Story:** As a maker, I want the zip to contain runnable property tests, so that the contract is enforced from the first `npm test`.

#### Acceptance Criteria

3.1. WHEN the stack is `nextjs`, `node-cli` or `aws-sam` THEN the generated files SHALL include `tests/properties.test.ts` that imports `fast-check` and `vitest` and wraps each property in `fc.assert(fc.property(<arbitraries>, <check>))`.
3.2. WHEN the stack is `python-fastapi` THEN the generated files SHALL include `tests/test_properties.py` using `hypothesis` (`@given(st.tuples(<arbitraries>))`) and SHALL add `hypothesis` and `pytest` to `requirements.txt`.
3.3. For TypeScript stacks, `package.json` in the zip SHALL list `fast-check` in `devDependencies`; WHEN the file already exists in the model's output THEN the system SHALL merge the dependency and SHALL NOT remove other keys. For `aws-sam` the generated `package.json` (owned by `aws-afterlife`) already lists it and SHALL NOT be merged twice.
3.4. Each test case SHALL carry a comment `// Validates: Requirements x.y` and the property id in its name.
3.5. The generated test code SHALL contain `property.arbitraries` and `property.check` only as inserted source text; GhostWriter SHALL NOT evaluate, import or execute them.
3.6. Property text containing a line break, `*/`, a backtick or the sequence `${` inside `title` or `statement` SHALL be normalised before it goes into a comment or string.
3.7. WHEN a model-written file path equals `tests/properties.test.ts` or `tests/test_properties.py` THEN the generated file SHALL win and the model's file SHALL be dropped.
3.8. `kiroFiles` SHALL add `.kiro/steering/pbt.md` (inclusion `fileMatch` on `tests/**`) with the EARS-link and "no `Math.random()`" rules, so the next Kiro session keeps writing real properties.
3.9. For every gallery demo spec on `node-cli`, `nextjs` and `aws-sam`, the starter SHALL include a `src/core.ts` whose behaviour makes its own properties pass (checked in GhostWriter's tests, see requirement 6).

3.10. WHEN `allFiles` is called for any stack (`nextjs`, `node-cli`, `python-fastapi`, `aws-sam`), any spec source (gallery demo, generic fallback, LLM) and any property count THEN the result SHALL contain the stack's property test file (`tests/properties.test.ts` or `tests/test_properties.py`), and the TypeScript stacks SHALL list `fast-check` (Python: `hypothesis`) as a dev dependency.

3.11. WHEN the spec has no valid property THEN the generated test file SHALL be a placeholder: it imports `fast-check` (or `hypothesis`), contains one skipped test named "no properties extracted" (`it.skip` or `pytest.mark.skip`) and no assertions, so `npm test` and `pytest` still pass and the zip never lacks the file.

### Requirement 4: Contract tab

**User Story:** As a judge, I want to read the behavioural contract next to the requirements, so that I can see what must survive the rewrite.

#### Acceptance Criteria

4.1. WHEN a resurrection completes THEN the tab list SHALL include `🧪 Contract` between `tasks.md` and `Starter code`.
4.2. The tab SHALL list every property with its title, statement and one link per requirement id; WHEN a requirement link is activated THEN the system SHALL switch to `requirements.md`.
4.3. The tab SHALL follow the existing ARIA tabs pattern: `role="tab"`, `aria-selected`, roving `tabIndex`, and ArrowLeft/ArrowRight/Home/End navigation.
4.4. WHEN the spec has no properties THEN the tab SHALL show "No contract extracted for this resurrection" and no run controls.
4.5. The tab SHALL render under all six non-generic tombstone eras (`90s-web`, `early-2000s`, `web-2.0`, `wearable`, `flash`, `wap`) with `.muted` text at least 4.5:1.

### Requirement 5: Proof of Resurrection panel (runs in the browser)

**User Story:** As a judge, I want to press one button and watch the properties pass against a reference implementation, so that I believe the behaviour was preserved.

#### Acceptance Criteria

5.1. `lib/reborn/<id>.ts` SHALL exist for `parse-cloud-code`, `yahoo-pipes`, `pebble-watchface` and `wap-snake`. Each module SHALL be pure (no I/O, no globals, no `Date`, no `Math.random`), under 80 lines, and export its functions and a `properties` array of `{ id, arbitrary, holds }` entries.
5.2. `lib/reborn/index.ts` SHALL export `REBORN: Readonly<Record<string, RebornCore>>` keyed by gallery id, and `lib/proof.ts` SHALL export `runProof(core, options)` that runs each property with `fast-check`.
5.3. WHEN a resurrection completes for a gallery entry that has a reference core THEN the Contract tab SHALL show the Proof of Resurrection panel with a `▶ Run proof` button; WHEN the entry has no core THEN it SHALL show "Contract only, not run" and no run button.
5.4. WHEN the user presses `▶ Run proof` THEN the system SHALL load `fast-check` with a dynamic `import()`, run every property with 100 runs and a fixed seed of 42, and show one row per property with its status.
5.5. WHEN a property passes THEN its row SHALL show `✓ {N} runs passed` where `N` is the run count reported by `fast-check`.
5.6. WHEN a property fails THEN its row SHALL show `✗ failed after {N} runs` and the shrunk counterexample formatted with `fc.stringify`, and the panel SHALL NOT show any "verified" text.
5.7. The panel SHALL show the text "Verified against the reference core" only WHEN every property finished with status `passed`; before a run, during a run and after any failure or error it SHALL show "Not run" or the actual state.
5.8. WHEN a property throws an unexpected error THEN its row SHALL show `! error` with the message, and the panel SHALL continue with the remaining properties.
5.9. WHILE a run is in progress THEN the button SHALL be disabled and the status region SHALL have `aria-busy="true"`; results SHALL be announced through an `aria-live="polite"` region, and status SHALL be conveyed by glyph and text, not colour alone.
5.10. The panel SHALL run properties from the reference core of the matched gallery entry regardless of whether the spec came from the LLM or the offline demo, and SHALL state which source the contract list came from.
5.11. The run SHALL NOT block the page for more than 200 ms at a time: properties SHALL run one after another with a `setTimeout(0)` yield between them.
5.12. IF the dynamic import of `fast-check` fails THEN the panel SHALL show "Could not load the test engine" and no property SHALL be marked passed.

### Requirement 6: Reference cores satisfy the demo contract

**User Story:** As a developer, I want the demo contract and the reference core to stay in sync, so that the proof panel never shows a property the demo spec does not state, or the other way round.

#### Acceptance Criteria

6.1. For each entry with a reference core, the set of `RebornCore.properties[].id` SHALL equal the set of ids in the demo spec's `properties`.
6.2. Every property in each reference core SHALL pass 100 runs of `fast-check` in GhostWriter's own test suite.
6.3. Each reference core SHALL have a mutation check: a deliberately broken variant (for example Parse `beforeSave` that accepts any object) SHALL fail at least one of the core's properties, so that the properties cannot pass vacuously.
6.4. Demo properties for all 8 gallery entries SHALL cover at least these behaviours. Parse: `beforeSave` rejects a score without `playerName`; `afterSave` increments the player total by exactly the score once; the purge job never deletes scores newer than its cutoff. Pipes: filter then sort is order-stable and never adds items; truncate returns at most `count` items. Pebble: formatted time is always `HH:MM` and fits the 6-byte buffer; 24-hour format round-trips; 12-hour hour is in 01 to 12. Snake: length grows by exactly 1 per food; no cell is occupied twice; the head stays inside the grid or the game ends. GeoCities: the guestbook lists entries newest first; an empty name or message is rejected. Winamp: shuffle returns a permutation of the playlist; `.m3u` parse then format round-trips. Flash: the score never decreases; lives never go below zero. ICQ: a buddy appears in exactly one group; status change keeps the buddy count.

6.5. For each entry with a reference core, the `src/core.ts` shipped in the demo starter (every TypeScript stack, including `aws-sam`) SHALL be byte-identical to the part of `lib/reborn/<id>.ts` above the marker line `// --- proof properties (not shipped) ---`, so that the code the Proof panel verifies is the code in the zip.
6.6. Broken variants (mutants) SHALL live only under `tests/mutants/`, never in `lib/`; reference cores SHALL NOT import from `app/`, `react` or `node:*`, and SHALL use `import type` only for `fast-check`.

### Requirement 7: GhostWriter's own tests use real properties

**User Story:** As a judge reading the repo, I want the tests to use real property-based testing, so that "property-style" is not a euphemism for a `for` loop.

#### Acceptance Criteria

7.1. `package.json` SHALL list `fast-check` in `dependencies` (the browser panel imports it at runtime) at a version that supports the installed Vitest and TypeScript. The dependency is added once, by `fresh-graveyard` task 1; this spec only verifies it is present.
7.2. The hand-rolled loop in `tests/core.test.ts` ("property: sanitized paths never contain '..'") SHALL be replaced by a `fc.assert(fc.property(...))` test over arbitrary path strings built from segments `..`, `.`, `a`, `b`, `/`, `\\` and arbitrary text.
7.3. GhostWriter's tests SHALL include properties for: sanitised paths never contain a `..` segment and never start with `/`; `detectEra` never throws and returns a member of `ERA_VALUES`; every gallery demo spec parses with `SpecSchema`; every demo property references an id in `requirementIds`; every reference core satisfies its own properties; `designMd` output contains exactly one `## Correctness Properties` heading per spec with properties and none without; `sanitize` is idempotent.
7.4. Every property test SHALL use `fc.assert` and `fc.property` (no `fc.check`), the default run count unless a comment explains the override, and a `// REQ-x.y` comment.
7.5. No test file SHALL call `Math.random`.
7.6. WHEN a property fails in CI THEN the output SHALL include the seed and shrunk counterexample (the `fc.assert` default).

### Requirement 8: Copy and documentation

**User Story:** As a hackathon judge, I want the page and write-up to explain the contract idea in one sentence.

#### Acceptance Criteria

8.1. The hero headline/subtitle SHALL stay exactly "The afterlife of sunset platforms." and the Contract tab's Proof panel MAY carry the caption "Behaviour survives the runtime." The header's second line SHALL read "Paste what's left of a sunset platform. Get a Kiro spec, a behavioural contract and a runnable starter."
8.2. `README.md` SHALL describe the contract, the Proof panel and the honesty boundary in at most 12 lines.
8.3. `.kiro/steering/structure.md` SHALL mention `lib/reborn/`, `lib/proof.ts` and `lib/contract.ts`, and SHALL repeat that `SpecSchema`, `specJsonSchema` and `demoSpec` change together.
8.4. `.kiro/steering/pitch.md` status note SHALL be updated to say what has shipped.
