# Design Document: Dead Tech Graveyard Gallery

## Overview

The gallery is a grid of clickable cards rendered by a new React component `GalleryGrid` that sits above the existing input panel in `GhostWriter.tsx`. All data lives in a pure module `lib/eras.ts` that exports a typed `GALLERY` constant. Clicking a card calls a callback that sets the textarea text and mode in the parent. Demo mode in `lib/demo.ts` is extended to match gallery entry snippets by ID and return tailored specs. No new external dependencies are required.

## Architecture

```mermaid
flowchart TD
  subgraph lib [lib/ — pure, no React]
    E[lib/eras.ts\nGALLERY: GalleryEntry[]\ndetectEra: detectEra]
    D[lib/demo.ts\ndemoSpec — extended]
  end
  subgraph app [app/ — React]
    GG[GalleryGrid.tsx\ncard grid + keyboard handler]
    GW[GhostWriter.tsx\nstate owner: text + mode]
  end
  E -->|imported by| GG
  E -->|imported by| D
  GG -->|onSelect(entry)| GW
  GW -->|setText + setMode + scroll| GW
  D -->|matched demoSpec| GW
```

## Components and Interfaces

```typescript
// lib/eras.ts
export interface GalleryEntry {
  id: string;          // stable slug, e.g. "geocities-guestbook"
  name: string;        // display name, e.g. "GeoCities Guestbook CGI"
  born: number;        // first year of mainstream use
  died: number;        // year effectively abandoned / shut down
  eraTag: string;      // short label, e.g. "90s Web"
  causeOfDeath: string; // one-line witty cause
  snippet: string;     // authentic code/config fragment (~10–20 lines)
}

export const GALLERY: readonly GalleryEntry[];

// app/components/GalleryGrid.tsx
interface GalleryGridProps {
  onSelect: (entry: GalleryEntry) => void;
}
export default function GalleryGrid(props: GalleryGridProps): JSX.Element;

// lib/demo.ts (extended signature — same external interface)
export function demoSpec(input: ResurrectInput): Spec;
// internally: looks up GALLERY.find(e => input.text.includes(e.snippet.slice(0, 40)))
// and if found, builds a tailored Spec using entry.name and entry.eraTag
```

## Data Models

### GalleryEntry (lib/eras.ts)

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | kebab-case slug, used to match demo input |
| `name` | `string` | Human-readable technology name |
| `born` | `number` | Year entered mainstream use |
| `died` | `number` | Year abandoned / shut down |
| `eraTag` | `string` | Short era label for tombstone detection (see period-tombstone spec) |
| `causeOfDeath` | `string` | Witty one-liner |
| `snippet` | `string` | Authentic code/config fragment |

### Gallery entries (minimum 8)

| id | name | born | died | eraTag |
|---|---|---|---|---|
| `geocities-guestbook` | GeoCities Guestbook CGI | 1994 | 2009 | 90s Web |
| `winamp-playlist` | Winamp Skins & Playlists | 1997 | 2013 | Late 90s |
| `flash-game` | Macromedia Flash Game | 1998 | 2020 | Flash Era |
| `icq-buddy-list` | ICQ/AIM Buddy List | 1996 | 2017 | Early 2000s |
| `clippy-assistant` | Clippy-style Assistant | 1997 | 2007 | Office 97 |
| `myspace-profile` | MySpace Profile HTML | 2003 | 2011 | Mid-2000s |
| `google-reader-rss` | Google Reader RSS | 2005 | 2013 | Web 2.0 |
| `wap-snake` | WAP/Nokia Snake | 1999 | 2007 | Mobile 1.0 |

## Error Handling

- Gallery is static data; there are no runtime errors from `lib/eras.ts`.
- If `onSelect` is called with an entry whose snippet is empty (defensive), `GhostWriter.tsx` SHALL ignore the call (the textarea will not change to an empty string).
- Demo matching is a simple string prefix check; a non-match falls back to the existing generic `demoSpec` without throwing.

## Testing Strategy

Vitest unit tests in `tests/eras.test.ts`:

1. **Type coverage** — every entry in `GALLERY` has all required fields with the correct types; `born < died`.
2. **Snippet presence** — every `snippet` is at least 50 characters (genuine fragment, not a placeholder).
3. **ID uniqueness** — no two entries share an `id`.
4. **Demo match** — for every gallery entry, `demoSpec({ text: entry.snippet, mode: "legacy", stack: "nextjs" })` returns a `Spec` where `projectName` contains the entry name fragment and passes `SpecSchema.parse` without throwing.
5. **Demo determinism (property-style)** — running `demoSpec` twice with the same input returns deeply equal objects: `expect(demoSpec(input)).toEqual(demoSpec(input))`.
6. **Demo fallback** — `demoSpec({ text: "something generic", mode: "idea", stack: "nextjs" })` does not throw and returns a valid `Spec`.
