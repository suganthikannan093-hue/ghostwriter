import type { Spec } from "./schema";
import type { GalleryId } from "./eras";
import { slugify } from "./safe";

/**
 * Python (FastAPI + hypothesis) flavour of the demo blueprints. Pure data, deterministic.
 * `lib/demo.ts` swaps these files and properties in when the stack is `python-fastapi`.
 * Property ids and requirement ids match the TypeScript blueprints.
 */
export interface PyVariant {
  files: Spec["files"];
  properties: Spec["properties"];
}

type Prop = Spec["properties"][number];
const prop = (id: string, title: string, statement: string, requirements: string[], arbitraries: string, check: string): Prop => ({
  id, title, statement, requirements, arbitraries, check,
});

/** The starter files every Python variant ships; `requirements.txt` gains hypothesis and pytest from `contractFiles`. */
export function pyStarter(shortName: string, cause: string, core: string, main: string): Spec["files"] {
  const projectName = `${shortName} Reborn`;
  const slug = slugify(projectName);
  return [
    { path: "requirements.txt", content: "fastapi>=0.115\nuvicorn>=0.30\n" },
    {
      path: "README.md",
      content: `# ${projectName}\n\nResurrected by GhostWriter (demo mode).\n\n> ${cause}\n\n\`\`\`bash\npip install -r requirements.txt\nuvicorn app.main:app --reload\npytest\n\`\`\`\n\nOpen this folder in Kiro: the spec lives in \`.kiro/specs/${slug}\`.\n`,
    },
    { path: "app/__init__.py", content: "" },
    { path: "app/core.py", content: core },
    { path: "app/main.py", content: main },
  ];
}

const MAIN = (route: string, call: string) => `from fastapi import FastAPI

from app import core

app = FastAPI()


${route}
${call}
`;

// ── Parse.com Cloud Code ──────────────────────────────────────────────────────

const PARSE_CORE = String.raw`def before_save(obj: dict) -> dict:
    """Port of Parse.Cloud.beforeSave("GameScore"): a score needs a non-empty playerName."""
    if not obj.get("playerName"):
        return {"ok": False, "error": "playerName is required"}
    return {"ok": True}


def after_save(total: int, score: int) -> int:
    """Port of Parse.Cloud.afterSave("GameScore"): add the saved score to the player total once."""
    return total + score


def purge(scores: list, cutoff: int) -> list:
    """Port of the nightly purgeOldScores job: drop scores created before the cutoff."""
    return [s for s in scores if s["createdAt"] >= cutoff]
`;
const PARSE_MAIN = MAIN('@app.post("/scores")', "def save_score(score: dict) -> dict:\n    return core.before_save(score)");

// ── Yahoo Pipes ───────────────────────────────────────────────────────────────

const PIPES_CORE = String.raw`def filter_items(items: list, text: str) -> list:
    """The "filter" module in permit mode: keep items whose title contains the text."""
    needle = text.lower()
    return [i for i in items if needle in i["title"].lower()]


def sort_by_date_desc(items: list) -> list:
    """The "sort" module, pubDate descending. sorted() is stable, so ties keep input order."""
    return sorted(items, key=lambda i: i["pubDate"], reverse=True)


def truncate(items: list, count: int) -> list:
    """The "truncate" module: at most count items."""
    return items[: max(0, int(count))]


def run(items: list, text: str, count: int) -> list:
    """The whole pipe: filter, then sort, then truncate."""
    return truncate(sort_by_date_desc(filter_items(items, text)), count)
`;
const PIPES_MAIN = MAIN('@app.post("/pipe")', 'def run_pipe(items: list[dict]) -> list[dict]:\n    return core.run(items, "cat", 10)');

// ── Pebble watchface ──────────────────────────────────────────────────────────

const PEBBLE_CORE = String.raw`import re

BUFFER_SIZE = 6  # the C watchface used char buffer[] = "00:00": five characters plus the terminator


def format_time(hours: int, minutes: int, use24h: bool) -> str:
    """Port of the strftime call: %H:%M in 24-hour style, %I:%M otherwise."""
    if not 0 <= hours <= 23:
        raise ValueError("hours must be 0-23")
    if not 0 <= minutes <= 59:
        raise ValueError("minutes must be 0-59")
    h = hours if use24h else (hours % 12 or 12)
    return f"{h:02d}:{minutes:02d}"


def fits_buffer(text: str) -> bool:
    return len(text) + 1 <= BUFFER_SIZE


def parse_time(text: str):
    """Parse HH:MM (24-hour) into (hours, minutes), or None when the text is not a valid time."""
    m = re.fullmatch(r"([0-9]{2}):([0-9]{2})", text)
    if not m:
        return None
    hours, minutes = int(m.group(1)), int(m.group(2))
    return (hours, minutes) if hours <= 23 and minutes <= 59 else None
`;
const PEBBLE_MAIN = MAIN('@app.get("/time")', "def time(hours: int, minutes: int, use24h: bool = True) -> dict:\n    return {\"text\": core.format_time(hours, minutes, use24h)}");

// ── GeoCities guestbook ───────────────────────────────────────────────────────

const GEO_CORE = String.raw`def sign(entries: list, name: str, message: str, at: int):
    """Sign the guestbook. An empty name or message (after trimming) is rejected."""
    n, m = name.strip(), message.strip()
    if not n:
        return {"error": "Name is required"}
    if not m:
        return {"error": "Message is required"}
    return [*entries, {"name": n, "message": m, "at": at}]


def newest_first(entries: list) -> list:
    """Newest entries first. Entries signed at the same time keep their signing order."""
    return sorted(entries, key=lambda e: e["at"], reverse=True)


def build(times: list) -> list:
    """Sign one entry per time, in order."""
    entries: list = []
    for i, t in enumerate(times):
        entries = sign(entries, f"visitor {i}", "hello", t)
    return entries
`;
const GEO_MAIN = MAIN('@app.post("/sign")', "def sign(name: str, message: str) -> dict:\n    return {\"result\": core.sign([], name, message, 0)}");

// ── Winamp playlist ───────────────────────────────────────────────────────────

const WINAMP_CORE = String.raw`def parse_m3u(text: str) -> list:
    """Parse an extended .m3u playlist. Titles and paths are single-line."""
    tracks, pending = [], None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line == "#EXTM3U":
            continue
        if line.startswith("#EXTINF:"):
            head, _, title = line[len("#EXTINF:"):].partition(",")
            try:
                seconds = int(head)
            except ValueError:
                seconds = -1
            pending = {"title": title.strip(), "seconds": seconds}
        elif not line.startswith("#"):
            tracks.append({
                "path": line,
                "title": pending["title"] if pending else line,
                "seconds": pending["seconds"] if pending else -1,
            })
            pending = None
    return tracks


def format_m3u(tracks: list) -> str:
    """Write tracks as an extended .m3u playlist."""
    lines = ["#EXTM3U"]
    for t in tracks:
        lines += [f"#EXTINF:{t['seconds']},{t['title']}", t["path"]]
    return "\n".join(lines) + "\n"


def shuffle(items: list, seed: int) -> list:
    """Deterministic Fisher-Yates shuffle: the same seed gives the same order, and it is always a permutation."""
    out, s = list(items), seed & 0xFFFFFFFF
    for i in range(len(out) - 1, 0, -1):
        s = (s * 1664525 + 1013904223) & 0xFFFFFFFF
        j = s % (i + 1)
        out[i], out[j] = out[j], out[i]
    return out
`;
const WINAMP_MAIN = MAIN('@app.post("/shuffle")', "def shuffle(playlist: str, seed: int = 1) -> list[dict]:\n    return core.shuffle(core.parse_m3u(playlist), seed)");

// ── Flash game ────────────────────────────────────────────────────────────────

const FLASH_CORE = String.raw`START_LIVES = 3


def start() -> dict:
    return {"score": 0, "lives": START_LIVES}


def hit(s: dict, points: int) -> dict:
    """An enemy was shot: add points. Negative points are ignored, so the score never decreases."""
    if s["lives"] == 0:
        return s
    return {**s, "score": s["score"] + max(0, points)}


def miss(s: dict) -> dict:
    """An enemy reached the bottom: lose one life, never below zero."""
    return {**s, "lives": max(0, s["lives"] - 1)}


def is_game_over(s: dict) -> bool:
    return s["lives"] == 0


def hit_scores(points: list) -> list:
    """The score after each hit, starting from a new game."""
    s, scores = start(), []
    for p in points:
        s = hit(s, p)
        scores.append(s["score"])
    return scores


def miss_n(n: int) -> dict:
    """The state after n misses from a new game."""
    s = start()
    for _ in range(n):
        s = miss(s)
    return s
`;
const FLASH_MAIN = MAIN('@app.get("/new")', "def new_game() -> dict:\n    return core.start()");

// ── ICQ buddy list ────────────────────────────────────────────────────────────

const ICQ_CORE = String.raw`def add_buddy(groups: list, group_name: str, buddy: dict) -> list:
    """Add a buddy to a group. A buddy already in another group is moved, so each UIN appears in exactly one group."""
    cleaned = [{**g, "buddies": [b for b in g["buddies"] if b["uin"] != buddy["uin"]]} for g in groups]
    if not any(g["name"] == group_name for g in cleaned):
        cleaned.append({"name": group_name, "buddies": []})
    return [{**g, "buddies": [*g["buddies"], buddy]} if g["name"] == group_name else g for g in cleaned]


def set_status(groups: list, uin: int, status: str) -> list:
    """Change a buddy's presence. The number of buddies does not change."""
    return [{**g, "buddies": [{**b, "status": status} if b["uin"] == uin else b for b in g["buddies"]]} for g in groups]


def count_buddies(groups: list) -> int:
    return sum(len(g["buddies"]) for g in groups)


def build(adds: list) -> list:
    """Add one buddy per (group, uin) pair, in order."""
    groups: list = []
    for name, uin in adds:
        groups = add_buddy(groups, name, {"uin": uin, "nick": "n", "status": "online"})
    return groups
`;
const ICQ_MAIN = MAIN('@app.post("/buddies")', "def add(group: str, uin: int, nick: str) -> list:\n    return core.add_buddy([], group, {\"uin\": uin, \"nick\": nick, \"status\": \"online\"})");

// ── WAP / Nokia Snake ─────────────────────────────────────────────────────────

const SNAKE_CORE = String.raw`DELTA = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}
OPPOSITE = {"up": "down", "down": "up", "left": "right", "right": "left"}


def next_food(width: int, height: int, snake: list):
    """First free cell in row-major order, or None when the snake fills the grid. Deterministic on purpose."""
    for y in range(height):
        for x in range(width):
            if (x, y) not in snake:
                return (x, y)
    return None


def initial(width: int, height: int) -> dict:
    """A three-cell snake in the middle row, heading right. Needs width >= 4 and height >= 1."""
    y, x = height // 2, min(3, width - 1)
    snake = [(x, y), (x - 1, y), (x - 2, y)]
    return {"width": width, "height": height, "snake": snake, "dir": "right",
            "food": next_food(width, height, snake), "score": 0, "alive": True}


def step(g: dict, requested: str) -> dict:
    """Advance one tick. Eating grows the snake by one; a wall or the snake's own body ends the game."""
    if not g["alive"]:
        return g
    d = g["dir"] if requested == OPPOSITE[g["dir"]] else requested
    head = (g["snake"][0][0] + DELTA[d][0], g["snake"][0][1] + DELTA[d][1])
    outside = not (0 <= head[0] < g["width"] and 0 <= head[1] < g["height"])
    eats = g["food"] == head
    body = g["snake"] if eats else g["snake"][:-1]
    if outside or head in body:
        return {**g, "dir": d, "alive": False}
    snake = [head, *body]
    food = next_food(g["width"], g["height"], snake) if eats else g["food"]
    return {**g, "dir": d, "snake": snake, "score": g["score"] + (1 if eats else 0), "food": food}


def simulate(g: dict, moves: list) -> list:
    """Every state from the start through each move, in order."""
    states = [g]
    for m in moves:
        states.append(step(states[-1], m))
    return states
`;
const SNAKE_MAIN = MAIN('@app.get("/game")', "def new_game() -> dict:\n    return core.initial(5, 3)");

// ── Contracts (hypothesis) ────────────────────────────────────────────────────

const WORD = 'st.text(alphabet="abcXYZ019", min_size=1, max_size=12)';
const MOVES = 'st.lists(st.sampled_from(["up", "down", "left", "right"]), max_size=60)';
const SNAKE_RUN = "core.simulate(core.initial(5, 3), ms)";

const PY_PROPS: Record<GalleryId, Spec["properties"]> = {
  "parse-cloud-code": [
    prop("before-save-requires-player-name", "beforeSave rejects a score without playerName",
      "For any score object, beforeSave accepts it if and only if playerName is a non-empty string.", ["1.1", "1.2"],
      "st.one_of(st.none(), st.text()), st.integers()",
      'lambda name, score: core.before_save({"playerName": name, "score": score})["ok"] == bool(name)'),
    prop("after-save-increments-once", "afterSave adds the score to the total exactly once",
      "For any player total and saved score, afterSave returns the total plus the score.", ["2.1"],
      "st.integers(-1000, 1000), st.integers(-1000, 1000)",
      "lambda total, score: core.after_save(total, score) == total + score"),
    prop("purge-keeps-recent-scores", "The purge job never deletes scores newer than its cutoff",
      "For any list of scores and any cutoff, purge keeps exactly the scores created at or after the cutoff.", ["3.1", "3.2"],
      "st.lists(st.integers(0, 1000)), st.integers(0, 1000)",
      'lambda created, cutoff: [s["createdAt"] for s in core.purge([{"createdAt": c} for c in created], cutoff)] == [c for c in created if c >= cutoff]'),
  ],
  "yahoo-pipes": [
    prop("filter-sort-stable-and-subset", "Filter then sort is order-stable and never adds items",
      "For any feed, filtering then sorting returns only items of the feed, newest first, with equal dates in their original order.", ["1.2", "2.2"],
      'st.lists(st.tuples(st.sampled_from(["cat a", "dog", "cat b", "hacker cat"]), st.integers(0, 5)))',
      'lambda rows: (lambda out: len(out) <= len(rows) and all(a["pubDate"] > b["pubDate"] or (a["pubDate"] == b["pubDate"] and a["i"] < b["i"]) for a, b in zip(out, out[1:])))(core.sort_by_date_desc(core.filter_items([{"title": t, "pubDate": d, "i": i} for i, (t, d) in enumerate(rows)], "cat")))'),
    prop("truncate-bounds-length", "Truncate returns at most count items",
      "For any list and any count, truncate returns min(length, max(0, count)) items.", ["3.1", "3.2"],
      "st.lists(st.integers()), st.integers(-5, 50)",
      "lambda xs, n: len(core.truncate(xs, n)) == min(len(xs), max(0, n))"),
    prop("filter-is-idempotent", "Filtering twice equals filtering once",
      "For any feed and any filter text, applying the filter twice gives the same items as applying it once.", ["1.1"],
      'st.lists(st.fixed_dictionaries({"title": st.text(), "pubDate": st.integers()})), st.text()',
      "lambda items, text: core.filter_items(core.filter_items(items, text), text) == core.filter_items(items, text)"),
  ],
  "pebble-watchface": [
    prop("time-fits-buffer", "Formatted time fits the six-byte buffer",
      "For every valid time and either clock style, the formatted text fits the display buffer with its terminator.", ["3.1"],
      "st.integers(0, 23), st.integers(0, 59), st.booleans()",
      "lambda h, m, is24: core.fits_buffer(core.format_time(h, m, is24))"),
    prop("24h-round-trips", "24-hour format parses back to the same time",
      "For every valid time, parsing the 24-hour text returns the original hours and minutes.", ["1.1", "1.2"],
      "st.integers(0, 23), st.integers(0, 59)",
      "lambda h, m: core.parse_time(core.format_time(h, m, True)) == (h, m)"),
    prop("12h-hour-in-range", "The 12-hour hour is between 01 and 12",
      "For every valid time, the 12-hour text shows an hour from 1 to 12.", ["2.1", "2.2"],
      "st.integers(0, 23), st.integers(0, 59)",
      "lambda h, m: 1 <= int(core.format_time(h, m, False)[:2]) <= 12"),
  ],
  "geocities-guestbook": [
    prop("guestbook-newest-first", "The guestbook lists entries newest first",
      "For any signing times, the listing contains every entry once and never has an older entry before a newer one.", ["3.1", "3.2"],
      "st.lists(st.integers(0, 1000))",
      'lambda times: (lambda out: len(out) == len(times) and all(a["at"] >= b["at"] for a, b in zip(out, out[1:])))(core.newest_first(core.build(times)))'),
    prop("guestbook-rejects-empty-fields", "An empty name or message is rejected",
      "For any text, signing with a blank name or a blank message returns an error.", ["2.1", "2.2"],
      'st.sampled_from(["", " ", "\\t"]), st.text()',
      "lambda blank, other: isinstance(core.sign([], blank, other, 0), dict) and isinstance(core.sign([], other, blank, 0), dict)"),
  ],
  "winamp-playlist": [
    prop("shuffle-is-permutation", "Shuffle returns a permutation of the playlist",
      "For any playlist and any seed, shuffle returns the same items in some order.", ["3.1", "3.2"],
      "st.lists(st.integers()), st.integers(0, 2**32 - 1)",
      "lambda xs, seed: sorted(core.shuffle(xs, seed)) == sorted(xs)"),
    prop("m3u-round-trips", "Formatting then parsing an .m3u gives back the tracks",
      "For any list of tracks, parsing the formatted playlist returns the same titles, lengths and paths.", ["2.2"],
      `st.lists(st.fixed_dictionaries({"path": ${WORD}, "title": ${WORD}, "seconds": st.integers(0, 9999)}))`,
      "lambda tracks: core.parse_m3u(core.format_m3u(tracks)) == tracks"),
  ],
  "flash-game": [
    prop("score-never-decreases", "The score never decreases",
      "For any sequence of point values, the score after each hit is at least the score before it.", ["2.2"],
      "st.lists(st.integers(-20, 20))",
      "lambda pts: (lambda sc: all(a <= b for a, b in zip(sc, sc[1:])))(core.hit_scores(pts))"),
    prop("lives-never-negative", "Lives never go below zero",
      "For any number of misses, lives equal the starting lives minus the misses, but never less than zero.", ["3.2", "3.3"],
      "st.integers(0, 20)",
      'lambda n: core.miss_n(n)["lives"] == max(0, core.START_LIVES - n)'),
  ],
  "icq-buddy-list": [
    prop("buddy-in-exactly-one-group", "A buddy appears in exactly one group",
      "For any sequence of adds, no UIN is listed twice across all groups.", ["1.2", "2.1"],
      'st.lists(st.tuples(st.sampled_from(["A", "B", "C"]), st.integers(1, 5)))',
      'lambda adds: (lambda uins: len(set(uins)) == len(uins))([b["uin"] for g in core.build(adds) for b in g["buddies"]])'),
    prop("status-change-keeps-count", "A status change keeps the buddy count",
      "For any buddy list and any UIN, changing a status leaves the number of buddies unchanged.", ["3.2"],
      'st.lists(st.tuples(st.sampled_from(["A", "B", "C"]), st.integers(1, 5))), st.integers(1, 5)',
      'lambda adds, uin: core.count_buddies(core.set_status(core.build(adds), uin, "away")) == core.count_buddies(core.build(adds))'),
  ],
  "wap-snake": [
    prop("grows-by-one-per-food", "The snake grows by exactly one cell per food",
      "For any sequence of moves, each live tick changes the snake length by exactly the score gained.", ["2.1"], MOVES,
      `lambda ms: (lambda s: all(i == 0 or not g["alive"] or len(g["snake"]) == len(s[i - 1]["snake"]) + g["score"] - s[i - 1]["score"] for i, g in enumerate(s)))(${SNAKE_RUN})`),
    prop("no-cell-twice", "The snake never occupies a cell twice",
      "For any sequence of moves, no state has two snake segments in the same cell.", ["3.2"], MOVES,
      `lambda ms: all(len(set(g["snake"])) == len(g["snake"]) for g in ${SNAKE_RUN})`),
    prop("head-stays-in-grid-or-dies", "The snake stays in the grid or the game ends",
      "For any sequence of moves, every live state keeps all segments inside the grid.", ["3.1"], MOVES,
      `lambda ms: all(not g["alive"] or all(0 <= x < g["width"] and 0 <= y < g["height"] for x, y in g["snake"]) for g in ${SNAKE_RUN})`),
  ],
};

const CORES: Record<GalleryId, { short: string; core: string; main: string }> = {
  "parse-cloud-code": { short: "Parse Cloud Code", core: PARSE_CORE, main: PARSE_MAIN },
  "yahoo-pipes": { short: "Yahoo Pipes", core: PIPES_CORE, main: PIPES_MAIN },
  "pebble-watchface": { short: "Pebble Watchface", core: PEBBLE_CORE, main: PEBBLE_MAIN },
  "geocities-guestbook": { short: "GeoCities Guestbook", core: GEO_CORE, main: GEO_MAIN },
  "winamp-playlist": { short: "Winamp Playlist", core: WINAMP_CORE, main: WINAMP_MAIN },
  "flash-game": { short: "Flash Game", core: FLASH_CORE, main: FLASH_MAIN },
  "icq-buddy-list": { short: "ICQ Buddy List", core: ICQ_CORE, main: ICQ_MAIN },
  "wap-snake": { short: "WAP Snake", core: SNAKE_CORE, main: SNAKE_MAIN },
};

/** Python variant for a gallery id. `cause` is the entry's cause of death, used in the README. */
export function pyVariant(id: GalleryId, cause: string): PyVariant {
  const c = CORES[id];
  return { files: pyStarter(c.short, cause, c.core, c.main), properties: PY_PROPS[id] };
}

// ── Generic fallback (non-gallery input) ──────────────────────────────────────

const GENERIC_PY_CORE = `def add_item(items: list, title: str):
    """Add an item. An empty title is rejected."""
    t = title.strip()
    if not t:
        return {"error": "Title is required"}
    return [*items, {"id": str(len(items) + 1), "title": t, "done": False}]


def toggle(items: list, item_id: str) -> list:
    return [{**i, "done": not i["done"]} if i["id"] == item_id else i for i in items]


def sorted_items(items: list) -> list:
    """Open items first, then completed ones."""
    return [i for i in items if not i["done"]] + [i for i in items if i["done"]]
`;

const GENERIC_PY_MAIN = `from fastapi import FastAPI

from app import core

app = FastAPI()


@app.post("/items")
def add(items: list[dict], title: str):
    return core.add_item(items, title)
`;

const ITEMS = 'st.lists(st.fixed_dictionaries({"id": st.text(), "title": st.text(), "done": st.booleans()}))';

export function genericPyFiles(projectName: string): Spec["files"] {
  return pyStarter(projectName.replace(/ Reborn$/, ""), "Resurrected from rough notes.", GENERIC_PY_CORE, GENERIC_PY_MAIN);
}

export const GENERIC_PY_PROPERTIES: Spec["properties"] = [
  prop("sort-never-loses-items", "Sorting never loses or adds items",
    "For any list of items, sorting returns the same number of items.", ["2.2"], ITEMS,
    "lambda items: len(core.sorted_items(items)) == len(items)"),
  prop("toggle-twice-is-identity", "Toggling an item twice restores it",
    "For any list of items and any id, toggling the same id twice gives back the original list.", ["2.1"],
    `${ITEMS}, st.text()`,
    "lambda items, ident: core.toggle(core.toggle(items, ident), ident) == items"),
];
