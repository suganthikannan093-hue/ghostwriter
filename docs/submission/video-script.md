# Video script and shot list: GhostWriter — "The afterlife of sunset platforms" (target 2:40, hard limit < 3:00)

Rules: public YouTube, **no copyrighted music** (silence or royalty-free/self-made audio only), no third-party logos. Gallery text names dead products only as historical references; keep them on screen briefly. **Lead with Parse.com**, not GeoCities (the most common pick in last year's entries). Record at 1920×1080 in offline demo mode: `GHOSTWRITER_MODE=demo npm run dev` (demo mode is instant, deterministic and makes no AI calls).

Ready-made footage from the headless smoke test is in [`../video-assets/`](../video-assets/): `flow-gallery-proof-awssam.mp4` (25 s, all 8 cards, proof runs, AWS SAM stack), `01-hero-graveyard.png`, `tomb-*.png`, `contract-*.png` (proof results), `02-parse-before-after.png`, `04-parse-aws-sam-template.png`, `05-parse-aws-afterlife.png`, `06-mobile-390.png`. Use them as B-roll or as a fallback, but a live screen recording at 1080p will look better.

| # | Time | Shot (screen) | Voice-over | Needs |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:15 | Landing page, slow pan across the **Platform Graveyard** (Parse, Yahoo Pipes, Pebble first) | "Platforms die on someone else's schedule. Parse gave thousands of apps one year to move. Yahoo Pipes and Pebble just went dark. What dies with them isn't the code, it's the behaviour." | Browser |
| 2 | 0:15–0:35 | Click **Parse.com Cloud Code** → Cloud Code loads → **⚡ Resurrect** → Web 2.0 tombstone, *RIP 2011–2017* | "GhostWriter is the afterlife of sunset platforms. Paste what's left, or pick a tombstone." | Browser |
| 3 | 0:35–0:50 | `requirements.md` (EARS `WHEN … SHALL`), then `design.md` scrolled to **Correctness Properties** | "You get a real Kiro spec: EARS requirements, a design and tasks. And a behavioural contract: what the old code actually did." | Browser |
| 4 | 0:50–1:10 | The **🧪 Contract** tab is already open → **▶ Run proof** → three rows turn green, "✓ 100 runs passed", **Verified against the reference core** | "Then GhostWriter proves it. fast-check throws a hundred random inputs at the reborn core, right in your browser. beforeSave still rejects a score with no player. The nightly purge never deletes recent scores." | Browser |
| 5 | 1:10–1:20 | Quick cuts: **Yahoo Pipes** and **Pebble** proofs green; **GeoCities** shows "Contract only, not run" | "We only say verified when it really ran." | Browser |
| 6 | 1:20–1:40 | Stack → **AWS serverless (SAM)** → Resurrect → Starter code → `template.yaml` → **⏪ Before / After**: "AWS afterlife" (beforeSave → Lambda, Parse class → DynamoDB, background job → EventBridge Scheduler) | "Every zip ships those property tests. And the afterlife can be AWS: Lambda, DynamoDB and a scheduler for the old cron job, all checked with cfn-lint." | Browser (+ optional terminal: `npm run lint:cfn` → "8 of 8 templates passed") |
| 7 | 1:40–2:00 | **Kiro IDE**: open the unzipped Parse project → **Specs** panel → **Start task** on task 1 | "Open the zip in Kiro and the resurrection continues, task by task." | **Kiro IDE on screen** |
| 8 | 2:00–2:30 | **Kiro IDE** on the GhostWriter repo: `.kiro/specs` (8 specs, every task ticked), steering (always, fileMatch `pbt.md`/`aws-target.md`, manual `#pitch`), the two custom agents, the `aws-sam` power, MCP servers; save `lib/reborn/parse-cloud-code.ts` → **proof-parity** hook fires. 3 s on `docs/kiro-logs/` | "GhostWriter was built the same way. Kiro's spec mode wrote the specs, a sub-agent read the AWS docs over MCP, and our builder agent implemented every task with tests running after each write." | **Kiro IDE on screen** (IDE hooks fire only there) |
| 9 | 2:30–2:40 | Back to the graveyard; ghost logo; tagline | "GhostWriter. When a platform dies, its behaviour shouldn't." | Browser |

## Shots that need Suganthi
- **Shots 7 and 8 need Kiro IDE** installed and signed in on her own machine (the box has only the CLI, which cannot show the Specs panel, "Start task" or IDE save hooks). IDE requests use the same kiroween-26 credits, so keep it short.
- Backup for shot 8 if the IDE isn't available: a terminal running `kiro-cli chat --agent ghostwriter-builder` next to `docs/kiro-logs/`. Weaker for judges.
- Voice-over: her own voice, or a royalty-free TTS voice. No music with a copyright.

## Recording tips
- Use a clean browser profile, no bookmarks bar, no notifications or personal tabs.
- Do not show `.env.local`, terminals with keys, or the account page.
- Live mode (with an OpenAI key) takes 10–15 s per resurrection; stick to demo mode for the video.
