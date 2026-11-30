// Deliberately broken variant (test-only): drops the leading zero of the hour.
export { fitsBuffer, parseTime } from "@/lib/reborn/pebble-watchface";
export function formatTime(hours: number, minutes: number, use24h: boolean): string {
  const h = use24h ? hours : hours % 12 === 0 ? 12 : hours % 12;
  return String(h) + ":" + (minutes < 10 ? "0" : "") + String(minutes);
}
