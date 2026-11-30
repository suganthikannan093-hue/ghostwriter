# Implementation Plan

Cross-spec order: `fresh-graveyard` (tasks 1 to 12), then `proof-of-resurrection` (tasks 1 to 13), then this spec (tasks 1 to 12). This spec adds no `fast-check` dependency (added by `fresh-graveyard` task 1) and no property-test renderer (`proof-of-resurrection` tasks 3 and 4 already cover the `aws-sam` stack).

- [x] 1. Add the `aws-sam` stack to the schema, prompt and UI selector
  - `lib/schema.ts`: add `"aws-sam"` to the `InputSchema.stack` enum; default stays `"nextjs"`
  - `lib/prompt.ts`: add a `STACKS["aws-sam"]` line; when the stack is `aws-sam`, `userPrompt` says: write only `src/core.ts` (pure TypeScript) and `src/validate.ts` (exporting `validate(item: unknown): string | null` and, if the notes describe a scheduled job, `runJob(items)`), no AWS imports
  - `app/components/GhostWriter.tsx`: add the select option "AWS serverless: Lambda + DynamoDB + HTTP API (SAM)" with value `aws-sam`
  - `app/api/resurrect/route.ts`: confirm the new enum value passes through without other changes
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 2. Create `lib/aws.ts` with the component table, detection and plans
  - `COMPONENTS` table and `COMPONENT_IDS` from design.md (12 rows, closed `AwsService` set, `docUrl` on `docs.aws.amazon.com`)
  - `mapComponents(text)` using `matchesKeyword` from `lib/eras.ts`; `planFromIds(ids)`; `planFor(text)` that uses `galleryMatch` and the curated table for all 8 gallery ids first
  - `needsSchedule` true iff the scheduler row exists; `scheduleExpression` is `cron(0 3 * * ? *)` for `parse-job`, else `rate(1 day)`
  - Keep the module pure: no React, no I/O, no `Date`, no randomness
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [x] 3. Implement `renderTemplate` in `lib/aws.ts`
  - Emit the template from design.md: `Globals.Function`, `ItemsTable`, `ApiFunction` with two `HttpApi` events, optional `JobFunction` with `ScheduleV2` and `FlexibleTimeWindow: { Mode: "OFF" }`, `Outputs.ApiUrl` and `Outputs.TableName`
  - Build `Description` with `JSON.stringify` of a sanitised name (control characters, U+2028/2029, lone surrogates replaced with a space; cut at 80 characters)
  - Take every other value from constants; never interpolate user text into keys or intrinsic functions
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10_

- [x] 4. Implement `awsStarterFiles`, `awsAfterlifeMd` and the generated project files
  - `src/handler.ts` (imports `validate`/`runJob` from `./validate`; exports `api`, and `job` only when the plan needs a schedule; client created outside the handler; generic 400 and 500 bodies), `package.json` (no `yaml` entry), `tsconfig.json` (`strict: true`), `README.md` following the outline in design.md (validation step is `cfn-lint template.yaml`)
  - `awsAfterlifeMd(mappings)`: markdown table with columns Dead component, AWS service (with doc link), Resource, Generated; escape `|`, backslashes and line breaks; cut `note` at 160 characters; empty input returns the empty string
  - README states that tests and `cfn-lint` need no AWS account, deploy needs one, and GhostWriter deployed nothing
  - _Requirements: 1.4, 1.6, 4.3, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9_

- [x] 5. Add the derived `afterlife` field to the schema, demo and LLM paths
  - `lib/schema.ts`: `AwsMappingSchema`, `afterlife: z.array(AwsMappingSchema).default([])`, and `export const DERIVED_FIELDS = ["afterlife"] as const`; leave `specJsonSchema` unchanged
  - `lib/demo.ts` and `lib/llm.ts`: fill `afterlife` with `planFor(input.text).mappings` for demo and LLM results
  - `lib/markdown.ts`: `designMd` emits `## AWS afterlife` after `## Architecture` when non-empty; empty output stays identical to today
  - `.kiro/steering/structure.md`: record the derived-field rule (computed in `lib/`, default in `SpecSchema`, excluded from `specJsonSchema` through `DERIVED_FIELDS`)
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.7_

- [x] 6. Wire the stack into `allFiles` and the demo blueprints
  - `allFiles(spec, stack)`: for `aws-sam` merge `awsStarterFiles(spec, planFor(...))` over the model files (generated wins) together with the contract files that `proof-of-resurrection` task 4 already merges for every stack (do not add a second merge); other stacks unchanged
  - `lib/demo-entries.ts`: for each of the 8 blueprints add `src/validate.ts` (exporting `validate`, and `runJob` for Parse) used only when `stack === "aws-sam"`; `src/core.ts` stays untouched; no Node CLI `index.ts`/`store.ts` for `aws-sam`
  - Pass the submitted stack from `GhostWriter.tsx` into `allFiles`; store it with the result so later tab changes use the same stack
  - _Requirements: 1.4, 1.5, 1.7, 6.7_

- [x] 7. Show the AWS afterlife in the Before/After view and update the header
  - `AfterContent` in `GhostWriter.tsx`: add a `☁️ AWS afterlife` section listing "dead component → AWS service" for each row; hide it when the list is empty; keep tombstone-era contrast of 4.5:1
  - Header second line per requirement 7.6; the hero headline stays "The afterlife of sunset platforms."
  - _Requirements: 4.6, 4.7, 7.6_

- [x] 8. Add the `lint:cfn` script (cfn-lint only)
  - Run `npm view tsx version`, add `tsx` to `devDependencies` and install; add `"lint:cfn": "tsx scripts/lint-cfn.ts"` to `package.json` scripts (add no `yaml` package)
  - Create `scripts/lint-cfn.ts` per design.md: for each `GALLERY` entry build `allFiles(demoSpec(...), "aws-sam")`, write `template.yaml` into `<tmpdir>/<entry.id>/`, run `cfn-lint` with `spawnSync` and an argument array, print `<id>: ok` or the output, remove the temp dir in `finally`, exit non-zero on any failure or when `cfn-lint` is missing (message: `pip install cfn-lint`)
  - Locate `cfn-lint` via `CFN_LINT`, then `PATH`, then `$HOME/.local/bin/cfn-lint`; the script never calls `sam`, AWS, or the network
  - Make sure `eslint` and `tsc` cover `scripts/`
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 9. Write the fast-check properties A1 to A12 (text-level, no YAML parsing)
  - `tests/aws.property.test.ts`: A1 to A11; `tests/schema.test.ts` addition for A12
  - Add `componentIdsArb`, `projectNameArb` and `slugArb` to `tests/arbitraries.ts`
  - Each property has a plain-English comment and a `// REQ-x.y` link; use `fc.assert`, default runs; no test imports a YAML library and none runs `cfn-lint`, `sam` or `sam deploy`
  - _Requirements: 1.4, 1.5, 2.1, 2.5, 2.6, 2.7, 3.4, 3.5, 3.6, 3.8, 4.1, 5.1, 5.5, 6.6, 6.7_

- [x] 10. Run `npm run lint:cfn` and resolve the open assumptions from design.md
  - Run `npm run lint:cfn`; fix every generated template that `cfn-lint` rejects and record the output (8 entries, versions) in `docs/KIRO.md`
  - Re-read the docs for the `Outputs.ApiUrl` pattern and the `SimpleTable` nested key names using `aws-docs::search_documentation` / `read_documentation` and the `aws-sam` power; list every tool called in `design.md`'s Research log; do not run `sam`
  - Update `design.md` (assumptions table), `.kiro/steering/aws-target.md` (extend `fileMatchPattern` to `{lib/aws*.ts,tests/aws*.ts,scripts/lint-cfn.ts}`; correct anything the research disproves) and the README wording
  - _Requirements: 6.2, 6.3, 7.2, 7.3, 7.4_

- [x] 11. Update docs, steering and hooks
  - `README.md`: document `npm run lint:cfn` (needs `pip install cfn-lint`, writes templates to a temp dir, nothing deployed); `README.md` and `docs/submission/devpost.md`: describe the AWS afterlife as "templates and docs, validated locally with cfn-lint, nothing deployed"
  - `docs/KIRO.md`: record the sub-agent research, the MCP and power calls, and the tools that listed nothing
  - `.kiro/hooks/schema-guard.json`: include `lib/aws.ts` in its matcher if it filters by path; `.kiro/steering/pitch.md` status note
  - _Requirements: 6.8, 7.1, 7.5_

- [x] 12. Verify: full check suite and manual run
  - Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run lint:cfn`, `npm run build`; fix every failure
  - With no `OPENAI_API_KEY`, run `npm run dev` (port 3300), choose the `aws-sam` stack, resurrect the Parse card, open `template.yaml` in the Starter code tab, check the `ScheduleV2` block, the `design.md` AWS afterlife table, `tests/properties.test.ts` in the file list and the Before/After section; repeat with Pebble (no schedule)
  - Confirm no `template.yaml` appears for the other three stacks, and that `package.json` has no `yaml` dependency
  - Re-read requirements 1 to 7 and list any criterion that was not verified (for example the `sam build` handler layout, which no script runs)
  - _Requirements: 1.4, 1.7, 2.5, 2.6, 4.3, 4.6, 6.2, 6.3, 6.6, 7.3_
