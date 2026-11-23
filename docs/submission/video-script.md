# Video script and shot list: GhostWriter (target 2:45, hard limit < 3:00)

Rules: public YouTube, **no copyrighted music** (silence, or royalty-free or self-made audio only), and no third-party logos. Gallery text names dead products as historical references. Keep them on screen briefly and **do not zoom in on the Winamp card** (its epitaph quotes a well-known slogan). GeoCities is the most common pick from last year's entries, so open on **Flash** and **WAP Snake** and use GeoCities only for the Before/After proof. Record at 1920×1080 in offline demo mode (`GHOSTWRITER_MODE=demo npm run dev`).

| # | Time | Shot (screen) | Voice-over | Needs |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:15 | Landing page; slow pan across the **Dead Tech Graveyard** | "Every app runs on a platform that will die. Flash. WAP. GeoCities. The ideas were good; the runtimes weren't." | Browser |
| 2 | 0:15–0:35 | Click **Macromedia Flash Game** → ActionScript loads → **⚡ Resurrect** → neon Flash tombstone, *RIP 1998–2020* | "GhostWriter resurrects dead tech. Pick a tombstone, or paste your own." | Browser |
| 3 | 0:35–0:55 | Scroll `requirements.md` (EARS `WHEN … THEN … SHALL`), then `tasks.md` | "You get a real Kiro spec: user stories, EARS acceptance criteria, a design and tasks linked to requirements." | Browser |
| 4 | 0:55–1:15 | **GeoCities** card → Resurrect → **⏪ Before / After ⏩**: 1999 Perl on the left, modern stack, first tasks and file tree on the right | "Before and after, side by side: the dead remains, and what they become." | Browser |
| 5 | 1:15–1:25 | Quick cut: **WAP Snake** Nokia-LCD tombstone | "Every era gets its own tombstone." | Browser |
| 6 | 1:25–1:40 | Starter code tab (orange `.kiro/` files) → **Download zip** | "Download it as a Kiro project: steering, a hook and a runnable starter." | Browser |
| 7 | 1:40–2:00 | **Kiro IDE**: open the unzipped project → Specs panel → **Start task** on task 1 → spec-sync hook ticks it | "Open it in Kiro, and the resurrection continues, task by task." | **Kiro IDE on screen** |
| 8 | 2:00–2:35 | **Kiro IDE** on the GhostWriter repo: `.kiro/specs` (all tasks ticked), steering (always, fileMatch, manual), agents, the `aws-sam` power, MCP; save `lib/eras.ts` → **era-guard** hook fires. Then 3 s on `docs/kiro-logs/` and the reviewer agent's P1 list | "GhostWriter was built the same way. Kiro wrote our specs in spec mode and implemented every task. Our reviewer agent's findings became a third spec. Hooks run tests and guard accessibility on every save." | **Kiro IDE on screen** (IDE hooks fire only there) |
| 9 | 2:35–2:45 | Back to the graveyard; ghost logo | "GhostWriter. Nothing you start has to stay dead." | Browser |

## Shots that need the owner
- **Shots 7–8 need Kiro IDE** installed, signed in, and recorded by the owner. The CLI cannot show the Specs panel, "Start task" or IDE file-save hooks. Kiro IDE requests also count against the Kiro limit, which is currently exhausted (see `docs/KIRO.md`). Check credits before recording.
- Backup for shot 8 if the IDE isn't available: a terminal showing `kiro-cli chat --agent ghostwriter-builder` with a write followed by the test run, alongside `docs/kiro-logs/`. That is weaker for judges.

## If the round-2 features ship (proof of resurrection, AWS starter, fresh gallery)
Replace shot 2 with **Parse.com Cloud Code** (fresh pick), add a 10 s "🧪 Contract: ✓ 100 runs passed" proof shot after shot 4, and choose the **AWS serverless (SAM)** stack in shot 6 to show `template.yaml`.

## Recording tips
- Demo mode gives instant, deterministic results. Live mode takes 10–15 s per resurrection, so cut the wait.
- Use a clean browser profile, with no bookmarks bar, notifications or personal tabs.
