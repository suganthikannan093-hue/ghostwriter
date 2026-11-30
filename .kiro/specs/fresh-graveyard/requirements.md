# Requirements Document

## Introduction

Fresh Graveyard refreshes the gallery to 8 **sunset platform** cards and reframes the product around one tagline: **"The afterlife of sunset platforms."** The secondary line "When a platform dies, its behaviour shouldn't." may appear in the pitch and README. Three cards are new: Parse.com Cloud Code (first), Yahoo Pipes and a Pebble watchface. Five cards are kept unchanged: GeoCities guestbook, Winamp playlist, Flash game, ICQ buddy list and WAP/Nokia Snake. Three cards are dropped: Clippy, MySpace and Google Reader. Parse and Pebble matter most because real teams had to migrate off them. Every card has an authentic snippet, born/died years, a cause of death, a canonical era, word-boundary era keywords and a tailored, deterministic offline demo spec.

Two new tombstone themes are added: `web-2.0` (Parse, Pipes) and `wearable` (Pebble). The `web-2.0` era is justified because two cards share it (2007 to 2017 web platforms) and it cannot reuse `90s-web` or `early-2000s` without looking wrong. The `wearable` era is justified because reusing the green-phosphor `wap` LCD theme would make a smartwatch tombstone look like the Snake tombstone. The cost is one extra CSS block and one keyword block per era. Every other card reuses an existing era.

This spec carries over three rules from earlier rounds: (a) every `detectEra` keyword uses word-boundary matching; (b) in Abandoned-idea mode, input with no gallery match gets the generic tombstone; (c) the header `.badge` never wraps. It builds on `.kiro/specs/dead-tech-gallery`, `.kiro/specs/period-tombstone` and `.kiro/specs/resurrection-polish`, and supersedes their gallery lists and the polish spec's subtitle (req 6.1).

Cross-spec order of work: `fresh-graveyard` ships first, then `proof-of-resurrection`, then `aws-afterlife`. This spec owns the `fast-check` dependency and `tests/arbitraries.ts`; the other two specs reuse them.

## Requirements

### Requirement 1: Platform-sunset gallery data

**User Story:** As a maker whose app depended on a dead platform, I want the gallery to show platforms that real teams had to migrate off, so that GhostWriter reads as a migration tool and not a nostalgia toy.

#### Acceptance Criteria

1.1. WHEN `lib/eras.ts` is imported THEN `GALLERY` SHALL contain exactly 8 entries in this order: `parse-cloud-code`, `yahoo-pipes`, `pebble-watchface`, `geocities-guestbook`, `winamp-playlist`, `flash-game`, `icq-buddy-list`, `wap-snake`.
1.2. The gallery SHALL NOT contain entries with ids `clippy-assistant`, `myspace-profile` or `google-reader-rss`.
1.3. Each `GalleryEntry` SHALL have a non-empty `name`, integer `born` and `died` with `born < died`, an `eraTag`, a one-line `causeOfDeath`, an `era: Era` and a `snippet`. Each of the 3 new snippets SHALL have 10 to 25 lines and at most 1200 characters.
1.4. The `born`/`died` years SHALL be: Parse 2011/2017, Yahoo Pipes 2007/2015, Pebble 2013/2016. The five kept entries SHALL keep their existing data unchanged: GeoCities 1994/2009, Winamp 1997/2013, Flash 1998/2020, ICQ 1996/2024, WAP Snake 1999/2007, each with its existing snippet, eraTag, causeOfDeath and era.
1.5. The `parse-cloud-code` causeOfDeath SHALL state that the shutdown gave developers one year to migrate their apps and data.
1.6. Each new snippet SHALL be an authentic fragment of the dead artefact: Parse `Parse.Cloud.beforeSave/afterSave/job` JavaScript, a Yahoo Pipes pipe definition with `fetch`, `filter`, `sort` and `truncate` modules, and a Pebble SDK C watchface using `<pebble.h>`.
1.7. WHEN a new snippet is pasted THEN no part of it SHALL match a keyword that belongs to a different era (see requirement 3).

### Requirement 2: Era model with two new tombstone themes

**User Story:** As a user, I want each platform's tombstone to look like its own era, so that the result screen feels distinct for Parse, Pipes and Pebble.

#### Acceptance Criteria

2.1. The `Era` union SHALL be `"90s-web" | "early-2000s" | "web-2.0" | "wearable" | "flash" | "wap" | "generic"` and `ERA_VALUES` SHALL list exactly these members.
2.2. The canonical eras SHALL be: `parse-cloud-code` and `yahoo-pipes` → `"web-2.0"`; `pebble-watchface` → `"wearable"`; `geocities-guestbook` → `"90s-web"`; `winamp-playlist` and `icq-buddy-list` → `"early-2000s"`; `flash-game` → `"flash"`; `wap-snake` → `"wap"`.
2.3. `lib/eras.ts` SHALL expose `eraClass(era: Era): string` returning `era-` plus the era id with every `.` replaced by `-` (so `"web-2.0"` gives `era-web-2-0`), and `app/globals.css` SHALL define `.era-web-2-0` and `.era-wearable` covering `.tomb`, `.muted`, `.era-rip`, `.epi` and the `.ba-before` panel, as the existing four themes do.
2.4. The `.muted` text of both new themes SHALL reach a WCAG AA contrast ratio of at least 4.5:1 against the theme background, and buttons inside the tombstone SHALL keep at least 4.5:1.
2.5. The `web-2.0` theme SHALL read as a 2006 to 2010 "beta" web: glossy gradient header, rounded corners and a "BETA" ribbon rendered with CSS only. The `wearable` theme SHALL read as a monochrome e-paper watch face: grey-on-black, a 144 by 168 aspect framed panel and no animation.
2.6. WHILE the user's OS setting is `prefers-reduced-motion: reduce`, the new themes SHALL NOT animate.
2.7. WHEN a resurrection completes for a gallery match THEN the tombstone SHALL use the match's `era` field, and the RIP line SHALL show `RIP {born}–{died}` with the cross glyph hidden from assistive technology.

### Requirement 3: Word-boundary era detection for the new platforms

**User Story:** As a user pasting a non-gallery snippet from one of these platforms, I want the right tombstone without false positives on everyday words.

#### Acceptance Criteria

3.1. `detectEra` SHALL match every keyword with whole-word semantics: the character before and after the keyword SHALL NOT be a letter, digit or underscore. Keywords that begin or end with punctuation (for example `.wml`, `<blink`) SHALL apply the rule only on their word-character edges.
3.2. `lib/eras.ts` SHALL expose `matchesKeyword(text: string, keyword: string): boolean` implementing requirement 3.1, and `detectEra` SHALL use no other substring test (`includes`, `indexOf`) for era keywords.
3.3. The `web-2.0` rules SHALL match the keywords `parse.cloud`, `parse.com`, `parse.object`, `parse.query`, `parse.initialize`, `yahoo pipes`, `pipes.yahoo.com`, `pipe.run`.
3.4. The `wearable` rules SHALL match `pebble.h`, `pebble sdk`, `tick_timer_service_subscribe`, `app_event_loop`, `window_stack_push`.
3.5. The `90s-web` rules SHALL keep `geocities`, `guestbook`, `marquee`, `netscape`, `<blink`, `webring`, `counter.cgi` and `cgi-bin`.
3.6. The `early-2000s`, `flash` and `wap` keyword lists SHALL keep every keyword that existed before this spec (including the `myspace` and `opml` keywords, so pasted MySpace or OPML text still gets a tombstone), now with whole-word matching. The Clippy-only `mso[A-Z]` rule SHALL be removed because the Clippy entry is retired.
3.7. `detectEra` SHALL check the `web-2.0` and `wearable` blocks before the other blocks, because their keywords are the most specific.
3.8. `detectEra` SHALL never throw and SHALL return a member of `ERA_VALUES` for any string, including the empty string and strings of length 100 000.
3.9. `detectEra(entry.snippet)` SHALL equal `entry.era` for all 8 gallery entries.
3.10. WHEN a keyword is embedded in a longer word (for example `"x" + keyword + "y"`) THEN `matchesKeyword` SHALL return `false`, and WHEN it is surrounded by spaces THEN it SHALL return `true`.
3.11. The inputs `"Parse the CSV and aim for 10 rows"`, `"a pebble in my shoe"` and `"pipes and fittings catalogue"` SHALL NOT return `"web-2.0"` or `"wearable"`.

### Requirement 4: Tailored offline demo spec for every card

**User Story:** As a judge with no API key, I want each gallery card to produce a spec that is recognisably about that platform, so that the offline demo is convincing.

#### Acceptance Criteria

4.1. WHEN `demoSpec` receives text containing a gallery entry's snippet prefix THEN it SHALL return the tailored spec for that entry, and for any other input it SHALL return the generic fallback.
4.2. Each tailored spec SHALL have a `projectName` that contains the entry's name or a recognisable short form, a `tagline` and `epitaph` that mention the platform and its years, 3 to 4 stories with 2 to 4 EARS criteria each, 5 to 8 tasks, and a runnable starter whose `src/core.ts` implements the platform's actual behaviour (not the generic item tracker).
4.3. The Parse spec SHALL cover: a `beforeSave` validator that rejects a score without `playerName`, an `afterSave` hook that increments a player's total once per save, and a nightly purge job.
4.4. The Yahoo Pipes spec SHALL cover a module pipeline (fetch, filter, sort, truncate) with order-stable sorting.
4.5. The Pebble spec SHALL cover time formatting for 12 and 24-hour styles and a bounded display buffer.
4.6. The GeoCities spec SHALL cover a guestbook that lists entries newest first and rejects an empty name or message. The Winamp spec SHALL cover `.m3u` playlist parsing and shuffle. The Flash spec SHALL cover a game score and lives counter. The ICQ spec SHALL cover buddy groups and presence status. The WAP Snake spec SHALL cover grid movement, food and growth.
4.7. Every task `requirements` entry in a tailored spec SHALL reference an existing requirement id (`story index.criterion index`).
4.8. `demoSpec` SHALL be deterministic: two calls with the same input SHALL return deeply equal specs, and the result SHALL pass `SpecSchema.parse`.
4.9. `demoSpec` SHALL work with no `OPENAI_API_KEY` and without any network access.
4.10. WHEN no gallery entry matches and the mode is `"legacy"` THEN `demoSpec` SHALL return the generic fallback, never a tailored spec for another entry.

### Requirement 5: Sunset-first copy and layout

**User Story:** As a hackathon judge, I want the page to say within five seconds what platform-sunset problem it solves, and see Parse.com first.

#### Acceptance Criteria

5.1. The hero headline/subtitle SHALL read exactly "The afterlife of sunset platforms." and a second line SHALL read "Paste what's left of a sunset platform. Get a Kiro spec and a runnable starter."
5.2. The gallery heading SHALL read "Platform Graveyard" and the gallery sub-line SHALL name the shutdown pain, for example "Click a card to load the remains of a shut-down platform."
5.3. The Parse.com Cloud Code card SHALL be the first card in DOM order and in `GALLERY`.
5.4. Each card SHALL expose its name, years and cause of death in its `aria-label`, and keep the 5-line snippet preview.
5.5. WHEN a card is activated by click, Enter or Space THEN the system SHALL load its snippet, set the mode to Dead tech and focus the `#notes` textarea.
5.6. The page SHALL NOT mention any dropped platform (Clippy, MySpace, Google Reader) in visible copy.

### Requirement 6: Mode-aware era resolution

**User Story:** As a user resurrecting an abandoned idea, I want my notes to get a neutral tombstone, so that "plant swap app" never wears a vintage costume.

#### Acceptance Criteria

6.1. WHEN a resurrection completes and a gallery entry matches the input THEN the tombstone era SHALL be that entry's `era`, regardless of mode.
6.2. WHEN the mode is `"idea"` and no gallery entry matches THEN the tombstone era SHALL be `"generic"` and `detectEra` SHALL NOT be consulted.
6.3. WHEN the mode is `"legacy"` and no gallery entry matches THEN the tombstone era SHALL be `detectEra(snapshot)`.
6.4. The rule in 6.1 to 6.3 SHALL live in a pure function `resolveEra(snapshot, mode)` in `lib/eras.ts` that returns `{ era, match }`, so it can be tested without React.
6.5. WHEN the "Try an abandoned idea" sample is resurrected THEN the tombstone SHALL use the generic era.

### Requirement 7: Header badge never wraps

**User Story:** As a mobile user, I want the mode badge to stay on one line, so that the header does not look broken.

#### Acceptance Criteria

7.1. The `.badge` rule in `app/globals.css` SHALL set `white-space: nowrap`.
7.2. The header SHALL allow the badge to move below the title on narrow screens by using `flex-wrap: wrap` on `.top`, so that the badge keeps one line at 360 px viewport width.
7.3. WHEN the viewport is 360 px wide THEN the badge text "DEMO MODE · offline, no AI" SHALL render on one line without horizontal page overflow.

### Requirement 8: Steering and documentation stay in sync

**User Story:** As a developer using Kiro on this repo, I want the steering files to describe the real gallery, so that agents do not regenerate dropped cards.

#### Acceptance Criteria

8.1. `.kiro/steering/product.md` SHALL list the 8 gallery platforms in its headline bullet (Parse.com Cloud Code, Yahoo Pipes, Pebble watchface, GeoCities guestbook, Winamp playlist, Flash game, ICQ buddy list, WAP/Snake loop), state "8 gallery entries" in the offline-demo bullet, and keep all other bullets unchanged.
8.2. `.kiro/steering/pitch.md` SHALL use the tagline "The afterlife of sunset platforms." as its headline, MAY keep "When a platform dies, its behaviour shouldn't." as the secondary line, replace its retired-platform lists with the new gallery, and keep its status note accurate about which specs have shipped.
8.3. `.kiro/steering/structure.md` SHALL mention `resolveEra` and `matchesKeyword` next to `detectEra`.
8.4. `README.md` and `docs/submission/devpost.md` SHALL use the tagline from 8.2, describe the new gallery and no longer claim Clippy, MySpace or Google Reader cards exist.
8.5. WHERE the repository contains a test that asserts the old gallery size or ids THEN it SHALL be updated to the new 8-entry gallery in the same change.
