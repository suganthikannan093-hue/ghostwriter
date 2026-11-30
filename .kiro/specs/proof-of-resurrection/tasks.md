# Implementation Plan

Cross-spec order: `fresh-graveyard` (tasks 1 to 12) ships first, then this spec (tasks 1 to 13), then `aws-afterlife`. `fast-check` and `tests/arbitraries.ts` are added by `fresh-graveyard` task 1 and are not added again here.

- [x] 1. Extend the shared test arbitraries (`fast-check` already installed by `fresh-graveyard` task 1)
  - Confirm `fast-check` is in `dependencies` (fail loudly if `fresh-graveyard` task 1 has not run)
  - Extend `tests/arbitraries.ts` with `propertyArb`, `pathArb`, `specArb` and `outcomeArb`
  - Follow `.kiro/steering/pbt.md`: `fc.assert` + `fc.property`, default runs, no `Math.random()`
  - _Requirements: 7.1, 7.4, 7.5_

- [x] 2. Extend `Spec` with `properties` in `lib/schema.ts`, `lib/prompt.ts` and `lib/demo.ts` together
  - Add the `Property` zod object and `properties: z.array(Property)` to `SpecSchema`
  - Add the matching entry to `specJsonSchema` (all fields required, `additionalProperties: false`)
  - Add at most 3 lines to `SYSTEM_PROMPT`: "properties: 3-5 correctness properties extracted from the old artefact; statement starts with For any/For every; requirements = ids like 1.1; arbitraries = comma-separated fast-check (or hypothesis) arbitraries; check = a function expression returning boolean; write them in the starter's language"
  - Give `buildGenericSpec` 2 generic properties (sort never loses items; toggle twice is identity) so the generic fallback still satisfies the schema
  - _Requirements: 1.1, 1.2, 1.3, 1.5, 1.8, 1.9_

- [x] 3. Create `lib/contract.ts` (pure) with sanitising and renderers
  - `isWellFormed`, `oneLine`, `sanitizeProperties`, `renderPropertiesMd`, `renderTsPropertyTest`, `renderPyPropertyTest`, `mergePackageJson`, `contractFiles`
  - Both renderers return a placeholder file (imports `fast-check` or `hypothesis`, one skipped test, no assertions) for an empty property list; `contractFiles` always returns the stack's test file
  - `isWellFormed` enforces id format, title length, "For any/For every" statement, at least one requirement id, 400-character cap and the forbidden tokens from design.md
  - Wire `sanitizeProperties` into `sanitize` in `lib/safe.ts` using `requirementIds(spec)` from `lib/markdown.ts`
  - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.10, 3.11_

- [x] 4. Render the contract in `lib/markdown.ts`
  - `designMd` inserts `renderPropertiesMd` between `## Error Handling` and `## Testing Strategy`, with the one-sentence intro; output is byte-identical to today when there are no properties
  - `kiroFiles` adds `.kiro/steering/pbt.md` (`inclusion: fileMatch`, `fileMatchPattern: "tests/**"`) with the EARS-link, `fc.assert`/`fc.property` and no-`Math.random()` rules
  - `allFiles(spec, stack)` merges `contractFiles` for every stack (`nextjs`, `node-cli`, `python-fastapi`, `aws-sam`); generated paths override model paths; skip `mergePackageJson` for `aws-sam`; update the call sites in `app/components/GhostWriter.tsx` and `lib/bundle.ts` if the signature changes
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.3, 3.7, 3.8, 3.10_

- [x] 5. Build the four reference cores in `lib/reborn/`
  - `types.ts`, `index.ts`, and `parse-cloud-code.ts`, `yahoo-pipes.ts`, `pebble-watchface.ts`, `wap-snake.ts`, each under 80 lines, pure, `import type` only, with the marker line `// --- proof properties (not shipped) ---` and the property ids from design.md
  - Parse: `beforeSave`, `afterSave`, `purge`. Pipes: `filterItems`, `sortByDateDesc` (stable), `truncate`, `run`. Pebble: `formatTime`, `parseTime`. Snake: `initial`, `step`, deterministic `nextFood` (first free cell in row-major order), `simulate`
  - No `Date`, `Math.random`, I/O or globals
  - _Requirements: 5.1, 5.2, 6.4, 6.6_

- [x] 6. Write the contract data for all 8 gallery entries in `lib/demo-entries.ts` and a Python variant
  - Add `properties` (ids from design.md, 2 to 3 per entry, valid requirement ids, TypeScript `arbitraries`/`check` that call `core.<fn>`) to every `EntryBlueprint`
  - For the four reference-core entries (Parse, Pipes, Pebble, Snake), set the blueprint's `src/core.ts` to the exact text of the core above the marker; for GeoCities, Winamp, Flash and ICQ write a small `src/core.ts` that satisfies their properties
  - Create `lib/demo-entries-py.ts` with a Python `app/core.py`, `app/main.py`, and `hypothesis` strategies/checks for all 8 entries; `demoSpec` picks the Python variant when `stack === "python-fastapi"`
  - `demoSpec` output includes `properties` (and `requirements.txt` with `hypothesis`, `pytest` for Python)
  - _Requirements: 1.1, 1.2, 1.4, 3.1, 3.2, 3.9, 6.1, 6.4, 6.5_

- [x] 7. Create `lib/proof.ts`
  - `runProof` loads `fast-check` through `opts.fc ?? await import("fast-check")`, runs each property with `fc.check(fc.property(...arbitraries(fc), holds), { numRuns, seed })`, yields with `setTimeout(0)` between properties, catches per-property errors, and reports through `onResult`
  - `resultLabel` and `verdictText` produce exactly the strings in requirements 5.5 to 5.7; counterexamples use `fc.stringify` truncated to 300 characters
  - _Requirements: 5.2, 5.4, 5.5, 5.6, 5.7, 5.8, 5.11, 5.12_

- [x] 8. Add the `🧪 Contract` tab and `ProofPanel` in `app/components/`
  - `GhostWriter.tsx`: add `"contract"` to `Tab`, `TABS` and `tabLabel`, between tasks and code; update the arrow-key handler list; requirement links switch to `requirements.md`
  - Create `ProofPanel.tsx` with idle, running, done and engine-error states, a disabled-while-running button, an `aria-live="polite"` results region with `aria-busy`, glyph-plus-text status, and the "Contract only, not run" and "No contract extracted" empty states
  - Reset panel state when a new resurrection starts; show which source (demo or model) the contract came from
  - Add CSS for the tab and panel in `app/globals.css` that keeps `.muted` at 4.5:1 or better under all six era themes
  - Header second line per requirement 8.1; the hero headline stays "The afterlife of sunset platforms."
  - _Requirements: 1.7, 4.1, 4.2, 4.3, 4.4, 4.5, 5.3, 5.4, 5.9, 5.10, 5.12, 8.1_

- [x] 9. Convert and extend GhostWriter's own tests to real `fast-check` properties
  - Replace the hand-rolled loop in `tests/core.test.ts` with `tests/safe.property.test.ts` (P1, P2, P7)
  - Add `tests/contract.property.test.ts` (P3, P4, P5, P6, P16), `tests/demo.property.test.ts` additions (P8, P9, P12), and `tests/proof.property.test.ts` (P13, P14)
  - Each test has a plain-English comment and a `// REQ-x.y` link; the existing example-based tests stay where they are
  - _Requirements: 3.10, 3.11, 7.2, 7.3, 7.4, 7.5, 7.6_

- [x] 10. Add reference-core properties and mutants
  - `tests/reborn.property.test.ts`: P10 for every core in `REBORN`
  - `tests/mutants/{parse-cloud-code,yahoo-pipes,pebble-watchface,wap-snake}.ts`: one broken variant each (Parse `beforeSave` accepts anything, Pipes sort unstable or adds items, Pebble drops the leading zero, Snake does not grow); P11 asserts each mutant fails at least one property
  - `tests/demo.property.test.ts`: P12 reads `lib/reborn/<id>.ts` with `node:fs` in the test and compares the text above the marker with the demo `src/core.ts`
  - _Requirements: 6.1, 6.2, 6.3, 6.5, 6.6_

- [x] 11. Prove the generated starters run, offline
  - Add one Vitest test that, for the Parse and Snake demo specs on `node-cli`, writes `allFiles` into a temp directory under `os.tmpdir()`, symlinks the repo `node_modules`, and runs `npx vitest run` there (so the generated `tests/properties.test.ts` really executes); the test is skipped with a visible reason when the symlink step fails
  - Record the result in `docs/KIRO.md` (one paragraph: what ran, how long)
  - _Requirements: 3.1, 3.3, 3.9_

- [x] 12. Update docs and steering
  - `README.md` section (at most 12 lines) with the honesty boundary ("the browser runs the reference core; generated tests are run by you"); Hypothesis output for Python is not run in CI, say so
  - `.kiro/steering/structure.md`: `lib/reborn/`, `lib/proof.ts`, `lib/contract.ts`, and the rule that `SpecSchema`, `specJsonSchema` and `demoSpec` change together; `.kiro/steering/pitch.md` status note
  - Add `lib/reborn/**` and `lib/contract.ts` to the matcher of `.kiro/hooks/schema-guard.json` and `test-on-save.json` if they filter by path
  - _Requirements: 8.2, 8.3, 8.4_

- [x] 13. Verify: full check suite and manual proof run
  - Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`; fix every failure
  - With no `OPENAI_API_KEY`, run `npm run dev` (port 3300), resurrect Parse, Pipes, Pebble and Snake, open `🧪 Contract`, press `▶ Run proof`, and confirm `✓ 100 runs passed` rows and the verdict text; temporarily break one core to confirm the shrunk counterexample appears, then revert
  - Confirm that GeoCities, Winamp, Flash and ICQ show "Contract only, not run" and never a "verified" claim; confirm `design.md` in the zip has `## Correctness Properties`
  - For each of the 4 stacks, download the zip for the Parse card and confirm `tests/properties.test.ts` (or `tests/test_properties.py`) and the `fast-check` (or `hypothesis`) dependency are present
  - Re-read requirements 1 to 8 and list any acceptance criterion that was not verified
  - _Requirements: 1.7, 2.1, 3.1, 3.10, 4.1, 5.5, 5.6, 5.7, 6.2, 7.3_
