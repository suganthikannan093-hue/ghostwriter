export interface FeedItem {
  title: string;
  pubDate: number;
}

/** "filter" module in permit mode: keep items whose title contains the text. */
export function filterItems<T extends FeedItem>(items: T[], text: string): T[] {
  const needle = text.toLowerCase();
  return items.filter((it) => it.title.toLowerCase().includes(needle));
}

/** "sort" module, pubDate descending. Array.prototype.sort is stable, so ties keep input order. */
export function sortByDateDesc<T extends FeedItem>(items: T[]): T[] {
  return [...items].sort((a, b) => b.pubDate - a.pubDate);
}

/** "truncate" module: at most count items. */
export function truncate<T>(items: T[], count: number): T[] {
  return items.slice(0, Math.max(0, Math.floor(count)));
}

/** The whole pipe: fetch (the caller supplies items) -> filter -> sort -> truncate. */
export function run<T extends FeedItem>(items: T[], text: string, count: number): T[] {
  return truncate(sortByDateDesc(filterItems(items, text)), count);
}
// --- proof properties (not shipped) ---
import type { RebornProperty } from "./types";

type Impl = Pick<typeof import("./yahoo-pipes"), "filterItems" | "sortByDateDesc" | "truncate">;

/** The properties, parameterised by implementation so tests can run them against a broken variant. */
export const propertiesFor = (c: Impl): RebornProperty[] => [
  { id: "filter-sort-stable-and-subset",
    arbitraries: (fc) => [fc.array(fc.record({ title: fc.constantFrom("cat a", "dog", "cat b", "hacker cat"), pubDate: fc.integer({ min: 0, max: 5 }) }))],
    holds: (items: { title: string; pubDate: number }[]) => {
      const t = items.map((it, i) => ({ ...it, i }));
      const out = c.sortByDateDesc(c.filterItems(t, "cat"));
      return out.length <= t.length && out.every((o) => t.includes(o)) && out.every((o, k) => k === 0 || out[k - 1].pubDate > o.pubDate || (out[k - 1].pubDate === o.pubDate && out[k - 1].i < o.i));
    } },
  { id: "truncate-bounds-length",
    arbitraries: (fc) => [fc.array(fc.integer()), fc.integer({ min: -5, max: 50 })],
    holds: (xs: number[], n: number) => c.truncate(xs, n).length === Math.min(xs.length, Math.max(0, n)) },
  { id: "filter-is-idempotent",
    arbitraries: (fc) => [fc.array(fc.record({ title: fc.string(), pubDate: fc.integer() })), fc.string()],
    holds: (items: { title: string; pubDate: number }[], text: string) => JSON.stringify(c.filterItems(c.filterItems(items, text), text)) === JSON.stringify(c.filterItems(items, text)) },
];

export const properties: RebornProperty[] = propertiesFor({ filterItems, sortByDateDesc, truncate });
