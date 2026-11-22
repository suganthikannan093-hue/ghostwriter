# Design Document: Period Tombstone & Before/After Tabs

## Overview

Two related additions to the result panel in `GhostWriter.tsx`. First, the tombstone header receives an era CSS class based on the output of `detectEra(inputText)`, giving it a period-appropriate visual treatment (typography, colours, borders). Second, two new tabs—"Before" and "After"—sit alongside the existing spec/code tabs; "Before" shows the raw input styled in the same era theme, and "After" shows a compact modern summary. All logic for era detection lives in `lib/eras.ts` as a pure function, sharing the same module as the `GALLERY` data from the dead-tech-gallery spec.

## Architecture

```mermaid
flowchart LR
  subgraph lib [lib/ — pure]
    E[lib/eras.ts\nGALLERY\ndetectEra(text): Era]
  end
  subgraph app [app/ — React]
    GW[GhostWriter.tsx\nstate: inputText, res, era]
    TH[Tombstone header\nera CSS class + RIP years]
    BA[Before/After tabs\nBeforePanel · AfterPanel]
  end
  E -->|detectEra| GW
  GW -->|era class| TH
  GW -->|era class + data| BA
  E -->|GALLERY lookup for RIP years| GW
```

The era class is computed once after a resurrection completes and stored alongside `res` in component state. It is passed as a prop or CSS class string to the header and to the Before panel. No server-side changes are required.

## Components and Interfaces

```typescript
// lib/eras.ts (additions — same file as GALLERY)
export type Era =
  | "90s-web"
  | "early-2000s"
  | "flash"
  | "wap"
  | "generic";

/**
 * Keyword-based era detection. Case-insensitive. Never throws.
 * Returns "generic" when no keywords match.
 */
export function detectEra(text: string): Era;

// GhostWriter.tsx — new state
const [era, setEra] = useState<Era>("generic");

// After a successful resurrection:
setEra(detectEra(inputTextAtSubmitTime));

// New Tab type (extends existing)
type Tab = "requirements" | "design" | "tasks" | "code" | "before" | "after";

// Tombstone header (inline in GhostWriter.tsx)
// Receives era as a CSS class: `tomb era-${era}`
// RIP years: GALLERY.find(e => input includes e.snippet prefix)?.born + "–" + ?.died

// BeforePanel props
interface BeforePanelProps {
  text: string;    // original input text
  era: Era;
}

// AfterPanel props
interface AfterPanelProps {
  spec: Spec;
  era: Era;
}
// AfterPanel renders: detected stack from spec.steering.tech (first line),
// spec.tasks.slice(0, 3) as a checklist, file paths from spec.files
```

## Data Models

No new data models. `Era` is a string-literal union. The era class is a pure derivation of the input text via `detectEra`.

### Era keyword tables (implemented in `detectEra`)

| Era | Trigger keywords (case-insensitive) |
|---|---|
| `90s-web` | `geocities`, `guestbook`, `marquee`, `netscape`, `<blink`, `blink`, `webring`, `counter.cgi`, `cgi-bin` |
| `early-2000s` | `icq`, `aim`, `buddy list`, `winamp`, `myspace`, `xanga`, `livejournal`, `.m3u`, `skin`, `uin` |
| `flash` | `swf`, `macromedia`, `actionscript`, `flash`, `.fla`, `movieclip`, `fscommand` |
| `wap` | `wml`, `wap`, `nokia`, `snake`, `j2me`, `midlet`, `.wml`, `deck`, `card` |
| `generic` | (fallback) |

### Era CSS themes (implemented in `app/globals.css`)

| Era class | Font | Colours | Structural treatment |
|---|---|---|---|
| `.era-90s-web` | Times New Roman, serif | Silver `#c0c0c0` bg, dark text | Bevelled inset border |
| `.era-early-2000s` | Trebuchet MS, sans-serif | Aqua `#00b4d8` gradient, dark text | Glossy inner glow border |
| `.era-flash` | Impact / Arial Black | Dark bg `#0a0a0a`, neon green `#39ff14` text | Bright neon border |
| `.era-wap` | Courier New, monospace | LCD green `#00ff41` on black `#001a00` | Pixel-thin 1px border |
| `.era-generic` | (existing site fonts) | (existing site colours) | (existing style) |

All foreground/background combinations SHALL meet WCAG AA (4.5:1 for normal text). The neon-on-black Flash theme uses `#39ff14` on `#0a0a0a` which achieves ≥7:1. The LCD-green WAP theme uses `#00ff41` on `#001a00` which achieves ≥7:1.

## Error Handling

- `detectEra` catches no errors (pure function, no I/O); it simply returns `"generic"` on empty or unrecognised input.
- If the GALLERY lookup for RIP years fails to find a match, the tombstone header omits the RIP line silently — no error state.
- `BeforePanel` and `AfterPanel` are only rendered when `res !== null`; no null-dereference risk.

## Testing Strategy

Vitest unit tests in `tests/eras.test.ts` (shared with the gallery spec):

1. **detectEra keyword coverage** — one assertion per era confirming each trigger keyword routes to the correct era value.
2. **detectEra fallback** — `detectEra("")` and `detectEra("hello world")` both return `"generic"`.
3. **detectEra case-insensitivity** — `detectEra("GEOCITIES")` returns `"90s-web"`.
4. **detectEra no-throw property** — a property-style test passes 50 arbitrary strings (including special chars, empty string) and asserts `detectEra` never throws and always returns a known `Era` value.
5. **Era exhaustiveness** — the set of values returned across all gallery entry snippets is a subset of the declared `Era` union (compile-time enforced via `satisfies`).
