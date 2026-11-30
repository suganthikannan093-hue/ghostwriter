// Deliberately broken variant (test-only): beforeSave accepts anything.
export { afterSave, purge } from "@/lib/reborn/parse-cloud-code";
export function beforeSave(): { ok: true } {
  return { ok: true };
}
