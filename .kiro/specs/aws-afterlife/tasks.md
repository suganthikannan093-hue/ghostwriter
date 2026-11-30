# Implementation Plan

- [ ] 1. Add the `yaml` devDependency and the CloudFormation-tolerant parser in `tests/cfn-yaml.ts`
  - Run `npm view yaml version`, add it to `devDependencies` only, install
  - Read the `yaml` documentation for `customTags` (`ScalarTag`, `CollectionTag`) before writing the tags
  - Implement `parseCfn(text)` with custom tags for `!Ref`, `!GetAtt`, `!Sub`, `!Join`, `!Select`, `!Split`, `!If`, `!Equals`, `!Not`, `!And`, `!Or`, `!FindInMap`, `!ImportValue`, `!Base64`, `!Cidr`, `!GetAZs`, `!Condition` (scalar and sequence forms where CloudFormation allows both), each mapped to its long form
  - Add example tests: each tag parses to the right long form; invalid YAML throws
  - _Requirements: 6.1, 6.2, 6.6_

- [ ] 2. Add the `aws-sam` stack to the schema, prompt and UI selector
  - `lib/schema.ts`: add `"aws-sam"` to the `InputSchema.stack` enum; default stays `"nextjs"`
  - `lib/prompt.ts`: add a `STACKS["aws-sam"]` line; when the stack is `aws-sam`, `userPrompt` says: write only `src/core.ts`, pure TypeScript, no AWS imports, exporting `validate(item: unknown): string | null` and, if the notes describe a scheduled job, `runJob(items)`
  - `app/components/GhostWriter.tsx`: add the select option "AWS serverless: Lambda + DynamoDB + HTTP API (SAM)" with value `aws-sam`
  - `app/api/resurrect/route.ts`: confirm the new enum value passes through without other changes
  - _Requirements: 1.1, 1.2, 1.3_

- [ ] 3. Create `lib/aws.ts` with the component table, detection and plans
  - `COMPONENTS` table and `COMPONENT_IDS` from design.md (13 rows, closed `AwsService` set, `docUrl` on `docs.aws.amazon.com`)
  - `mapComponents(text)` using `matchesKeyword` from `lib/eras.ts`; `planFromIds(ids)`; `planFor(text)` that uses `galleryMatch` and the curated gallery table first
  - `needsSchedule` true iff the scheduler row exists; `scheduleExpression` is `cron(0 3 * * ? *)` for `parse-job`, else `rate(1 day)`
  - Keep the module pure: no React, no I/O, no `Date`, no randomness
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [ ] 4. Implement `renderTemplate` in `lib/aws.ts`
  - Emit the template from design.md: `Globals.Function`, `ItemsTable`, `ApiFunction` with two `HttpApi` events, optional `JobFunction` with `ScheduleV2` and `FlexibleTimeWindow: { Mode: "OFF" }`, `Outputs.ApiUrl` and `Outputs.TableName`
  - Build `Description` with `JSON.stringify` of a sanitised name (control characters, U+2028/2029, lone surrogates replaced with a space; cut at 80 characters)
  - Take every other value from constants; never interpolate user text into keys or intrinsic functions
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10_

- [ ] 5. Implement `awsStarterFiles`, `awsAfterlifeMd` and the generated project files
  - `src/handler.ts` (exports `api`, and `job` only when the plan needs a schedule; client created outside the handler; generic 400 and 500 bodies), `package.json`, `tsconfig.json` (`strict: true`), `README.md` following the outline in design.md
  - `awsAfterlifeMd(mappings)`: markdown table with columns Dead component, AWS service (with doc link), Resource, Generated; escape `|`, backslashes and line breaks; cut `note` at 160 characters; empty input returns the empty string
  - README states that tests and validation need no AWS account, deploy needs one, and GhostWriter deployed nothing
  - _Requirements: 1.4, 1.6, 4.3, 4.5, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9_

- [ ] 6. Add the derived `afterlife` field to the schema, demo and LLM paths
  - `lib/schema.ts`: `AwsMappingSchema`, `afterlife: z.array(AwsMappingSchema).default([])`, and `export const DERIVED_FIELDS = ["afterlife"] as const`; leave `specJsonSchema` unchanged
  - `lib/demo.ts` and `lib/llm.ts`: fill `afterlife` with `planFor(input.text).mappings` for demo and LLM results
  - `lib/markdown.ts`: `designMd` emits `## AWS afterlife` after `## Architecture` when non-empty; empty output stays identical to today
  - `.kiro/steering/structure.md`: record the derived-field rule (computed in `lib/`, default in `SpecSchema`, excluded from `specJsonSchema` through `DERIVED_FIELDS`)
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.7_

- [ ] 7. Wire the stack into `allFiles` and the demo
  - `allFiles(spec, stack)`: for `aws-sam` merge `awsStarterFiles(spec, planFor(...))` over the model files (generated wins), then the contract files from `proof-of-resurrection`; omit `tests/properties.test.ts` and say so in the README when there are no properties; other stacks unchanged
  - `demoSpec` for `aws-sam`: `src/core.ts` per blueprint extended with `validate` (and `runJob` for Parse), no Node CLI `index.ts`/`store.ts`
  - Pass the submitted stack from `GhostWriter.tsx` into `allFiles`; store it with the result so later tab changes use the same stack
  - _Requirements: 1.4, 1.5, 1.7, 6.7_

- [ ] 8. Show the AWS afterlife in the Before/After view and update the header
  - `AfterContent` in `GhostWriter.tsx`: add a `☁️ AWS afterlife` section listing "dead component → AWS service" for each row; hide it when the list is empty; keep tombstone-era contrast of 4.5:1
  - Header second line per requirement 7.6
  - _Requirements: 4.6, 4.7, 7.6_

- [ ] 9. Write the template validation tests
  - `tests/aws-template.test.ts`: for every gallery entry on `aws-sam`, `parseCfn(files["template.yaml"])` and assert requirements 2.1 to 2.8 (skeleton, `nodejs24.x`, `SimpleTable`, `DynamoDBCrudPolicy` with `Ref ItemsTable`, explicit `Path`/`Method`, `Outputs.ApiUrl`); only the Parse template contains `ScheduleV2`, with `Mode === "OFF"` as a string
  - `tests/aws-cfnlint.test.ts`: `it.skipIf(!hasCfnLint)` running `cfn-lint template.yaml` on temp copies and expecting exit code 0; the skip reason is visible in the output
  - Do not install `cfn-lint` system-wide in this task
  - _Requirements: 6.3, 6.4, 6.5_

- [ ] 10. Write the fast-check properties A1 to A14
  - `tests/aws.property.test.ts`: A1 to A11, A13; `tests/schema.test.ts` additions for A12; A14 lives in the optional test from task 9
  - Add `componentIdsArb`, `projectNameArb` and `slugArb` to `tests/arbitraries.ts`
  - Each property has a plain-English comment and a `// REQ-x.y` link; use `fc.assert`, default runs
  - _Requirements: 2.1, 2.5, 2.6, 2.7, 3.4, 3.5, 3.6, 3.8, 4.1, 5.5, 6.1, 6.2, 6.3_

- [ ] 11. Resolve the open assumptions from design.md
  - Check for `sam` and `cfn-lint` on the machine (`sam --version`, `cfn-lint --version`); if present run `sam validate --lint` and `sam build` on a generated Parse starter in a temp directory (no deploy, no credentials); if absent, say so and keep the assumptions marked "unconfirmed"
  - Re-read the docs for the `Outputs.ApiUrl` pattern, the `SimpleTable` nested key names, and whether `sam validate` needs a region, using `aws-docs::search_documentation` / `read_documentation` and the `aws-sam` power; list every tool called in `design.md`'s Research log
  - Update `design.md` (assumptions table), `.kiro/steering/aws-target.md` (extend `fileMatchPattern` to `{lib/aws*.ts,tests/aws*.ts}`; correct anything the research disproves) and the README wording
  - _Requirements: 7.2, 7.3, 7.4_

- [ ] 12. Update docs, steering and hooks
  - `README.md` and `docs/submission/devpost.md`: describe the AWS afterlife as "templates and docs, validated locally, nothing deployed"
  - `docs/KIRO.md`: record the sub-agent research, the MCP and power calls, and the tools that listed nothing
  - `.kiro/hooks/schema-guard.json`: include `lib/aws.ts` in its matcher if it filters by path; `.kiro/steering/pitch.md` status note
  - _Requirements: 7.1, 7.5_

- [ ] 13. Verify: full check suite and manual run
  - Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`; fix every failure
  - With no `OPENAI_API_KEY`, run `npm run dev` (port 3300), choose the `aws-sam` stack, resurrect the Parse card, open `template.yaml` in the Starter code tab, check the `ScheduleV2` block, the `design.md` AWS afterlife table and the Before/After section; repeat with Pebble (no schedule)
  - Confirm no `template.yaml` appears for the other three stacks
  - Re-read requirements 1 to 7 and list any criterion that was not verified (for example the `sam` and `cfn-lint` runs when the tools are missing)
  - _Requirements: 1.4, 1.7, 2.5, 2.6, 4.3, 4.6, 6.3, 7.3_
