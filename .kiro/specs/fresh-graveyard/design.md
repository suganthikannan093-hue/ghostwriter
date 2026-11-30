# Design Document: Fresh Graveyard

## Overview

The gallery moves from nostalgia to **platform sunsets**. Work is confined to `lib/eras.ts` (data, rules, two small pure helpers), a new pure data module `lib/demo-entries.ts` (tailored demo blueprints), `lib/demo.ts` (dispatch), `lib/markdown.ts` (one helper), `app/components/GhostWriter.tsx` and `GalleryGrid.tsx` (copy, era resolution), `app/globals.css` (two themes, badge), and steering/docs. No new runtime dependencies. No server changes. `lib/` stays pure and the offline demo needs no API key.

Decisions:

| Decision | Choice | Why |
|---|---|---|
| Pebble era | New `wearable` era, e-paper grey theme | Reusing `wap` would make a watch look like Snake and put "wap" in its class. One CSS block and one keyword block is cheap. |
| Parse/Pipes/Wave era | One shared `web-2.0` era | They are the same period (2007 to 2012) and share a visual language. Three themes would be wasted effort. |
| Java applet era | Reuse `90s-web` | Applets were a 1995 to 1999 browser feature; the existing theme fits. |
| Keyword matching | One `matchesKeyword` helper, data-driven `ERA_RULES` | Makes "every keyword is word-boundary" a property that can be tested, not a code-review rule. |
| Era CSS class | `eraClass(era)` replaces `.` with `-` | `era-web-2.0` would need CSS escaping. |
| Retired keywords | Kept for GeoCities, Winamp, MySpace, Flash etc. in `detectEra`; only the Clippy `mso` rule goes | A user can still paste old GeoCities code and get a tombstone; only the gallery cards are retired. |
| Tailored demo specs | Data in `lib/demo-entries.ts`, one blueprint per gallery id | Keeps `lib/demo.ts` small and gives the next spec (proof-of-resurrection) one place to add properties. |

## Architecture

```mermaid
flowchart LR
  subgraph lib [lib/ pure]
    E["eras.ts\nGALLERY x7, ERA_RULES\nmatchesKeyword, detectEra\nresolveEra, eraClass"]
    DE["demo-entries.ts\nENTRY_BLUEPRINTS by gallery id"]
    D["demo.ts\ndemoSpec dispatch + generic fallback"]
    M["markdown.ts\nrequirementIds(spec)"]
  end
  subgraph app [app/]
    GG["GalleryGrid.tsx\nPlatform Graveyard, Parse first"]
    GW["GhostWriter.tsx\nhero copy, resolveEra, eraClass"]
    CSS["globals.css\n.era-web-2-0 .era-wearable .badge nowrap"]
  end
  E --> D
  DE --> D
  E --> GG
  E --> GW
  GW --> CSS
  M -. used by tests .-> D
```

## Components and Interfaces

```typescript
// lib/eras.ts
export type Era = "90s-web" | "early-2000s" | "web-2.0" | "wearable" | "flash" | "wap" | "generic";
export const ERA_VALUES: readonly Era[] = ["90s-web", "early-2000s", "web-2.0", "wearable", "flash", "wap", "generic"];

export interface GalleryEntry {
  id: string; name: string; born: number; died: number;
  eraTag: string; causeOfDeath: string; snippet: string; era: Era;
}
export const GALLERY: readonly GalleryEntry[]; // 7 entries, `as const satisfies readonly GalleryEntry[]`
export type GalleryId = (typeof GALLERY)[number]["id"];

/** One rule per era, checked in array order. `ctx` keywords must also appear somewhere in the text. */
export interface EraRule { era: Exclude<Era, "generic">; keywords: readonly string[]; ctxKeywords?: { keyword: string; requires: readonly string[] }[] }
export const ERA_RULES: readonly EraRule[]; // order: web-2.0, wearable, early-2000s, 90s-web, flash, wap

/** Whole-word match, case-insensitive. Edge rule applies only on word-character edges of `keyword`. */
export function matchesKeyword(text: string, keyword: string): boolean;
/** Every era whose rules match `text`, in rule order. Used by tests (snippet matches exactly its own era). */
export function matchingEras(text: string): Era[];
export function detectEra(text: string): Era;               // first of matchingEras, else "generic"
export function galleryMatch(text: string): GalleryEntry | null; // prefix match, first 40 chars of snippet
export function resolveEra(snapshot: string, mode: "idea" | "legacy"): { era: Era; match: GalleryEntry | null };
export function eraClass(era: Era): string;                 // "web-2.0" -> "era-web-2-0"
```

```typescript
// lib/eras.ts: matchesKeyword implementation sketch (no substring tests anywhere else)
const WORD = "A-Za-z0-9_";
export function matchesKeyword(text: string, keyword: string): boolean {
  const esc = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const left = /^[A-Za-z0-9_]/.test(keyword) ? `(?<![${WORD}])` : "";
  const right = /[A-Za-z0-9_]$/.test(keyword) ? `(?![${WORD}])` : "";
  return new RegExp(left + esc + right, "i").test(text);
}

// lib/eras.ts: resolveEra
export function resolveEra(snapshot: string, mode: "idea" | "legacy") {
  const match = galleryMatch(snapshot);
  if (match) return { era: match.era, match };
  return { era: mode === "idea" ? "generic" : detectEra(snapshot), match: null };
}
```

```typescript
// lib/markdown.ts: numbering matches requirementsMd (### Requirement N, criterion j)
export function requirementIds(spec: Spec): ReadonlySet<string>; // {"1.1","1.2","2.1",...}

// lib/demo-entries.ts
export interface EntryBlueprint {
  shortName: string;                       // "Parse Cloud Code"
  intro: string;
  stories: Spec["stories"];                // 3-4 stories, EARS criteria
  design: Spec["design"];
  tasks: Spec["tasks"];                    // 5-8, requirement ids must exist
  steering: Spec["steering"];
  files: Spec["files"];                    // package.json, README.md, src/core.ts, src/index.ts, tests/core.test.ts
}
export const ENTRY_BLUEPRINTS: Readonly<Record<GalleryId, EntryBlueprint>>;

// lib/demo.ts
export function demoSpec(i: ResurrectInput): Spec; // galleryMatch -> blueprint; else buildGenericSpec
```

UI changes (`GhostWriter.tsx`): the `go()` function calls `resolveEra(snapshot, mode)` once and stores `era` and `match`; the tombstone and Before panel use `className={\`tomb ${eraClass(era)}\`}`; the header renders `.sub` plus a second `.sub2` line; the gallery heading and sub-line change. `.badge { white-space: nowrap; }` and `.top { flex-wrap: wrap; }`.

## Data Models

### Gallery table

| id | name | eraTag | born | died | era |
|---|---|---|---|---|---|
| `parse-cloud-code` | Parse.com Cloud Code | Mobile BaaS | 2011 | 2017 | `web-2.0` |
| `yahoo-pipes` | Yahoo Pipes | Web 2.0 Mashup | 2007 | 2015 | `web-2.0` |
| `pebble-watchface` | Pebble Watchface (C SDK) | Smartwatch 1.0 | 2013 | 2016 | `wearable` |
| `google-wave-gadget` | Google Wave Gadget | Web 2.0 Collab | 2009 | 2012 | `web-2.0` |
| `java-applet` | Java Applet | Java 1.x | 1995 | 2017 | `90s-web` |
| `wap-snake` | WAP/Nokia Snake | Mobile 1.0 | 1999 | 2007 | `wap` |
| `icq-buddy-list` | ICQ Buddy List | Early 2000s | 1996 | 2024 | `early-2000s` |

Cause-of-death copy (verify each date against a primary source before shipping; copy may joke, facts may not):

- Parse: "Facebook switched it off on 28 January 2017 and gave developers one year to move every app and its data. Cloud Code went with it."
- Yahoo Pipes: "Yahoo pulled the plug on 30 September 2015. Every mashup that fed on it went hungry."
- Pebble: "Fitbit bought the assets in December 2016. The watches kept ticking; the company did not."
- Google Wave: "Google stopped development in 2010 and switched it off in 2012. Nobody could explain it in one sentence."
- Java applet: "Browsers dropped the plugin interface and Java 9 deprecated the applet API in 2017. The grey box finally stopped loading."
- WAP Snake and ICQ: keep the existing copy.

### Snippets (authentic fragments, 10 to 25 lines; keep the WAP and ICQ snippets unchanged)

```js
// Parse.com Cloud Code: cloud/main.js (2013)
Parse.Cloud.beforeSave("GameScore", function(request, response) {
  if (!request.object.get("playerName")) {
    response.error("playerName is required");
  } else {
    response.success();
  }
});

Parse.Cloud.afterSave("GameScore", function(request) {
  var query = new Parse.Query("Player");
  query.get(request.object.get("playerId"), {
    success: function(player) {
      player.increment("totalScore", request.object.get("score"));
      player.save();
    }
  });
});

Parse.Cloud.job("purgeOldScores", function(request, status) {
  // scheduled nightly from the Parse dashboard
  status.success("purged");
});
```

```
# Yahoo Pipes pipe definition (pipes.yahoo.com/pipes/pipe.run?_id=hackercats&_render=rss)
{ "name": "Hacker Cats", "modules": [
  { "id": "sw-1", "type": "fetch",
    "conf": { "URL": { "value": "http://news.ycombinator.com/rss" } } },
  { "id": "sw-2", "type": "filter",
    "conf": { "mode": { "value": "permit" },
              "rules": [ { "field": { "value": "title" }, "op": { "value": "contains" }, "value": { "value": "cat" } } ] } },
  { "id": "sw-3", "type": "sort",
    "conf": { "KEY": [ { "field": { "value": "pubDate" }, "dir": { "value": "DESC" } } ] } },
  { "id": "sw-4", "type": "truncate", "conf": { "count": { "value": "10" } } },
  { "id": "_OUTPUT", "type": "output" } ],
  "wires": [ { "src": "sw-1", "tgt": "sw-2" }, { "src": "sw-2", "tgt": "sw-3" },
             { "src": "sw-3", "tgt": "sw-4" }, { "src": "sw-4", "tgt": "_OUTPUT" } ] }
```

```c
// Pebble SDK 2.x watchface: src/main.c (2014)
#include <pebble.h>

static Window *s_window;
static TextLayer *s_time_layer;

static void tick_handler(struct tm *tick_time, TimeUnits units_changed) {
  static char buffer[] = "00:00";
  strftime(buffer, sizeof(buffer), clock_is_24h_style() ? "%H:%M" : "%I:%M", tick_time);
  text_layer_set_text(s_time_layer, buffer);
}

static void window_load(Window *window) {
  Layer *root = window_get_root_layer(window);
  s_time_layer = text_layer_create(GRect(0, 55, 144, 50));
  text_layer_set_font(s_time_layer, fonts_get_system_font(FONT_KEY_BITHAM_42_BOLD));
  layer_add_child(root, text_layer_get_layer(s_time_layer));
}

int main(void) {
  s_window = window_create();
  window_set_window_handlers(s_window, (WindowHandlers){ .load = window_load });
  tick_timer_service_subscribe(MINUTE_UNIT, tick_handler);
  window_stack_push(s_window, true);
  app_event_loop();
}
```

```xml
<?xml version="1.0" encoding="UTF-8" ?>
<!-- Google Wave gadget: wavepoll.xml (2010) -->
<Module>
  <ModulePrefs title="Wave Poll" height="120">
    <Require feature="wave-preview" />
  </ModulePrefs>
  <Content type="html"><![CDATA[
    <div id="votes"></div><button onclick="vote()">+1</button>
    <script>
      function vote() {
        var delta = {};
        delta["vote-" + wave.getViewer().getId()] = "1";
        wave.getState().submitDelta(delta);
      }
      function render() {
        document.getElementById("votes").innerHTML = wave.getState().getKeys().length + " votes";
      }
      wave.setStateCallback(render);
    </script>
  ]]></Content>
</Module>
```

```java
// Clock.java: Java applet, 1998. Embedded with <applet code="Clock.class" width="300" height="40">
import java.applet.Applet;
import java.awt.Graphics;

public class Clock extends Applet implements Runnable {
  private Thread ticker;
  private String time = "";

  public void start() { ticker = new Thread(this); ticker.start(); }
  public void stop()  { ticker = null; }

  public void run() {
    while (Thread.currentThread() == ticker) {
      time = new java.util.Date().toString();
      repaint();
      try { Thread.sleep(1000); } catch (InterruptedException e) { }
    }
  }
  public void paint(Graphics g) { g.drawString(time, 10, 20); }
}
```

Snippet hygiene: none of these may contain the words `snake`, `flash`, `wap`, `wml`, `nokia`, `icq`, `aim`, `uin`, `winamp` as whole words. `matchingEras(snippet)` must equal `[entry.era]` for every entry (property P2).

### ERA_RULES keyword table

| Order | Era | Keywords (all whole-word via `matchesKeyword`) |
|---|---|---|
| 1 | `web-2.0` | parse.cloud, parse.com, parse.object, parse.query, parse.initialize, yahoo pipes, pipes.yahoo.com, pipe.run, google wave, wave.getstate, wave.getviewer, wave.setstatecallback |
| 2 | `wearable` | pebble.h, pebble sdk, tick_timer_service_subscribe, app_event_loop, window_stack_push |
| 3 | `early-2000s` | icq, aim, buddy list, winamp, winamp skin, myspace, xanga, livejournal, .m3u, .skn, skin:, uin, opml |
| 4 | `90s-web` | geocities, guestbook, marquee, netscape, `<blink`, webring, counter.cgi, cgi-bin, java.applet, `<applet`, appletviewer, japplet |
| 5 | `flash` | swf, macromedia, actionscript, flash, .fla, movieclip, fscommand |
| 6 | `wap` | wml, wap, nokia, snake, j2me, midlet, .wml, plus `deck` and `<card` only when `wml` or `wap` also matches |

### CSS themes (`app/globals.css`)

| Class | Background | Text | `.muted` | Contrast of `.muted` |
|---|---|---|---|---|
| `.era-web-2-0` | linear-gradient `#1b3a6b` to `#0d2145`, 12 px radius, CSS "BETA" ribbon (`::after`) | `#ffffff` | `#dbe8ff` | about 9:1 on `#1b3a6b` |
| `.era-wearable` | `#111111`, 2 px `#8a8a8a` bezel, `aspect-ratio: 144 / 168` on the `.ba-before` panel only | `#e6e6e6` | `#c8c8c8` | about 9.5:1 on `#111111` |

`.badge { white-space: nowrap; }` and `.top { flex-wrap: wrap; row-gap: 8px; }`. Neither theme defines `animation` or `transition`; any future motion is wrapped in `@media (prefers-reduced-motion: no-preference)`.

## Error Handling

- `matchesKeyword` escapes every regex metacharacter in the keyword, so no keyword can produce an invalid pattern. `detectEra` wraps nothing in try/catch because there is no throwing path; property P1 enforces this.
- Strings of 100 000 characters are matched with linear-time regexes (no nested quantifiers).
- `galleryMatch` ignores entries whose 40-character prefix is empty.
- `demoSpec` returns the generic fallback for any non-gallery text, so a missing blueprint can never produce a wrong platform. A missing blueprint for a gallery id is a compile error because `ENTRY_BLUEPRINTS` is typed `Record<GalleryId, EntryBlueprint>`.
- `resolveEra` never returns an era outside `ERA_VALUES`, so `eraClass` always yields a defined CSS class.

## Correctness Properties

All properties use `fc.assert(fc.property(...))` with the default 100 runs, live in `tests/eras.property.test.ts` and `tests/demo.property.test.ts`, import arbitraries from `tests/arbitraries.ts`, and carry a `// REQ-x.y` comment.

- **P1. Totality of `detectEra`.** For every string (including the empty string, Unicode, and strings up to 100 000 characters), `detectEra` does not throw and returns a member of `ERA_VALUES`. Arbitrary: `fc.string()`, `fc.fullUnicodeString()`, `fc.string({ minLength: 100000, maxLength: 100000 })` with `numRuns: 5` (comment: long strings are slow). _Validates: Requirements 3.8_
- **P2. Each snippet belongs to exactly its own era.** For every `GalleryEntry`, `matchingEras(entry.snippet)` equals `[entry.era]` and `detectEra(entry.snippet) === entry.era`. Arbitrary: `fc.constantFrom(...GALLERY)`. _Validates: Requirements 1.7, 2.2, 3.9_
- **P3. Keywords are whole-word.** For every keyword `k` in `ERA_RULES` and any non-empty `[A-Za-z0-9_]` string `w`: if `k` starts with a word character then `matchesKeyword(w + k, k)` is false; if `k` ends with a word character then `matchesKeyword(k + w, k)` is false; and `matchesKeyword(" " + k + " ", k)` is true. Arbitrary: `fc.constantFrom(...allKeywords)` with `fc.stringMatching(/^[A-Za-z0-9_]{1,6}$/)`. _Validates: Requirements 3.1, 3.2, 3.10_
- **P4. Mode-aware era resolution.** For any string `s` that matches no gallery entry: `resolveEra(s, "idea").era === "generic"` and `resolveEra(s, "legacy").era === detectEra(s)`. For every gallery entry and either mode, `resolveEra(entry.snippet, mode).era === entry.era`. Arbitraries: `fc.string().filter(noGalleryMatch)`, `fc.constantFrom(...GALLERY)`, `fc.constantFrom("idea", "legacy")`. _Validates: Requirements 6.1, 6.2, 6.3, 6.4_
- **P5. Every gallery demo spec is valid, deterministic and tailored.** For every `GalleryEntry` and every stack value, `demoSpec({ text: entry.snippet, mode: "legacy", stack })` passes `SpecSchema.parse`, equals a second call (`toEqual`), has a `projectName` containing the blueprint's `shortName`, and has an epitaph containing `entry.born` and `entry.died`. _Validates: Requirements 4.1, 4.2, 4.8, 4.9_
- **P6. Task requirement ids exist.** For every gallery demo spec, every id in every `tasks[].requirements` is in `requirementIds(spec)`. _Validates: Requirements 4.7_
- **P7. Non-gallery input never yields a tailored spec.** For any string of at least 20 characters that matches no gallery entry, `demoSpec` returns the generic fallback (its steering product line contains "a resurrected idea"), passes `SpecSchema.parse`, and does not throw. Arbitrary: `fc.string({ minLength: 20 }).filter(noGalleryMatch)`. _Validates: Requirements 4.1, 4.10_
- **P8. Gallery shape.** For every entry: `born < died`, the snippet has 10 to 25 lines and at most 1200 characters, the id is kebab-case, `era` is in `ERA_VALUES`, and the ids match the required order exactly (example test, not a property, for the order). _Validates: Requirements 1.1, 1.3_
- **P9. CSS class is safe and injective.** For all pairs of eras, `eraClass(e)` matches `/^era-[a-z0-9-]+$/` and `eraClass(a) === eraClass(b)` only if `a === b`. Arbitrary: `fc.constantFrom(...ERA_VALUES)` twice. _Validates: Requirements 2.1, 2.3_
- **P10. Retired platforms stay retired in copy.** For every gallery demo spec, `JSON.stringify(spec)` does not match `/geocities|winamp|clippy|myspace|google reader/i`. _Validates: Requirements 1.2, 5.6_

Example-based tests (not properties): the 4 negative inputs in requirement 3.11, the 5 false-positive inputs from `resurrection-polish`, contrast ratios of the two new `.muted` colours computed from `app/globals.css`, and `.badge` containing `white-space: nowrap`.
