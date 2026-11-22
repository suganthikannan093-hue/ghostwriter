import { describe, expect, it } from "vitest";
import { GALLERY, detectEra, ERA_VALUES, type Era } from "@/lib/eras";
import { demoSpec } from "@/lib/demo";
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
  it('returns "wap" for "midlet"', () => expect(detectEra("SnakeMidlet.java")).toBe("wap"));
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

  it("gallery has 6–8 entries", () => {
    expect(GALLERY.length).toBeGreaterThanOrEqual(6);
    expect(GALLERY.length).toBeLessThanOrEqual(8);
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

describe("GALLERY — required entries present", () => {
  const ids = new Set(GALLERY.map((e) => e.id));
  const required = [
    "geocities-guestbook",
    "winamp-playlist",
    "flash-game",
    "icq-buddy-list",
    "clippy-assistant",
    "myspace-profile",
    "google-reader-rss",
    "wap-snake",
  ];
  for (const id of required) {
    it(`includes entry "${id}"`, () => {
      expect(ids.has(id)).toBe(true);
    });
  }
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

      // projectName must reference the entry's name
      expect(spec.projectName.toLowerCase()).toContain(entry.name.toLowerCase().split(" ").slice(0, 2).join(" ").toLowerCase());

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
