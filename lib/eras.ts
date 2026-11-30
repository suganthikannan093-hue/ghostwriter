/** Pure data module — no React imports, no side effects at module level. */

// ── Era type ──────────────────────────────────────────────────────────────────

/**
 * String-literal union of all supported era identifiers.
 * "generic" is the fallback when no keywords match.
 */
export type Era = "90s-web" | "early-2000s" | "web-2.0" | "wearable" | "flash" | "wap" | "generic";

/** All valid Era values — used for exhaustiveness checks in tests. */
export const ERA_VALUES: readonly Era[] = ["90s-web", "early-2000s", "web-2.0", "wearable", "flash", "wap", "generic"];

/** CSS class for an era. "." is not safe in a class selector, so "web-2.0" becomes "era-web-2-0". */
export function eraClass(era: Era): string {
  return `era-${era.replace(/\./g, "-")}`;
}

// ── Gallery types and data ─────────────────────────────────────────────────────

export interface GalleryEntry {
  id: string;           // kebab-case slug, e.g. "geocities-guestbook"
  name: string;         // display name, e.g. "GeoCities Guestbook CGI"
  born: number;         // year entered mainstream use
  died: number;         // year effectively abandoned / shut down
  eraTag: string;       // short era label, e.g. "90s Web"
  causeOfDeath: string; // witty one-liner
  snippet: string;      // authentic code/config fragment (~10–25 lines)
  era: Era;             // canonical era for the tombstone (authoritative, used before detectEra)
}

/** Order matters: Parse.com Cloud Code is the first card. */
export const GALLERY = [
  {
    id: "parse-cloud-code",
    name: "Parse.com Cloud Code",
    born: 2011,
    died: 2017,
    eraTag: "Mobile BaaS",
    era: "web-2.0",
    causeOfDeath: "Facebook announced the shutdown on 28 January 2016 and switched Parse off a year later, giving developers one year to migrate their apps and data. Cloud Code went with it.",
    snippet: `// Parse.com Cloud Code: cloud/main.js (2013)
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
});`,
  },
  {
    id: "yahoo-pipes",
    name: "Yahoo Pipes",
    born: 2007,
    died: 2015,
    eraTag: "Web 2.0 Mashup",
    era: "web-2.0",
    causeOfDeath: "Yahoo pulled the plug on 30 September 2015. Every mashup that fed on it went hungry.",
    snippet: `# Yahoo Pipes pipe definition (pipes.yahoo.com/pipes/pipe.run?_id=hackercats&_render=rss)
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
             { "src": "sw-3", "tgt": "sw-4" }, { "src": "sw-4", "tgt": "_OUTPUT" } ] }`,
  },
  {
    id: "pebble-watchface",
    name: "Pebble Watchface (C SDK)",
    born: 2013,
    died: 2016,
    eraTag: "Smartwatch 1.0",
    era: "wearable",
    causeOfDeath: "Fitbit bought the assets in December 2016. The watches kept ticking; the company did not.",
    snippet: `// Pebble SDK 2.x watchface: src/main.c (2014)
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
}`,
  },
  {
    id: "geocities-guestbook",
    name: "GeoCities Guestbook CGI",
    born: 1994,
    died: 2009,
    eraTag: "90s Web",
    era: "90s-web",
    causeOfDeath: "Executed by Yahoo's bean counters in 2009. Its last visitor counter read 000001.",
    snippet: `#!/usr/bin/perl
# my 1999 guestbook — cgi-bin/guestbook.pl
use CGI qw(:standard);
use strict;

my $q = new CGI;
print $q->header, $q->start_html("My GeoCities Guestbook");
print "<h1>&#x2728; Sign My Guestbook! &#x2728;</h1>\n";
print "<marquee>You are visitor #000123</marquee>\n";

if ($q->param('name')) {
  open(GB, ">>guestbook.txt") or die "can't open: $!";
  print GB $q->param('name') . "|" . $q->param('msg') . "\n";
  close(GB);
  print "<p>Thanks for signing, " . $q->param('name') . "!</p>\n";
}
print $q->start_form(-action => "/cgi-bin/guestbook.pl", -method => "POST");
print "Name: ", $q->textfield('name'), "<br>";
print "Message: ", $q->textarea('msg', '', 4, 40), "<br>";
print $q->submit("Sign my guestbook!");
print $q->end_form, $q->end_html;`,
  },
  {
    id: "winamp-playlist",
    name: "Winamp Skins & Playlists",
    born: 1997,
    died: 2013,
    eraTag: "Late 90s",
    era: "early-2000s",
    causeOfDeath: "Nullsofted into oblivion. It whipped the llama's ass one last time and then it was gone.",
    snippet: `[playlist]
NumberOfEntries=5
File1=C:\\mp3s\\Daft Punk - Around the World.mp3
Title1=Daft Punk - Around the World
Length1=429
File2=C:\\mp3s\\Fatboy Slim - Praise You.mp3
Title2=Fatboy Slim - Praise You
Length2=234
File3=C:\\mp3s\\Prodigy - Firestarter.mp3
Title3=Prodigy - Firestarter
Length3=304
File4=C:\\mp3s\\Basement Jaxx - Red Alert.mp3
Title4=Basement Jaxx - Red Alert
Length4=241
File5=C:\\mp3s\\Chemical Brothers - Block Rockin Beats.mp3
Title5=Chemical Brothers - Block Rockin Beats
Length5=298
Version=2

; Winamp skin: Visualizer preset=milkdrop\\UD_FlyingLogo.milk
; UIN=12345678`,
  },
  {
    id: "flash-game",
    name: "Macromedia Flash Game",
    born: 1998,
    died: 2020,
    eraTag: "Flash Era",
    era: "flash",
    causeOfDeath: "Adobe pulled the plug on December 31st 2020. The web lost its soul that day.",
    snippet: `// ActionScript 2.0 — FlashGame.fla / macromedia flash
import flash.display.MovieClip;

var score:Number = 0;
var lives:Number = 3;

this.onLoad = function() {
  fscommand("showmenu", "false");
  _root.scoreDisplay.text = "Score: " + score;
  _root.livesDisplay.text = "Lives: " + lives;
};

function spawnEnemy():Void {
  var enemy:MovieClip = _root.attachMovie("enemy_mc", "enemy"+_root.getNextHighestDepth(), _root.getNextHighestDepth());
  enemy._x = Math.random() * 550;
  enemy._y = -20;
  enemy.onEnterFrame = function() {
    this._y += 3;
    if (this._y > 400) { this.removeMovieClip(); lives--; }
  };
}

setInterval(spawnEnemy, 1500);`,
  },
  {
    id: "icq-buddy-list",
    name: "ICQ/AIM Buddy List",
    born: 1996,
    died: 2024,
    eraTag: "Early 2000s",
    era: "early-2000s",
    causeOfDeath: "UH OH! ICQ was acquired, neglected, and finally shut down on 26 June 2024. The door sound plays no more.",
    snippet: `# ICQ/AIM buddy list export — .blt format
Config {
  ClientVersion: "ICQ 2003b Build #3916"
  UIN: 12345678
  Nick: "xX_ghost_Xx"
  Status: "Away"
  AwayMessage: "brb gotta feed my tamagotchi"
}

Group "Best Friends" {
  Buddy { UIN: 87654321; Nick: "sk8r_boi_99"; }
  Buddy { UIN: 11223344; Nick: "xXdarkAngelXx"; }
  Buddy { UIN: 55667788; Nick: "l33t_hax0r"; }
}

Group "School" {
  Buddy { UIN: 99887766; Nick: "aim_buddy_list_steve"; }
  Buddy { UIN: 44332211; Nick: "netscape_navigator_fan"; }
}

; skin: "Matrix_v2.skn"
; Auto-away idle time: 10 min`,
  },
  {
    id: "wap-snake",
    name: "WAP/Nokia Snake",
    born: 1999,
    died: 2007,
    eraTag: "Mobile 1.0",
    era: "wap",
    causeOfDeath: "Killed by the iPhone in 2007. The snake never saw it coming, it was too busy eating pixels.",
    snippet: `<?xml version="1.0"?>
<!DOCTYPE wml PUBLIC "-//WAPFORUM//DTD WML 1.1//EN"
  "http://www.wapforum.org/DTD/wml_1.1.xml">
<wml>
  <card id="snake" title="Nokia Snake">
    <p>Score: <strong>0</strong></p>
    <p>
      ........<br/>
      ..ooo...<br/>
      .....O..<br/>
      ........<br/>
    </p>
    <do type="accept" label="Up"><go href="#move?dir=up"/></do>
    <do type="options" label="Down"><go href="#move?dir=down"/></do>
  </card>
  <card id="move" title="Move">
    <onevent type="onenterforward">
      <go href="#snake"/>
    </onevent>
    <p>Moving...</p>
  </card>
</wml>
<!-- J2ME MIDlet entry point: com.nokia.snake.SnakeMidlet -->
<!-- .wml deck served over WAP gateway at wap.operator.net -->`,
  },
] as const satisfies readonly GalleryEntry[];

export type GalleryId = (typeof GALLERY)[number]["id"];

// ── Era detection ─────────────────────────────────────────────────────────────

/**
 * One rule per era, checked in array order (first match wins in `detectEra`).
 * `ctxKeywords` only count when one of their `requires` keywords also matches.
 */
export interface EraRule {
  era: Exclude<Era, "generic">;
  keywords: readonly string[];
  ctxKeywords?: readonly { keyword: string; requires: readonly string[] }[];
}

/** web-2.0 and wearable come first: their keywords are the most specific. */
export const ERA_RULES: readonly EraRule[] = [
  {
    era: "web-2.0",
    keywords: ["parse.cloud", "parse.com", "parse.object", "parse.query", "parse.initialize", "yahoo pipes", "pipes.yahoo.com", "pipe.run"],
  },
  {
    era: "wearable",
    keywords: ["pebble.h", "pebble sdk", "tick_timer_service_subscribe", "app_event_loop", "window_stack_push"],
  },
  {
    era: "early-2000s",
    keywords: ["icq", "aim", "buddy list", "winamp", "winamp skin", "myspace", "xanga", "livejournal", ".m3u", ".skn", "skin:", "uin", "opml"],
  },
  {
    era: "90s-web",
    keywords: ["geocities", "guestbook", "marquee", "netscape", "<blink", "webring", "counter.cgi", "cgi-bin"],
  },
  {
    era: "flash",
    keywords: ["swf", "macromedia", "actionscript", "flash", ".fla", "movieclip", "fscommand"],
  },
  {
    era: "wap",
    keywords: ["wml", "wap", "nokia", "snake", "j2me", "midlet", ".wml"],
    ctxKeywords: [
      { keyword: "deck", requires: ["wml", "wap"] },
      { keyword: "<card", requires: ["wml", "wap"] },
    ],
  },
];

const WORD = "A-Za-z0-9_";

/**
 * Whole-word, case-insensitive match. The boundary rule applies only on edges of
 * `keyword` that are word characters (so ".wml" and "<blink" are checked on one side).
 * Every regex metacharacter in `keyword` is escaped, so this never throws.
 */
export function matchesKeyword(text: string, keyword: string): boolean {
  const esc = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const left = /^[A-Za-z0-9_]/.test(keyword) ? `(?<![${WORD}])` : "";
  const right = /[A-Za-z0-9_]$/.test(keyword) ? `(?![${WORD}])` : "";
  return new RegExp(left + esc + right, "i").test(text);
}

function ruleMatches(text: string, rule: EraRule): boolean {
  if (rule.keywords.some((k) => matchesKeyword(text, k))) return true;
  return (rule.ctxKeywords ?? []).some(
    (c) => matchesKeyword(text, c.keyword) && c.requires.some((r) => matchesKeyword(text, r)),
  );
}

/** Every era whose rules match `text`, in rule order. */
export function matchingEras(text: string): Era[] {
  return ERA_RULES.filter((rule) => ruleMatches(text, rule)).map((rule) => rule.era);
}

/**
 * Keyword-based era detection. Case-insensitive, whole-word, never throws.
 * Returns the first era in `ERA_RULES` order that matches, else "generic".
 */
export function detectEra(text: string): Era {
  return matchingEras(text)[0] ?? "generic";
}

/** The gallery entry whose snippet prefix (first 40 chars, trimmed) appears in `text`. */
export function galleryMatch(text: string): GalleryEntry | null {
  return (
    GALLERY.find((e) => {
      const prefix = e.snippet.slice(0, 40).trim();
      return prefix.length > 0 && text.includes(prefix);
    }) ?? null
  );
}

/**
 * Era for the tombstone: a gallery match always wins; otherwise idea mode is
 * "generic" (detectEra is not consulted) and legacy mode uses `detectEra`.
 */
export function resolveEra(snapshot: string, mode: "idea" | "legacy"): { era: Era; match: GalleryEntry | null } {
  const match = galleryMatch(snapshot);
  if (match) return { era: match.era, match };
  return { era: mode === "idea" ? "generic" : detectEra(snapshot), match: null };
}
