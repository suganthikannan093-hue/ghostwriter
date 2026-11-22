# Requirements Document

## Introduction

The Period Tombstone feature makes GhostWriter's result panel reflect the era of the technology being resurrected. When a resurrection completes, the result header is styled to match the detected era of the input: 90s web gets bevelled grey with a Times New Roman feel; early-2000s gets glossy aqua; the Flash era gets neon vector colours; WAP/mobile gets a pixel LCD-green look. Each styled header also displays RIP years derived from the gallery entry (or estimated from keywords), and the existing one-line epitaph.

A new "Before / After" tab pair replaces the single passive result view: "Before" shows the original pasted text in monospaced era styling, and "After" shows a compact modern summary: the detected stack, the first three tasks as a checklist, and a minimal file-tree preview.

Era detection is a pure function `detectEra(text: string): Era` in `lib/eras.ts`, using keyword matching with a fallback to `"generic"`. This keeps the detection logic independently testable. All era-specific styles meet WCAG AA contrast and respect `prefers-reduced-motion`. Tabs and the tombstone header are fully keyboard-operable.

## Requirements

### Requirement 1: Era-detected tombstone header

**User Story:** As a user who just resurrected dead tech, I want the result header to look like it came from that technology's era, so that the presentation feels thematically authentic.

#### Acceptance Criteria

1.1. WHEN a resurrection completes THEN the system SHALL call `detectEra(input.text)` and apply the corresponding era CSS class to the tombstone header element.
1.2. The system SHALL support at least four named era styles: `era-90s-web`, `era-early-2000s`, `era-flash`, `era-wap`; unrecognised input SHALL fall back to the existing default (`era-generic`).
1.3. Each era style SHALL display the technology's RIP years in the format "RIP {born}–{died}" when a matching gallery entry is found, or omit the years when no match exists.
1.4. Each era style SHALL render the existing `spec.epitaph` prominently in the header.
1.5. WHEN `prefers-reduced-motion: reduce` is active THEN the system SHALL suppress any animated effects (e.g. blinking cursors, marquee-style scrolling) in the era header.

### Requirement 2: Era CSS themes meet accessibility

**User Story:** As a user with visual accessibility needs, I want era-styled elements to remain readable, so that the theming does not make the content inaccessible.

#### Acceptance Criteria

2.1. Each era CSS theme SHALL achieve at minimum WCAG AA contrast ratio (4.5:1) for normal text and (3:1) for large text against its background.
2.2. The system SHALL not rely solely on colour to convey the era — each era class SHALL also apply a distinct typographic or structural treatment (font family, border style, or layout change).
2.3. WHILE any era theme is active THEN the system SHALL keep all interactive elements (buttons, tabs) meeting WCAG AA contrast regardless of theme.

### Requirement 3: Before / After tabs

**User Story:** As a maker reviewing a resurrection, I want to see the original dead remains alongside the modern revival plan, so that I can understand what changed.

#### Acceptance Criteria

3.1. WHEN a resurrection completes THEN the system SHALL show a "Before" tab and an "After" tab in the result panel, alongside the existing requirements.md / design.md / tasks.md / Starter code tabs.
3.2. WHEN the user selects the "Before" tab THEN the system SHALL display the original input text verbatim in a monospaced block, styled with the detected era class.
3.3. WHEN the user selects the "After" tab THEN the system SHALL display: the detected modern stack, the first three task titles as a checklist, and a file-tree listing of the generated starter files.
3.4. IF the resurrection has fewer than three tasks THEN the system SHALL display all available tasks in the "After" checklist.
3.5. WHEN the user navigates between tabs using the keyboard (arrow keys or Tab/Enter/Space) THEN the system SHALL move focus correctly and update `aria-selected` on the active tab.

### Requirement 4: Pure era-detection function

**User Story:** As a developer, I want era detection in a pure, testable function, so that I can verify detection rules without rendering any UI.

#### Acceptance Criteria

4.1. The system SHALL export `detectEra(text: string): Era` from `lib/eras.ts`, where `Era` is a string union of the named era values plus `"generic"`.
4.2. `detectEra` SHALL return `"90s-web"` IF the text contains any of: `geocities`, `guestbook`, `marquee`, `netscape`, `<blink` (HTML tag prefix only — bare `blink` is excluded to prevent false positives), `webring`, `counter.cgi`, `cgi-bin`, `mso` (Office 97 VBA prefix, e.g. `msoAnimation`).
4.3. `detectEra` SHALL return `"early-2000s"` IF the text contains any of: `icq`, `aim` (whole word only — not inside `claim`, `aimed`, `disclaim`), `buddy list`, `winamp`, `myspace`, `xanga`, `livejournal`, `.m3u`, `winamp skin` / `.skn` / `skin:` (context-aware — bare `skin` is excluded to prevent false positives on `skincare`, `reskin`), `uin` (whole word only — not inside `ruin`), `opml` (RSS/feed-reader export format). The `early-2000s` block SHALL be evaluated before the `90s-web` block so that snippets containing both myspace/icq and netscape/blink keywords resolve to the correct era.
4.4. `detectEra` SHALL return `"flash"` IF the text contains any of: `swf`, `macromedia`, `actionscript`, `flash`, `.fla`, `MovieClip`, `fscommand`.
4.5. `detectEra` SHALL return `"wap"` IF the text contains any of: `wml`, `wap`, `nokia`, `snake`, `j2me`, `midlet`, `.wml`, `deck` (only when `wml` or `wap` also appears in the same text — bare `deck` is excluded to prevent false positives on `flight deck`, `deck of cards`), `<card` (WML element tag prefix, only when `wml` or `wap` also appears in the same text — bare `<card` without WML context is excluded to prevent false positives on React `<Card>` components).
4.6. IF none of the keyword sets match THEN `detectEra` SHALL return `"generic"`.
4.7. `detectEra` SHALL be case-insensitive and SHALL NOT throw for any string input including empty string.

### Requirement 5: Keyboard operability

**User Story:** As a keyboard user, I want to navigate the Before/After tabs and tombstone without a mouse, so that the feature is fully accessible.

#### Acceptance Criteria

5.1. WHEN the result panel is rendered THEN the Before and After tabs SHALL be reachable by Tab key from the existing tab row.
5.2. WHEN focus is on the tab row THEN the user SHALL be able to move between tabs with arrow keys, following the ARIA tabs pattern.
5.3. Each tab SHALL have `role="tab"`, `aria-selected`, and belong to a `role="tablist"`.
5.4. The tombstone header era badge SHALL not capture keyboard focus (it is decorative).
