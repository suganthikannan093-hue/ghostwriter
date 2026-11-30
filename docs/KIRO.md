# How GhostWriter was built with Kiro

GhostWriter is a Kiroween 2026 **Resurrection** entry: **the afterlife of sunset platforms**. Paste the remains of a dead platform (Parse.com Cloud Code, Yahoo Pipes, a Pebble watchface, a GeoCities CGI, WAP Snake…) and get a Kiro spec, a behavioural contract enforced by property-based tests, and an optional AWS SAM starter. It was built *with* Kiro, and its output is meant to be opened *in* Kiro.

Everything below is backed by files in this repo. Every Kiro session transcript is in [`docs/kiro-logs/`](kiro-logs/), scrubbed of emails, home paths and tokens.

## At a glance

| Kiro feature | What we did | Where |
| --- | --- | --- |
| **Spec-driven development** | **8 specs.** Kiro authored and implemented 7 end to end: dead-tech-gallery, period-tombstone, resurrection-polish, spec-bundle-export and, in round 3, **fresh-graveyard** (12 tasks), **proof-of-resurrection** (13 tasks) and **aws-afterlife** (12 tasks). EARS requirements, mermaid designs with a "Correctness Properties" section, tasks linked to requirement ids and ticked `[x]` by Kiro | `.kiro/specs/*/` |
| **Spec mode** | Kiro CLI `--v3 --mode spec` wrote the first two dead-tech specs (session 02) and all three round-3 specs (session 12); a follow-up session revised them to the owner-approved scope (session 13) | sessions 02, 12, 13 |
| **Steering: always** | `product.md` (sunset platforms lead; demo mode covers every gallery entry), `tech.md` (token budget, retries, no secrets) | `.kiro/steering/` |
| **Steering: conditional (`fileMatch`)** | `structure.md` (app/lib/tests), `aws-target.md` (`lib/aws*.ts`: SAM rules with AWS doc citations), `pbt.md` (`tests/**`: fast-check rules: state the property, link an EARS id, no `Math.random`) | sessions 02, 11, 16 |
| **Steering: manual** | `pitch.md`, the judge pitch, pulled in with `#pitch` | sessions 11, 12 |
| **Custom agents** | `ghostwriter-builder` implemented every round-3 task (scoped write paths, denied `.env*` reads, CLI hooks). `ghostwriter-reviewer` is a read-only reviewer | `.kiro/agents/`, sessions 14–16 |
| **Agent hooks (IDE)** | 10 `PostFileSave` hooks: tests, lint, schema guard, README/spec sync, `era-guard`, `gallery-demo-parity`, `a11y-contrast-check`, and new this round **`proof-parity`** (reference cores must still pass their properties and match the shipped `src/core.ts`) and **`cfn-lint-on-aws-save`** | `.kiro/hooks/`, [kiro-hooks.md](kiro-hooks.md), session 17 |
| **Agent hooks (CLI)** | `postToolUse` ran Vitest after every write and `stop` ran a typecheck in every builder session | `ghostwriter-builder.json`, sessions 08, 14–16 |
| **MCP** | The **AWS Documentation MCP server** was really called this round: a Kiro sub-agent made 40+ `aws-docs` calls (`search_documentation`, `read_documentation`, `read_sections`, `search_table`) before the SAM design was written. `fetch` is also configured | `.kiro/settings/mcp.json`, session 12, `aws-afterlife/design.md` research log |
| **Kiro powers** | The AWS **`aws-sam`** power (installed by Kiro in session 11) was activated in session 12; its CloudFormation steering guide set the template baseline (SSE, point-in-time recovery, tracing, SAM policy templates, pay-per-request). It listed no callable tools | sessions 11, 12 |
| **Sub-agents** | `invoke_sub_agent` (`general-task-execution`) did the AWS research for the aws-afterlife spec | session 12 |
| **Property-based testing** | Real `fast-check` properties in GhostWriter's own suite (sanitiser, eras, schema, contract, reference cores **and deliberately broken mutants**, proof runner, AWS templates) and in **every generated zip** (`hypothesis` for Python) | `tests/*.property.test.ts`, `lib/reborn/` |
| **Todo lists / resume** | Kiro tracked spec tasks in its own lists; throttled sessions were resumed by id | sessions 04, 05, 07 |

## The judges' questions, answered directly
The Kiroween rules ask for "next-level understanding" of these Kiro features. Short answers, each backed by a file or a session log.

- **Kiro IDE, CLI, Web, Crew: how did they differ?** Everything in this repo was built with **Kiro CLI** (`kiro-cli` 2.37.1), headless: `--v3 --mode spec` for specs, `--agent <name>` for custom agents, `--resume` after throttles. The CLI made every session scriptable and loggable (21 transcripts), but it cannot show the Specs panel, "Start task" or fire IDE save hooks; the video's **Kiro IDE** shots cover that. Kiro Web and Kiro Crew were not used.
- **Custom agents?** Two, in `.kiro/agents/`. `ghostwriter-builder` has scoped write paths, denied `.env*` reads, a `postToolUse` hook that runs Vitest after every write and a `stop` hook that typechecks; it implemented all 37 round-3 tasks. `ghostwriter-reviewer` is read-only; its review (session 06) became the `resurrection-polish` spec, and session 18 re-ran it as a judge-style review.
- **Agent hooks: which workflows?** CLI: test-after-write and typecheck-on-stop kept the suite green from 124 to 215 tests through three large implementation sessions. IDE (10 `PostFileSave` hooks): schema guard, era guard, gallery/demo parity, a11y contrast, `proof-parity` (a reference core must still pass its properties and match the shipped `src/core.ts`) and `cfn-lint-on-aws-save`.
- **Spec-driven vs vibe coding?** Each headline feature went requirements (EARS) → design (with a Correctness Properties section) → tasks linked to requirement ids, and the agent ticked tasks one by one. Specs made cross-cutting changes safe: the round-3 specs were revised in one session (13) when the owner narrowed the scope, before any code existed. Vibe sessions (08–10, 17) were faster for one-line fixes but left no requirement trail; the session-09 vibe fix was even lost in a restore.
- **Steering: what made the biggest difference?** Conditional `fileMatch` steering. `pbt.md` loads only for `tests/**` (state the property in words, link an EARS id, no `Math.random`), and `aws-target.md` only for `lib/aws*.ts` (no account ids, no hard-coded region, least-privilege policies). The rules show up exactly where code is written, without bloating every prompt. `pitch.md` is manual (`#pitch`) for copy only.
- **MCP: what did it enable?** The AWS Documentation MCP server let a Kiro sub-agent read the SAM and CloudFormation reference (40+ `aws-docs` calls) before the `aws-afterlife` design was written, so resource property names in the generated `template.yaml` came from the docs, not memory. cfn-lint then passed 8 of 8 templates.
- **Property-based testing: did it catch issues unit tests missed?** Yes, three. (1) The proof itself is tested against deliberately broken "mutant" cores; a broken Snake core slipped past 100 random runs about 27% of the time, so the mutant check was raised to 500 runs (0 of 200 seeds missed). (2) On the larger 8×6 Snake grid random moves rarely reached food, so the property grid was shrunk to 5×3 to make the property meaningful. (3) Running the generated starters' property tests under strict `tsc` exposed untyped variables in two generated tests. PBT is enabled for every gallery entry's behavioural contract and for GhostWriter's own sanitiser, era detection, schema, contract and AWS template generation.
- **Kiro powers?** The AWS-authored `aws-sam` power, installed by Kiro (session 11) and activated in session 12. Its CloudFormation steering supplied the template baseline (SSE, point-in-time recovery, tracing, SAM policy templates, pay-per-request). It exposed no callable tools in this setup, which we report honestly.

## The loop we actually ran (kiro-cli 2.37.1; sessions 02–12a on 23 Nov 2026 IST, 12–17 on 30 Nov 2026 IST)

| # | Session | Agent / mode | Result | Commit |
| --- | --- | --- | --- | --- |
| 01 | spec-bundle-export (15 Nov) | default | Spec, bundle download and character counter | `92d570b` |
| 02 | Spec authoring | **V3 spec mode** | `dead-tech-gallery` (5 requirements, 19 EARS criteria, 9 tasks) and `period-tombstone` (5 requirements, 24 criteria, 9 tasks); steering updated | `859324e` |
| 03 | Hooks and agent | V3 | `ghostwriter-builder` agent (validated by `kiro-cli agent validate`), 3 new IDE hooks, hook reference | `859324e` |
| 04 | Implement dead-tech-gallery | builder | 8-entry GALLERY, tailored offline demo per entry, `GalleryGrid`, dead-tech default; 9/9 tasks | `91b2225` |
| 05 | Implement period-tombstone | builder (resumed after a throttle) | `detectEra`, era tombstones (90s web, aqua 2000s, Flash neon, WAP LCD), Before/After; 9/9 tasks | `d422167` |
| 06 | Review | **reviewer** (read-only) | P1/P2/P3 checklist: substring false positives, wrong MySpace era, contrast failures, focus gap, EARS wording | logs only |
| 07 | resurrection-polish | builder (resumed 6× through throttling) | Kiro turned the review into a third spec (6 requirements, 32 criteria, 14 tasks) and implemented it | `d1b4f19` |
| 08 | Tagline bug and hook probe (**vibe**) | builder | Fixed "Flash Era era"; confirmed which CLI hooks run | `d1b4f19` |
| 09 | Smoke-test fix (**vibe**) | builder | "plant **swap**" matched `wap`; word-boundary keywords | `8add053`\* |
| 10 | Mobile badge (**vibe**) | builder | Header badge no longer wraps at 390 px | `8add053`\* |
| 11 | Round-2 tooling | V3 | Listed capabilities; installed the `aws-sam` power; researched SAM and Lambda in AWS docs; wrote `aws-target.md`, `pbt.md` and `pitch.md` steering | `cd6e116` |
| 12a | Round-2 spec authoring | V3 spec mode | **Stopped: monthly request limit reached** on the old Builder ID login (log `session-12a-…`) | none |
| 12 | Round-3 spec authoring (Google login, kiroween-26 credits) | **V3 spec mode** + sub-agent + **aws-docs MCP** + **aws-sam power** | `fresh-graveyard`, `proof-of-resurrection`, `aws-afterlife` (requirements, design, tasks) | `09a838d` |
| 13 | Spec revision to the approved scope | V3 | 8-card gallery (Parse, Pipes, Pebble in; Clippy, MySpace, Google Reader out), tagline, cfn-lint-only validation | `3efa815` |
| 14 | Implement fresh-graveyard | **builder** | 8-card Platform Graveyard, `web-2.0` and `wearable` tombstones, tailored blueprints, first fast-check properties; 12/12 tasks; 159 tests | `079de30` |
| 15 | Implement proof-of-resurrection | **builder** | `Spec.properties`, `lib/reborn/*` cores, 🧪 Contract tab, in-browser Proof panel, properties test in every zip; 13/13 tasks; 195 tests | `8184e98`, `208ced1` |
| 16 | Implement aws-afterlife | **builder** | `aws-sam` stack, `lib/aws.ts` afterlife map, `npm run lint:cfn` (8/8); found and fixed an esbuild/AWS SDK bundling defect; 12/12 tasks; 215 tests | `d40bc72` |
| 17 | Data fix + hooks (**vibe**) | V3 | ICQ card year matches its copy (died 2024); hooks cover new files; `proof-parity` and `cfn-lint-on-aws-save` hooks | `d7f692f` |
| 18 | Judge-style review | **reviewer** (read-only) | P1–P3 checklist against the five judging criteria: proof hidden behind a tab, unclear next step after a card click, overclaims in the docs, ARIA gaps ([reviews/round3-judge-review.md](reviews/round3-judge-review.md)) | see 19 |
| 20 | Offline demo by default (**vibe**, owner decision) | **builder** | The offline-demo checkbox starts ticked for every visitor; live mode is opt-in; the badge says "DEMO MODE · offline, no AI (live available)" until unticked; 220 tests | see git log |
| 19 | Fix the review | **builder** | Contract tab opens first when a proof exists, card-click hint, honest "reference implementation, not your code" line, ARIA tabpanel, copy button only where it works; 218 tests | see git log |

\* A machine restore lost the original commits for sessions 09 and 10. Kiro's edits were re-applied **verbatim**: from the Kiro session record for session 09, and from Kiro's own diff for session 10. The rest of session 09's edits (extra negative tests, generic era in idea mode, spec task 14) were not recoverable and were not rewritten by hand.

## Spec vs vibe, honestly
- **Spec:** every headline Resurrection feature (gallery, period tombstones, Before/After, era accuracy and accessibility) went requirements → design → tasks first, then task-by-task implementation. The reviewer agent's findings became a spec (`resurrection-polish`) rather than ad-hoc patches. That made the fixes traceable: for example, "the gallery's era SHALL be authoritative" is criterion 1.3.
- **Vibe (labelled):** sessions 08–10 were short direct prompts from smoke-test screenshots, with no spec. They were the quickest way to fix a one-line bug, but nothing tied them to a requirement. Session 09's one-off fix was even lost in a restore and only partly recovered, which is a small argument for specs.
- **Vibe (round 3):** session 17 fixed a year/copy mismatch spotted in a smoke screenshot. Small and quick, but it had to touch three specs to keep them true, which is the trade-off.
- **Human role:** the operator wrote the prompts, ran the headless smoke tests and screenshots, wrote the submission docs and committed. Kiro wrote the specs, steering, hooks and the feature code. The operator widened the builder agent's write paths (package.json, scripts/, steering) before session 14.

## Hooks: what runs where (verified)
- **IDE `PostFileSave` hooks** fire only in **Kiro IDE**. They were not exercised from the CLI; the video's Kiro IDE shots will show them.
- **CLI agent hooks:** a probe agent with marker-file commands showed that `postToolUse` and `stop` **execute** in `kiro-cli chat --no-interactive`. `agentSpawn` **did not run** in non-interactive mode. Evidence is in session 08's log.

## Round 2 stop and round 3 restart
Round 2 (23 Nov) stopped when the old Builder ID login hit `MONTHLY_REQUEST_COUNT` (session 12a log). The Kiroween bonus credits sat on a *Google* login for the same email, which Kiro treats as a separate identity. After re-signing the CLI in with Google, round 3 (30 Nov) ran the planned specs end to end (sessions 12–17).

## Credits (ledger)
- Round 1–2, KIRO FREE plan on the old login: 50.00 of 50 used by session 11, then refused.
- Round 3, `kiroween-26` bonus pool (4,000 credits, expires 31 Dec 2026), `kiro-cli /usage` readings on 30 Nov 2026 IST:

| When | Pool used | Delta |
| --- | --- | --- |
| Before session 12 (07:06) | 71.57 | |
| After 12 (spec authoring) | 141.47 | +69.90 |
| After 13 (spec revision) | 164.99 | +23.52 |
| After 14 (fresh-graveyard) | 205.72 | +40.73 |
| After 15 (proof-of-resurrection) | 284.00 | +78.28 |
| After 16 (aws-afterlife) | 358.58 | +74.58 |
| After 17 (vibe + hooks) | 377.39 | +18.81 |
| Before 18 (15:20) | 386.98 | (other entry's sessions) |
| After 18 + 19 (review + fixes) | 435.30 | +48.32 |
| After 20 (offline default) | 437.06 | +1.76 |

The pool is shared with the owner's other Kiroween entry, whose Kiro sessions ran at the same time, so each delta is an **upper bound** for GhostWriter. Round 3 total: **at most 365.49 credits** (71.57 → 437.06; budget 600).

## Verification (30 Nov 2026)
`npm test` (**220 tests**), `npm run typecheck`, `npm run lint`, `npm run lint:cfn` (8 of 8 templates) and `npm run build` all pass. Headless-Chrome smoke test in offline demo mode ([`video-assets/smoke.mjs`](video-assets/smoke.mjs), results in [`video-assets/smoke-results.txt`](video-assets/smoke-results.txt)): **25/25 checks pass**:
- 8 cards, Parse first, no Clippy/MySpace/Google Reader; each resurrects with the right era class (`web-2-0`, `wearable`, `90s-web`, `early-2000s`, `flash`, `wap`).
- ▶ Run proof turns all 3 properties green for Parse, Yahoo Pipes, Pebble and WAP Snake; the other four show "Contract only, not run".
- The `aws-sam` stack yields `template.yaml`, `src/handler.ts` and `tests/properties.test.ts`; Before/After shows the AWS afterlife table.
- An abandoned idea gets the generic tombstone; the header badge does not wrap at 390 px; no console errors.

Screenshots and a 25 s screen capture are in [`video-assets/`](video-assets/).

## Proof of resurrection: what ran
- `tests/starter.run.test.ts` unpacks the `node-cli` zip of each of the 8 gallery cards into a temp directory, links the repo's `node_modules` (no network) and runs `vitest run` there, so the generated `tests/properties.test.ts` and the starter's own tests execute (about 0.5 s per card, 8 of 8 pass).
- The 9 Python zips (8 cards and the generic fallback) were run once by hand with `pytest` and `hypothesis` in a throwaway virtualenv: all pass. That check is not part of `npm test`.
- Headless Chrome against `npm start` in demo mode: the Parse card shows `✓ 100 runs passed` on all 3 rows and "Verified against the reference core"; the GeoCities card shows "Contract only, not run" and no run button. A broken-core run was covered by unit tests (`tests/proof.property.test.ts`, `tests/reborn.property.test.ts` mutants), not by hand in the browser.

## AWS afterlife: what ran
- **Scope:** templates and docs only. No AWS account, no deploy, no AWS API call, and `sam` was never run. `npm run lint:cfn` (`scripts/lint-cfn.ts`) writes the `aws-sam` `template.yaml` of each of the 8 gallery entries to a temp directory and runs `cfn-lint` 1.61.0 on it: **8 of 8 pass**. Probing with deliberately broken templates showed that cfn-lint expands the SAM transform and rejects a misspelt `SSEEnabled`, `PointInTimeRecoveryEnabled`, a bad `FlexibleTimeWindow.Mode` and an unknown `!Sub` reference.
- **Spec research (earlier session, sub-agent):** 47 calls, mostly `aws-docs::read_documentation` (33, one failed), plus `read_sections`, `search_table`, `search_documentation` and the `kiro_powers` `activate` and `readSteering` actions. The `aws-sam` power activated but its servers listed no callable tools, so only its CloudFormation steering guide was used. The full list is in the Research log of `.kiro/specs/aws-afterlife/design.md`.
- **Implementation session:** the builder agent had `read`, `write` and `shell` only, so no `aws-docs` MCP call and no `aws-sam` power call was made. It read public AWS docs pages with `curl` (SAM TypeScript build, `AWS::Serverless::HttpApi`, `AWS::Serverless::SimpleTable`, generated resources for functions) and used `cfn-lint` as the checker for property names.
- **Defect found by running the code:** an `esbuild` ESM bundle of the AWS SDK failed to load ("Dynamic require of node:https is not supported"). The template now marks `@aws-sdk/*` as `External` (documented on the SAM TypeScript page) and sets `NODE_OPTIONS: --enable-source-maps`. The bundled `handler.mjs` then imported, exported `api` and `job`, and returned a generic 500 without `TABLE_NAME`.
- **Generated starters:** the 8 `aws-sam` zips were unpacked in a throwaway directory, installed with `npm install`, and each passed `tsc --noEmit` and its own `vitest run` (including the generated `tests/properties.test.ts`). That check is not part of `npm test`, because it needs the network for the AWS SDK packages.
- **Not verified:** `sam build`, `sam deploy`, and the deployed API URL.
