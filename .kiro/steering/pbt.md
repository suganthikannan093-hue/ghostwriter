---
inclusion: fileMatch
fileMatchPattern: "tests/**/*.ts"
---

# Property-Based Testing Rules (fast-check)

Apply these rules whenever writing or reviewing test files in `tests/`.

## Core Principle

State the **property in plain English** before writing the assertion, and link it to its EARS requirement ID in a comment. Example:

```ts
// EARS-12: When a spec is serialised then deserialised, the round-trip output equals the original.
fc.assert(
  fc.property(specArbitrary, (spec) => {
    expect(deserialise(serialise(spec))).toEqual(spec);
  })
);
```

## Mandatory Conventions

1. **Use `fc.assert` + `fc.property`** — never call `fc.check` and inspect the result manually.
2. **`numRuns`**: leave at the fast-check default (100). Override only when a test comment explains why.
3. **Shrink-friendly arbitraries**: prefer built-in combinators (`fc.string`, `fc.integer`, `fc.record`, `fc.array`) over `fc.gen`. Avoid `fc.oneof` with dramatically different sizes on the same dimension — it hinders shrinking.
4. **No `Math.random()`** anywhere in test files. Use fast-check arbitraries or `fc.context().log()` for debugging.
5. **Seed for reproducibility**: when a flaky seed is found in CI, add `{ seed, path, endOnFailure: true }` as a second argument to `fc.assert` and open a tracking comment.

## Arbitrary Naming

- Name arbitraries after the domain concept: `specArb`, `galleryEntryArb`, `deadTechInputArb`.
- Extract reusable arbitraries to a shared `tests/arbitraries.ts` file.

## Property Patterns

| Property type | Example phrasing |
|---|---|
| Round-trip | "serialise then deserialise yields identity" |
| Idempotency | "applying X twice equals applying X once" |
| Commutativity | "order of Y does not change result" |
| Invariant | "output always satisfies constraint Z" |
| Model-based | "in-memory model and real implementation agree on every operation" |

## EARS Requirement Link Format

```ts
// REQ-<id>: <EARS sentence>
```

EARS template reminders:
- When `<condition>`, the `<system>` shall `<action>`.
- While `<state>`, the `<system>` shall `<action>`.
- The `<system>` shall `<action>` [universal].

## Anti-Patterns to Avoid

- Do **not** write `expect(true).toBe(true)` inside a property — the property body must assert something that can fail.
- Do **not** mix a fast-check property and a fixed example in the same `it()` block; keep them separate.
- Do **not** use `any` types in arbitrary definitions — inference keeps types honest.
