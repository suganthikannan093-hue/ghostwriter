---
inclusion: fileMatch
fileMatchPattern: "{app,lib,tests}/**/*.{ts,tsx}"
---

# Structure

- `app/` — routes and UI (`app/components/GhostWriter.tsx`, `app/api/resurrect/route.ts`).
- `lib/` — pure logic; no React imports. Rendering of Kiro docs lives only in `lib/markdown.ts`. Combining docs into one bundle lives in `lib/bundle.ts`.
- `lib/eras.ts` — era data and rules: the `GALLERY` constant (8 entries, `as const satisfies readonly GalleryEntry[]`), the `Era` type, data-driven `ERA_RULES`, `matchesKeyword(text, keyword)` (the only keyword test: whole-word), `detectEra(text): Era`, `resolveEra(snapshot, mode)` (gallery match first; idea mode without a match is `generic`) and `eraClass(era)`. **This module must stay pure (no React, no side effects) and fully unit-tested.** All gallery entry data and era keyword rules live here and nowhere else.
- `lib/demo-entries.ts` — pure data: one tailored `EntryBlueprint` per gallery id (stories, design, tasks, steering, starter files). `lib/demo.ts` dispatches to it through `galleryMatch` and falls back to the generic spec for non-gallery input.
- `tests/` — Vitest, one file per lib area; import via `@/lib/...`. Era data tests live in `tests/eras.test.ts`.
- New output fields: update `SpecSchema` AND `specJsonSchema` AND `demoSpec` together.
