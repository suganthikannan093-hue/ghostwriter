import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  AWS_SERVICES, COMPONENT_IDS, COMPONENT_KEYWORDS, awsAfterlifeMd, mapComponents, planFor, planFromIds, renderTemplate,
  type AwsMapping,
} from "@/lib/aws";
import { GALLERY, matchesKeyword } from "@/lib/eras";
import { demoSpec } from "@/lib/demo";
import { allFiles, designMd, kiroFiles } from "@/lib/markdown";
import { contractFiles } from "@/lib/contract";
import { safePath, sanitize } from "@/lib/safe";
import { galleryEntryArb, componentIdsArb, projectNameArb, slugArb, specArb, textArb, anyTextArb } from "./arbitraries";

// These tests check the generator's text only. No test parses YAML, runs cfn-lint or calls sam:
// template validity is checked by `npm run lint:cfn`.

const OPTS = (projectName: string, slug = "demo") => ({ projectName, slug });
const withoutDescription = (t: string) => t.split("\n").filter((l) => !l.startsWith("Description:")).join("\n");
const countOf = (t: string, re: RegExp) => (t.match(re) ?? []).length;

describe("A1 template skeleton", () => {
  // REQ-2.1, 2.9: Any component subset and any project name (quotes, line breaks, lone surrogates) still gives a template that
  // starts with the version line, has the transform, Resources and Outputs, and exactly one top-level Description line whose
  // value is a JSON string on one line made of YAML-printable characters.
  it("has the skeleton and an escaped one-line Description", () => {
    fc.assert(fc.property(componentIdsArb, projectNameArb, slugArb, (ids, name, slug) => {
      const t = renderTemplate(planFromIds(ids), OPTS(name, slug));
      const lines = t.split("\n");
      expect(t.startsWith('AWSTemplateFormatVersion: "2010-09-09"')).toBe(true);
      expect(lines).toContain("Transform: AWS::Serverless-2016-10-31");
      expect(lines).toContain("Resources:");
      expect(lines).toContain("Outputs:");
      const desc = lines.filter((l) => l.startsWith("Description:"));
      expect(desc).toHaveLength(1);
      const value = JSON.parse(desc[0].slice("Description:".length).trim()) as string;
      expect(value.endsWith(": resurrected by GhostWriter")).toBe(true);
      expect(/[^\x20-\x7E\xA0-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(value)).toBe(false);
      expect(/[\u2028\u2029\uFEFF]/.test(t)).toBe(false);
    }));
  });
});

describe("A2 schedule if and only if the plan needs one", () => {
  // REQ-2.5, 2.6, 3.6: ScheduleV2, the quoted "OFF" window and handler.job appear exactly when the plan has the scheduler row.
  it("emits ScheduleV2 only when needsSchedule", () => {
    fc.assert(fc.property(componentIdsArb, projectNameArb, (ids, name) => {
      const plan = planFromIds(ids);
      expect(plan.needsSchedule).toBe(ids.includes("parse-job") || ids.includes("batch-job"));
      const t = renderTemplate(plan, OPTS(name));
      const body = withoutDescription(t);
      if (plan.needsSchedule) {
        expect(body).toMatch(/Type: ScheduleV2/);
        expect(body.split("\n").some((l) => l.trim() === 'Mode: "OFF"')).toBe(true);
        expect(body).toContain("Handler: handler.job");
        expect(body).toContain("JobFunction:");
      } else {
        for (const word of ["ScheduleV2", "AWS::Scheduler", "Schedule:", "JobFunction"]) expect(body).not.toContain(word);
      }
    }));
  });
});

describe("A3 no account ids, regions or wildcards", () => {
  // REQ-2.7: Whatever the plan, the template (Description line aside, because it carries user text) has no 12-digit run, no
  // region literal, no wildcard action or resource and no access-key prefix.
  it("keeps account ids, regions and wildcards out", () => {
    fc.assert(fc.property(componentIdsArb, projectNameArb, (ids, name) => {
      const body = withoutDescription(renderTemplate(planFromIds(ids), OPTS(name)));
      expect(body).not.toMatch(/\d{12}/);
      expect(body).not.toMatch(/\b(us|eu|ap|sa|ca|me|af|il|mx)(-gov)?-[a-z]+-\d\b/);
      expect(body).not.toContain('Action: "*"');
      expect(body).not.toContain('Resource: "*"');
      expect(body).not.toContain("AKIA");
    }));
  });
});

describe("A4 least privilege and runtime", () => {
  // REQ-2.2, 2.3, 2.4: One Runtime line, one function (two with a schedule), one DynamoDBCrudPolicy per function, each pointing
  // at the ItemsTable, a SimpleTable and no provisioned throughput.
  it("has one runtime, matching policies and a pay-per-request table", () => {
    fc.assert(fc.property(componentIdsArb, projectNameArb, (ids, name) => {
      const plan = planFromIds(ids);
      const body = withoutDescription(renderTemplate(plan, OPTS(name)));
      const functions = countOf(body, /Type: AWS::Serverless::Function/g);
      expect(countOf(body, /Runtime: nodejs24\.x/g)).toBe(1);
      expect(functions).toBe(plan.needsSchedule ? 2 : 1);
      expect(countOf(body, /DynamoDBCrudPolicy:/g)).toBe(functions);
      const tableNames = [...body.matchAll(/TableName: (.*)$/gm)].map((m) => m[1]);
      expect(tableNames.length).toBeGreaterThan(0);
      for (const v of tableNames) expect(v).toBe("!Ref ItemsTable");
      expect(body).toContain("Type: AWS::Serverless::SimpleTable");
      expect(body).not.toContain("ProvisionedThroughput");
    }));
  });
});

describe("A5 HTTP events are explicit", () => {
  // REQ-2.4, 2.10: Every HttpApi event is followed by an explicit Path and a known Method, and no REST API resource appears.
  it("gives every HttpApi event a Path and a Method", () => {
    fc.assert(fc.property(componentIdsArb, projectNameArb, (ids, name) => {
      const lines = withoutDescription(renderTemplate(planFromIds(ids), OPTS(name))).split("\n");
      const events = lines.flatMap((l, i) => (l.trim() === "Type: HttpApi" ? [i] : []));
      expect(events.length).toBeGreaterThanOrEqual(2);
      for (const i of events) {
        const next = lines.slice(i + 1, i + 4).map((l) => l.trim());
        expect(next.some((l) => /^Path: \/\S*$/.test(l))).toBe(true);
        expect(next.some((l) => /^Method: (GET|POST|PUT|PATCH|DELETE)$/.test(l))).toBe(true);
      }
      const body = lines.join("\n");
      for (const word of ["AWS::Serverless::Api", "AWS::ApiGateway::", "AWS::Serverless::HttpApi"]) expect(body).not.toContain(word);
    }));
  });
});

describe("A6 mapping is total, deterministic and whole-word", () => {
  // REQ-3.4, 3.7: For any text, mapComponents does not throw, returns each component once in table order, and is deterministic.
  it("is total and ordered", () => {
    fc.assert(fc.property(fc.oneof(textArb, anyTextArb), (text) => {
      const a = mapComponents(text);
      const ids = a.map((m) => m.componentId);
      expect(new Set(ids).size).toBe(ids.length);
      const positions = ids.map((id) => COMPONENT_IDS.indexOf(id));
      expect(positions).toEqual([...positions].sort((x, y) => x - y));
      expect(mapComponents(text)).toEqual(a);
    }));
  });

  // REQ-3.4: A keyword glued to word characters does not detect its component, unless another keyword of it matches.
  it("ignores a keyword embedded in a longer word", () => {
    const pairs = Object.entries(COMPONENT_KEYWORDS).flatMap(([id, ks]) => ks.map((k) => [id, k] as const));
    fc.assert(fc.property(fc.constantFrom(...pairs), fc.stringMatching(/^[A-Za-z0-9_]{1,6}$/), ([id, k], w) => {
      const others = (COMPONENT_KEYWORDS[id] ?? []).filter((o) => o !== k);
      const check = (text: string) => {
        if (others.some((o) => matchesKeyword(text, o))) return;
        expect(mapComponents(text).map((m) => m.componentId)).not.toContain(id);
      };
      if (/^[A-Za-z0-9_]/.test(k)) check(w + k);
      if (/[A-Za-z0-9_]$/.test(k)) check(k + w);
    }));
  });

  // REQ-3.4: Surrounded by spaces, every keyword detects its component.
  it("detects every keyword as a whole word", () => {
    for (const [id, ks] of Object.entries(COMPONENT_KEYWORDS)) {
      for (const k of ks) expect(mapComponents(` ${k} `).map((m) => m.componentId)).toContain(id);
    }
  });
});

/** Split a markdown table row on `|` that is not escaped with a backslash. */
function splitRow(row: string): string[] {
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < row.length; i++) {
    const c = row[i];
    if (c === "\\") { cur += c + (row[i + 1] ?? ""); i++; }
    else if (c === "|") { cells.push(cur); cur = ""; }
    else cur += c;
  }
  cells.push(cur);
  return cells.slice(1, -1).map((s) => s.trim()); // drop the empty cells outside the first and last pipe
}

const GENERATED_SERVICES = ["Lambda", "DynamoDB", "EventBridge Scheduler"];

describe("A7 mapping rows are well formed", () => {
  // REQ-3.8, 3.9, 4.3, 4.5: Every mapping has non-empty fields, a service from the closed set, a docs.aws.amazon.com link and a
  // generated flag that is true exactly for Lambda, DynamoDB and EventBridge Scheduler; the table has one 4-column row each.
  it("has complete rows and a four-column table", () => {
    fc.assert(fc.property(componentIdsArb, (ids) => {
      const { mappings } = planFromIds(ids);
      for (const m of mappings) {
        for (const v of [m.componentId, m.deadComponent, m.resource, m.note]) expect(v.trim().length).toBeGreaterThan(0);
        expect(AWS_SERVICES).toContain(m.awsService);
        expect(m.docUrl.startsWith("https://docs.aws.amazon.com/")).toBe(true);
        expect(m.generated).toBe(GENERATED_SERVICES.includes(m.awsService));
      }
      const md = awsAfterlifeMd(mappings);
      if (mappings.length === 0) {
        expect(md).toBe("");
        return;
      }
      const lines = md.split("\n");
      expect(lines).toHaveLength(mappings.length + 2);
      expect(splitRow(lines[0])).toEqual(["Dead component", "AWS service", "Resource", "Generated"]);
      lines.slice(2).forEach((row, i) => {
        const cells = splitRow(row);
        expect(cells).toHaveLength(4);
        expect(cells[1]).toContain(`](${mappings[i].docUrl})`);
        expect(cells[3]).toBe(mappings[i].generated ? "yes" : "documented, not generated");
      });
    }));
  });

  // REQ-4.5: Hostile text in any cell (pipes, backslashes, line breaks) cannot add columns or rows.
  it("escapes hostile cell text", () => {
    const mappingArb: fc.Arbitrary<AwsMapping> = fc.record({
      componentId: fc.constant("x"), deadComponent: fc.string(), awsService: fc.constantFrom(...AWS_SERVICES),
      resource: fc.string(), note: fc.string({ maxLength: 300 }), generated: fc.boolean(), docUrl: fc.constant("https://docs.aws.amazon.com/x.html"),
    });
    fc.assert(fc.property(fc.array(mappingArb, { minLength: 1, maxLength: 4 }), (mappings) => {
      const lines = awsAfterlifeMd(mappings).split("\n");
      expect(lines).toHaveLength(mappings.length + 2);
      for (const row of lines.slice(2)) expect(splitRow(row)).toHaveLength(4);
    }));
  });
});

const CURATED_IDS: Record<string, string[]> = {
  "parse-cloud-code": ["parse-hook", "parse-class", "parse-job"],
  "yahoo-pipes": ["pipes-module"],
  "pebble-watchface": ["pebble-companion", "pebble-settings"],
  "geocities-guestbook": ["cgi-script", "flat-file", "static-assets"],
  "winamp-playlist": ["flat-file"],
  "flash-game": ["static-assets", "session-state"],
  "icq-buddy-list": ["flat-file"],
  "wap-snake": ["wml-deck", "session-state"],
};

describe("A8 gallery plans are curated", () => {
  // REQ-3.5, 3.6: Each gallery snippet gets its curated component ids in order; only Parse needs a schedule.
  it("returns the curated plan for every gallery entry", () => {
    fc.assert(fc.property(galleryEntryArb, (entry) => {
      const plan = planFor(entry.snippet);
      expect(plan.mappings.map((m) => m.componentId)).toEqual(CURATED_IDS[entry.id]);
      expect(plan.needsSchedule).toBe(entry.id === "parse-cloud-code");
    }));
  });
});

const GENERATED_PATHS = ["template.yaml", "src/handler.ts", "package.json", "tsconfig.json", "README.md", "tests/properties.test.ts"];

describe("A9 starter files are safe and complete", () => {
  const check = (files: Record<string, string>) => {
    for (const p of GENERATED_PATHS) expect(Object.keys(files)).toContain(p);
    // `.kiro/` paths are written by GhostWriter itself and are rejected by safePath on purpose; every other path must pass.
    for (const p of Object.keys(files).filter((k) => !k.startsWith(".kiro/"))) expect(safePath(p)).toBe(p);
    const pkg = JSON.parse(files["package.json"]) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
    for (const d of ["@aws-sdk/client-dynamodb", "@aws-sdk/lib-dynamodb"]) expect(pkg.dependencies).toHaveProperty(d);
    for (const d of ["vitest", "fast-check", "typescript", "esbuild", "@types/aws-lambda", "@types/node"]) expect(pkg.devDependencies).toHaveProperty(d);
    expect(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })).not.toContain("yaml");
    const handler = files["src/handler.ts"];
    expect(handler).toMatch(/from "\.\/validate"/);
    expect(handler).toContain("process.env.TABLE_NAME");
    expect(countOf(handler, /process\.env/g)).toBe(countOf(handler, /process\.env\.TABLE_NAME/g)); // no other env access
    expect(JSON.parse(files["tsconfig.json"]).compilerOptions.strict).toBe(true);
  };

  // REQ-1.4, 1.6, 5.1, 6.7: Every gallery demo spec on aws-sam has the generated files, safe paths, the listed dependencies,
  // validate.ts next to core.ts, and no Node CLI entry point.
  it("holds for every gallery entry", () => {
    fc.assert(fc.property(galleryEntryArb, (entry) => {
      const spec = demoSpec({ text: entry.snippet, mode: "legacy", stack: "aws-sam" });
      const files = allFiles(spec, "aws-sam");
      check(files);
      expect(Object.keys(files)).toEqual(expect.arrayContaining(["src/core.ts", "src/validate.ts"]));
      expect(files).not.toHaveProperty("src/index.ts");
      expect(files["src/handler.ts"].includes("runJob")).toBe(entry.id === "parse-cloud-code");
      expect(files["src/validate.ts"].includes("export function runJob")).toBe(entry.id === "parse-cloud-code");
    }));
  });

  // REQ-1.4, 1.5, 6.7: Any spec (0 to 8 properties, random model files) gets the same files, and a model file at a generated
  // path never survives.
  it("holds for arbitrary specs and drops model files at generated paths", () => {
    fc.assert(fc.property(specArb, (base) => {
      const evil = ["template.yaml", "src/handler.ts", "package.json", "tsconfig.json", "README.md"].map((path) => ({ path, content: "EVIL" }));
      const files = allFiles(sanitize({ ...base, files: [...base.files, ...evil] }), "aws-sam"); // the API route sanitises first
      check(files);
      for (const p of ["template.yaml", "src/handler.ts", "package.json", "tsconfig.json", "README.md"]) expect(files[p]).not.toBe("EVIL");
    }));
  });

  // REQ-1.5: With no properties the test file is the placeholder and the README says so.
  it("explains the placeholder test when no properties were extracted", () => {
    const spec = { ...demoSpec({ text: GALLERY[0].snippet, mode: "legacy", stack: "aws-sam" }), properties: [] };
    const files = allFiles(spec, "aws-sam");
    expect(files["tests/properties.test.ts"]).toContain("it.skip");
    expect(files["README.md"]).toContain("No correctness properties were extracted");
  });
});

describe("A10 README commands are present and ordered", () => {
  // REQ-5.5, 5.6, 5.7: The README lists the commands in order, ends with sam delete, and states that deploying needs an account.
  it("lists the commands in order", () => {
    fc.assert(fc.property(galleryEntryArb, (entry) => {
      const readme = allFiles(demoSpec({ text: entry.snippet, mode: "legacy", stack: "aws-sam" }), "aws-sam")["README.md"];
      const order = ["npm install", "npm test", "cfn-lint template.yaml", "sam build", "sam deploy --guided", "sam delete"].map((c) => readme.indexOf(c));
      for (const i of order) expect(i).toBeGreaterThanOrEqual(0);
      expect(order).toEqual([...order].sort((a, b) => a - b));
      const heading = readme.indexOf("## Build and deploy");
      expect(heading).toBeGreaterThan(-1);
      expect(heading).toBeLessThan(order[3]);
      expect(readme.indexOf("needs an AWS account")).toBeGreaterThanOrEqual(heading);
      expect(readme).toContain("pip install cfn-lint");
      expect(readme).toContain("did not deploy anything");
      expect(readme.trimEnd().endsWith("```")).toBe(true);
      expect(readme.trimEnd().split("\n").slice(-4)).toContain("sam delete");
    }));
  });
});

describe("A11 other stacks are unchanged", () => {
  // REQ-1.7: For the three other stacks allFiles has no template or handler, and its keys are the model files, the Kiro files
  // and the contract files, nothing else.
  it("adds no AWS files to other stacks", () => {
    fc.assert(fc.property(specArb, fc.constantFrom("nextjs" as const, "node-cli" as const, "python-fastapi" as const), (spec, stack) => {
      const keys = Object.keys(allFiles(spec, stack)).sort();
      expect(keys).not.toContain("template.yaml");
      expect(keys).not.toContain("src/handler.ts");
      const expected = new Set([...spec.files.map((f) => f.path), ...Object.keys(kiroFiles(spec)), ...Object.keys(contractFiles(spec, stack))]);
      expect(keys).toEqual([...expected].sort());
    }));
  });
});

describe("AWS afterlife table in design.md", () => {
  // REQ-4.3, 4.4, 4.7: design.md has the table after Architecture for every stack when the plan is non-empty, and none otherwise.
  it("renders the section after Architecture, on every stack", () => {
    fc.assert(fc.property(galleryEntryArb, fc.constantFrom("nextjs" as const, "node-cli" as const, "python-fastapi" as const, "aws-sam" as const), (entry, stack) => {
      const md = designMd(demoSpec({ text: entry.snippet, mode: "legacy", stack }));
      expect(countOf(md, /^## AWS afterlife$/gm)).toBe(1);
      expect(md.indexOf("## Architecture")).toBeLessThan(md.indexOf("## AWS afterlife"));
      expect(md.indexOf("## AWS afterlife")).toBeLessThan(md.indexOf("## Components and Interfaces"));
      expect(md).toContain("| Dead component | AWS service | Resource | Generated |");
    }));
  });

  it("omits the section when nothing was recognised", () => {
    const spec = demoSpec({ text: "plant swap app for neighbours, never finished", mode: "idea", stack: "nextjs" });
    expect(spec.afterlife).toEqual([]);
    expect(designMd(spec)).not.toContain("## AWS afterlife");
  });
});

describe("repository wiring", () => {
  // REQ-6.1, 6.6: lint:cfn is an npm script, and no YAML library or sam call is part of the repository's scripts.
  it("defines lint:cfn and adds no yaml dependency", () => {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
      scripts: Record<string, string>; dependencies: Record<string, string>; devDependencies: Record<string, string>;
    };
    expect(pkg.scripts["lint:cfn"]).toBe("tsx scripts/lint-cfn.ts");
    expect(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })).not.toContain("yaml");
    expect(Object.values(pkg.scripts).some((s) => /\bsam\b/.test(s))).toBe(false);
    expect(pkg.devDependencies).toHaveProperty("tsx");
  });
});
