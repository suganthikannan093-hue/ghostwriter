# Design Document: Resurrection Polish

## Overview

Six targeted changes across `lib/eras.ts`, `app/components/GhostWriter.tsx`, `app/components/GalleryGrid.tsx`, `app/globals.css`, and two related spec files. No new external dependencies. No server-side changes.

1. **Era field on `GalleryEntry`** — add `era: Era` to the interface and populate it for all 8 entries; the UI reads this field first (falling back to `detectEra`) so the tombstone era is always correct.
2. **Hardened `detectEra`** — remove the bare `blink` keyword; switch `aim`, `uin` to regex word-boundary tests; narrow `skin` to context-aware substrings; narrow `card` to the WML `<card` tag; guard `deck` against appearing without `wml`/`wap` context.
3. **New property tests** — one loop asserting `detectEra(entry.snippet) === entry.era` for each gallery entry; five negative tests for the false-positive patterns the reviewer identified.
4. **Combined Before / After tab** — replace the two separate `"⏮ Before"` / `"⏭ After"` tabs with one `"⏪ Before / After ⏩"` tab that shows a side-by-side comparison (stacked on narrow viewports).
5. **Accessibility fixes** — fix three `.muted` contrast failures; split `aria-hidden` so only the `✝` glyph is hidden, not the year range; focus the textarea after a gallery card is activated.
6. **First-impression polish** — update subtitle copy; relabel the sample button and add a secondary label; increase gallery card snippet preview to 5 lines; add `app/icon.svg` ghost favicon.

## Architecture

```mermaid
flowchart LR
  subgraph lib [lib/ — pure]
    E[lib/eras.ts\nGalleryEntry.era: Era\ndetectEra — hardened]
  end
  subgraph app [app/ — React]
    GW[GhostWriter.tsx\nstate: era = match.era ?? detectEra\nBeforeAfterPanel replaces Before+After]
    GG[GalleryGrid.tsx\n5-line snippet preview\nfocus textarea on select]
  end
  subgraph css [app/globals.css]
    TH[.tomb era themes\n.muted contrast fixed\n.before-after-panel layout]
  end
  E -->|era field| GW
  E -->|GALLERY| GG
  GW -->|era class| TH
  GG -->|onSelect focus #notes| GW
```

## Components and Interfaces

```typescript
// lib/eras.ts — additions

export interface GalleryEntry {
  id: string;
  name: string;
  born: number;
  died: number;
  eraTag: string;
  causeOfDeath: string;
  snippet: string;
  era: Era;             // NEW: canonical era, used by UI before detectEra
}

// All 8 entries get an era field (see req 1.2 for the mapping).

// Updated detectEra keyword changes:
// - Remove bare "blink"             (req 2.1)
// - "aim" → /\baim\b/ regex test    (req 2.2)
// - "skin" → ".skn" | "skin:" | "winamp skin" (req 2.3)
// - "card" → "<card" only           (req 2.4)
// - "deck" → only when t already contains "wml" or "wap", or contains "<wml" (req 2.5)
// - "uin"  → /\buin\b/ regex test   (req 2.6)

// GhostWriter.tsx — updated era resolution after resurrection
const matched = GALLERY.find((e) => {
  const prefix = e.snippet.slice(0, 40).trim();
  return prefix.length > 0 && snapshot.includes(prefix);
}) ?? null;
const detectedEra = matched ? matched.era : detectEra(snapshot);  // era field first

// GhostWriter.tsx — updated Tab type (remove "before" and "after", add "before-after")
type Tab = "requirements" | "design" | "tasks" | "code" | "before-after";
const TABS: Tab[] = ["requirements", "design", "tasks", "code", "before-after"];

function tabLabel(t: Tab): string {
  if (t === "code") return "Starter code";
  if (t === "before-after") return "⏪ Before / After ⏩";
  return `${t}.md`;
}

// BeforeAfterPanel props (replaces BeforePanel + AfterPanel rendered separately)
interface BeforeAfterPanelProps {
  text: string;      // original input (inputSnapshot)
  era: Era;
  res: ResurrectResponse;
}
// Renders a two-column grid on wide screens, single column on ≤900px.
// Left: era-styled <pre> with "💀 Dead Remains" label.
// Center: .ba-divider with "➤".
// Right: AfterPanel (stack, checklist, file tree).

// GalleryGrid.tsx — focus textarea after select
function handleKey(e: React.KeyboardEvent, entry: GalleryEntry) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    onSelect(entry);
  }
}
// onSelect callback in GhostWriter.tsx now also calls:
//   document.getElementById("notes")?.focus();

// GalleryGrid.tsx — snippet preview: slice(0, 5) instead of slice(0, 3)
```

## Data Models

No new data model files. `Era` already exists as a string union. The only model change is adding `era: Era` to `GalleryEntry` in `lib/eras.ts`.

### Era field mapping (req 1.2)

| id | era |
|---|---|
| `geocities-guestbook` | `"90s-web"` |
| `winamp-playlist` | `"early-2000s"` |
| `flash-game` | `"flash"` |
| `icq-buddy-list` | `"early-2000s"` |
| `clippy-assistant` | `"90s-web"` |
| `myspace-profile` | `"early-2000s"` |
| `google-reader-rss` | `"early-2000s"` |
| `wap-snake` | `"wap"` |

### Contrast fixes (req 5.1)

| Theme | Element | Old colour | New colour | Contrast on bg |
|---|---|---|---|---|
| `.era-early-2000s` | `.muted` | `#a8e6f0` on `#0077a8` ≈ 1.6:1 | `#ffffff` on `#004f73` ≥ 10:1 ✓ |
| `.era-flash` | `.muted` | `#5a8a4a` on `#0a0a0a` ≈ 2.9:1 | `#7fff00` on `#0a0a0a` ≥ 10:1 ✓ |
| `.era-wap` | `.muted` | `#006b1a` on `#001a00` ≈ 1.4:1 | `#00cc33` on `#001a00` ≥ 5.5:1 ✓ |

## Error Handling

- `detectEra` changes are purely subtractive/restrictive; it still returns `"generic"` as the fallback and never throws.
- `BeforeAfterPanel` is rendered only when `res !== null`; no null-dereference risk.
- The `era` field on `GalleryEntry` is enforced by TypeScript at compile time via the existing `satisfies readonly GalleryEntry[]` cast — missing or wrong-type values will fail the build.

## Testing Strategy

Changes to `tests/eras.test.ts`:

1. **Era-field property test** — iterate every `GALLERY` entry, assert `detectEra(entry.snippet) === entry.era`. This catches any future keyword regression that would misidentify a card. _(property-style: covers all 8 entries)_
2. **False-positive negative tests** — five assertions:
   - `"I am aiming to build a plant swap app"` → NOT `"early-2000s"`.
   - `"skincare routine tracker"` → NOT `"early-2000s"`.
   - `"<Card className=\"hero\">hello</Card>"` → NOT `"wap"`.
   - `"flight deck design"` → NOT `"wap"`.
   - `"blinking cursor animation"` → NOT `"90s-web"`.
3. **Updated `"aim"` positive test** — `detectEra("add me on aim")` still returns `"early-2000s"` (the word boundary does not break legitimate AIM references).
4. **Updated `"uin"` positive test** — `detectEra("UIN: 12345678")` still returns `"early-2000s"`.
5. **Updated `"card"` and `"deck"` WAP positive tests** — `detectEra("<wml><card>")` and `detectEra("wml deck element")` still return `"wap"`.
6. All existing tests that relied on bare `blink`, `skin`, or `card` returning an era remain valid if they use the actual gallery snippets (which are tested through the property loop).
