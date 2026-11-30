export type FastCheck = Omit<typeof import("fast-check"), "default">;

/** One property of a reference core. `arbitraries` builds the generators with the injected fast-check. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- tuple arguments differ per property
export interface RebornProperty<T extends any[] = any[]> {
  id: string;
  arbitraries: (fc: FastCheck) => { [K in keyof T]: import("fast-check").Arbitrary<T[K]> };
  holds: (...args: T) => boolean;
}

export interface RebornCore {
  id: string;
  properties: readonly RebornProperty[];
}
