/** The C watchface used static char buffer[] = "00:00": five characters plus the terminator. */
export const BUFFER_SIZE = 6;

function two(n: number): string {
  return (n < 10 ? "0" : "") + String(n);
}

/** Port of the strftime call: "%H:%M" in 24-hour style, "%I:%M" otherwise. */
export function formatTime(hours: number, minutes: number, use24h: boolean): string {
  if (!Number.isInteger(hours) || hours < 0 || hours > 23) throw new RangeError("hours must be 0-23");
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 59) throw new RangeError("minutes must be 0-59");
  const h = use24h ? hours : hours % 12 === 0 ? 12 : hours % 12;
  return two(h) + ":" + two(minutes);
}

/** Does the text fit the display buffer, terminator included? */
export function fitsBuffer(text: string): boolean {
  return text.length + 1 <= BUFFER_SIZE;
}

/** Parse "HH:MM" (24-hour) back into numbers, or null when the text is not a valid time. */
export function parseTime(text: string): { hours: number; minutes: number } | null {
  const m = /^(\d{2}):(\d{2})$/.exec(text);
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  return hours <= 23 && minutes <= 59 ? { hours, minutes } : null;
}
// --- proof properties (not shipped) ---
import type { RebornProperty } from "./types";

type Impl = Pick<typeof import("./pebble-watchface"), "formatTime" | "fitsBuffer" | "parseTime">;

/** The properties, parameterised by implementation so tests can run them against a broken variant. */
export const propertiesFor = (c: Impl): RebornProperty[] => [
  { id: "time-fits-buffer",
    arbitraries: (fc) => [fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 }), fc.boolean()],
    holds: (h, m, is24) => c.fitsBuffer(c.formatTime(h, m, is24)) },
  { id: "24h-round-trips",
    arbitraries: (fc) => [fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 })],
    holds: (h, m) => { const t = c.parseTime(c.formatTime(h, m, true)); return t !== null && t.hours === h && t.minutes === m; } },
  { id: "12h-hour-in-range",
    arbitraries: (fc) => [fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 })],
    holds: (h, m) => { const hh = Number(c.formatTime(h, m, false).slice(0, 2)); return hh >= 1 && hh <= 12; } },
];

export const properties: RebornProperty[] = propertiesFor({ formatTime, fitsBuffer, parseTime });
