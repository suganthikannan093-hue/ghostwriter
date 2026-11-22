# Implementation Plan

- [x] 1. Add `era: Era` field to `GalleryEntry` and populate all 8 entries in `lib/eras.ts`
  - Add `era: Era` to the `GalleryEntry` interface after `snippet`
  - Set `era` for each entry per requirement 1.2: geocities-guestbook → `"90s-web"`, winamp-playlist → `"early-2000s"`, flash-game → `"flash"`, icq-buddy-list → `"early-2000s"`, clippy-assistant → `"90s-web"`, myspace-profile → `"early-2000s"`, google-reader-rss → `"early-2000s"`, wap-snake → `"wap"`
  - The existing `satisfies readonly GalleryEntry[]` cast will enforce types at compile time
  - _Requirements: 1.1, 1.2, 1.4_

- [x] 2. Harden `detectEra` with word-boundary and tag-aware keyword matching in `lib/eras.ts`
  - Remove the bare `"blink"` keyword from the 90s-web block; `"<blink"` already covers the HTML tag
  - Replace `t.includes("aim")` with `/\baim\b/.test(t)` to avoid matching `"claim"`, `"aimed"`, etc.
  - Replace `t.includes("skin")` with `t.includes(".skn") || t.includes("skin:") || t.includes("winamp skin")` to avoid matching `"skincare"`
  - Replace `t.includes("card")` with `(wml/wap context) && t.includes("<card")` to avoid matching React `<Card>` components
  - Replace `t.includes("deck")` with `(t.includes("wml") || t.includes("wap")) && t.includes("deck")` to guard against bare `"deck"`
  - Replace `t.includes("uin")` with `/\buin\b/.test(t)` to avoid matching `"ruin"`, `"continuin"`
  - Add `"mso"` to 90s-web block (Office 97 VBA prefix — catches clippy-assistant snippet)
  - Add `"opml"` to early-2000s block (RSS aggregator export — catches google-reader-rss snippet)
  - Reorder blocks: early-2000s checked before 90s-web so myspace/icq snippets resolve correctly
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

- [x] 3. Update `GhostWriter.tsx` to use gallery match's `era` field for tombstone era resolution
  - In the `go()` function, after finding `matched`, set `setEra(matched ? matched.era : detectEra(snapshot))` instead of always calling `detectEra(snapshot)`
  - This ensures the tombstone era reflects the authoritative `era` field rather than keyword matching
  - _Requirements: 1.3_

- [x] 4. Replace Before/After tabs with single combined `"⏪ Before / After ⏩"` tab in `GhostWriter.tsx`
  - Update `Tab` type: remove `"before"` and `"after"`, add `"before-after"`
  - Update `TABS` array accordingly
  - Update `tabLabel` to return `"⏪ Before / After ⏩"` for `"before-after"`
  - Remove `BeforePanel` and `AfterPanel` as separate tab renderers; create `BeforeAfterPanel` component that renders a two-column grid (`.ba-panel`)
  - Left column: era-styled `<pre>` with "💀 Dead Remains" label; right column: AfterPanel content
  - Add `.ba-divider` element with `➤` between the columns
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 5. Move keyboard focus to `#notes` textarea after gallery card activation in `GhostWriter.tsx` and `GalleryGrid.tsx`
  - In `handleGallerySelect` in `GhostWriter.tsx`, after the `scrollIntoView` setTimeout, also call `document.getElementById("notes")?.focus()`
  - Alternatively, focus immediately after `setText` and `setMode`, then scroll
  - _Requirements: 5.3_

- [x] 6. Fix `aria-hidden` on the RIP line in `GhostWriter.tsx`
  - Change `<div className="era-rip" aria-hidden="true">✝ RIP {born}–{died}</div>` so only the `✝` symbol carries `aria-hidden`
  - Use `<span aria-hidden="true">✝ </span>RIP {born}–{died}` so the year range is readable by screen readers
  - _Requirements: 5.2_

- [x] 7. Fix `.muted` contrast in era CSS themes in `app/globals.css`
  - `.era-early-2000s .muted`: change from `#a8e6f0` to `#ffffff` (white achieves ≥10:1 on the darkest gradient point `#004f73`)
  - `.era-flash .muted`: change from `#5a8a4a` to `#7fff00` (chartreuse achieves ≥10:1 on `#0a0a0a`)
  - `.era-wap .muted`: change from `#006b1a` to `#00cc33` (achieves ≥5.5:1 on `#001a00`)
  - Add CSS comments documenting the contrast ratios
  - _Requirements: 5.1_

- [x] 8. Add `.ba-panel` layout CSS to `app/globals.css`
  - `.ba-panel`: two-column grid (`1fr auto 1fr`) with gap, full-width when stacked
  - `.ba-divider`: centered `➤` separator with muted colour, vertical line
  - `@media (max-width: 900px)`: `.ba-panel` stacks to single column, divider rotates to horizontal
  - Ensure Before sub-panel inside `.ba-panel` carries the era CSS class and matches tombstone style
  - _Requirements: 4.2, 4.3_

- [x] 9. Apply first-impression UX polish in `GhostWriter.tsx` and `GalleryGrid.tsx`
  - Change header subtitle to "Bring dead tech back to life as a Kiro spec + runnable starter"
  - Rename the SAMPLES entry key to `"📓 Try an abandoned idea"` and add a small label "Or try an abandoned idea:" above the sample button row
  - Confirm sample button click sets mode to `"idea"` (already does via `setMode(v.mode)` — verified)
  - Change `slice(0, 3)` to `slice(0, 5)` in `GalleryGrid.tsx` for snippet preview
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 10. Add `app/icon.svg` ghost favicon
  - Create `app/icon.svg` with a simple ghost SVG shape (white ghost silhouette on transparent background)
  - Next.js App Router automatically serves `app/icon.svg` as the favicon
  - _Requirements: 6.5_

- [x] 11. Add era-accuracy property tests and false-positive negative tests to `tests/eras.test.ts`
  - Add a `describe("detectEra — era field accuracy")` suite iterating all `GALLERY` entries: `expect(detectEra(entry.snippet)).toBe(entry.era)`
  - Add a `describe("detectEra — false-positive guards")` suite with 7 negative assertions (5 from req 3.2 + 2 extra)
  - Add positive regression tests: `"add me on aim"` → `"early-2000s"`, `"UIN: 12345678"` → `"early-2000s"`, `"<wml><card>"` → `"wap"`, `"wml deck element"` → `"wap"`, plus `".skn"`, `"skin:"`, `"<blink"` regressions
  - Updated GALLERY type coverage test to also assert `era` field is a valid `Era` value
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 12. Fix spec hygiene: update period-tombstone requirements 4.x and dead-tech-gallery requirements 1.5 / 2.2
  - In `period-tombstone/requirements.md` req 4.2: removed bare `blink`; added `mso` keyword
  - In `period-tombstone/requirements.md` req 4.3: replaced bare `aim`, `skin`, `uin` with context-aware descriptions; added `opml`; added block-ordering note
  - In `period-tombstone/requirements.md` req 4.5: `<card` and `deck` both require wml/wap context
  - In `dead-tech-gallery/requirements.md` req 1.5: fixed EARS form to `WHEN the user presses Enter or Space WHILE a gallery card has keyboard focus THEN…`
  - In `dead-tech-gallery/requirements.md` req 2.2: replaced vacuous negative conditional with observable positive assertion
  - _Requirements: (spec hygiene — no code requirement id)_

- [x] 13. Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`; fix all failures
  - All new and existing tests must pass
  - No TypeScript errors under strict mode
  - No ESLint violations
  - Production build must succeed
  - _Requirements: 1.4, 2.8, 3.1, 3.2, 3.3_
