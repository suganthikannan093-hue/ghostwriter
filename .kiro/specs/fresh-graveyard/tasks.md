# Implementation Plan

- [ ] 1. Add `fast-check` and shared arbitraries so the new properties can be written first
  - Add `fast-check` to `devDependencies` in `package.json` (skip if the proof-of-resurrection spec already added it)
  - Create `tests/arbitraries.ts` exporting `galleryEntryArb = fc.constantFrom(...GALLERY)`, `eraArb`, `modeArb`, `noGalleryMatch(s)` and `anyTextArb`
  - Follow `.kiro/steering/pbt.md`: default 100 runs, no `Math.random()`, `// REQ-x.y` comments
  - _Requirements: 3.8, 6.4_

- [ ] 2. Extend the `Era` model in `lib/eras.ts`
  - Change `Era` and `ERA_VALUES` to the 7-member union from requirement 2.1
  - Add `eraClass(era)` replacing `.` with `-` and prefixing `era-`
  - Update the module doc comment to describe the new eras
  - _Requirements: 2.1, 2.3_

- [ ] 3. Make keyword matching data-driven and word-boundary only
  - Add `matchesKeyword(text, keyword)` with lookbehind/lookahead on word-character edges and regex escaping
  - Add `ERA_RULES` (order: `web-2.0`, `wearable`, `early-2000s`, `90s-web`, `flash`, `wap`) with the keyword table from design.md; keep every pre-existing keyword except the Clippy `mso[A-Z]` rule
  - Keep the `deck` and `<card` context rule (require `wml` or `wap` to match)
  - Rewrite `detectEra` as the first match of `matchingEras`, add `matchingEras` and `galleryMatch`; remove every `includes`/`indexOf` keyword test
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.10_

- [ ] 4. Replace the gallery with the 7 platform-sunset entries in `lib/eras.ts`
  - Write the 5 new entries using the snippets, years, eraTags and cause-of-death copy in design.md (Parse first); keep `wap-snake` and `icq-buddy-list` unchanged; delete the 6 retired entries
  - Verify every date in `causeOfDeath` against a primary source before keeping it (web search is allowed); use `born`/`died` from requirement 1.4
  - Keep `as const satisfies readonly GalleryEntry[]` and export `GalleryId`
  - Add `resolveEra(snapshot, mode)` returning `{ era, match }`
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.2, 6.1, 6.2, 6.3, 6.4_

- [ ] 5. Add `requirementIds` to `lib/markdown.ts` and write tailored demo blueprints
  - `requirementIds(spec)` returns `"{story}.{criterion}"` ids that match `requirementsMd` numbering
  - Create `lib/demo-entries.ts` with `ENTRY_BLUEPRINTS: Record<GalleryId, EntryBlueprint>` for all 7 ids: 3 to 4 stories, 5 to 8 tasks, a platform-specific `src/core.ts` (Parse validator/increment/purge, Pipes pipeline, Pebble time formatter, Wave vote state, applet ticker, Snake grid, ICQ buddy groups) and `tests/core.test.ts`
  - Keep all strings deterministic (no dates, no randomness) and keep jokes out of generated code
  - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_

- [ ] 6. Rewire `lib/demo.ts` to use blueprints
  - `demoSpec` calls `galleryMatch(i.text)`; on a match it builds the spec from `ENTRY_BLUEPRINTS[match.id]` (tagline, epitaph with years, revivalPlan naming the platform); otherwise it returns the existing generic fallback unchanged
  - Remove the old templated `buildEntrySpec`
  - Confirm the output passes `SpecSchema` for all three stack values
  - _Requirements: 4.1, 4.8, 4.9, 4.10_

- [ ] 7. Add the two tombstone themes and fix the badge in `app/globals.css`
  - Add `.era-web-2-0` and `.era-wearable` blocks covering `.tomb`, `.muted`, `.era-rip`, `.epi`, `.ba-before` per the CSS table in design.md
  - Add `white-space: nowrap` to `.badge` and `flex-wrap: wrap` to `.top`
  - Compute contrast for the new `.muted` colours (at least 4.5:1) and for buttons inside both tombstones; no animation without `prefers-reduced-motion: no-preference`
  - _Requirements: 2.3, 2.4, 2.5, 2.6, 7.1, 7.2, 7.3_

- [ ] 8. Update UI copy and era resolution in `app/components/GhostWriter.tsx` and `GalleryGrid.tsx`
  - Header: subtitle "When a platform dies, its behaviour shouldn't." plus the second line from requirement 5.1
  - `GalleryGrid`: heading "Platform Graveyard", new sub-line, aria-label unchanged in shape; cards render in `GALLERY` order so Parse is first
  - `go()` uses `resolveEra(snapshot, mode)` and `eraClass(era)` for the `.tomb` and `.ba-before` class names; the abandoned-idea sample resolves to the generic era
  - Remove retired-platform names from comments and visible copy
  - _Requirements: 2.7, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.1, 6.2, 6.3, 6.5_

- [ ] 9. Update the example-based tests in `tests/eras.test.ts` and `tests/core.test.ts` to the new gallery
  - Replace the 6 to 8 entry range check with `toHaveLength(7)` plus the ordered id list; drop retired-id tests; add the 4 negative inputs from requirement 3.11 and one positive input per new keyword group
  - Keep the false-positive tests from `resurrection-polish` that still apply (`aim`, `skin`, `<Card>`, `deck`, `blink`)
  - Add a CSS test that reads `app/globals.css` and asserts `.badge` has `white-space: nowrap` and the two new `.muted` colours reach 4.5:1
  - _Requirements: 3.11, 7.1, 8.5_

- [ ] 10. Write the fast-check properties P1 to P10 from design.md
  - `tests/eras.property.test.ts`: P1, P2, P3, P4, P8, P9
  - `tests/demo.property.test.ts`: P5, P6, P7, P10
  - Each property has a plain-English comment and a `// REQ-x.y` link; no `fc.check`
  - _Requirements: 1.1, 1.2, 1.3, 1.7, 2.2, 3.1, 3.2, 3.8, 3.9, 3.10, 4.1, 4.7, 4.8, 6.1, 6.2, 6.3_

- [ ] 11. Update steering and docs for the new gallery
  - `.kiro/steering/product.md`: headline bullet lists Parse.com Cloud Code, Yahoo Pipes, Pebble watchface, Google Wave gadget, Java applet, WAP/Snake loop, ICQ buddy list; the offline-demo bullet says "7 gallery entries"; all other bullets unchanged
  - `.kiro/steering/pitch.md`: replace the retired-platform lists; keep the status note accurate
  - `.kiro/steering/structure.md`: mention `resolveEra`, `matchesKeyword`, `lib/demo-entries.ts`
  - `README.md`, `docs/submission/devpost.md`, `HACKATHON.md`: replace retired-card claims
  - Hooks `gallery-demo-parity.json` and `era-guard.json`: add `lib/demo-entries.ts` to their matchers
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [ ] 12. Verify: run the full check suite
  - Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`; fix every failure
  - Start `npm run dev` (port 3300) with no `OPENAI_API_KEY`, click each of the 7 cards, press Resurrect, and confirm the tombstone theme, RIP years and platform-specific spec; check the badge at 360 px
  - Re-read requirements 1 to 8 and tick each acceptance criterion against the running app; list any criterion not verified
  - _Requirements: 1.1, 2.7, 3.9, 4.8, 5.3, 6.5, 7.3, 8.5_
