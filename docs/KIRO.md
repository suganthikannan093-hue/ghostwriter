# How GhostWriter was built with Kiro

GhostWriter is a Kiroween 2026 **Resurrection** entry. It brings dead tech (GeoCities guestbooks, Winamp skins, Flash games, ICQ, WAP Snake…) back to life as a Kiro spec plus a runnable starter. It was built *with* Kiro, and its output is meant to be opened *in* Kiro.

Everything below is backed by files in this repo. Every Kiro session transcript is in [`docs/kiro-logs/`](kiro-logs/), scrubbed of emails and tokens.

## At a glance

| Kiro feature | What we did | Where |
| --- | --- | --- |
| **Spec-driven development** | 5 specs. Kiro authored and implemented 4 of them end to end: **dead-tech-gallery**, **period-tombstone**, **resurrection-polish** and spec-bundle-export. Every requirement uses EARS, every design has a mermaid diagram, and every task is linked to requirement ids and ticked `[x]` by Kiro | `.kiro/specs/*/` |
| **Spec mode** | Kiro CLI `--v3 --mode spec` wrote the first two dead-tech specs | session 02 |
| **Steering: always** | `product.md` (dead tech leads; demo mode must cover every gallery entry), `tech.md` (token budget, retries, no secrets) | `.kiro/steering/` |
| **Steering: conditional (`fileMatch`)** | `structure.md` (app/lib/tests), `aws-target.md` (`lib/aws*.ts`: SAM rules with AWS doc citations) and `pbt.md` (`tests/**`: fast-check rules) | sessions 02 and 11 |
| **Steering: manual** | `pitch.md`, the judge pitch. Pull it in with `#pitch` when writing copy | session 11 |
| **Custom agents** | `ghostwriter-builder` implements tasks: scoped write paths, denied `.env*` reads, CLI hooks. `ghostwriter-reviewer` is a read-only reviewer; its one shell attempt was denied | `.kiro/agents/` |
| **Agent hooks (IDE)** | 8 `PostFileSave` hooks: tests, lint, schema guard, README/spec sync, plus Kiro-written `era-guard`, `gallery-demo-parity` and `a11y-contrast-check` | `.kiro/hooks/`, [kiro-hooks.md](kiro-hooks.md) |
| **Agent hooks (CLI)** | `postToolUse` runs Vitest after every write; `stop` runs a typecheck. Both were verified to execute | `ghostwriter-builder.json`, session 08 |
| **Kiro powers** | Kiro installed the AWS-authored **`aws-sam`** power (`kiro-cli powers install aws-sam`, which bundles SAM MCP tools and CloudFormation steering) to prepare an AWS serverless starter | session 11 |
| **MCP** | `fetch`, plus **AWS Documentation MCP** (`awslabs.aws-documentation-mcp-server`, no credentials) in the workspace config | `.kiro/settings/mcp.json` |
| **Subagents, knowledge, code intelligence** | Kiro V3 listed `invoke_sub_agent`, `knowledge`, LSP/tree-sitter `code`, `web_fetch` and `createHook` as available. Session 11 used `web_fetch` to read AWS SAM and Lambda docs | session 11 |
| **Todo lists** | Kiro created and worked through its own task lists while implementing specs | sessions 01 and 04 |
| **Property-style tests** | No `..` in sanitised paths; for every gallery entry `detectEra(snippet) === entry.era`; 50 strings never throw | `tests/` |

## The loop we actually ran (kiro-cli 2.37.1, all on 23 Nov 2026 IST except session 01)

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
| 12 | Round-2 spec authoring | V3 spec mode | **Stopped: monthly request limit reached** (see below) | none |

\* A machine restore lost the original commits for sessions 09 and 10. Kiro's edits were re-applied **verbatim**: from the Kiro session record for session 09, and from Kiro's own diff for session 10. The rest of session 09's edits (extra negative tests, generic era in idea mode, spec task 14) were not recoverable and were not rewritten by hand.

## Spec vs vibe, honestly
- **Spec:** every headline Resurrection feature (gallery, period tombstones, Before/After, era accuracy and accessibility) went requirements → design → tasks first, then task-by-task implementation. The reviewer agent's findings became a spec (`resurrection-polish`) rather than ad-hoc patches. That made the fixes traceable: for example, "the gallery's era SHALL be authoritative" is criterion 1.3.
- **Vibe (labelled):** sessions 08–10 were short direct prompts from smoke-test screenshots, with no spec. They were the quickest way to fix a one-line bug, but nothing tied them to a requirement. Session 09's one-off fix was even lost in a restore and only partly recovered, which is a small argument for specs.
- **Human role:** the operator wrote the prompts, ran the headless smoke tests and screenshots, and committed. Kiro wrote the specs, steering, hooks, agent config and the feature code.

## Hooks: what runs where (verified)
- **IDE `PostFileSave` hooks** fire only in **Kiro IDE**. They were not exercised from the CLI; the video's Kiro IDE shots will show them.
- **CLI agent hooks:** a probe agent with marker-file commands showed that `postToolUse` and `stop` **execute** in `kiro-cli chat --no-interactive`. `agentSpawn` **did not run** in non-interactive mode. Evidence is in session 08's log.

## Planned but blocked by the Kiro limit (round 2)
The round-2 review ([submission/winnability.md](submission/winnability.md)) chose three specs: **proof-of-resurrection** (a behavioural contract as fast-check property tests, run live in the browser), **aws-afterlife** (an AWS SAM starter: Lambda, DynamoDB and HTTP API) and **fresh-graveyard** (Parse.com, Yahoo Pipes and Pebble replace the crowded Clippy, MySpace and Google Reader). Session 11 prepared the tooling for them: steering, the power and MCP. Session 12 failed with:

```
ServiceQuotaExceededException ... "reason":"MONTHLY_REQUEST_COUNT"
You've reached your monthly usage limit. Please return next month to continue building.
```

The `aws-docs` MCP server is configured (its package installs via `uvx`), but Kiro had not called it before the limit hit. In session 11 Kiro's attempt to edit `mcp.json` was blocked by a workspace safety rule, so it used `web_fetch` on docs.aws.amazon.com instead, and the operator then added the server with `kiro-cli mcp add`.

## Credits
`kiro-cli /usage` (KIRO FREE, resets 1 Dec 2026): 5.52 credits before 23 Nov, 48.87 after round 1, and **50.00 of 50** after session 11. The separately redeemed Kiroween bonus credits were not visible to, or applied to, this CLI login. The next request was refused with `MONTHLY_REQUEST_COUNT`.

## Verification
`npm test` (124 tests), `npm run typecheck`, `npm run lint` and `npm run build` all pass. Headless-Chrome smoke test in offline demo mode:
- All 8 gallery cards resurrect with the correct era class.
- Keyboard activation moves focus to the textarea.
- The zip download works, and arrow keys move between tabs.
- The "plant swap app" idea gets the generic tombstone.
- There are no console errors.

Screenshots: `docs/10-*.png` to `docs/14-*.png` and `docs/tomb-*.png`.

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
