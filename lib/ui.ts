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
