// Deliberately broken variant (test-only): sorts oldest first, so order is wrong.
export { filterItems, truncate } from "@/lib/reborn/yahoo-pipes";
export function sortByDateDesc<T extends { pubDate: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.pubDate - b.pubDate);
}
