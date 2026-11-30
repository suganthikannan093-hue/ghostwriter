**GhostWriter round-3 judge review.** Read-only; no files changed and no `.env*` read. I did not run the app, tests or build. Everything below comes from reading files and from `docs/video-assets/smoke-results.txt`, which shows 25/25 smoke checks passing. The page `<title>` and the live-vs-offline default are excluded, as you asked.

## P1: costs points in the first 2 minutes, or in the write-up

- [ ] **Docs claim every task is ticked, but two tasks are open.**
  - Files: `.kiro/specs/fresh-graveyard/tasks.md` (lines 68 and 76: task 11 "Update steering and docs" and task 12 "Verify"). `.kiro/specs/ghostwriter/tasks.md` also has task 7 open, "Deploy public demo URL".
  - Claims affected: README ("37 round-3 tasks, all ticked"), `docs/KIRO.md` ("fresh-graveyard (12 tasks)", "12/12 tasks" for session 14), `devpost.md` ("37 round-3 tasks … ticked"), and video-script shot 8 ("8 specs, all tasks ticked"). A judge who opens `.kiro/specs/` finds the contradiction in seconds.
  - Fix: tick 11 and 12 once they are true, since the steering and docs are updated and the suite passes. Otherwise change the wording to "35 of 37" and "12/12" to "10/12". Task 7 is a real owner to-do, so leave it open and say so, or remove "all".
- [ ] **"Two clicks from landing page to a green Verified" is false.**
  - File: `devpost.md` line 55.
  - Actual path: click the card, click ⚡ Resurrect, open the 🧪 Contract tab, click ▶ Run proof. That is four clicks. The app also does not auto-resurrect after a card click.
  - Fix: write "Four clicks" or "Under 10 seconds".
- [ ] **The live app's headline feature is hidden.** Proof needs a tab switch and a second button.
  - Files: `app/components/GhostWriter.tsx` (the tombstone header and `tab` state), `ProofPanel.tsx`.
  - Fix, about 8 lines: after a resurrection where `galleryMatch && REBORN[galleryMatch.id]`, set the initial tab to `"contract"`. That puts the proof one click from the tombstone. Alternatively add a "🧪 Prove it" button in the tombstone `.row` that does `setTab("contract")`.
- [ ] **Gallery card click only fills the textarea.** Nothing signals the next step, and the card has no "Resurrect" affordance.
  - File: `GalleryGrid.tsx`, `GhostWriter.tsx` (`handleGallerySelect`).
  - Fix: after `setText`, add a one-line toast or hint such as "Loaded. Press ⚡ Resurrect." or auto-run `go()`. Also change the `.gallery-sub` copy to "Click a card, then press Resurrect." The existing "Ready to summon." hint is easy to miss when the page scrolls to the textarea.

## P2: polish and honesty gaps

- [ ] **"Copy current" copies the wrong thing on the Contract and Before/After tabs.**
  - File: `GhostWriter.tsx` (the `navigator.clipboard.writeText(doc || files[file] || "")` call).
  - Problem: on those tabs `doc` is empty, so it copies the last selected starter file silently. The call also has no `.catch`.
  - Fix: hide the button unless `tab` is requirements, design, tasks or code. Add `?.catch(() => {})`.
- [ ] **"Verified against the reference core" can sit next to code that is not the user's.**
  - Files: `ProofPanel.tsx`, `lib/eras.ts` (`galleryMatch`).
  - Problem: if the user pastes their own Parse code, the panel still runs the committed core. The tab shows the model's or demo's property list while the runner uses `core.properties`, so the two lists can differ in live mode.
  - Fix: add one muted line, "Runs our reference implementation, not the code you pasted." In live mode, also say "the list above may differ from the properties run here."
- [ ] **Claim in the README and devpost: "3–5 properties extracted from the dead code".**
  - Files: README, `devpost.md`, `lib/contract.ts` (`MAX_PROPERTIES = 6`).
  - Problem: the code allows 6, and the offline demo properties are hand-written blueprints, not extracted.
  - Fix: write "3–6 properties (tailored per card in demo mode; model-written in live mode)".
- [ ] **Two different spec counts.**
  - Files: `docs/KIRO.md` ("Kiro authored and implemented 7 end to end"), `devpost.md` ("Wrote 5 of the 8 specs" via spec mode).
  - Both can be true, but a judge will read it as a conflict. The row about the `ghostwriter` spec is missing.
  - Fix: one sentence in each, such as "8 specs: 5 written in spec mode, 3 from earlier sessions, 7 implemented by Kiro".
- [ ] **Placeholder links in `devpost.md`.** The live-app URL, the video URL and "after `kiroween-final` is pushed" are all unresolved.
  - File: `devpost.md`.
  - Fix: fill them last, and fail the release checklist in `HACKATHON.md` if any `<…>` remains.
  - Also: `README.md` has no live-demo URL near the top, so add one line under the tagline.
- [ ] **ARIA tabs are incomplete.**
  - File: `GhostWriter.tsx`.
  - Problem: the tab buttons have `role="tab"`, but the panels have no `role="tabpanel"`, `aria-controls` or ids.
  - Fix, 3 lines: wrap the panel area in `<div role="tabpanel" aria-label={tabLabel(tab)}>`. The repo already ships an a11y hook, so this is cheap.
- [ ] **A badge flicker.**
  - File: `GhostWriter.tsx` (`{!serverDemo && …checkbox}`).
  - Problem: `serverDemo` is `null` before the GET returns, so the "Use offline demo mode" checkbox flashes on every load.
  - Fix: use `serverDemo === false`.

## P3: nice to have

- [ ] **Object URLs are never revoked.**
  - File: `GhostWriter.tsx` (`download` and `downloadBundle`).
  - Fix: call `setTimeout(() => URL.revokeObjectURL(a.href), 1000)`.
- [ ] **`resolveEra` runs on the current `mode` after the fetch, not the mode in effect at click time.** A mode toggle during a slow live call changes the era.
  - File: `GhostWriter.tsx` (`go`).
  - Fix: capture `const m = mode` before the fetch.
- [ ] **Python property check is manual, not in CI.** README and KIRO.md say this honestly.
  - Smallest fix: keep the wording as is. Don't add anything that implies otherwise.
- [ ] **`HACKATHON.md` still has an old demo script** that leads with GeoCities. It is marked superseded, so the only cost is a reader skimming it. Trim it, or delete the section.
- [ ] **Hero asset.** `docs/demo.mp4` is dated 22 Nov, before round 3, so it will show the old gallery. Make sure it is not linked or used.

## Claims checked against the repo

These hold up:
- **Counts:** 215 tests in 13 files, 18 logs, 10 hooks, 8 specs and 8 gallery cards.
- **Proof scope:** the proof covers 4 cards (Parse, Pipes, Pebble, WAP Snake), and the other 4 show "Contract only, not run".
- **AWS service map:** Step Functions and S3 + CloudFront are documented, not generated, which matches `lib/aws.ts`.
- **Run once, by hand:** the Python zips, `sam build` and deploy are labelled as unverified in `docs/KIRO.md`.

I did not re-run `npm test`, `lint:cfn` or the build, so the "all pass" statements rest on the docs and the smoke results file.

**Presentation risk:** video shots 7 and 8 depend on Kiro IDE footage that only the owner can record. That is the biggest remaining Technological Implementation and Presentation exposure, not a code issue.
