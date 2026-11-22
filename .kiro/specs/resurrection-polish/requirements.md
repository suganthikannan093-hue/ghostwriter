# Requirements Document

## Introduction

Resurrection Polish is a targeted quality pass on the dead-tech-gallery and period-tombstone features. It fixes era-accuracy bugs (every gallery card now carries an authoritative `era` field that the UI uses first), replaces the two separate Before/After tabs with a single side-by-side comparison view, corrects contrast failures that violate WCAG AA, moves keyboard focus to the textarea after a gallery card is activated, and tidies up the first-impression UX (subtitle copy, sample button labelling, gallery snippet length, and a ghost favicon). It also hardens `detectEra` against false positives by switching to word-boundary and tag-aware keyword matching.

## Requirements

### Requirement 1: Authoritative era field on every gallery entry

**User Story:** As a developer, I want each gallery entry to carry its own `era: Era` value, so that the tombstone always shows the correct era style regardless of `detectEra` keyword collisions.

#### Acceptance Criteria

1.1. WHEN `lib/eras.ts` is imported THEN each `GalleryEntry` SHALL have an `era: Era` field containing the canonical era for that technology.
1.2. The `era` field values SHALL be: `geocities-guestbook` → `"90s-web"`, `winamp-playlist` → `"early-2000s"`, `flash-game` → `"flash"`, `icq-buddy-list` → `"early-2000s"`, `clippy-assistant` → `"90s-web"`, `myspace-profile` → `"early-2000s"`, `google-reader-rss` → `"early-2000s"`, `wap-snake` → `"wap"`.
1.3. WHEN a resurrection completes THEN the system SHALL use the gallery match's `era` field as the tombstone era IF a gallery match was found, falling back to `detectEra(inputSnapshot)` only when no gallery entry matches.
1.4. WHEN any `GalleryEntry` is imported in a Vitest test THEN TypeScript SHALL enforce that `era` is a member of the `Era` union at compile time.

### Requirement 2: Word-boundary and tag-aware era detection

**User Story:** As a user pasting modern code, I want `detectEra` to avoid false positives from common English words and React component names, so that my abandoned-idea notes are not wrongly styled as vintage tech.

#### Acceptance Criteria

2.1. `detectEra` SHALL remove the bare `"blink"` keyword; `"<blink"` (the HTML tag prefix) is sufficient and SHALL remain.
2.2. `detectEra` SHALL match `"aim"` only as a whole word (not inside `"claim"`, `"aimed"`, `"disclaim"`) — using a regex word-boundary check.
2.3. `detectEra` SHALL match `"skin"` only in context (e.g. `".skn"`, `"skin:"`, or `"winamp skin"`) — not as a bare substring that hits `"skincare"` or `"thick-skinned"`.
2.4. `detectEra` SHALL match `"card"` only as the WML element `"<card"` — not as a bare substring that hits `"<Card>"`, `"card-based"`, or `"credit card"`.
2.5. `detectEra` SHALL match `"deck"` only in WAP context: `"wml"` or `"wap"` must already appear in the same text, OR the string contains the literal token `"<wml"`.
2.6. `detectEra` SHALL match `"uin"` only as a whole word (not inside `"ruin"`, `"continuin"`, etc.) — using a regex word-boundary check.
2.7. `detectEra` SHALL retain all other existing keyword matches unchanged.
2.8. WHEN `detectEra` is called with any string THEN it SHALL never throw and SHALL return a value in the `Era` union.

### Requirement 3: Property test for era accuracy

**User Story:** As a developer, I want an automated test that verifies every gallery snippet maps to its declared era, so that future keyword changes cannot silently break a card.

#### Acceptance Criteria

3.1. `tests/eras.test.ts` SHALL contain a test suite that iterates over every `GALLERY` entry and asserts `detectEra(entry.snippet) === entry.era`.
3.2. `tests/eras.test.ts` SHALL contain negative tests confirming that the following inputs do NOT return an era associated with the false-positive keyword they contain:
  - `"I am aiming to build a plant swap app"` SHALL NOT return `"early-2000s"` (bare `aim`).
  - `"skincare routine tracker"` SHALL NOT return `"early-2000s"` (bare `skin`).
  - `"<Card className=\"hero\">hello</Card>"` SHALL NOT return `"wap"` (React `<Card>`).
  - `"flight deck design"` SHALL NOT return `"wap"` (bare `deck`).
  - `"blinking cursor animation"` SHALL NOT return `"90s-web"` (bare `blink`).
3.3. The gallery-entry property test SHALL pass for all 8 entries defined in requirement 1.2.

### Requirement 4: Side-by-side Before / After tab

**User Story:** As a maker reviewing a resurrection, I want to see the original dead remains and the modern revival plan side by side, so that the contrast is immediately visible without tab-switching.

#### Acceptance Criteria

4.1. WHEN a resurrection completes THEN the system SHALL show a single `"⏪ Before / After ⏩"` tab in place of the previous separate `"⏮ Before"` and `"⏭ After"` tabs.
4.2. WHEN the `"⏪ Before / After ⏩"` tab is selected THEN the system SHALL render the original `inputSnapshot` on the left (era-styled, monospaced) and the modern `AfterPanel` on the right, separated by a visible divider with a `➤` arrow.
4.3. WHEN the viewport is 900 px wide or narrower THEN the system SHALL stack the panels vertically (Before on top, After below) with the divider between them.
4.4. The Before panel SHALL carry the same era CSS class as the tombstone header.
4.5. WHEN the `"⏪ Before / After ⏩"` tab has keyboard focus and the user presses ArrowLeft or ArrowRight THEN the system SHALL move focus to the adjacent tab, following the ARIA tabs pattern.
4.6. Each tab SHALL retain `role="tab"`, `aria-selected`, and belong to the existing `role="tablist"`.

### Requirement 5: Accessibility — contrast and focus

**User Story:** As a user with visual accessibility needs or keyboard-only navigation, I want the era-styled tombstone and gallery to be fully usable, so that the theming does not make content inaccessible.

#### Acceptance Criteria

5.1. The `.muted` text colour in EVERY era theme SHALL achieve at least WCAG AA contrast ratio (4.5:1) against its background. Specifically:
  - `.era-early-2000s .muted` SHALL use a colour achieving ≥4.5:1 on the gradient background (darkest point `#004f73`).
  - `.era-flash .muted` SHALL use a colour achieving ≥4.5:1 on `#0a0a0a`.
  - `.era-wap .muted` SHALL use a colour achieving ≥4.5:1 on `#001a00`.
5.2. The `✝` symbol in the RIP line SHALL carry `aria-hidden="true"`; the year range text (`RIP {born}–{died}`) SHALL be readable by screen readers (not hidden).
5.3. WHEN the user activates a gallery card (click, Enter, or Space) THEN the system SHALL move keyboard focus to the `#notes` textarea after the snippet is loaded.
5.4. All interactive elements (buttons, tabs) SHALL retain WCAG AA contrast under every era theme.

### Requirement 6: Judge first-impression improvements

**User Story:** As a hackathon judge, I want the page to immediately communicate its purpose and provide a smooth path into the demo, so that I understand what GhostWriter does within five seconds.

#### Acceptance Criteria

6.1. The header subtitle SHALL read "Bring dead tech back to life as a Kiro spec + runnable starter" (dead-tech framing first).
6.2. The remaining `SAMPLES` quick-load button SHALL be labelled "📓 Try an abandoned idea" and SHALL sit below a small label "Or try an abandoned idea:" so that it is clearly secondary to the gallery.
6.3. WHEN the sample button is clicked THEN the system SHALL switch the mode toggle to `"idea"` visibly (the toggle updates to show `"📓 Abandoned idea"` as selected).
6.4. Each gallery card snippet preview SHALL show 5 lines of the snippet (up from 3).
6.5. The app SHALL serve an SVG favicon at `app/icon.svg` containing a recognisable ghost shape, eliminating the browser 404 for `/favicon.ico`.
