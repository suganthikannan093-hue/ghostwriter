# 👻 GhostWriter: bring dead tech back to life as a Kiro spec

**Live:** https://ghostwriter-suganthikannan093.vercel.app · Kiroween 2026 · **Resurrection** category · MIT

Pick a tombstone from the **Dead Tech Graveyard**: a 1999 GeoCities guestbook CGI, Winamp skins, a Macromedia Flash game, an ICQ buddy list, Clippy, a MySpace profile, Google Reader OPML, or WAP Snake. You can also paste your own dead code or notes. Press **Resurrect** and GhostWriter returns a **Kiro-ready modern project**:

- a **period-styled tombstone** for the detected era (beveled 90s web, glossy 2000s aqua, Flash neon, Nokia LCD green), with *RIP born–died* and an epitaph
- a side-by-side **Before / After** view: the dead remains next to the modern stack, its first tasks and the file tree
- `requirements.md` with user stories and **EARS** acceptance criteria, `design.md` with a mermaid architecture, and `tasks.md` linked to requirement ids
- `.kiro/steering/*`, a `spec-sync` hook and a small runnable starter (Next.js, Node CLI or FastAPI), downloadable as a zip that opens in Kiro

Abandoned side-project notes work too ("Or try an abandoned idea").

![Dead Tech Graveyard](docs/10-gallery.png)
![Before / After](docs/12-before-after.png)

| 90s web | 2000s aqua | Flash | WAP |
| --- | --- | --- | --- |
| ![](docs/tomb-geocities.png) | ![](docs/tomb-winamp.png) | ![](docs/tomb-flash.png) | ![](docs/tomb-snake.png) |

## Run it

```bash
npm install
cp .env.example .env.local     # optional: add OPENAI_API_KEY
npm run dev                    # http://localhost:3300
```

No key? GhostWriter runs in **DEMO MODE** (badge in the header): a deterministic offline resurrection so judges can try every screen. With a key, there is also a "Use offline demo mode" checkbox.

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

- `app/components/GhostWriter.tsx`: input, era-styled tombstone, tabs (requirements/design/tasks/starter code/Before-After), file tree, zip
- `app/components/GalleryGrid.tsx`: the Dead Tech Graveyard, keyboard-operable cards
- `lib/eras.ts`: 8 gallery entries (born/died, cause of death, era, snippet) and word-boundary `detectEra()`, pure and tested
- `app/api/resurrect/route.ts` — `GET` mode, `POST` resurrect (400/401/422/502/503 errors)
- `lib/schema.ts` zod + strict JSON schema · `lib/prompt.ts` · `lib/llm.ts` · `lib/safe.ts` · `lib/markdown.ts` · `lib/demo.ts`
- One model call per resurrection (~10–15 s, a fraction of a cent on gpt-4o-mini). Notes are not stored. Model-written paths are sanitised (no `..`, no absolute paths, no `.kiro/` overrides).

## How Kiro was used

Full write-up: **[docs/KIRO.md](docs/KIRO.md)**. Session transcripts: [docs/kiro-logs/](docs/kiro-logs/) (12 sessions). Hook reference: [docs/kiro-hooks.md](docs/kiro-hooks.md).

| Kiro feature | File(s) | What it did here |
| --- | --- | --- |
| **Specs** | `.kiro/specs/{dead-tech-gallery,period-tombstone,resurrection-polish,spec-bundle-export,ghostwriter}/` | Kiro authored (the first two in **CLI spec mode**) and implemented every dead-tech feature task by task. Requirements use EARS, designs include mermaid diagrams, and tasks are ticked |
| **Steering** | always: `product.md`, `tech.md` · fileMatch: `structure.md`, `aws-target.md`, `pbt.md` · manual: `pitch.md` | Dead tech leads; demo mode covers every gallery entry; `lib/` stays pure; SAM and fast-check rules load only for matching files |
| **Custom agents** | `.kiro/agents/ghostwriter-builder.json`, `ghostwriter-reviewer.json` | The builder implements tasks with scoped writes and denied `.env*` reads; the read-only reviewer's P1–P3 review became the `resurrection-polish` spec |
| **Hooks** | 8 IDE `PostFileSave` hooks in `.kiro/hooks/`, plus CLI agent hooks (`postToolUse` runs Vitest, `stop` runs typecheck) | CLI hooks were verified to execute; IDE hooks fire in Kiro IDE |
| **Powers** | AWS `aws-sam` power (installed by Kiro via `kiro-cli powers install`) | Bundled SAM tooling and CloudFormation steering for the AWS serverless starter (its steering guide was read; the power listed no callable tools) |
| **MCP** | `.kiro/settings/mcp.json`: `fetch` and the AWS Documentation MCP server | Docs lookups, with no credentials in the repo |

GhostWriter also **outputs Kiro**: every resurrected zip contains `.kiro/specs/<slug>/`, `.kiro/steering/` and a `spec-sync` hook, so the revived project opens in Kiro ready for "Start task".

> Hook format follows the current Kiro docs (`.kiro/hooks/*.json`, `"version": "v1"`, PascalCase triggers). Older `.kiro.hook` files are the IDE 0.x format.

## License

MIT. See [LICENSE](LICENSE).
