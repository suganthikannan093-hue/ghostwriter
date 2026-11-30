# Devpost draft: GhostWriter (Kiroween 2026)

> DRAFT ONLY. Nothing has been submitted. Before pasting this into Devpost entry 1284833, the owner must confirm the title, category and every link (the repo must be public, the Vercel redeploy must be done, and the YouTube video must be public). If the round-2 features (proof of resurrection, AWS starter, fresh gallery) ship after Kiro credits return, update the marked lines.

**Title:** GhostWriter: Bring Dead Tech Back to Life as a Kiro Spec

**Tagline (≤ 200 chars):** Pick a tombstone (a GeoCities guestbook, a Flash game, WAP Snake) and GhostWriter resurrects it as a Kiro-ready spec, steering, hooks and a runnable modern starter.

**Category:** Resurrection

**Links:** Live app: https://ghostwriter-suganthikannan093.vercel.app (needs a redeploy of `kiroween-final` first) · Repo: https://github.com/suganthikannan093-hue/ghostwriter (push `kiroween-final` → `main` first) · Video: <public YouTube URL, under 3 min>

## Inspiration
The web is a graveyard: guestbooks on GeoCities, Winamp skins, Flash games, ICQ buddy lists. Their ideas were good, but their runtimes died. Every developer also has a folder of side projects that never got past the login page. Kiro's spec-driven workflow is the perfect resurrection ritual: requirements outlive code. So we built a tool that writes the spell for you.

## What it does
- **Dead Tech Graveyard:** 8 tombstone cards of famous dead tech, each with born–died years, cause of death and an authentic period snippet. Click one, or paste your own Perl CGI, ActionScript, WML or rough notes.
- **Resurrect:** a full Kiro project: `requirements.md` with EARS acceptance criteria, `design.md` with a mermaid architecture, `tasks.md` linked to requirement ids, `.kiro/steering`, a `spec-sync` hook and a runnable starter (Next.js, Node CLI or FastAPI).
- **Period-styled tombstone:** beveled grey 90s web, glossy 2000s aqua, Flash neon or Nokia LCD green, with *RIP 1994–2009* and an epitaph.
- **Before / After:** the dead remains sit side by side with the modern stack, its first tasks and the file tree.
- **Download** a zip (or a single-markdown bundle) and open it in Kiro, ready for "Start task".
- **Offline demo mode** needs no login or API key, and gives a tailored result for every gallery entry. Live mode uses gpt-4o-mini with strict JSON schema output, per-visitor rate limits and path sanitising.

## How we built it
Next.js 15 (App Router), React 19, strict TypeScript, zod, JSZip and Vitest (124 tests). One structured-output call per resurrection, with a deterministic offline fallback. All era logic lives in a pure, tested module (`lib/eras.ts`).

## How we used Kiro, feature by feature

| GhostWriter feature | Kiro features that built it | Evidence |
| --- | --- | --- |
| **Dead Tech Graveyard** (8 cards, dead-tech default, tailored offline demo per card) | **Spec mode** (CLI `--v3 --mode spec`) wrote `dead-tech-gallery`: 5 requirements, 19 EARS criteria, 9 tasks. The **`ghostwriter-builder` custom agent** implemented the tasks one by one; its **`postToolUse` hook** ran Vitest after every write. **Steering** (`product.md`: "demo mode must cover every gallery entry") kept the offline demo in scope | `.kiro/specs/dead-tech-gallery/`, session logs 02 and 04 |
| **Period-styled tombstones** and era detection | Spec mode wrote `period-tombstone` (24 EARS criteria and a property-style test in the Testing Strategy). The builder agent implemented it, resuming the same session after a service throttle without losing task state. **fileMatch steering** (`structure.md`) kept `lib/eras.ts` pure and tested | `.kiro/specs/period-tombstone/`, session 05 |
| **Before / After**, accessibility and era accuracy | The read-only **`ghostwriter-reviewer` custom agent** audited the code and found that short keywords matched inside other words ("claim" matched AIM, `<Card>` matched WML), a wrong MySpace era, contrast failures and a focus gap. Kiro turned the review into a **third spec** (`resurrection-polish`: 32 criteria, 14 tasks) and implemented it. **IDE hooks** `a11y-contrast-check` and `gallery-demo-parity` now guard those regressions on save | session 06 → 07, `.kiro/hooks/` |
| **Smoke-test fixes** ("plant **swap**" matched WAP; mobile badge) | Labelled **vibe sessions**: short prompts from headless-browser screenshots. We compare them honestly with spec work in `docs/KIRO.md` | sessions 08–10 |
| **AWS afterlife** *(templates and docs, validated locally with cfn-lint, nothing deployed)* | Kiro installed the AWS **`aws-sam` power**, added **conditional steering** `aws-target.md` (SAM rules with AWS doc citations, loaded only for `lib/aws*.ts`) and `pbt.md` (fast-check rules for `tests/**`), plus a **manual** `pitch.md`. The **AWS Documentation MCP server** is configured with no credentials | session 11 |
| **The output itself** | Every resurrected zip contains `.kiro/specs`, `.kiro/steering` and a `spec-sync` hook, so the revived project continues in Kiro | `lib/markdown.ts` |

Every Kiro session transcript is in `docs/kiro-logs/` (12 sessions). The write-up records which CLI hooks we verified (after-write and end-of-turn: yes; session-start in non-interactive mode: no) and which only fire in the IDE.

## Challenges we ran into
- Era detection by keywords is surprisingly haunted. "Plant **swap** app" matched WAP, "Thomson" matched Office `mso` constants, and React `<Card>` matched WML. We moved to authoritative per-entry eras plus word-boundary, tag-aware matching.
- Keeping four period themes at WCAG AA contrast and still recognisable, and respecting `prefers-reduced-motion`.
- Service throttling mid-session. Resuming the same Kiro session by id kept the context and the task ticks intact.

## Accomplishments that we're proud of
- A judge can go from landing page to a downloadable Kiro project in two clicks, with no login or key.
- The repo's own `.kiro/` shows the full chain: requirements → design → tasks → code → review → spec → fix.
- 124 tests, plus a clean typecheck, lint and production build.

## What we learned
EARS criteria plus a read-only reviewer agent catch real bugs before users do. Writing "the gallery's era SHALL be authoritative" as a requirement made the fix obvious. Specs are a great medium for resurrection, because a dead project's intent survives much better as requirements than as code.

## What's next for GhostWriter
- **Proof of resurrection:** a behavioural contract extracted from the dead artifact, enforced with fast-check property tests and run live in the browser.
- **AWS afterlife (shipped as templates and docs, validated locally with cfn-lint, nothing deployed):** a SAM starter (Lambda + DynamoDB + HTTP API) that maps dead components to AWS services. `npm run lint:cfn` checks the template of every gallery card.
- **Fresher graveyard:** Parse.com, Yahoo Pipes, Pebble.
- Upload a whole dead repo (zip) and resurrect it module by module.

## Built with
nextjs · react · typescript · zod · jszip · vitest · openai (gpt-4o-mini) · kiro · kiro-cli · kiro-powers · mcp · vercel
