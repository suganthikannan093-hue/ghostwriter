/** Pure data module — no React imports, no side effects at module level. */

// ── Era type ──────────────────────────────────────────────────────────────────

/**
 * String-literal union of all supported era identifiers.
 * "generic" is the fallback when no keywords match.
 */
export type Era = "90s-web" | "early-2000s" | "flash" | "wap" | "generic";

/** All valid Era values — used for exhaustiveness checks in tests. */
export const ERA_VALUES: readonly Era[] = ["90s-web", "early-2000s", "flash", "wap", "generic"];

// ── Gallery types and data ─────────────────────────────────────────────────────

export interface GalleryEntry {
  id: string;           // kebab-case slug, e.g. "geocities-guestbook"
  name: string;         // display name, e.g. "GeoCities Guestbook CGI"
  born: number;         // year entered mainstream use
  died: number;         // year effectively abandoned / shut down
  eraTag: string;       // short era label, e.g. "90s Web"
  causeOfDeath: string; // witty one-liner
  snippet: string;      // authentic code/config fragment (~10–20 lines)
  era: Era;             // canonical era for the tombstone (authoritative, used before detectEra)
}

export const GALLERY: readonly GalleryEntry[] = [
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
    died: 2017,
    eraTag: "Early 2000s",
    era: "early-2000s",
    causeOfDeath: "UH OH! ICQ was acquired, neglected, and finally shut down in 2024. The door sound plays no more.",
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
    id: "clippy-assistant",
    name: "Clippy-style Assistant",
    born: 1997,
    died: 2007,
    eraTag: "Office 97",
    era: "90s-web",
    causeOfDeath: "Clippy was disabled by default in Office XP after a decade of unsolicited advice about letters.",
    snippet: `' VBA / Office 97 Assistant heuristics — ThisDocument.bas
Private Sub Document_Open()
    With Assistant
        .Visible = True
        .Animation = msoAnimationWritingNotingSomething
    End With
End Sub

Private Sub Document_Change()
    Dim oAsst As Assistant
    Set oAsst = Application.Assistant
    If InStr(1, ActiveDocument.Range.Text, "Dear") > 0 Then
        With oAsst.NewBalloon
            .Mode = msoModeAutoDown
            .Text = "It looks like you're writing a letter. Would you like help?"
            .Button = msoButtonSetYesNo
            If .Show() = msoButtonYes Then
                ' launch letter wizard
                Dialogs(wdDialogLetterWizard).Show
            End If
        End With
    End If
    oAsst.Animation = msoAnimationIdle
End Sub`,
  },
  {
    id: "myspace-profile",
    name: "MySpace Profile HTML",
    born: 2003,
    died: 2011,
    eraTag: "Mid-2000s",
    era: "early-2000s",
    causeOfDeath: "Facebook ate its lunch. The Great MySpace Data Loss of 2019 erased 50 million songs from history.",
    snippet: `<!-- myspace profile HTML — circa 2006 -->
<style>
  body { background: #000 url('http://i34.tinypic.com/stars_bg.gif') repeat; color: #ff00ff; }
  .about { font-family: "Comic Sans MS", cursive; font-size: 10pt; color: #00ffff; }
  table table table { background-color: #1a0033; }
</style>
<div id="profile-top">
  <img src="default_pic.jpg" alt="Profile pic" width="120" height="120" />
  <h1>xX_G|-|057_Xx</h1>
  <div class="tagline">♫ currently listening to: Linkin Park - In The End ♫</div>
  <div class="about">
    <b>About me:</b> 16 / F / California<br>
    im obsessed with anime &amp; harry potter &amp; my chemical romance<br>
    <blink>Add me if u wanna kno me better!!!</blink>
  </div>
</div>
<table><tr><td><b>Top 8 Friends:</b></td></tr></table>`,
  },
  {
    id: "google-reader-rss",
    name: "Google Reader RSS",
    born: 2005,
    died: 2013,
    eraTag: "Web 2.0",
    era: "early-2000s",
    causeOfDeath: "Google killed it in 2013 to focus on Google+. A million RSS nerds never forgave them.",
    snippet: `<?xml version="1.0" encoding="UTF-8"?>
<opml version="1.1">
  <head>
    <title>Google Reader Subscriptions — exported 2013-07-01</title>
    <dateCreated>Tue, 01 Jul 2013 00:00:00 +0000</dateCreated>
    <dateModified>Tue, 01 Jul 2013 00:00:00 +0000</dateModified>
    <ownerName>ghost</ownerName>
  </head>
  <body>
    <outline text="Tech" title="Tech">
      <outline type="rss" text="Hacker News" title="Hacker News"
        xmlUrl="https://news.ycombinator.com/rss" htmlUrl="https://news.ycombinator.com/"/>
      <outline type="rss" text="Joel on Software" title="Joel on Software"
        xmlUrl="https://www.joelonsoftware.com/feed/" htmlUrl="https://www.joelonsoftware.com/"/>
      <outline type="rss" text="Paul Graham: Essays" title="Paul Graham: Essays"
        xmlUrl="http://www.paulgraham.com/rss.html" htmlUrl="http://www.paulgraham.com/"/>
    </outline>
    <outline text="News" title="News">
      <outline type="rss" text="BBC News" title="BBC News"
        xmlUrl="https://feeds.bbci.co.uk/news/rss.xml" htmlUrl="https://www.bbc.co.uk/news/"/>
    </outline>
  </body>
</opml>`,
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

// ── Era detection ─────────────────────────────────────────────────────────────

/**
 * Keyword-based era detection. Case-insensitive. Never throws.
 * Returns "generic" when no keywords match, including on empty string.
 *
 * Block order: early-2000s is checked before 90s-web so that snippets
 * containing both myspace/icq AND netscape/blink keywords resolve correctly.
 *
 * Uses word-boundary and tag-aware matching to avoid false positives:
 * - "icq"   → /\bicq\b/   (not inside other words)
 * - "aim"   → /\baim\b/   (not inside "claim", "aimed", "disclaim")
 * - "uin"   → /\buin\b/   (not inside "ruin", "continuin")
 * - "skin"  → context-only: ".skn", "skin:", "winamp skin" (not bare "skincare")
 * - "mso"   → /\bmso[A-Z]/ (Office 97 VBA constants like msoAnimation — not "Thomson")
 * - bare "blink" removed; "<blink" (HTML tag prefix) is sufficient
 * - "flash" → /\bflash\b/  (not "flashcard", "flashlight")
 * - "swf"   → /\bswf\b/    (not inside other tokens)
 * - "wap"   → /\bwap\b/    (not inside "swap")
 * - "wml"   → /\bwml\b/    (not inside other words)
 * - "snake" → /\bsnake\b/  (not "snake_case" — _ is \w so no boundary)
 * - "nokia" → /\bnokia\b/  (not inside other words)
 * - "card"  → "<card" only when wml/wap context is present (not React <Card>)
 * - "deck"  → only when wml/wap context is present (not "flight deck")
 */
export function detectEra(text: string): Era {
  // Work on the original for tag-prefix checks (<blink, <card), lowercase for the rest
  const t = text.toLowerCase();
  const hasWmlOrWap = /\bwml\b/i.test(text) || /\bwap\b/i.test(text);

  // Early 2000s — checked first so icq/myspace snippets win over any shared keywords
  if (
    /\bicq\b/i.test(text) ||
    /\baim\b/i.test(text) ||
    t.includes("buddy list") ||
    t.includes("winamp") ||
    t.includes("myspace") ||
    t.includes("xanga") ||
    t.includes("livejournal") ||
    t.includes(".m3u") ||
    t.includes(".skn") ||
    t.includes("skin:") ||
    t.includes("winamp skin") ||
    /\buin\b/i.test(text) ||
    t.includes("opml")
  ) {
    return "early-2000s";
  }

  // 90s Web: geocities, guestbook, marquee, netscape, <blink (tag prefix only),
  //   webring, counter.cgi, cgi-bin, mso[A-Z] (Office 97 VBA prefix e.g. msoAnimation)
  if (
    t.includes("geocities") ||
    t.includes("guestbook") ||
    t.includes("marquee") ||
    t.includes("netscape") ||
    t.includes("<blink") ||
    t.includes("webring") ||
    t.includes("counter.cgi") ||
    t.includes("cgi-bin") ||
    /\bmso[A-Z]/.test(text)
  ) {
    return "90s-web";
  }

  // Flash era: swf (whole word), macromedia, actionscript, flash (whole word),
  //   .fla, movieclip, fscommand
  if (
    /\bswf\b/i.test(text) ||
    t.includes("macromedia") ||
    t.includes("actionscript") ||
    /\bflash\b/i.test(text) ||
    t.includes(".fla") ||
    t.includes("movieclip") ||
    t.includes("fscommand")
  ) {
    return "flash";
  }

  // WAP/Mobile: wml (whole word), wap (whole word), nokia (whole word),
  //   snake (whole word), j2me, midlet, .wml,
  //   deck (only with wml/wap context), <card (WML element, only with wml/wap context)
  if (
    /\bwml\b/i.test(text) ||
    /\bwap\b/i.test(text) ||
    /\bnokia\b/i.test(text) ||
    /\bsnake\b/i.test(text) ||
    t.includes("j2me") ||
    t.includes("midlet") ||
    t.includes(".wml") ||
    (hasWmlOrWap && t.includes("deck")) ||
    (hasWmlOrWap && t.includes("<card"))
  ) {
    return "wap";
  }

  return "generic";
}
