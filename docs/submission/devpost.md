# Devpost draft: GhostWriter (Kiroween 2026, second entry)

> DRAFT ONLY. Nothing has been submitted. Before pasting this into Devpost, Suganthi must confirm the title, category and every link: the repo state she wants judges to see (`kiroween-final` is unpushed), a Vercel redeploy, and a public YouTube video under 3 minutes. GhostWriter is a separate entry from the owner's other Kiroween project and shares no code with it.

**Title:** GhostWriter: The Afterlife of Sunset Platforms

**Tagline (≤ 200 chars):** Paste the remains of Parse, Yahoo Pipes or a Pebble watchface. Get a Kiro spec, a behavioural contract proven with property-based tests, and an AWS serverless afterlife.

**Category:** Resurrection

**Links:** Live app: <Vercel URL after redeploy> · Repo: https://github.com/suganthikannan093-hue/ghostwriter (after `kiroween-final` is pushed) · Video: <public YouTube URL, under 3 min>

## Inspiration
Platforms die on someone else's schedule. Parse.com announced its shutdown in January 2016 and gave thousands of apps a year to move. Yahoo Pipes closed in 2015. Pebble stopped making watches in 2016. What a migration loses is rarely the code; it is the *behaviour*: the beforeSave rule that rejected a bad score, the pipe that filtered and sorted a feed. Kiro's spec-driven workflow is the right afterlife: requirements and properties outlive runtimes.

## Who it's for
Teams facing a platform shutdown or forced migration (a BaaS like Parse, a mashup service like Yahoo Pipes, a device SDK like Pebble's), and maintainers inheriting dead code. They get the old behaviour as requirements and executable properties before they rewrite. Judges can try every card offline with no login or key: offline demo mode is the default, and live AI mode is opt-in.

## What it does
- **Platform Graveyard:** 8 tombstones (Parse.com Cloud Code first, then Yahoo Pipes, Pebble, GeoCities, Winamp, Flash, ICQ and WAP Snake), each with born–died years, cause of death and an authentic snippet. Or paste your own dead code or notes.
- **Resurrect:** a full Kiro project: EARS `requirements.md`, `design.md` with a mermaid diagram and **Correctness Properties**, `tasks.md` linked to requirement ids, `.kiro/steering` and a `spec-sync` hook.
- **Behavioural contract:** 3–6 properties drawn from the dead artifact (hand-tailored per card in demo mode, model-written in live mode), each tied to EARS ids, shipped as **fast-check property tests in every generated zip** (hypothesis for the Python stack).
- **Proof of Resurrection:** for Parse, Yahoo Pipes, Pebble and WAP Snake, **▶ Run proof** runs the properties in the browser against a pure reference core: `✓ 100 runs passed`, or the shrunk counterexample. It says "verified" only for properties that really ran.
- **AWS afterlife:** an optional **AWS SAM** starter (Lambda + DynamoDB + HTTP API, an EventBridge schedule when the dead tech had a cron job), with a component map such as "Parse beforeSave → Lambda, Parse class → DynamoDB, background job → EventBridge Scheduler". Validated locally with cfn-lint. No AWS account, nothing deployed.
- **Period tombstones** (Web 2.0 gloss, Pebble e-paper, 90s web, 2000s aqua, Flash neon, Nokia LCD) and a **Before / After** view.
- **Offline demo mode by default:** no login or key, a tailored result for every card; live AI mode is opt-in. Live mode uses gpt-4o-mini with a strict JSON schema, rate limits and path sanitising.

## How we built it
Next.js 15, React 19, strict TypeScript, zod, JSZip, fast-check and Vitest (**220 tests**). `npm run lint:cfn` checks the SAM template of every card (8/8). A headless-Chrome smoke test (25/25 checks) drives every card, every proof and the SAM stack.

## How we used Kiro, feature by feature

| Kiro feature | How it was used | GhostWriter feature it produced | Evidence |
| --- | --- | --- | --- |
| **Spec mode** (CLI `--v3 --mode spec`) | 8 specs in total: 5 written in spec mode (including all three round-3 specs in one session, then revised to the approved scope), 3 from earlier sessions; 7 implemented by Kiro | Fresh graveyard, proof of resurrection, AWS afterlife | `.kiro/specs/`, sessions 02, 12, 13 |
| **Specs → tasks** | 37 round-3 tasks, each linked to EARS ids, implemented in order and ticked `[x]` by Kiro | Every round-3 feature | `tasks.md` files, sessions 14–16 |
| **Custom agent `ghostwriter-builder`** | Scoped write paths, denied `.env*` reads; implemented every task | All feature code | `.kiro/agents/`, sessions 14–16 |
| **Custom agent `ghostwriter-reviewer`** | Read-only review whose findings became the `resurrection-polish` spec | Era accuracy, a11y fixes | sessions 06–07 |
| **CLI hooks** | `postToolUse` ran Vitest after every write; `stop` ran a typecheck | Kept 215 tests green through 3 implementation sessions | sessions 08, 14–16 |
| **IDE hooks** (10) | Save-time guards: tests, lint, schema, era, gallery/demo parity, a11y contrast, **proof-parity** (reference cores still pass and match the shipped core), **cfn-lint on `lib/aws.ts`** | Regression guards for the contract and SAM templates | `.kiro/hooks/`, `docs/kiro-hooks.md` |
| **Steering: always / fileMatch / manual** | `product.md`, `tech.md`; `pbt.md` loads for `tests/**`, `aws-target.md` for `lib/aws*.ts`; `#pitch` for copy | Property-test style, SAM rules (no account ids, no hard-coded region, least privilege), the pitch | `.kiro/steering/` |
| **MCP: AWS Documentation server** | A sub-agent made 40+ `aws-docs` calls (`search_documentation`, `read_documentation`, `read_sections`, `search_table`) before the SAM design | Grounded SAM resource names, cited in the design | session 12, `aws-afterlife/design.md` |
| **Kiro power: `aws-sam`** | Installed by Kiro, activated, its CloudFormation steering read | Template baseline: SSE, point-in-time recovery, tracing, SAM policy templates, pay-per-request | sessions 11, 12 |
| **Sub-agents** | `invoke_sub_agent` for the AWS research | aws-afterlife design | session 12 |
| **Property-based testing** | fast-check across the app and its mutants; fast-check / hypothesis in every generated zip | The behavioural contract and the Proof panel | `tests/*.property.test.ts`, `lib/reborn/` |
| **Vibe sessions (labelled)** | Short fixes from smoke screenshots, compared honestly with spec work | Year/copy fix, hook updates | sessions 08–10, 17 |
| **The output itself** | Every zip contains `.kiro/specs`, `.kiro/steering` and a hook | The resurrected project continues in Kiro | `lib/markdown.ts` |

All session transcripts are in `docs/kiro-logs/`. `docs/KIRO.md` answers each of the judges' Kiro questions (IDE vs CLI, custom agents, hooks, spec vs vibe, steering, MCP, PBT, powers) directly. `docs/KIRO.md` has the session table, a credit ledger and what was and wasn't verified.

## Challenges we ran into
- **Proving behaviour without overclaiming.** We only run committed reference cores in the browser, never model-written code, and we test the proof itself against deliberately broken mutants. One Snake mutant slipped through about a quarter of seeds at 100 runs; Kiro raised the mutant check to 500 runs.
- **A real AWS bundling bug.** An esbuild ESM bundle of the AWS SDK crashed on load. Kiro found it by running the generated starter and fixed the template (`External: @aws-sdk/*`).
- **Haunted keyword matching.** "Plant swap app" matched WAP; we moved to word-boundary matching with authoritative per-card eras.
- **Credits on the wrong login.** The bonus credits sat on a Google login while the CLI used a Builder ID; the first round stopped at the free-plan limit.

## Accomplishments that we're proud of
- Under 10 seconds from landing page to a green "Verified against the reference core": pick a card, Resurrect, Run proof.
- Every zip ships property tests; every SAM template passes cfn-lint.
- The repo's `.kiro/` shows the whole chain: spec → tasks → code → hooks → proof.

## What we learned
Correctness properties are the most portable part of a dead system. Property-based testing also tested our tests: a deliberately broken Snake core slipped past 100 random runs about a quarter of the time, so the check was raised to 500. Writing them as EARS-linked properties first made the migration testable, and Kiro's spec mode plus a scoped builder agent turned three large specs into working features in a day.

## What's next for GhostWriter
- Upload a whole dead repo (zip) and extract a contract per module.
- Run the generated property tests against the user's own migrated code, not just the reference core.
- Optional one-click deploy of the SAM starter for users who bring their own AWS account.

## Built with
nextjs · react · typescript · zod · jszip · fast-check · hypothesis · vitest · aws-sam · cfn-lint · openai (gpt-4o-mini) · kiro · kiro-cli · kiro-powers · mcp · vercel
