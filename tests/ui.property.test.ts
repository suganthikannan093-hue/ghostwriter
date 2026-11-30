import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { defaultTab, canCopy, loadedHint, DEFAULT_FORCE_DEMO, badgeText, isDemoActive, type Tab } from "@/lib/ui";
import { REBORN } from "@/lib/reborn";
import { galleryEntryArb } from "./arbitraries";

const TABS: Tab[] = ["requirements", "design", "tasks", "contract", "code", "before-after"];

describe("result UI helpers", () => {
  // REQ-P1-a: For any gallery entry, the default tab is "contract" if and only if a reference core exists.
  it("defaultTab opens Contract only for entries with a reference core", () => {
    fc.assert(
      fc.property(galleryEntryArb, (e) => {
        expect(defaultTab(e)).toBe(REBORN[e.id] ? "contract" : "requirements");
      }),
    );
    expect(defaultTab(null)).toBe("requirements");
  });

  // REQ-P2-a: For any tab, Copy current is offered only on single-document tabs.
  it("canCopy is false on Contract and Before/After", () => {
    fc.assert(
      fc.property(fc.constantFrom(...TABS), (t) => {
        expect(canCopy(t)).toBe(t !== "contract" && t !== "before-after");
      }),
    );
  });

  // REQ-P1-b: For any name, the hint names the platform and the Resurrect button.
  it("loadedHint mentions the name and the button", () => {
    fc.assert(
      fc.property(fc.string(), (n) => {
        expect(loadedHint(n)).toBe(`Loaded ${n}. Press ⚡ Resurrect.`);
      }),
    );
  });
});

describe("offline demo default", () => {
  // REQ-D1: The offline demo is ticked by default for every visitor.
  it("DEFAULT_FORCE_DEMO is true", () => {
    expect(DEFAULT_FORCE_DEMO).toBe(true);
  });

  // REQ-D2: For any checkbox state and server state, the badge says LIVE only when the box is unticked and the server has a key.
  it("badge is honest", () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), (force, serverDemo) => {
        const t = badgeText(force, serverDemo);
        expect(t.startsWith("LIVE")).toBe(!force && !serverDemo);
        expect(t.includes("(live available)")).toBe(force && !serverDemo);
        expect(isDemoActive(force, serverDemo)).toBe(!t.startsWith("LIVE"));
      }),
    );
  });
});
