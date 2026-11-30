import fc from "fast-check";
import { ERA_VALUES, GALLERY, galleryMatch } from "@/lib/eras";
import type { Property, Spec } from "@/lib/schema";
import { demoSpec } from "@/lib/demo";
import { COMPONENT_IDS } from "@/lib/aws";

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
export const stackArb = fc.constantFrom("nextjs" as const, "node-cli" as const, "python-fastapi" as const, "aws-sam" as const);

/** Every stack that gets a property test file (`aws-sam` arrives with the aws-afterlife spec). */
export const contractStackArb = fc.constantFrom("nextjs" as const, "node-cli" as const, "python-fastapi" as const, "aws-sam" as const);

// ── proof-of-resurrection arbitraries ─────────────────────────────────────────


const kebabArb = fc.stringMatching(/^[a-z0-9]{1,6}(-[a-z0-9]{1,6}){0,2}$/);

/** Text built from the characters that are dangerous inside comments, strings and templates. */
export const hostileTextArb = fc
  .array(fc.constantFrom("\n", "\r", "*/", "`", "${", "x", " ", "'", '"', "\\"), { maxLength: 12 })
  .map((parts) => parts.join(""));

/** A property that satisfies every format rule. Requirement ids are always "1.1". */
export const wellFormedPropertyArb: fc.Arbitrary<Property> = fc.record({
  id: kebabArb,
  title: fc.string({ minLength: 1, maxLength: 60 }).filter((t) => t.trim().length > 0),
  statement: fc.string({ maxLength: 60 }).map((s) => `For any ${s}`),
  requirements: fc.constant(["1.1"]),
  arbitraries: fc.constant("fc.integer()"),
  check: fc.constant("(n) => n === n"),
});

/** A property that may be malformed: bad ids, bogus requirement ids, odd code. */
export const propertyArb: fc.Arbitrary<Property> = fc.record({
  id: fc.oneof(kebabArb, fc.string({ maxLength: 12 })),
  title: fc.string({ maxLength: 100 }),
  statement: fc.oneof(fc.string({ maxLength: 40 }).map((s) => `For any ${s}`), fc.string({ maxLength: 40 })),
  requirements: fc.array(fc.constantFrom("1.1", "1.2", "2.1", "3.2", "9.9", "x"), { maxLength: 3 }),
  arbitraries: fc.oneof(fc.constantFrom("fc.integer()", "fc.string(), fc.boolean()", "st.integers()"), fc.string({ maxLength: 40 })),
  check: fc.oneof(fc.constantFrom("(n) => n === n", "lambda n: n == n", "(a, b) => a === b"), fc.string({ maxLength: 40 })),
});

/** Path strings built from `..`, `.`, letters, empty segments and arbitrary text, joined with / or \. */
export const pathArb = fc
  .array(fc.oneof(fc.constantFrom("..", ".", "a", "b", ""), fc.string({ maxLength: 6 })), { minLength: 1, maxLength: 6 })
  .chain((segs) => fc.constantFrom("/", "\\").map((sep) => segs.join(sep)));

const baseSpec: Spec = demoSpec({ text: "plant swap app for neighbours, never finished", mode: "idea", stack: "nextjs" });

/** A spec with 0 to 8 arbitrary properties (some malformed, some with bogus requirement ids) and a random file set. */
export const specArb: fc.Arbitrary<Spec> = fc
  .tuple(
    fc.array(propertyArb, { maxLength: 8 }),
    fc.array(fc.record({ path: fc.oneof(pathArb, fc.constantFrom("package.json", "requirements.txt", "tests/properties.test.ts", "src/core.ts")), content: fc.string({ maxLength: 60 }) }), { maxLength: 4 }),
  )
  .map(([properties, files]) => ({ ...baseSpec, properties, files }));

/** One outcome per synthetic property. */
export const outcomeArb = fc.array(fc.constantFrom("pass" as const, "fail" as const, "throw" as const), { maxLength: 6 });


// ── aws-afterlife arbitraries ─────────────────────────────────────────────────

/** Any subset of the component ids in `lib/aws.ts`. */
export const componentIdsArb = fc.subarray([...COMPONENT_IDS]);

/** Project names, including quotes, backslashes, line breaks, `*`, `: `, `#`, emoji, control characters and lone surrogates. */
export const projectNameArb = fc.oneof(
  fc.string({ unit: "binary" }),
  fc.string({ unit: "grapheme" }),
  hostileTextArb,
  fc.constantFrom('say "hi"', "back\\slash", "line\nbreak", "* star: colon # hash", "👻 ghost", "\u2028\u2029", "\ud800 lone"),
);

/** Kebab-case slugs. */
export const slugArb = fc.stringMatching(/^[a-z0-9]{1,8}(-[a-z0-9]{1,8}){0,2}$/);

/** Any text. */
export const textArb = fc.string();
