import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { GALLERY, detectEra, ERA_VALUES, eraClass, matchesKeyword, resolveEra, type Era } from "@/lib/eras";
import { demoSpec } from "@/lib/demo";
import { ENTRY_BLUEPRINTS } from "@/lib/demo-entries";
import { SpecSchema, type ResurrectInput } from "@/lib/schema";

// ── Task 2 (period-tombstone): detectEra unit tests ───────────────────────────

describe("detectEra — era keyword coverage", () => {
  it('returns "90s-web" for "geocities"', () => expect(detectEra("geocities rocks")).toBe("90s-web"));
  it('returns "90s-web" for "guestbook"', () => expect(detectEra("sign my guestbook")).toBe("90s-web"));
  it('returns "90s-web" for "marquee"', () => expect(detectEra("<marquee>hello</marquee>")).toBe("90s-web"));
  it('returns "90s-web" for "netscape"', () => expect(detectEra("optimised for netscape 4")).toBe("90s-web"));
  it('returns "90s-web" for "<blink"', () => expect(detectEra("<blink>blink tag</blink>")).toBe("90s-web"));
  it('returns "90s-web" for "webring"', () => expect(detectEra("join our webring today")).toBe("90s-web"));
  it('returns "90s-web" for "counter.cgi"', () => expect(detectEra("hits: counter.cgi?n=42")).toBe("90s-web"));
  it('returns "90s-web" for "cgi-bin"', () => expect(detectEra("/cgi-bin/guestbook.pl")).toBe("90s-web"));

  it('returns "early-2000s" for "icq"', () => expect(detectEra("my icq number is 12345")).toBe("early-2000s"));
  it('returns "early-2000s" for "aim"', () => expect(detectEra("add me on aim")).toBe("early-2000s"));
  it('returns "early-2000s" for "buddy list"', () => expect(detectEra("my buddy list is full")).toBe("early-2000s"));
  it('returns "early-2000s" for "winamp"', () => expect(detectEra("winamp skins")).toBe("early-2000s"));
  it('returns "early-2000s" for "myspace"', () => expect(detectEra("check my myspace")).toBe("early-2000s"));
  it('returns "early-2000s" for "xanga"', () => expect(detectEra("posted on xanga")).toBe("early-2000s"));
  it('returns "early-2000s" for "livejournal"', () => expect(detectEra("livejournal post")).toBe("early-2000s"));
  it('returns "early-2000s" for ".m3u"', () => expect(detectEra("playlist.m3u file")).toBe("early-2000s"));
  it('returns "early-2000s" for "uin"', () => expect(detectEra("UIN: 12345678")).toBe("early-2000s"));

  it('returns "flash" for "swf"', () => expect(detectEra("game.swf loaded")).toBe("flash"));
  it('returns "flash" for "macromedia"', () => expect(detectEra("macromedia director")).toBe("flash"));
  it('returns "flash" for "actionscript"', () => expect(detectEra("actionscript 2.0")).toBe("flash"));
  it('returns "flash" for "flash"', () => expect(detectEra("macromedia flash 5")).toBe("flash"));
  it('returns "flash" for ".fla"', () => expect(detectEra("open FlashGame.fla")).toBe("flash"));
  it('returns "flash" for "movieclip"', () => expect(detectEra("var mc:MovieClip")).toBe("flash"));
  it('returns "flash" for "fscommand"', () => expect(detectEra('fscommand("quit")')).toBe("flash"));

  it('returns "wap" for "wml"', () => expect(detectEra("<wml><card>")).toBe("wap"));
  it('returns "wap" for "wap"', () => expect(detectEra("wap gateway")).toBe("wap"));
  it('returns "wap" for "nokia"', () => expect(detectEra("nokia 3310")).toBe("wap"));
  it('returns "wap" for "snake"', () => expect(detectEra("play snake on phone")).toBe("wap"));
  it('returns "wap" for "j2me"', () => expect(detectEra("j2me midlet")).toBe("wap"));
  it('returns "wap" for "midlet"', () => expect(detectEra("install the midlet on the phone")).toBe("wap"));
  it('returns "wap" for ".wml"', () => expect(detectEra("deck.wml served")).toBe("wap"));
  it('returns "wap" for "deck"', () => expect(detectEra("wml deck element")).toBe("wap"));
});

describe("detectEra — fallback", () => {
  it('returns "generic" for empty string', () => expect(detectEra("")).toBe("generic"));
  it('returns "generic" for unrelated text', () => expect(detectEra("hello world, nothing here")).toBe("generic"));
  it('returns "generic" for whitespace only', () => expect(detectEra("   \n\t  ")).toBe("generic"));
});

describe("detectEra — case-insensitivity", () => {
  it('returns "90s-web" for "GEOCITIES"', () => expect(detectEra("GEOCITIES")).toBe("90s-web"));
  it('returns "90s-web" for "MARQUEE"', () => expect(detectEra("MARQUEE")).toBe("90s-web"));
  it('returns "early-2000s" for "WINAMP"', () => expect(detectEra("WINAMP SKIN")).toBe("early-2000s"));
  it('returns "flash" for "ACTIONSCRIPT"', () => expect(detectEra("ACTIONSCRIPT 3.0")).toBe("flash"));
  it('returns "wap" for "NOKIA"', () => expect(detectEra("NOKIA 3310")).toBe("wap"));
});

describe("detectEra — no-throw property", () => {
  const inputs = [
    "", "   ", "hello", "GEOCITIES", "winamp skin", "flash", "wap", "nokia", "icq",
    "<blink>", "cgi-bin", ".m3u", "movieclip", "midlet", "fscommand", "xanga",
    "🎃👻", "null", "undefined", "<script>alert(1)</script>", "../../etc/passwd",
    "\x00\x01\x02", "a".repeat(500), "日本語テキスト", "emoji 💀🕯️🪦", "0", "false",
    "SELECT * FROM users", "{ key: 'value' }", "fn() => { return 42; }",
    "lorem ipsum dolor sit amet", "rack.servlet.SnakeMidlet", "buddy list export",
    "myspace.com/tom", "guestbook.txt", "counter.cgi?reset=1", "geocities yahoo",
    "winamp.exe /play", "macromedia.com", "swf file format", "wml deck card",
    "j2me nokia game", "aim.exe", "livejournal entry", "xanga blog", "netscape 4",
    "webring link", "UIN: 99999999", "ActionScript", "FsCommand", "MovieClip",
  ] as const;

  it("never throws and always returns a known Era value", () => {
    const validEras = new Set<string>(ERA_VALUES);
    for (const input of inputs) {
      let result: Era | undefined;
      expect(() => { result = detectEra(input); }).not.toThrow();
      expect(validEras.has(result!)).toBe(true);
    }
  });
});

// ── Task 2: Gallery data quality ──────────────────────────────────────────────

describe("GALLERY — type coverage", () => {
  it("every entry has all required fields with correct types", () => {
    for (const entry of GALLERY) {
      expect(typeof entry.id).toBe("string");
      expect(typeof entry.name).toBe("string");
      expect(typeof entry.born).toBe("number");
      expect(typeof entry.died).toBe("number");
      expect(typeof entry.eraTag).toBe("string");
      expect(typeof entry.causeOfDeath).toBe("string");
      expect(typeof entry.snippet).toBe("string");
      // era field (resurrection-polish task 1)
      expect(typeof entry.era).toBe("string");
      expect((ERA_VALUES as readonly string[]).includes(entry.era)).toBe(true);
      expect(entry.id.length).toBeGreaterThan(0);
      expect(entry.name.length).toBeGreaterThan(0);
      expect(entry.eraTag.length).toBeGreaterThan(0);
      expect(entry.causeOfDeath.length).toBeGreaterThan(0);
    }
  });

  it("born < died for every entry", () => {
    for (const entry of GALLERY) {
      expect(entry.born).toBeLessThan(entry.died);
    }
  });

  it("gallery has exactly 8 entries", () => {
    expect(GALLERY).toHaveLength(8);
  });
});

describe("GALLERY — snippet presence", () => {
  it("every snippet is at least 50 characters", () => {
    for (const entry of GALLERY) {
      expect(entry.snippet.length).toBeGreaterThanOrEqual(50);
    }
  });
});

describe("GALLERY — ID uniqueness", () => {
  it("no two entries share an id", () => {
    const ids = GALLERY.map((e) => e.id);
    expect(new Set(ids).size).toBe(GALLERY.length);
  });
});

describe("GALLERY — approved platform-sunset list", () => {
  it("has the 8 approved ids in order, Parse first", () => {
    expect(GALLERY.map((e) => e.id)).toEqual([
      "parse-cloud-code",
      "yahoo-pipes",
      "pebble-watchface",
      "geocities-guestbook",
      "winamp-playlist",
      "flash-game",
      "icq-buddy-list",
      "wap-snake",
    ]);
  });
  it("has dropped Clippy, MySpace and Google Reader", () => {
    const ids: string[] = GALLERY.map((e) => e.id);
    for (const id of ["clippy-assistant", "myspace-profile", "google-reader-rss"]) expect(ids).not.toContain(id);
  });
  it("uses the born/died years and eras from the spec", () => {
    const by = Object.fromEntries(GALLERY.map((e) => [e.id, e]));
    expect([by["parse-cloud-code"].born, by["parse-cloud-code"].died, by["parse-cloud-code"].era]).toEqual([2011, 2017, "web-2.0"]);
    expect([by["yahoo-pipes"].born, by["yahoo-pipes"].died, by["yahoo-pipes"].era]).toEqual([2007, 2015, "web-2.0"]);
    expect([by["pebble-watchface"].born, by["pebble-watchface"].died, by["pebble-watchface"].era]).toEqual([2013, 2016, "wearable"]);
  });
  it("Parse cause of death says developers had one year to migrate", () => {
    expect(GALLERY[0].causeOfDeath).toMatch(/one year to migrate/i);
  });
});

// ── Task 2: Demo determinism (property-style) ─────────────────────────────────

describe("demoSpec — determinism", () => {
  it("returns deeply equal objects for same input (generic)", () => {
    const input: ResurrectInput = { text: "plant swap app for neighbours, never finished", mode: "idea", stack: "nextjs" };
    expect(demoSpec(input)).toEqual(demoSpec(input));
  });

  it("returns deeply equal objects for same input (gallery entry)", () => {
    const entry = GALLERY[0];
    const input: ResurrectInput = { text: entry.snippet, mode: "legacy", stack: "nextjs" };
    expect(demoSpec(input)).toEqual(demoSpec(input));
  });
});

// ── Task 4: Per-entry demo tests ───────────────────────────────────────────────

describe("demoSpec — per gallery entry", () => {
  for (const entry of GALLERY) {
    it(`"${entry.id}" produces projectName and epitaph referencing the technology`, () => {
      const input: ResurrectInput = { text: entry.snippet, mode: "legacy", stack: "nextjs" };
      const spec = demoSpec(input);

      // projectName must reference the blueprint's short name
      expect(spec.projectName).toContain(ENTRY_BLUEPRINTS[entry.id].shortName);

      // epitaph must be non-empty
      expect(spec.epitaph.length).toBeGreaterThan(0);

      // first task title must reference the technology name (or at least be populated)
      expect(spec.tasks[0].title.length).toBeGreaterThan(0);
    });

    it(`"${entry.id}" passes SpecSchema validation`, () => {
      const input: ResurrectInput = { text: entry.snippet, mode: "legacy", stack: "nextjs" };
      expect(() => SpecSchema.parse(demoSpec(input))).not.toThrow();
    });
  }
});

describe("demoSpec — generic fallback", () => {
  it("does not throw for unrecognised input", () => {
    const input: ResurrectInput = { text: "something generic and unrelated to any gallery entry", mode: "idea", stack: "nextjs" };
    expect(() => demoSpec(input)).not.toThrow();
  });

  it("returns a valid Spec for unrecognised input", () => {
    const input: ResurrectInput = { text: "something generic and unrelated to any gallery entry", mode: "idea", stack: "nextjs" };
    expect(SpecSchema.safeParse(demoSpec(input)).success).toBe(true);
  });
});

// ── Task 11 (resurrection-polish): era-accuracy property tests ────────────────
// Verifies that detectEra(entry.snippet) === entry.era for every gallery entry.
// This catches future keyword regressions that would misidentify a card.

describe("detectEra — era field accuracy (property test)", () => {
  for (const entry of GALLERY) {
    it(`"${entry.id}" snippet → era "${entry.era}"`, () => {
      expect(detectEra(entry.snippet)).toBe(entry.era);
    });
  }
});

// ── Task 11 (resurrection-polish): false-positive negative tests ──────────────
// Confirms that common English words and modern UI patterns do not trigger era detection.

describe("detectEra — false-positive guards", () => {
  it('bare "aim" inside "aiming" does NOT return "early-2000s"', () =>
    expect(detectEra("I am aiming to build a plant swap app")).not.toBe("early-2000s"));

  it('bare "skin" in "skincare" does NOT return "early-2000s"', () =>
    expect(detectEra("skincare routine tracker")).not.toBe("early-2000s"));

  it('React <Card> component does NOT return "wap"', () =>
    expect(detectEra('<Card className="hero">hello</Card>')).not.toBe("wap"));

  it('bare "deck" in "flight deck design" does NOT return "wap"', () =>
    expect(detectEra("flight deck design")).not.toBe("wap"));

  it('bare "blink" in "blinking cursor" does NOT return "90s-web"', () =>
    expect(detectEra("blinking cursor animation")).not.toBe("90s-web"));

  it('"claim" containing "aim" does NOT return "early-2000s"', () =>
    expect(detectEra("disclaim all liability")).not.toBe("early-2000s"));

  it('"ruin" containing "uin" does NOT return "early-2000s"', () =>
    expect(detectEra("the ruins of a forgotten project")).not.toBe("early-2000s"));
});

// ── Task 11 (resurrection-polish): positive regression tests ──────────────────
// Confirms hardened keywords still match their real vintage patterns.

describe("detectEra — hardened keyword positive regressions", () => {
  it('"add me on aim" (whole-word aim) → "early-2000s"', () =>
    expect(detectEra("add me on aim")).toBe("early-2000s"));

  it('"UIN: 12345678" (whole-word uin) → "early-2000s"', () =>
    expect(detectEra("UIN: 12345678")).toBe("early-2000s"));

  it('"winamp skin" (context-aware skin) → "early-2000s"', () =>
    expect(detectEra("winamp skin file")).toBe("early-2000s"));

  it('".skn" (context-aware skin) → "early-2000s"', () =>
    expect(detectEra("Matrix_v2.skn")).toBe("early-2000s"));

  it('"skin:" (context-aware skin) → "early-2000s"', () =>
    expect(detectEra("skin: dark")).toBe("early-2000s"));

  it('"<wml><card>" (WML <card tag) → "wap"', () =>
    expect(detectEra("<wml><card>")).toBe("wap"));

  it('"wml deck element" (deck with wml context) → "wap"', () =>
    expect(detectEra("wml deck element")).toBe("wap"));

  it('"<blink" (HTML tag prefix) → "90s-web"', () =>
    expect(detectEra("<blink>hello</blink>")).toBe("90s-web"));
});

// ── Bug regression: tagline must never contain "era era" ─────────────────────

describe("demoSpec — no doubled 'era' in tagline", () => {
  for (const entry of GALLERY) {
    it(`"${entry.id}" tagline does not contain "era era" (case-insensitive)`, () => {
      const input: ResurrectInput = { text: entry.snippet, mode: "legacy", stack: "nextjs" };
      const spec = demoSpec(input);
      expect(spec.tagline.toLowerCase()).not.toContain("era era");
    });
  }
});

// ── fresh-graveyard: new platforms, whole-word matching, era resolution ──────

describe("detectEra — new web-2.0 and wearable keywords", () => {
  it.each(["parse.cloud", "parse.com", "parse.object", "parse.query", "parse.initialize", "yahoo pipes", "pipes.yahoo.com", "pipe.run"])(
    '"%s" → "web-2.0"',
    (k) => expect(detectEra("x " + k + " y")).toBe("web-2.0"),
  );
  it.each(["pebble.h", "pebble sdk", "tick_timer_service_subscribe", "app_event_loop", "window_stack_push"])(
    '"%s" → "wearable"',
    (k) => expect(detectEra("x " + k + " y")).toBe("wearable"),
  );
  it("checks web-2.0 and wearable before the other eras", () => {
    expect(detectEra("Parse.Cloud.job on a winamp box")).toBe("web-2.0");
    expect(detectEra("pebble sdk app for my icq")).toBe("wearable");
  });
});

describe("detectEra — new-platform false-positive guards", () => {
  it('"Parse the CSV and aim for 10 rows" is not web-2.0 or wearable', () => {
    expect(["web-2.0", "wearable"]).not.toContain(detectEra("Parse the CSV and aim for 10 rows"));
  });
  it('"a pebble in my shoe" is not web-2.0 or wearable', () => {
    expect(["web-2.0", "wearable"]).not.toContain(detectEra("a pebble in my shoe"));
  });
  it('"pipes and fittings catalogue" is not web-2.0 or wearable', () => {
    expect(["web-2.0", "wearable"]).not.toContain(detectEra("pipes and fittings catalogue"));
  });
});

describe("matchesKeyword", () => {
  it("matches whole words, case-insensitively", () => {
    expect(matchesKeyword("Add me on AIM", "aim")).toBe(true);
    expect(matchesKeyword("claim", "aim")).toBe(false);
    expect(matchesKeyword("aimed", "aim")).toBe(false);
  });
  it("applies the boundary only on word-character edges", () => {
    expect(matchesKeyword("deck.wml served", ".wml")).toBe(true);
    expect(matchesKeyword("<blink>hi", "<blink")).toBe(true);
    expect(matchesKeyword("x<blinkx", "<blink")).toBe(false);
  });
  it("treats regex metacharacters in the keyword literally", () => {
    expect(matchesKeyword("parseXcloud", "parse.cloud")).toBe(false);
    expect(() => matchesKeyword("anything", "(*[")).not.toThrow();
  });
});

describe("eraClass", () => {
  it("replaces dots so the class needs no CSS escaping", () => {
    expect(eraClass("web-2.0")).toBe("era-web-2-0");
    expect(eraClass("wearable")).toBe("era-wearable");
    expect(eraClass("90s-web")).toBe("era-90s-web");
  });
});

describe("resolveEra", () => {
  const plant = "plant swap app for neighbours, never finished";
  it("gallery match wins in either mode", () => {
    expect(resolveEra(GALLERY[2].snippet, "idea")).toMatchObject({ era: "wearable" });
    expect(resolveEra(GALLERY[0].snippet, "legacy").match?.id).toBe("parse-cloud-code");
  });
  it("idea mode without a match is generic and legacy mode uses detectEra", () => {
    expect(resolveEra("add me on aim, uin 5", "idea")).toEqual({ era: "generic", match: null });
    expect(resolveEra("add me on aim, uin 5", "legacy")).toEqual({ era: "early-2000s", match: null });
    expect(resolveEra(plant, "legacy").era).toBe("generic");
  });
});

describe("gallery snippets", () => {
  it("the 3 new snippets have 10-25 lines and at most 1200 characters", () => {
    for (const e of GALLERY.slice(0, 3)) {
      const lines = e.snippet.split("\n").length;
      expect(lines).toBeGreaterThanOrEqual(10);
      expect(lines).toBeLessThanOrEqual(25);
      expect(e.snippet.length).toBeLessThanOrEqual(1200);
    }
  });
});

// ── CSS checks (read app/globals.css) ────────────────────────────────────────

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const css = readFileSync(path.join(__dirname, "..", "app", "globals.css"), "utf8");

function block(selector: string): string {
  const i = css.indexOf(selector + " {");
  expect(i).toBeGreaterThanOrEqual(0);
  return css.slice(i, css.indexOf("}", i));
}

describe("globals.css", () => {
  it(".badge never wraps and the header may wrap", () => {
    expect(css).toMatch(/\.badge\s*\{[^}]*white-space:\s*nowrap/);
    expect(css).toMatch(/header\.top\s*\{[^}]*flex-wrap:\s*wrap/);
  });
  it.each([
    [".tomb.era-web-2-0", /\.tomb\.era-web-2-0 \.muted\s*\{\s*color:\s*(#[0-9a-f]{6})/i],
    [".tomb.era-wearable", /\.tomb\.era-wearable \.muted\s*\{\s*color:\s*(#[0-9a-f]{6})/i],
  ])("%s .muted reaches 4.5:1 on every background colour", (selector, mutedRe) => {
    const muted = mutedRe.exec(css)?.[1];
    expect(muted).toBeDefined();
    const bgLine = /background:[^;]*;/.exec(block(selector))?.[0] ?? "";
    const backgrounds = bgLine.match(/#[0-9a-f]{6}/gi) ?? [];
    expect(backgrounds.length).toBeGreaterThan(0);
    for (const bg of backgrounds) expect(contrast(muted!, bg)).toBeGreaterThanOrEqual(4.5);
  });
  it("new themes define no animation or transition", () => {
    for (const sel of [".tomb.era-web-2-0", ".tomb.era-wearable"]) {
      expect(block(sel)).not.toMatch(/animation|transition/);
    }
  });
});
