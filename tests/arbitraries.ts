import fc from "fast-check";
import { ERA_VALUES, GALLERY, galleryMatch } from "@/lib/eras";

/** Any of the 8 gallery entries. */
export const galleryEntryArb = fc.constantFrom(...GALLERY);

/** Any member of the Era union. */
export const eraArb = fc.constantFrom(...ERA_VALUES);

/** Either input mode. */
export const modeArb = fc.constantFrom("idea" as const, "legacy" as const);

/** True when `s` does not match any gallery entry (for use in `.filter`). */
export const noGalleryMatch = (s: string): boolean => galleryMatch(s) === null;

/** Arbitrary text of any shape, including Unicode, control characters and the empty string. */
export const anyTextArb = fc.oneof(fc.string(), fc.string({ unit: "binary" }));

/** Every starter stack value accepted by the input schema. */
export const stackArb = fc.constantFrom("nextjs" as const, "node-cli" as const, "python-fastapi" as const);
