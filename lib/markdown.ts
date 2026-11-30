import type { Spec } from "./schema";
import { contractFiles, renderPropertiesMd, type ContractStack } from "./contract";
import { awsAfterlifeMd, awsStarterFiles, planFromIds } from "./aws";

/** Requirement ids ("1.1", "1.2", "2.1", ...) that match the numbering in `requirementsMd`. */
export function requirementIds(spec: Spec): ReadonlySet<string> {
  const ids = new Set<string>();
  spec.stories.forEach((st, i) => st.criteria.forEach((_, j) => ids.add(`${i + 1}.${j + 1}`)));
  return ids;
}

/** Render a spec into Kiro's three spec documents + steering + hook, keyed by path inside the zip. */
export function requirementsMd(s: Spec): string {
  const stories = s.stories.map((st, i) => [
    `### Requirement ${i + 1}: ${st.title}`, "", `**User Story:** ${st.story}`, "", "#### Acceptance Criteria", "",
    ...st.criteria.map((c, j) => `${j + 1}. ${c}`), "",
  ].join("\n"));
  return [`# Requirements Document`, "", `## Introduction`, "", s.intro, "", `> ⚰️ **Epitaph:** ${s.epitaph}`, "", `## Requirements`, "", ...stories].join("\n");
}

export function designMd(s: Spec): string {
  const d = s.design;
  const contract = renderPropertiesMd(s.properties);
  const afterlife = awsAfterlifeMd(s.afterlife ?? []);
  return [
    `# Design Document: ${s.projectName}`, "", "## Overview", "", d.overview, "", "## Revival plan", "", s.revivalPlan, "",
    "## Architecture", "", d.architecture, "",
    ...(afterlife ? ["## AWS afterlife", "", afterlife, ""] : []),
    "## Components and Interfaces", "",
    ...d.components.map((c) => `- **${c.name}** — ${c.responsibility}`), "",
    "## Data Models", "", d.dataModel, "", "## Error Handling", "", d.errorHandling, "",
    ...(contract ? [contract] : []),
    "## Testing Strategy", "", d.testing, "",
  ].join("\n");
}

export function tasksMd(s: Spec): string {
  const tasks = s.tasks.map((t, i) => [
    `- [ ] ${i + 1}. ${t.title}`, ...t.details.map((d) => `  - ${d}`),
    t.requirements.length ? `  - _Requirements: ${t.requirements.join(", ")}_` : "", "",
  ].filter((l, k, a) => l !== "" || k === a.length - 1).join("\n"));
  return ["# Implementation Plan", "", ...tasks].join("\n");
}

const PBT_STEERING = `---
inclusion: fileMatch
fileMatchPattern: "tests/**"
---

# Property-based tests

- Every property in \`design.md\` ("Correctness Properties") has a test in \`tests/properties.test.ts\` (\`tests/test_properties.py\` for Python).
- Link each property to the EARS requirement ids it validates, in a \`// Validates: Requirements x.y\` comment.
- Use \`fc.assert\` with \`fc.property\` and the default run count. Do not call \`Math.random()\`; use fast-check arbitraries.
- When behaviour changes, change the property first, then the code.
`;

const steer = (title: string, body: string) => `---\ninclusion: always\n---\n\n# ${title}\n\n${body}\n`;

export function kiroFiles(s: Spec): Record<string, string> {
  const base = `.kiro/specs/${s.slug}`;
  return {
    [`${base}/requirements.md`]: requirementsMd(s),
    [`${base}/design.md`]: designMd(s),
    [`${base}/tasks.md`]: tasksMd(s),
    ".kiro/steering/product.md": steer("Product", s.steering.product),
    ".kiro/steering/tech.md": steer("Tech", s.steering.tech),
    ".kiro/steering/structure.md": steer("Structure", s.steering.structure),
    ".kiro/steering/pbt.md": PBT_STEERING,
    ".kiro/hooks/spec-sync.json": JSON.stringify({
      version: "v1",
      hooks: [{
        name: "Keep tasks.md in sync",
        description: "After Kiro edits source files, tick off completed tasks in the resurrected spec.",
        trigger: "PostFileSave",
        matcher: "^(src|app|lib)/",
        action: { type: "agent", prompt: `A source file changed. Review .kiro/specs/${s.slug}/tasks.md and mark any task that is now fully implemented as done ([x]). Do not change requirements.` },
      }],
    }, null, 2) + "\n",
  };
}

/** Every file that goes into the downloadable zip. */
export function allFiles(s: Spec, stack: ContractStack = "nextjs"): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of s.files) out[f.path] = f.content;
  // Generated files win over model files. For aws-sam the plan comes from the derived `afterlife` rows.
  const aws = stack === "aws-sam" ? awsStarterFiles(s, planFromIds((s.afterlife ?? []).map((m) => m.componentId))) : {};
  return { ...out, ...kiroFiles(s), ...aws, ...contractFiles(s, stack) };
}
