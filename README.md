# 👻 GhostWriter: the afterlife of sunset platforms

Kiroween 2026 · **Resurrection** category · MIT

> When a platform dies, its behaviour shouldn't.

Parse.com gave thousands of apps one year to migrate. Yahoo Pipes and Pebble went dark. Migrations rewrite the code and quietly lose the *behaviour*. Pick a tombstone from the **Platform Graveyard** (Parse.com Cloud Code, Yahoo Pipes, a Pebble watchface, a GeoCities guestbook CGI, Winamp playlists, a Flash game, an ICQ buddy list, WAP Snake) or paste your own dead code. Press **Resurrect** and GhostWriter returns a **Kiro-ready project**:

- a **Kiro spec**: `requirements.md` with **EARS** criteria, `design.md` with a mermaid architecture and a **Correctness Properties** section, and `tasks.md` linked to requirement ids
- a **behavioural contract**: 3–6 properties drawn from the dead code (hand-tailored per card in demo mode, model-written in live mode), shipped as **property-based tests** (`fast-check`; `hypothesis` for Python) in **every** zip
- **Proof of Resurrection**: for Parse, Yahoo Pipes, Pebble and WAP Snake the 🧪 Contract tab opens first and **▶ Run proof** runs the properties in your browser against a reference core and shows `✓ 100 runs passed` (or the shrunk counterexample)
- an optional **AWS afterlife**: a SAM starter (Lambda + DynamoDB + HTTP API, a schedule for old cron jobs), checked with `cfn-lint`. No AWS account needed
- a **period-styled tombstone** (Web 2.0 gloss, Pebble e-paper, 90s web, 2000s aqua, Flash neon, Nokia LCD) and a **Before / After** view
- `.kiro/steering/*`, a `spec-sync` hook and a runnable starter (Next.js, Node CLI, FastAPI or AWS SAM), downloadable as a zip that opens in Kiro

![Platform Graveyard](docs/video-assets/01-hero-graveyard.png)
![Proof of Resurrection](docs/video-assets/contract-01-parse-com-cloud-code.png)
![AWS afterlife](docs/video-assets/02-parse-before-after.png)

## Who it's for
- **Teams facing a platform shutdown or forced migration** (a BaaS, a mashup service, a device SDK): get the old behaviour written down as requirements and executable properties *before* you rewrite.
- **Maintainers inheriting dead code**: a spec and a test contract to hand to Kiro (or any developer) instead of a pile of legacy files.
- **Anyone curious**: the offline demo needs no login or key; every card works.

## Run it

```bash
npm install
cp .env.example .env.local     # optional: add OPENAI_API_KEY
npm run dev                    # http://localhost:3300
```

**Demo mode is the default** for every visitor (badge in the header): a deterministic offline resurrection, no API call, so judges can try every screen. Live AI is opt-in: with a key on the server, untick "Use offline demo mode (no API call)" and the badge changes to LIVE. Without a key, demo mode is the only mode.

| Command | What |
| --- | --- |
| `npm test` | Vitest: unit and `fast-check` property tests (sanitiser, renderers, contract, reference cores and mutants, proof runner, gallery/era accuracy, generated starters) |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc --noEmit` |
| `npm run lint:cfn` | Writes the `aws-sam` `template.yaml` of every gallery entry to a temp directory and runs `cfn-lint` on each. Needs `pip install cfn-lint` (or `CFN_LINT=/path/to/cfn-lint`). Nothing is deployed and no AWS account or network is used |
| `npm run build && npm start` | production on port 3300 |

Env: `OPENAI_API_KEY` (optional), `OPENAI_MODEL` (default `gpt-4o-mini`), `GHOSTWRITER_MODE=demo` (force demo). Live AI calls are rate-limited per visitor (`lib/ratelimit.ts`: 8 per 10 min, 4 concurrent; tune with `GHOSTWRITER_RATE_LIMIT`, `GHOSTWRITER_RATE_WINDOW_MS`, `GHOSTWRITER_MAX_CONCURRENT`); demo mode is not limited.

## Behavioural contract

- Every spec carries `properties`: correctness properties tied to EARS requirement ids, rendered as `## Correctness Properties` in `design.md`.
- Every zip contains `tests/properties.test.ts` (`fast-check`) or, for Python, `tests/test_properties.py` (`hypothesis`); with no valid property it is a placeholder with one skipped test.
- The **🧪 Contract** tab lists them. For Parse, Yahoo Pipes, Pebble and WAP Snake, **▶ Run proof** loads `fast-check` in the browser and runs the properties against the reference core in `lib/reborn/` (100 runs, seed 42).
- The panel says "Verified against the reference core" only when every property ran and passed; the other four cards are "Contract only, not run".
- Honesty boundary: the browser runs only committed reference cores, never model-written code. Generated tests are text that you run yourself; the Python (hypothesis) output is checked locally, not in CI.

## AWS afterlife

- Pick the **AWS serverless: Lambda + DynamoDB + HTTP API (SAM)** starter stack and the zip gains `template.yaml`, `src/handler.ts`, `src/validate.ts`, `package.json`, `tsconfig.json` and a README with the AWS steps.
- `lib/aws.ts` maps dead components to AWS services (Parse hook to Lambda, Parse class to DynamoDB, Parse job to EventBridge Scheduler, Pipes module to Step Functions, static pages to S3 + CloudFront, CGI script to Lambda, flat file to DynamoDB). The table appears as `## AWS afterlife` in `design.md` (every stack) and in the Before / After tab. Step Functions and S3 + CloudFront rows are documented, not generated.
- Scope: templates and docs, validated locally with `npm run lint:cfn` (cfn-lint only). GhostWriter never calls AWS, runs `sam` or deploys anything. The generated README lists `cfn-lint template.yaml`, `sam build`, `sam deploy --guided` and `sam delete` as steps for you to run; `sam build` and the deployed API URL were not verified here.

## Architecture

```mermaid
flowchart LR
  UI[GhostWriter.tsx] -- POST /api/resurrect --> API
  API --> Z[zod validate] --> K{OPENAI_API_KEY?}
  K -- yes --> O[gpt-4o-mini strict JSON schema<br/>retry 429/5xx] --> P[SpecSchema.parse]
  K -- no --> D[demoSpec]
  P & D --> S[sanitize paths/dedupe/caps] --> UI
  UI --> E[lib/eras.ts GALLERY + detectEra] --> T[era-styled tombstone + Before/After]
  UI --> M[lib/markdown.ts → Kiro docs + steering + hook] --> ZIP[JSZip download]
```

- `app/components/GhostWriter.tsx`: input, era-styled tombstone, tabs (requirements/design/tasks/🧪 Contract/starter code/Before-After), file tree, zip
- `app/components/GalleryGrid.tsx`: the Platform Graveyard, keyboard-operable cards · `app/components/ProofPanel.tsx`: in-browser fast-check runner
- `lib/eras.ts`: 8 gallery entries and word-boundary `detectEra()` · `lib/demo-entries*.ts`: tailored offline blueprints · `lib/contract.ts`, `lib/proof.ts`, `lib/reborn/*`: behavioural contract and reference cores · `lib/aws.ts`: AWS afterlife map and SAM generator · `scripts/lint-cfn.ts`
- `app/api/resurrect/route.ts` — `GET` mode, `POST` resurrect (400/401/422/502/503 errors)
- `lib/schema.ts` zod + strict JSON schema · `lib/prompt.ts` · `lib/llm.ts` · `lib/safe.ts` · `lib/markdown.ts` · `lib/demo.ts`
- One model call per resurrection (~10–15 s, a fraction of a cent on gpt-4o-mini). Notes are not stored. Model-written paths are sanitised (no `..`, no absolute paths, no `.kiro/` overrides).

## How Kiro was used

Full write-up: **[docs/KIRO.md](docs/KIRO.md)**. Session transcripts: [docs/kiro-logs/](docs/kiro-logs/) (21 logs). Hook reference: [docs/kiro-hooks.md](docs/kiro-hooks.md).

| Kiro feature | File(s) | What it did here |
| --- | --- | --- |
| **Specs** (8) | `.kiro/specs/` incl. `fresh-graveyard`, `proof-of-resurrection`, `aws-afterlife` | Written in **CLI spec mode**, implemented task by task (37 round-3 tasks, all ticked by Kiro) |
| **Steering** | always: `product.md`, `tech.md` · fileMatch: `structure.md`, `aws-target.md`, `pbt.md` · manual: `pitch.md` | Sunset platforms lead; demo covers every card; SAM and fast-check rules load only for matching files |
| **Custom agents** | `.kiro/agents/ghostwriter-builder.json`, `ghostwriter-reviewer.json` | The builder implemented every round-3 task with scoped writes and denied `.env*` reads |
| **Hooks** | 10 IDE hooks in `.kiro/hooks/` (incl. `proof-parity`, `cfn-lint-on-aws-save`) + CLI `postToolUse` (Vitest) and `stop` (typecheck) | CLI hooks ran in every builder session; IDE hooks fire in Kiro IDE |
| **MCP** | `.kiro/settings/mcp.json`: AWS Documentation MCP server, `fetch` | A Kiro sub-agent made 40+ `aws-docs` calls to ground the SAM design |
| **Powers** | AWS `aws-sam` power | Activated; its CloudFormation steering set the template baseline |
| **Sub-agents** | `invoke_sub_agent` | AWS research for the aws-afterlife spec |

GhostWriter also **outputs Kiro**: every resurrected zip contains `.kiro/specs/<slug>/`, `.kiro/steering/` and a `spec-sync` hook, so the revived project opens in Kiro ready for "Start task".

> Hook format follows the current Kiro docs (`.kiro/hooks/*.json`, `"version": "v1"`, PascalCase triggers). Older `.kiro.hook` files are the IDE 0.x format.

## License

MIT. See [LICENSE](LICENSE).
