# Requirements Document

## Introduction

The Dead Tech Graveyard is a gallery of 6–8 famous dead technologies displayed on the GhostWriter home page. Each entry is a card showing the technology's name, era (born–died), cause of death, and an authentic code or config snippet from that era. Clicking a card loads its snippet into the textarea in Dead-tech mode, giving judges and new users a one-click path into the core resurrection loop without needing to paste anything themselves. Dead-tech mode becomes the default selection when the page loads.

Era data and gallery entries live in a pure TypeScript module `lib/eras.ts` with no React imports, making them independently testable. The offline demo mode is extended to recognise each gallery entry by name and return a tailored, deterministic spec rather than the generic fallback.

## Requirements

### Requirement 1: Dead Tech Graveyard gallery

**User Story:** As a first-time visitor, I want to see a gallery of famous dead technologies on the home page, so that I can understand what GhostWriter does and try it immediately without preparing my own input.

#### Acceptance Criteria

1.1. WHEN the home page loads THEN the system SHALL render a grid of 6–8 Dead Tech Graveyard cards above the input panel.
1.2. Each card SHALL display: a technology name, era label (e.g. "1994–2009"), cause-of-death tagline, and an authentic-looking code or config snippet rendered in a monospaced block.
1.3. WHEN the user clicks a gallery card THEN the system SHALL copy that card's snippet into the textarea AND set the mode to "Dead tech" AND scroll the input panel into view.
1.4. The gallery SHALL include at least the following entries: GeoCities guestbook CGI, Winamp skins/playlists, Macromedia Flash game stub, ICQ/AIM buddy list protocol, Clippy-style assistant heuristics, MySpace profile HTML, Google Reader RSS subscriptions, WAP/Nokia Snake game loop.
1.5. WHEN the user presses Enter or Space WHILE a gallery card has keyboard focus THEN the system SHALL activate that card (copying its snippet into the textarea and scrolling to the input panel), and the card SHALL have a visible focus indicator meeting WCAG AA contrast requirements.

### Requirement 2: Dead-tech mode as default

**User Story:** As a maker arriving at the site, I want Dead-tech mode selected by default, so that the gallery cards work without an extra click.

#### Acceptance Criteria

2.1. WHEN the page first renders THEN the system SHALL initialise the mode toggle to "Dead tech" (value `"legacy"`).
2.2. WHEN the user clicks a gallery card THEN the system SHALL set the mode to `"legacy"` so the mode toggle always shows "Dead tech" as selected after a card activation.
2.3. The system SHALL preserve the existing mode toggle so users can still switch to "Abandoned idea" mode.

### Requirement 3: Pure era data module

**User Story:** As a developer, I want gallery data defined in a typed, side-effect-free module, so that it can be imported in tests and in the UI without React as a dependency.

#### Acceptance Criteria

3.1. The system SHALL export a `GALLERY` constant from `lib/eras.ts` typed as `readonly GalleryEntry[]`.
3.2. Each `GalleryEntry` SHALL have at minimum: `id: string`, `name: string`, `born: number`, `died: number`, `causeOfDeath: string`, `snippet: string`, `eraTag: string`.
3.3. `lib/eras.ts` SHALL contain no React imports and no side effects at module level.
3.4. WHEN `lib/eras.ts` is imported in a Vitest test THEN the system SHALL pass type-checking under TypeScript strict mode.

### Requirement 4: Per-entry demo mode

**User Story:** As a hackathon judge testing offline, I want clicking a gallery card and pressing Resurrect to produce a result tailored to that specific technology, so that the demo feels authentic without an API key.

#### Acceptance Criteria

4.1. WHEN the demo mode `demoSpec` function receives input whose text matches a gallery entry's snippet THEN the system SHALL return a spec whose `projectName`, `epitaph`, and first task title reference that entry's `name` and `eraTag`.
4.2. IF the input text does not match any gallery entry THEN the system SHALL fall back to the existing generic demo behaviour.
4.3. The per-entry demo output SHALL be deterministic: identical inputs SHALL always produce identical outputs with no randomness.
4.4. WHEN any gallery entry triggers demo mode THEN the system SHALL produce a `Spec` that passes `SpecSchema` validation.

### Requirement 5: Accessibility and reduced-motion

**User Story:** As a user with motion sensitivity or keyboard-only navigation, I want the gallery to be fully usable, so that I am not excluded from the one-click path.

#### Acceptance Criteria

5.1. WHEN `prefers-reduced-motion: reduce` is active THEN the system SHALL suppress any card hover animations or transitions.
5.2. Each gallery card SHALL have an accessible name available to assistive technology (e.g. `aria-label` or visible text).
5.3. The gallery grid SHALL be navigable by Tab key with no keyboard traps.
