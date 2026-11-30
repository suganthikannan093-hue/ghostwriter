---
inclusion: fileMatch
fileMatchPattern: "{app,lib,tests}/**/*.{ts,tsx}"
---

# Structure

- `app/` — routes and UI (`app/components/GhostWriter.tsx`, `app/api/resurrect/route.ts`).
- `lib/` — pure logic; no React imports. Rendering of Kiro docs lives only in `lib/markdown.ts`. Combining docs into one bundle lives in `lib/bundle.ts`.
- `lib/eras.ts` — era data and rules: the `GALLERY` constant (8 entries, `as const satisfies readonly GalleryEntry[]`), the `Era` type, data-driven `ERA_RULES`, `matchesKeyword(text, keyword)` (the only keyword test: whole-word), `detectEra(text): Era`, `resolveEra(snapshot, mode)` (gallery match first; idea mode without a match is `generic`) and `eraClass(era)`. **This module must stay pure (no React, no side effects) and fully unit-tested.** All gallery entry data and era keyword rules live here and nowhere else.
- `lib/demo-entries.ts` — pure data: one tailored `EntryBlueprint` per gallery id (stories, design, tasks, steering, starter files). `lib/demo.ts` dispatches to it through `galleryMatch` and falls back to the generic spec for non-gallery input.
- `lib/contract.ts` — pure: `isWellFormed`, `oneLine`, `sanitizeProperties`, the markdown, TypeScript (`fast-check`) and Python (`hypothesis`) property renderers, `mergePackageJson`, and `contractFiles(spec, stack)` (always returns the stack's test file; a placeholder when no property survives). Property code is inserted as text and never evaluated.
- `lib/reborn/` — pure reference cores for `parse-cloud-code`, `yahoo-pipes`, `pebble-watchface`, `wap-snake`. Everything above the `// --- proof properties (not shipped) ---` marker is byte-identical to the demo `src/core.ts`. Mutants live in `tests/mutants/` only. `lib/proof.ts` runs a core's properties with `fast-check` (`fc.check`, 100 runs, seed 42) and produces the verdict text; the UI is `app/components/ProofPanel.tsx`.
- `lib/demo-entries-py.ts` — the Python (FastAPI + hypothesis) twin of the demo blueprints; `lib/demo.ts` picks it for `python-fastapi`.
- `tests/` — Vitest, one file per lib area; import via `@/lib/...`. Era data tests live in `tests/eras.test.ts`.
- `lib/aws.ts` — pure: the dead-component to AWS mapping (`COMPONENTS`, `mapComponents`, `planFor`, `planFromIds`), `renderTemplate` (the SAM `template.yaml`, the only place YAML is written), `awsAfterlifeMd` and `awsStarterFiles`. `lib/demo-entries-aws.ts` holds the demo `src/validate.ts` per gallery id. `allFiles(spec, "aws-sam")` builds the plan from `spec.afterlife`. Templates are validated with `npm run lint:cfn` (`scripts/lint-cfn.ts`, cfn-lint only); GhostWriter never runs `sam` or calls AWS.
- Derived fields (currently `afterlife`) are computed in `lib/`, appear in `SpecSchema` with a `.default(...)`, and are excluded from `specJsonSchema` through the named `DERIVED_FIELDS` list that `tests/schema.test.ts` reads. Do not ask the model for them.
- New output fields: update `SpecSchema` AND `specJsonSchema` AND `demoSpec` together (`properties` is the latest example; `tests/schema.test.ts` checks the parity).
