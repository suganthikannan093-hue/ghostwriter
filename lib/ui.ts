import type { GalleryEntry } from "./eras";
import { REBORN } from "./reborn";

export type Tab = "requirements" | "design" | "tasks" | "contract" | "code" | "before-after";

/** Open the Contract tab when a reference core exists, so the proof is one click away. */
export function defaultTab(match: GalleryEntry | null): Tab {
  return match && REBORN[match.id] ? "contract" : "requirements";
}

/** "Copy current" only makes sense on tabs that show a single text document. */
export function canCopy(tab: Tab): boolean {
  return tab === "requirements" || tab === "design" || tab === "tasks" || tab === "code";
}

export function loadedHint(name: string): string {
  return `Loaded ${name}. Press ⚡ Resurrect.`;
}

/** Offline demo is the default for every visitor; live mode is opt-in. */
export const DEFAULT_FORCE_DEMO = true;

/** True when the request will be offline: box ticked, or the server has no key. */
export function isDemoActive(forceDemo: boolean, serverDemo: boolean | null): boolean {
  return forceDemo || serverDemo === true;
}

/** Header badge text; hints that live is available only when the server has a key and the box is ticked. */
export function badgeText(forceDemo: boolean, serverDemo: boolean): string {
  if (!isDemoActive(forceDemo, serverDemo)) return "LIVE · OpenAI gpt-4o-mini";
  return serverDemo === false ? "DEMO MODE · offline, no AI (live available)" : "DEMO MODE · offline, no AI";
}
