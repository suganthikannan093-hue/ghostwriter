---
inclusion: fileMatch
fileMatchPattern: "{app,lib,tests}/**/*.{ts,tsx}"
---

# Structure

- `app/` — routes and UI (`app/components/GhostWriter.tsx`, `app/api/resurrect/route.ts`).
- `lib/` — pure logic; no React imports. Rendering of Kiro docs lives only in `lib/markdown.ts`. Combining docs into one bundle lives in `lib/bundle.ts`.
- `lib/eras.ts` — era data and rules: the `GALLERY` constant (`readonly GalleryEntry[]`), the `Era` type, and `detectEra(text): Era`. **This module must stay pure (no React, no side effects) and fully unit-tested.** All gallery entry data and era keyword rules live here and nowhere else.
- `tests/` — Vitest, one file per lib area; import via `@/lib/...`. Era data tests live in `tests/eras.test.ts`.
- New output fields: update `SpecSchema` AND `specJsonSchema` AND `demoSpec` together.
