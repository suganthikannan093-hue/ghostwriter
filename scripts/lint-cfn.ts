/**
 * npm run lint:cfn
 *
 * Builds the `aws-sam` files for every gallery entry, writes each `template.yaml` into its own subdirectory of a
 * fresh temp directory and runs cfn-lint on it. Local only: no `sam`, no AWS calls, no credentials, no network.
 * Exit code 0 only when cfn-lint passes for every entry.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { GALLERY } from "../lib/eras";
import { demoSpec } from "../lib/demo";
import { allFiles } from "../lib/markdown";

const INSTALL_HINT = "cfn-lint was not found. Install it with `pip install cfn-lint`, or point CFN_LINT at the executable.";

/** CFN_LINT, then `cfn-lint` on PATH, then $HOME/.local/bin/cfn-lint. */
function findCfnLint(): string | null {
  const fromEnv = process.env.CFN_LINT;
  if (fromEnv) return fromEnv;
  const probe = spawnSync("cfn-lint", ["--version"], { encoding: "utf8" });
  if (!probe.error && probe.status === 0) return "cfn-lint";
  const local = join(process.env.HOME ?? homedir(), ".local", "bin", "cfn-lint");
  return existsSync(local) ? local : null;
}

function main(): number {
  const cfnLint = findCfnLint();
  if (!cfnLint) {
    console.error(INSTALL_HINT);
    return 1;
  }
  const root = mkdtempSync(join(tmpdir(), "ghostwriter-cfn-"));
  let failures = 0;
  try {
    for (const entry of GALLERY) {
      const files = allFiles(demoSpec({ text: entry.snippet, mode: "legacy", stack: "aws-sam" }), "aws-sam");
      const dir = join(root, entry.id);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "template.yaml"), files["template.yaml"]);
      const run = spawnSync(cfnLint, ["template.yaml"], { cwd: dir, encoding: "utf8" });
      if (run.error) {
        failures++;
        console.error(`${entry.id}: could not run cfn-lint (${run.error.message}). ${INSTALL_HINT}`);
      } else if (run.status === 0) {
        console.log(`${entry.id}: ok`);
      } else {
        failures++;
        console.error(`${entry.id}: FAILED\n${(run.stdout + run.stderr).trim()}`);
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
  const version = spawnSync(cfnLint, ["--version"], { encoding: "utf8" }).stdout?.trim();
  console.log(`${GALLERY.length - failures} of ${GALLERY.length} templates passed${version ? ` (${version})` : ""}.`);
  return failures === 0 ? 0 : 1;
}

process.exitCode = main();
