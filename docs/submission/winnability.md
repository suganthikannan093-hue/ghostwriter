# Winnability review: GhostWriter for Kiroween 2026 (Resurrection)

Sources, fetched 23 Nov 2026: [kiroween.devpost.com](https://kiroween.devpost.com/), [/rules](https://kiroween.devpost.com/rules), [/resources](https://kiroween.devpost.com/resources), and the [Kiroween 2025 project gallery](https://kiroween-2025.devpost.com/project-gallery) (744 projects scraped; winners labelled). The 2026 gallery is not published yet.

## How judging works (2026 rules)
- **Stage 1, pass/fail:** does the project fit the theme and reasonably use the required tools (Kiro)? "Insufficient use of Kiro will result in disqualification."
- **Stage 2:** five equally weighted criteria, 10 points each: Potential Impact, Technological Implementation (how thoroughly and skilfully Kiro was used, the variety of Kiro tools, experimentation), Design, Innovation/Idea, and Presentation (the video).
- The write-up must show "next-level understanding" of Kiro IDE/CLI/Web/Crew, custom agents, hooks, specs vs vibe coding, steering, MCP, **property-based testing** and **Kiro powers**. The 2026 overview also highlights **Kiro Crew** and **powers**, which are new this year.
- **Sponsor:** Amazon Web Services. **Tools featured:** Kiro (IDE, CLI, Web, Crew, powers, MCP). No other partner tools are listed.
- Best Demo goes to the top Presentation score among the top 10% overall. The bonus prizes (Blog, Social Blitz) need public posts, which the owner must approve.

## What the competition looks like (Kiroween 2025, same Resurrection wording)
- **Winner, Best Resurrection: Faxi.** Fax machine to AI to email and bookings, for offline seniors in Japan. It won on a **real audience with a real problem**, not on nostalgia.
- Other winners: GeoSpirits ("Resurrecting GeoCities"), ELIZA Exhumed, Teletext Reborn, Dark Ledger (COBOL), BlueKai (Bluesky on a flip phone), Protocol Resurrection Machine, and Legacy Resurrection Studio (legacy UI to modern React).
- **How crowded our concept and picks are** (keyword counts across the 744 titles and taglines):

| Theme | 2025 count | Notes |
| --- | --- | --- |
| "Resurrect legacy or abandoned code into a modern stack or roadmap" | **~20+** | Necromancer (×2), NECRO, CodeArchaeologist, Graveyard Reanimator, Kiro Necro-Engine, Seance Stock (abandoned GitHub projects), Haunted Refactorium, Legacy Resurrection Studio, Dev100x, RhinoKiro, SAP/ABAP and COBOL resurrection… **GhostWriter's core idea sits in the most crowded lane.** |
| "spec" in the tagline | 49 | Spec-driven is table stakes, not a differentiator |
| GeoCities | 4 | Including a **winner** (GeoSpirits) and Geo Cities AI and GeoCities-Reborn |
| Clippy | 4 | ClippyOS, Clippy's Revenge (×2) |
| MySpace | 3 | |
| Google Reader / RSS | 1 / 8 | Watcher ("resurrect Google Reader") |
| Flash | 3 | |
| Winamp | 2 | Spec-Tape mixtapes nearby |
| ICQ / AIM | ~1 | |
| WAP / Nokia Snake | 1 | |
| BBS / Teletext / COBOL / terminal-CRT | 7 / 5 / 5 / 20 | Avoid |
| **Parse.com, Yahoo Pipes, Pebble, Google Wave, Java applets** | 0 / 1 / 0 / 0 / 0 | **Fresh.** Parse and Pebble are developer platforms that real teams had to migrate off |

**Fresher picks:** Parse.com Cloud Code (shut down 2017; the textbook "platform sunset forced a migration"), Yahoo Pipes (2015), Pebble watchfaces (2016), Google Wave gadgets (2012), Java applets (deprecated 2017). Keep only the most legible classics (Flash, Winamp, WAP Snake, ICQ, one GeoCities card) and **retire Clippy, MySpace and Google Reader** from the gallery. Lead the video with a fresh pick, not GeoCities.

## BEFORE scores (harsh, state at the end of the previous round)

| Criterion | Score /10 | Why |
| --- | --- | --- |
| Potential Impact | **4** | It reads as a nostalgia toy. There is no named audience or pain point; output in demo mode is templated, and nothing proves the "reborn" code preserves the dead tech's behaviour. Who would use it on Monday? |
| Technological Implementation | **6** | Real Kiro breadth through the CLI: 5 specs, spec mode, 2 custom agents, CLI and IDE hooks, steering, and 10 logged sessions. But **no powers, no MCP actually used by Kiro**, no Kiro IDE footage, no Crew, the property tests are hand-rolled loops rather than PBT, and there is no AWS (sponsor) integration. |
| Design | **6.5** | Coherent, accessible, period tombstones and Before/After. The output is still mostly walls of markdown, and nothing visibly says "this resurrection works". |
| Innovation / Idea | **3.5** | "Legacy or abandoned project → modern spec" was done 20+ times in 2025, and GeoCities and Clippy are the most-used picks. The one unique angle (it **outputs a Kiro project**) is under-sold. |
| Presentation | **3** | No current video. The old 85-second clip predates the gallery, and Kiro IDE footage is missing. This is 20% of the score and the Best Demo prize. |
| Fit to Resurrection | 7 | Fits the wording ("reimagine obsolete tech with today's innovations"), but weakly on "solving tomorrow's problems". |
| **Average of the five criteria** | **4.6 / 10** | Likely passes Stage 1, but is not currently a category contender |

## Weakest points (ranked)
1. **No video** (Presentation 20%), and Kiro IDE shots are missing.
2. **Crowded concept and crowded picks**, with no differentiator a judge remembers.
3. **No proof the resurrection is faithful.** It is just generated docs and a stub.
4. **No credible real-world problem** compared with last year's winner (Faxi).
5. **Kiro breadth gaps** that the 2026 write-up explicitly asks about: powers, MCP, PBT and Crew. **No sponsor (AWS) angle** either.

## Improvement plan (highest impact per credit)
1. **Proof of Resurrection.** Extract a *behavioural contract* from the dead artifact (correctness properties tied to EARS ids) and ship it as **fast-check property-based tests** in every zip, rendered in `design.md` the way Kiro's own specs list correctness properties. The pitch: "specs are the afterlife of software; behaviour survives the runtime."
2. **Resurrect to AWS** (sponsor). A starter stack that maps dead components to AWS serverless (CGI → Lambda, flat file → DynamoDB, cron → EventBridge) with a SAM `template.yaml`, built by Kiro using AWS docs and SAM tooling via MCP/powers, and validated locally with `cfn-lint` (no AWS account needed).
3. **Fresh gallery:** add Parse.com, Yahoo Pipes and Pebble; retire Clippy, MySpace and Google Reader. Reframe impact as **platform sunsets**: when a service you depend on dies, paste its remains and get a spec, a contract and an AWS migration plan.
4. **Kiro breadth, made visible:** true PBT (fast-check) in GhostWriter's own tests; MCP servers Kiro actually calls; a power; conditional steering; a labelled vibe session; subagents, todo lists and checkpoints where the CLI supports them.
5. **Presentation:** a new script that leads with a fresh pick and the proof moment. The owner records the Kiro IDE shots.

## Sponsor and partner tools
- **Listed for Kiroween 2026:** the sponsor is **AWS**. The featured tools are **Kiro** in all its forms (IDE, CLI, Web, Kiro Crew), plus **Kiro powers**, **MCP**, specs, hooks, steering and property-based testing. No other partner tools or prizes are listed on the overview, rules or resources pages.

**Used:**
- **Kiro CLI:** spec mode, the V2/V3 engines, 2 custom agents, CLI hooks, steering (always, fileMatch and manual), session resume, and task lists.
- **The AWS-authored `aws-sam` Kiro power**, installed by Kiro. It is free and needs no account.
- **MCP:** `fetch`, plus the **AWS Documentation MCP server** (awslabs; free; no credentials). It is configured but has not been exercised by Kiro yet.

**Deferred, and why:**
- **Amazon Bedrock** as the live LLM (it would replace OpenAI and is a strong sponsor fit). It needs an AWS account with model access and credentials. No account was created and no card was entered, so this option needs Suganthi.
- **Deploying the SAM starter to AWS** also needs her AWS account. The planned SAM starter only *generates* `template.yaml` and validates it locally (cfn-lint needs no account).
- **Kiro IDE** is needed for the Specs panel, "Start task" and IDE hook footage. Kiro **Web** and **Kiro Crew** have not been tried. The Best Kiro Crew App bonus needs a *separate* Crew app repo.
- **Social Blitz and Blog bonus posts** are public posts, so they need her approval.

## AFTER scores (23 Nov 2026, end of this round, branch `kiroween-final`)

Kiro hit the account's **monthly request limit** (`MONTHLY_REQUEST_COUNT`) after the tooling session. As a result, the three improvement specs (proof of resurrection, AWS afterlife, fresh graveyard) were **not built**. Scores move only where something actually shipped.

| Criterion | Before | After | What changed |
| --- | --- | --- | --- |
| Potential Impact | 4 | **4** | No product change. Platform-sunset framing exists only in the `pitch.md` steering and the drafts |
| Technological Implementation | 6 | **6.5** | Conditional (fileMatch) and manual steering added; the AWS `aws-sam` power installed by Kiro; AWS docs MCP configured; Kiro's V3 capability inventory recorded; 12 sessions logged, including an honest vibe vs spec comparison. MCP is still unexercised, and there is no IDE, Crew or true PBT |
| Design | 6.5 | **6.5** | The mobile badge fix and the word-boundary era fix were recovered after a machine restore; there are no new UI features |
| Innovation / Idea | 3.5 | **3.5** | The gallery still uses the crowded picks (GeoCities, Clippy, MySpace, Google Reader). The video script now opens on Flash and Snake, not GeoCities |
| Presentation | 3 | **3.5** | The video script was rewritten to match the app and put the reviewer → spec story in front of judges. The video itself still needs recording |
| **Average** | **4.6** | **4.8** | |

**Projected average if the planned specs ship and the video is recorded: about 6.8.** Estimates: Impact 6 (a behavioural contract and an AWS migration path for sunset platforms), Tech 8 (PBT, a power and MCP in real use, IDE footage), Design 7 (a live proof panel), Innovation 6 (fresh picks plus "behaviour survives the runtime"), Presentation 7.

### What it takes to get there
1. Restore Kiro capacity: confirm the 4,000 Kiroween credits show on app.kiro.dev/account/usage for **the same login the CLI uses** (Builder ID), or wait for the plan reset on **1 Dec 2026**. That leaves only 3 days before the 4 Dec deadline.
2. Run the prepared spec prompt (`/workspace/kiro-prompts/r2-s12.txt`, recorded in session log 12), then implementation sessions with `ghostwriter-builder`.
3. Record the video, including the Kiro IDE shots.

## ROUND 3 scores (30 Nov 2026 IST, branch `kiroween-final`, after sessions 12–17)

Approved scope only: fresh gallery (Parse, Yahoo Pipes, Pebble in; Clippy, MySpace, Google Reader out), Proof panel plus fast-check tests in every zip, AWS SAM starter validated with cfn-lint, new video script. Scored as harshly as before.

| Criterion | Round 2 | Now | With video + Kiro IDE shots | Why |
| --- | --- | --- | --- | --- |
| Potential Impact | 4 | **5.5** | 5.5 | A real pain (platform sunsets lose behaviour) with a concrete answer: a contract, property tests in every zip, and an AWS path. Still no named users or testimonials, and the reference cores are small samples, not the user's own migrated code |
| Technological Implementation | 6.5 | **8** | 8.5 | Spec mode → 37 tasks implemented by a custom agent with CLI hooks; MCP really called (40+ aws-docs calls via a sub-agent); a power activated; fileMatch/manual steering; real PBT including mutants; cfn-lint 8/8; a real bundling bug found by running the output. Missing: IDE hook footage, Kiro Crew/Web |
| Design | 6.5 | **7** | 7 | The proof moment ("✓ 100 runs passed → Verified") is legible; new Web 2.0 and Pebble tombstones; Before/After shows the AWS map. Results are still text-heavy |
| Innovation / Idea | 3.5 | **5.5** | 5.5 | Fresh picks (Parse and Pebble had 0 entries last year) and "behaviour survives the runtime" is distinct. The lane (resurrect legacy code) is still the most crowded in last year's gallery |
| Presentation | 3.5 | **3.5** | 7 | Script and 25 s of footage are ready; the video itself is not recorded |
| **Average** | **4.8** | **5.9** | **6.7** | Close to the 6.8 projection; Presentation is the single biggest lever left |

**Remaining gaps:** the video (20% of the score and Best Demo), Kiro IDE shots (Specs panel, Start task, a save hook firing), no user evidence, and the push/redeploy so judges see the new build. GhostWriter stays substantially different from the owner's other entry (a different idea in a different category): no shared code, idea or category.
