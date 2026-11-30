import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { contractFiles, mergePackageJson, renderPropertiesMd, renderPyPropertyTest, renderTsPropertyTest } from "@/lib/contract";
import { allFiles, designMd } from "@/lib/markdown";
import { bundleMd } from "@/lib/bundle";
import { demoSpec } from "@/lib/demo";
import { sanitize } from "@/lib/safe";
import { SYSTEM_PROMPT } from "@/lib/prompt";
import { contractStackArb, hostileTextArb, specArb, wellFormedPropertyArb } from "./arbitraries";

const lines = (s: string) => s.split("\n");
const base = demoSpec({ text: "plant swap app for neighbours, never finished", mode: "idea", stack: "nextjs" });

describe("design.md contract", () => {
  // REQ-2.2, 2.4: For any list of well-formed properties, there is one "### Property " heading and one
  // "_Validates: Requirements " line per property; the empty list renders nothing.
  it("P3: properties render one heading each", () => {
    fc.assert(
      fc.property(fc.array(wellFormedPropertyArb, { maxLength: 6 }), (props) => {
        const md = renderPropertiesMd(props);
        if (props.length === 0) {
          expect(md).toBe("");
          return;
        }
        expect(lines(md).filter((l) => l.startsWith("### Property ")).length).toBe(props.length);
        expect(lines(md).filter((l) => l.startsWith("_Validates: Requirements ")).length).toBe(props.length);
      }),
    );
  });

  // REQ-2.1, 2.4, 2.5: For any spec, designMd has the Correctness Properties section exactly once, between
  // Error Handling and Testing Strategy, when a valid property exists and not at all otherwise; the bundle keeps one H1.
  it("P4: section placement", () => {
    fc.assert(
      fc.property(specArb, (raw) => {
        const spec = sanitize(raw);
        const md = designMd(spec);
        const count = lines(md).filter((l) => l === "## Correctness Properties").length;
        expect(count).toBe(spec.properties.length > 0 ? 1 : 0);
        if (count === 1) {
          expect(md.indexOf("## Error Handling")).toBeLessThan(md.indexOf("## Correctness Properties"));
          expect(md.indexOf("## Correctness Properties")).toBeLessThan(md.indexOf("## Testing Strategy"));
        } else {
          expect(md).toBe(designMd({ ...spec, properties: [] }));
        }
        expect(lines(bundleMd(spec)).filter((l) => /^# /.test(l)).length).toBe(1);
      }),
    );
  });
});

describe("generated property tests", () => {
  // REQ-3.1, 3.2, 3.5, 3.6, 3.11: For any title and statement text, including line breaks, "*/", backticks and "${",
  // the rendered file keeps its line count and one fc.assert / @given per property; the empty list gives a placeholder.
  it("P5: generated tests contain no injection", () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(hostileTextArb, hostileTextArb), { minLength: 1, maxLength: 5 }), (texts) => {
        const mk = (f: (a: string, b: string) => [string, string]) =>
          texts.map((t, i) => {
            const [title, statement] = f(...t);
            return { id: `p-${i}`, title, statement, requirements: ["1.1"], arbitraries: "fc.integer()", check: "(n) => n === n" };
          });
        const hostile = mk((a, b) => [a, b]);
        const plain = mk(() => ["x", "x"]);
        const ts = renderTsPropertyTest(hostile);
        expect(lines(ts).length).toBe(lines(renderTsPropertyTest(plain)).length);
        expect(ts.split("fc.assert(").length - 1).toBe(texts.length);
        const py = renderPyPropertyTest(hostile);
        expect(lines(py).filter((l) => l.startsWith("@given(")).length).toBe(texts.length);
        expect(lines(py).length).toBe(lines(renderPyPropertyTest(plain)).length);
      }),
    );
  });

  // REQ-3.11: With no property, both renderers give a placeholder with exactly one skipped test and no assertion.
  it("P5b: the empty list renders a placeholder", () => {
    const ts = renderTsPropertyTest([]);
    expect(ts).not.toContain("fc.assert(");
    expect(ts).toContain('from "fast-check"');
    expect(ts.match(/it\.skip\(/g)).toHaveLength(1);
    const py = renderPyPropertyTest([]);
    expect(py).not.toContain("@given(");
    expect(py).toContain("from hypothesis");
    expect(py.match(/pytest\.mark\.skip/g)).toHaveLength(1);
  });

  // REQ-3.3: For any JSON object, merging keeps every original key and value, lists fast-check in devDependencies, and is idempotent.
  it("P6: package.json merge keeps keys", () => {
    const baseArb = fc.dictionary(fc.string({ minLength: 1, maxLength: 8 }).filter((k) => k !== "__proto__" && k !== "devDependencies"), fc.jsonValue(), { maxKeys: 5 });
    fc.assert(
      fc.property(baseArb, fc.option(fc.dictionary(fc.string({ minLength: 1, maxLength: 8 }).filter((k) => k !== "__proto__" && k !== "fast-check"), fc.string(), { maxKeys: 3 }), { nil: undefined }), (obj, dev) => {
        const input = dev === undefined ? obj : { ...obj, devDependencies: dev };
        const merged = mergePackageJson(JSON.stringify(input), {});
        const out = JSON.parse(merged);
        for (const [k, v] of Object.entries(obj)) expect(out[k]).toEqual(JSON.parse(JSON.stringify(v)));
        for (const [k, v] of Object.entries(dev ?? {})) expect(out.devDependencies[k]).toBe(v);
        expect(typeof out.devDependencies["fast-check"]).toBe("string");
        expect(mergePackageJson(merged, {})).toBe(merged);
      }),
    );
  });

  // REQ-3.1, 3.2, 3.3, 3.10, 3.11: For any spec (0 to 8 properties) and every stack, allFiles contains the stack's
  // property test file; TypeScript imports fast-check, Python imports hypothesis; non-aws TS stacks list fast-check.
  it("P16: every stack gets a test file", () => {
    fc.assert(
      fc.property(specArb, contractStackArb, (raw, stack) => {
        const files = allFiles(sanitize(raw), stack);
        if (stack === "python-fastapi") {
          expect(files["tests/test_properties.py"]).toContain("hypothesis");
          expect(files["requirements.txt"]).toMatch(/hypothesis/);
          expect(files["requirements.txt"]).toMatch(/pytest/);
        } else {
          expect(files["tests/properties.test.ts"]).toContain('from "fast-check"');
          if (stack !== "aws-sam") expect(JSON.parse(files["package.json"]).devDependencies["fast-check"]).toBeTruthy();
        }
      }),
    );
  });

  // REQ-3.3: For aws-sam, contractFiles leaves package.json to the aws-afterlife generator.
  it("aws-sam does not get a merged package.json", () => {
    expect(Object.keys(contractFiles(base, "aws-sam"))).toEqual(["tests/properties.test.ts"]);
  });

  // REQ-3.4: each test carries a Validates comment and the property id in its name.
  it("tests carry requirement comments and ids", () => {
    const ts = allFiles(base, "node-cli")["tests/properties.test.ts"];
    for (const p of base.properties) {
      expect(ts).toContain(`it("${p.id}: `);
      expect(ts).toContain(`// Validates: Requirements ${p.requirements.join(", ")}`);
    }
  });

  // REQ-3.8: kiroFiles adds the pbt steering file with fileMatch on tests/**.
  it("adds .kiro/steering/pbt.md", () => {
    const pbt = allFiles(base)[".kiro/steering/pbt.md"];
    expect(pbt).toContain("inclusion: fileMatch");
    expect(pbt).toContain('fileMatchPattern: "tests/**"');
    expect(pbt).toContain("Math.random()");
  });
});

describe("prompt", () => {
  // REQ-1.8, 1.9: the prompt asks for properties, adding one line and at most 400 characters (previous length: 1047).
  it("P15: prompt budget", () => {
    expect(SYSTEM_PROMPT).toContain("properties");
    expect(SYSTEM_PROMPT.length - 1047).toBeLessThanOrEqual(400);
  });
});
