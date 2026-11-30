import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { GALLERY } from "@/lib/eras";
import { demoSpec } from "@/lib/demo";
import { allFiles } from "@/lib/markdown";

// REQ-3.1, 3.3, 3.9: The generated starter really runs. The files of a demo zip are written to a temp directory,
// the repo's node_modules is linked in (offline), and `vitest run` executes the zip's own tests, including the
// generated tests/properties.test.ts.
const vitestBin = join(process.cwd(), "node_modules", "vitest", "vitest.mjs");

describe("generated starters run offline", () => {
  for (const id of GALLERY.map((e) => e.id)) {
    it(`${id} on node-cli: npm test passes in the unpacked zip`, (ctx) => {
      const entry = GALLERY.find((e) => e.id === id)!;
      const files = allFiles(demoSpec({ text: entry.snippet, mode: "legacy", stack: "node-cli" }), "node-cli");
      const dir = mkdtempSync(join(tmpdir(), "ghostwriter-starter-"));
      try {
        try {
          symlinkSync(join(process.cwd(), "node_modules"), join(dir, "node_modules"), "dir");
        } catch (e) {
          ctx.skip(`could not link node_modules: ${e instanceof Error ? e.message : String(e)}`);
        }
        for (const [path, content] of Object.entries(files)) {
          const target = join(dir, path);
          mkdirSync(dirname(target), { recursive: true });
          writeFileSync(target, content);
        }
        expect(Object.keys(files)).toContain("tests/properties.test.ts");
        const out = execFileSync(process.execPath, [vitestBin, "run", "--reporter=dot"], { cwd: dir, encoding: "utf8", timeout: 90_000, env: { ...process.env, CI: "1" } });
        expect(out).toMatch(/Test Files\s+2 passed/);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }, 120_000);
  }
});
