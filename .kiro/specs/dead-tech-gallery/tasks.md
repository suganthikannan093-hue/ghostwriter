# Implementation Plan

- [x] 1. Create `lib/eras.ts` with `GalleryEntry` type and `GALLERY` constant
  - Define the `GalleryEntry` interface with all required fields
  - Add all 8 entries with authentic snippets (10–20 lines each), witty causes of death, and correct born/died years
  - Export `GALLERY` as `readonly GalleryEntry[]`; no React imports, no side effects
  - _Requirements: 3.1, 3.2, 3.3, 1.4_

- [x] 2. Write `tests/eras.test.ts` unit tests for the gallery data
  - Type-coverage test: all required fields present and `born < died` for every entry
  - Snippet length test: every snippet ≥ 50 characters
  - ID uniqueness test: `new Set(ids).size === GALLERY.length`
  - Property-style determinism test: `demoSpec(input)` called twice returns deeply equal output
  - _Requirements: 3.1, 3.2, 3.4, 4.3_

- [x] 3. Extend `lib/demo.ts` to produce per-entry tailored specs
  - Import `GALLERY` from `lib/eras.ts`
  - At the top of `demoSpec`, find the first gallery entry whose snippet prefix appears in `input.text`
  - If matched: set `projectName` to `"${entry.name} Reborn"`, write an era-specific `epitaph`, and make the first task title reference the technology name
  - If not matched: fall through to existing generic logic unchanged
  - Ensure the returned object passes `SpecSchema.parse` for all 8 entries
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 4. Add per-entry demo tests to `tests/eras.test.ts`
  - For each of the 8 gallery entries: call `demoSpec` with its snippet and assert `projectName` and `epitaph` reference the entry name
  - Assert `SpecSchema.parse` does not throw for any entry
  - _Requirements: 4.1, 4.4_

- [x] 5. Create `app/components/GalleryGrid.tsx`
  - Accept `onSelect: (entry: GalleryEntry) => void` prop
  - Render a CSS grid of cards; each card shows name, `born–died`, `eraTag` badge, `causeOfDeath`, and the first 3 lines of `snippet` in a `<pre>`
  - Add `onClick` and `onKeyDown` (Enter/Space) handlers that call `onSelect(entry)`
  - Add `tabIndex={0}`, `role="button"`, and `aria-label` for keyboard/AT accessibility
  - Apply `@media (prefers-reduced-motion: reduce)` to strip hover transitions
  - _Requirements: 1.1, 1.2, 1.3, 1.5, 5.1, 5.2, 5.3_

- [x] 6. Integrate `GalleryGrid` into `GhostWriter.tsx` and change default mode
  - Change the initial `useState` for `mode` from `"idea"` to `"legacy"`
  - Import and render `<GalleryGrid>` above the input panel `<section>`
  - In the `onSelect` callback: call `setText(entry.snippet)`, `setMode("legacy")`, then `document.getElementById("notes")?.scrollIntoView({ behavior: "smooth" })`
  - _Requirements: 1.3, 2.1, 2.2, 2.3_

- [x] 7. Add gallery styles to `app/globals.css`
  - `.gallery-grid`: responsive CSS grid (`repeat(auto-fill, minmax(260px, 1fr))`)
  - `.gallery-card`: border, padding, cursor pointer, hover lift (suppressed under `prefers-reduced-motion`)
  - `.gallery-card:focus-visible`: 2px solid outline with sufficient contrast
  - `.era-badge`: small pill label
  - _Requirements: 1.1, 1.5, 5.1_

- [x] 8. Update `SAMPLES` quick-load buttons in `GhostWriter.tsx`
  - Remove or repurpose the existing GeoCities and Winamp SAMPLES entries that duplicate the gallery
  - Ensure the remaining samples (e.g. the abandoned-idea example) still work
  - _Requirements: 2.3_

- [x] 9. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`; fix any failures
  - All new and existing tests must pass
  - No TypeScript errors under strict mode
  - No ESLint violations
  - Production build must succeed
  - _Requirements: 3.4, 4.4_
