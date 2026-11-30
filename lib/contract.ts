import type { Property, Spec, Stack } from "./schema";

/** The stacks that get a property test file. `aws-sam` is added to the input enum by the aws-afterlife spec. */
export type ContractStack = Stack | "aws-sam";

export const MAX_PROPERTIES = 6;
export const FAST_CHECK_VERSION = "^4.11.0";

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FORBIDDEN = [/\bimport\b/, /\brequire\(/, /\bprocess\./, /\beval\(/];

/** Flatten text so it can sit in a one-line comment or string: no line breaks, `*` + `/`, backticks or `${`. */
export function oneLine(s: string): string {
  let out = s.replace(/[\r\n\u2028\u2029]+/g, " ");
  for (let prev = ""; prev !== out; ) {
    prev = out;
    out = out.replace(/\*\//g, "").replace(/`/g, "").replace(/\$\{/g, "");
  }
  return out.trim();
}

/** Does the property satisfy the format rules (requirement 1.3 to 1.5)? Requirement ids are checked by `sanitizeProperties`. */
export function isWellFormed(p: Property): boolean {
  if (!ID_RE.test(p.id)) return false;
  if (!p.title.trim() || p.title.length > 80) return false;
  if (!/^For (any|every)\b/.test(p.statement)) return false;
  if (p.requirements.length === 0) return false;
  for (const code of [p.arbitraries, p.check]) {
    if (!code.trim() || code.length > 400) return false;
    if (FORBIDDEN.some((re) => re.test(code))) return false;
  }
  return /=>|\bfunction\b|\blambda\b/.test(p.check);
}

/** Keep valid properties only: drop unknown requirement ids, drop malformed or duplicate ones, cap at 6. */
export function sanitizeProperties(props: Property[], valid: ReadonlySet<string>): Property[] {
  const seen = new Set<string>();
  const out: Property[] = [];
  for (const p of props) {
    const requirements = [...new Set(p.requirements.filter((r) => valid.has(r)))];
    const q = { ...p, requirements };
    if (!isWellFormed(q) || seen.has(q.id)) continue;
    seen.add(q.id);
    out.push(q);
    if (out.length >= MAX_PROPERTIES) break;
  }
  return out;
}

const reqLine = (p: Property) => oneLine(p.requirements.join(", "));

/** The `## Correctness Properties` body, or "" when there are none. */
export function renderPropertiesMd(props: Property[]): string {
  if (props.length === 0) return "";
  const blocks = props.map((p, i) =>
    [`### Property ${i + 1}: ${oneLine(p.title)}`, "", oneLine(p.statement), "", `_Validates: Requirements ${reqLine(p)}_`, ""].join("\n"),
  );
  return [
    "## Correctness Properties", "",
    "Each property is checked with a property-based test in `tests/properties.test.ts` (`tests/test_properties.py` for Python).", "",
    ...blocks,
  ].join("\n");
}

const TS_PLACEHOLDER = `import { describe, it } from "vitest";
import fc from "fast-check";

// No correctness property could be extracted from the old artefact, so nothing is asserted yet.
void fc;

describe("correctness properties", () => {
  it.skip("no properties extracted", () => {});
});
`;

/** Source of `tests/properties.test.ts`. Property code is inserted as text, never evaluated here. */
export function renderTsPropertyTest(props: Property[], coreImport = "../src/core"): string {
  if (props.length === 0) return TS_PLACEHOLDER;
  const cases = props.map((p) =>
    [
      `  // Validates: Requirements ${reqLine(p)}`,
      `  // ${oneLine(p.statement)}`,
      `  it(${JSON.stringify(`${oneLine(p.id)}: ${oneLine(p.title)}`)}, () => {`,
      `    fc.assert(fc.property(${p.arbitraries}, ${p.check}));`,
      "  });",
    ].join("\n"),
  );
  return [
    'import { describe, it } from "vitest";',
    'import fc from "fast-check";',
    `import * as core from ${JSON.stringify(coreImport)};`,
    "",
    "void core;",
    "",
    'describe("correctness properties", () => {',
    cases.join("\n\n"),
    "});",
    "",
  ].join("\n");
}

const PY_PLACEHOLDER = `import pytest
from hypothesis import strategies as st  # noqa: F401


@pytest.mark.skip(reason="no properties extracted")
def test_no_properties_extracted():
    pass
`;

/** Source of `tests/test_properties.py`. Arbitraries are hypothesis strategy expressions. */
export function renderPyPropertyTest(props: Property[], coreModule = "app"): string {
  if (props.length === 0) return PY_PLACEHOLDER;
  const cases = props.map((p) =>
    [
      `# Validates: Requirements ${reqLine(p)}`,
      `# ${oneLine(p.title)}: ${oneLine(p.statement)}`,
      `@given(st.tuples(${p.arbitraries}))`,
      `def test_${oneLine(p.id).replace(/[^A-Za-z0-9_]/g, "_")}(args):`,
      `    assert (${p.check})(*args)`,
    ].join("\n"),
  );
  return [
    "from hypothesis import given, strategies as st",
    `from ${coreModule} import core`,
    "",
    "",
    cases.join("\n\n\n"),
    "",
  ].join("\n");
}

/** Add `fast-check` to devDependencies, keeping every other key. Unparseable input falls back to `base`. */
export function mergePackageJson(existing: string | undefined, base: object): string {
  let parsed: unknown = undefined;
  if (existing !== undefined) {
    try { parsed = JSON.parse(existing); } catch { parsed = undefined; }
  }
  const root: Record<string, unknown> =
    parsed && typeof parsed === "object" && !Array.isArray(parsed) ? { ...(parsed as Record<string, unknown>) } : { ...base };
  const dev = root.devDependencies;
  const devObj = dev && typeof dev === "object" && !Array.isArray(dev) ? { ...(dev as Record<string, unknown>) } : {};
  devObj["fast-check"] = FAST_CHECK_VERSION;
  root.devDependencies = devObj;
  return JSON.stringify(root, null, 2) + "\n";
}

/** Add `hypothesis` and `pytest` lines to a requirements.txt, keeping what is there. */
export function mergeRequirements(existing: string | undefined): string {
  const lines = (existing ?? "").split(/\r?\n/).filter((l) => l.trim());
  const has = (name: string) => lines.some((l) => l.trim().toLowerCase().replace(/[<>=!~\[ ].*$/, "") === name);
  for (const name of ["pytest", "hypothesis"]) if (!has(name)) lines.push(name);
  return lines.join("\n") + "\n";
}

const fileOf = (spec: Spec, path: string) => spec.files.find((f) => f.path === path)?.content;

/** Generated files that carry the contract. Always includes the stack's test file (a placeholder when empty). */
export function contractFiles(spec: Spec, stack: ContractStack): Record<string, string> {
  if (stack === "python-fastapi") {
    return {
      "tests/test_properties.py": renderPyPropertyTest(spec.properties),
      "requirements.txt": mergeRequirements(fileOf(spec, "requirements.txt")),
    };
  }
  const out: Record<string, string> = { "tests/properties.test.ts": renderTsPropertyTest(spec.properties) };
  if (stack === "aws-sam") return out; // package.json is owned by the aws-afterlife generator
  const base = { name: spec.slug, version: "0.1.0", private: true, scripts: { test: "vitest run" }, devDependencies: { vitest: "^2.1.0" } };
  out["package.json"] = mergePackageJson(fileOf(spec, "package.json"), base);
  return out;
}
