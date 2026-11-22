# Implementation Plan

- [x] 1. Add `Era` type and `detectEra` function to `lib/eras.ts`
  - Define `export type Era = "90s-web" | "early-2000s" | "flash" | "wap" | "generic"`
  - Implement `detectEra(text: string): Era` using the keyword tables from the design doc; use `text.toLowerCase()` before matching; return `"generic"` as the fallback
  - Keep the function pure: no imports, no side effects, no throwing
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

- [x] 2. Write `detectEra` unit tests in `tests/eras.test.ts`
  - One test per era keyword set confirming correct return value
  - Fallback tests: empty string and unrelated text both return `"generic"`
  - Case-insensitivity test: uppercase keyword routes to correct era
  - Property-style no-throw test: map 50 strings through `detectEra` and assert each result is in the known Era union
  - _Requirements: 4.1–4.7_

- [x] 3. Add era CSS themes to `app/globals.css`
  - Add classes `.era-90s-web`, `.era-early-2000s`, `.era-flash`, `.era-wap`, `.era-generic` with the font, colour, and structural treatments from the design doc
  - Ensure all foreground/background pairs meet WCAG AA (4.5:1); document the contrast ratio in a comment for each theme
  - Wrap animated effects (blinking, scanlines) in `@media (prefers-reduced-motion: no-preference)` so they are suppressed by default under `reduce`
  - Keep existing `.tomb` styles intact; era classes extend rather than replace them
  - _Requirements: 1.1, 1.5, 2.1, 2.2, 2.3_

- [x] 4. Add era detection to `GhostWriter.tsx` state and resurrection flow
  - Add `const [era, setEra] = useState<Era>("generic")` and `const [inputSnapshot, setInputSnapshot] = useState("")`
  - In the `go()` function, capture `inputSnapshot` before the fetch and call `setEra(detectEra(inputSnapshot))` after a successful response
  - Perform a GALLERY lookup for RIP years: find the first entry whose `snippet.slice(0, 40)` appears in `inputSnapshot`; store the result for the header
  - Import `detectEra` from `@/lib/eras` and `type Era` for the state type
  - _Requirements: 1.1, 1.3_

- [x] 5. Apply era class to the tombstone header
  - Add the `era-${era}` CSS class to the `.tomb` wrapper div in the result panel
  - Conditionally render `RIP {born}–{died}` below the tagline when a gallery match is found
  - Render the existing `spec.epitaph` as before; ensure it remains prominent within the era-themed container
  - Add `aria-hidden="true"` to any purely decorative era badge or symbol
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 5.4_

- [x] 6. Add "Before" and "After" tabs to `GhostWriter.tsx`
  - Extend the `Tab` type to include `"before"` and `"after"`
  - Add "Before" and "After" buttons to the existing `role="tablist"` tab row, following the same ARIA tabs pattern already used for the existing tabs
  - Implement keyboard handling: left/right arrow keys move focus between tabs; Enter/Space activate the focused tab
  - _Requirements: 3.1, 3.5, 5.1, 5.2, 5.3_

- [x] 7. Implement the Before panel
  - WHEN `tab === "before"`: render the original `inputSnapshot` text in a `<pre>` block inside a container that also carries the `era-${era}` class
  - Add a subtle era-appropriate label (e.g. "Dead Remains") above the pre block
  - _Requirements: 3.2_

- [x] 8. Implement the After panel
  - WHEN `tab === "after"`: render a compact summary with three sections:
    1. Detected stack: extract the first line of `res.spec.steering.tech`
    2. First-tasks checklist: `res.spec.tasks.slice(0, 3)` rendered as `<ul>` with checkbox characters; show all tasks if fewer than 3
    3. File tree: `res.spec.files.map(f => f.path)` as a compact list
  - _Requirements: 3.3, 3.4_

- [x] 9. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`; fix any failures
  - All new and existing tests must pass
  - No TypeScript errors under strict mode
  - No ESLint violations
  - Production build must succeed
  - _Requirements: 4.1, 4.7_
