/**
 * AWS afterlife: maps dead components to AWS services and renders the SAM starter (templates and docs only).
 * Pure module: no React, no I/O, no Date, no randomness. Follows .kiro/steering/aws-target.md.
 */
import type { Spec } from "./schema";
import { galleryMatch, matchesKeyword } from "./eras";

export const AWS_SERVICES = ["Lambda", "DynamoDB", "EventBridge Scheduler", "Step Functions", "S3 + CloudFront"] as const;
export type AwsService = (typeof AWS_SERVICES)[number];

export interface AwsMapping {
  componentId: string;
  deadComponent: string;
  awsService: AwsService;
  resource: string;
  note: string;
  generated: boolean;
  docUrl: string;
}

export interface AwsPlan {
  mappings: AwsMapping[];
  needsSchedule: boolean;
  scheduleExpression: string;
}

export interface TemplateOptions { projectName: string; slug: string }

const DOCS = "https://docs.aws.amazon.com";
const SAM = `${DOCS}/serverless-application-model/latest/developerguide`;
const GENERATED_SERVICES: readonly AwsService[] = ["Lambda", "DynamoDB", "EventBridge Scheduler"];

interface Component extends Omit<AwsMapping, "generated"> { keywords: readonly string[] }

const FUNCTION = { awsService: "Lambda", resource: "AWS::Serverless::Function", docUrl: `${SAM}/sam-resource-function.html` } as const;
const TABLE = { awsService: "DynamoDB", resource: "AWS::Serverless::SimpleTable", docUrl: `${SAM}/sam-resource-simpletable.html` } as const;
const SCHEDULE = { awsService: "EventBridge Scheduler", resource: "ScheduleV2 event (AWS::Scheduler::Schedule)", docUrl: `${SAM}/sam-property-function-schedulev2.html` } as const;

/** The mapping table, in display order. Rows without keywords come only from curated gallery plans. */
const COMPONENTS: readonly Component[] = [
  { componentId: "parse-hook", deadComponent: "Parse Cloud Code beforeSave/afterSave hook", ...FUNCTION,
    note: "Each hook becomes a validation function that the HTTP API Lambda calls before it writes.", keywords: ["parse.cloud", "beforesave", "aftersave"] },
  { componentId: "parse-class", deadComponent: "Parse class", ...TABLE,
    note: "A Parse class becomes a pay-per-request DynamoDB table keyed by id.", keywords: ["parse.object", "parse.query"] },
  { componentId: "parse-job", deadComponent: "Parse background job", ...SCHEDULE,
    note: "The nightly job becomes an EventBridge Scheduler schedule that invokes a second Lambda.", keywords: ["parse.cloud.job"] },
  { componentId: "pipes-module", deadComponent: "Yahoo Pipes module", awsService: "Step Functions", resource: "AWS::Serverless::StateMachine",
    docUrl: `${SAM}/sam-resource-statemachine.html`,
    note: "Each module (fetch, filter, sort, truncate) maps to one state; not generated in this starter.", keywords: ["yahoo pipes", "pipe.run", "pipes.yahoo.com"] },
  { componentId: "static-assets", deadComponent: "Static pages and assets (GeoCities pages, Flash SWF files)", awsService: "S3 + CloudFront",
    resource: "AWS::S3::Bucket + AWS::CloudFront::Distribution",
    docUrl: `${DOCS}/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html`,
    note: "Static files go in a private S3 bucket behind CloudFront with Origin Access Control; not generated in this starter.", keywords: ["geocities", "webring", "swf"] },
  { componentId: "cgi-script", deadComponent: "CGI script", ...FUNCTION,
    note: "A CGI script becomes a Lambda function behind an HTTP API route.", keywords: ["cgi-bin", "counter.cgi"] },
  { componentId: "flat-file", deadComponent: "Flat file", ...TABLE,
    note: "Records kept in a flat file become items in a DynamoDB table.", keywords: ["flat file", "flatfile", "buddy list", "guestbook.txt", ".m3u"] },
  { componentId: "wml-deck", deadComponent: "WML deck", ...FUNCTION,
    note: "A WML deck becomes a Lambda function behind an HTTP API that returns the same data as JSON.", keywords: ["wml", ".wml"] },
  { componentId: "pebble-companion", deadComponent: "PebbleKit JS / companion app", ...FUNCTION,
    note: "The phone-side companion logic becomes a Lambda function behind an HTTP API.", keywords: ["pebblekit", "appmessage"] },
  { componentId: "batch-job", deadComponent: "Cron or batch job", ...SCHEDULE,
    note: "A crontab entry or batch job becomes an EventBridge Scheduler schedule that invokes a Lambda.", keywords: ["crontab", "cron job", "batch job"] },
  { componentId: "pebble-settings", deadComponent: "Synced watchface settings", ...TABLE,
    note: "Settings that the watch synced become items in a DynamoDB table.", keywords: [] },
  { componentId: "session-state", deadComponent: "Per-session game state", ...TABLE,
    note: "Per-session state becomes items in a DynamoDB table keyed by session id.", keywords: [] },
];

export const COMPONENT_IDS: readonly string[] = COMPONENTS.map((c) => c.componentId);

/** Keywords per component, exposed for tests. */
export const COMPONENT_KEYWORDS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(COMPONENTS.map((c) => [c.componentId, c.keywords]));

/** Curated plans for the 8 gallery ids (requirement 3.5). */
const CURATED: Readonly<Record<string, readonly string[]>> = {
  "parse-cloud-code": ["parse-hook", "parse-class", "parse-job"],
  "yahoo-pipes": ["pipes-module"],
  "pebble-watchface": ["pebble-companion", "pebble-settings"],
  "geocities-guestbook": ["cgi-script", "flat-file", "static-assets"],
  "winamp-playlist": ["flat-file"],
  "flash-game": ["static-assets", "session-state"],
  "icq-buddy-list": ["flat-file"],
  "wap-snake": ["wml-deck", "session-state"],
};

const toMapping = ({ keywords: _keywords, ...row }: Component): AwsMapping => {
  void _keywords;
  return { ...row, generated: GENERATED_SERVICES.includes(row.awsService) };
};

/** Components whose keywords appear in `text` as whole words, once each, in table order. Never throws. */
export function mapComponents(text: string): AwsMapping[] {
  return COMPONENTS.filter((c) => c.keywords.some((k) => matchesKeyword(text, k))).map(toMapping);
}

/** Build a plan from component ids. Unknown ids are ignored, duplicates collapse, and the given order is kept. */
export function planFromIds(ids: readonly string[]): AwsPlan {
  const byId = new Map(COMPONENTS.map((c) => [c.componentId, c]));
  const mappings = [...new Set(ids)].flatMap((id) => { const c = byId.get(id); return c ? [toMapping(c)] : []; });
  const needsSchedule = mappings.some((m) => m.awsService === "EventBridge Scheduler");
  const scheduleExpression = mappings.some((m) => m.componentId === "parse-job") ? "cron(0 3 * * ? *)" : "rate(1 day)";
  return { mappings, needsSchedule, scheduleExpression };
}

/** Gallery snippets get their curated plan; any other text is mapped by keyword. */
export function planFor(text: string): AwsPlan {
  const match = galleryMatch(text);
  const curated = match ? CURATED[match.id] : undefined;
  if (curated) return planFromIds(curated);
  return planFromIds(mapComponents(text).map((m) => m.componentId));
}

// ── template.yaml ─────────────────────────────────────────────────────────────

/** Make a project name safe for a one-line YAML double-quoted scalar: printable characters only, at most 80 code points. */
function cleanName(raw: string): string {
  let out = "";
  for (const ch of raw) {
    const c = ch.codePointAt(0) ?? 0;
    const ok =
      c === 0x20 ||
      (c >= 0x21 && c <= 0x7e) ||
      (c >= 0xa0 && c <= 0xd7ff && c !== 0x2028 && c !== 0x2029) ||
      (c >= 0xe000 && c <= 0xfffd && c !== 0xfeff) ||
      (c >= 0x10000 && c <= 0x10ffff);
    out += ok ? ch : " ";
  }
  const trimmed = Array.from(out.replace(/\s+/g, " ").trim()).slice(0, 80).join("");
  return trimmed || "Resurrected project";
}

const ESBUILD_METADATA = [
  "    Metadata:",
  "      BuildMethod: esbuild",
  "      BuildProperties:",
  "        Format: esm",
  "        Target: es2022",
  "        Sourcemap: true",
  "        OutExtension:",
  "          - .js=.mjs",
  "        EntryPoints:",
  "          - handler.ts",
  "        External:",
  '          - "@aws-sdk/*"',
];

const POLICY = ["      Policies:", "        - DynamoDBCrudPolicy:", "            TableName: !Ref ItemsTable"];

/** Render the SAM template. Only the project name is user text; it is escaped as a JSON string. */
export function renderTemplate(plan: AwsPlan, opts: TemplateOptions): string {
  const description = JSON.stringify(`${cleanName(opts.projectName)}: resurrected by GhostWriter`);
  const eventName = plan.scheduleExpression.startsWith("cron") ? "Nightly" : "Daily";
  const lines = [
    'AWSTemplateFormatVersion: "2010-09-09"',
    "Transform: AWS::Serverless-2016-10-31",
    `Description: ${description}`,
    "",
    "Globals:",
    "  Function:",
    "    Runtime: nodejs24.x",
    "    Architectures: [arm64]",
    "    MemorySize: 128",
    "    Timeout: 10",
    "    Tracing: Active",
    "    Environment:",
    "      Variables:",
    "        TABLE_NAME: !Ref ItemsTable",
    "        NODE_OPTIONS: --enable-source-maps",
    "",
    "Resources:",
    "  ItemsTable:",
    "    Type: AWS::Serverless::SimpleTable",
    "    Properties:",
    "      PrimaryKey:",
    "        Name: id",
    "        Type: String",
    "      SSESpecification:",
    "        SSEEnabled: true",
    "      PointInTimeRecoverySpecification:",
    "        PointInTimeRecoveryEnabled: true",
    "",
    "  ApiFunction:",
    "    Type: AWS::Serverless::Function",
    ...ESBUILD_METADATA,
    "    Properties:",
    "      CodeUri: src/",
    "      Handler: handler.api",
    ...POLICY,
    "      Events:",
    "        ListItems:",
    "          Type: HttpApi",
    "          Properties:",
    "            Path: /items",
    "            Method: GET",
    "        CreateItem:",
    "          Type: HttpApi",
    "          Properties:",
    "            Path: /items",
    "            Method: POST",
  ];
  if (plan.needsSchedule) {
    lines.push(
      "",
      "  JobFunction:",
      "    Type: AWS::Serverless::Function",
      ...ESBUILD_METADATA,
      "    Properties:",
      "      CodeUri: src/",
      "      Handler: handler.job",
      "      Timeout: 30",
      ...POLICY,
      "      Events:",
      `        ${eventName}:`,
      "          Type: ScheduleV2",
      "          Properties:",
      `            ScheduleExpression: ${JSON.stringify(plan.scheduleExpression)}`,
      "            FlexibleTimeWindow:",
      '              Mode: "OFF"',
    );
  }
  lines.push(
    "",
    "Outputs:",
    "  ApiUrl:",
    "    Description: HTTP API base URL",
    '    Value: !Sub "https://${ServerlessHttpApi}.execute-api.${AWS::Region}.${AWS::URLSuffix}/"',
    "  TableName:",
    "    Description: DynamoDB table name",
    "    Value: !Ref ItemsTable",
    "",
  );
  return lines.join("\n");
}

// ── AWS afterlife table ───────────────────────────────────────────────────────

/** Escape a markdown table cell: backslashes, pipes and line breaks. */
function cell(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/[\r\n\u2028\u2029]+/g, " ").trim();
}

const NOTE_MAX = 160;
const cut = (s: string) => (s.length > NOTE_MAX ? `${s.slice(0, NOTE_MAX - 1)}…` : s);

/** The `AWS afterlife` markdown table, or "" when there are no mappings. */
export function awsAfterlifeMd(mappings: readonly AwsMapping[]): string {
  if (mappings.length === 0) return "";
  const rows = mappings.map((m) =>
    [
      cell(m.deadComponent),
      `[${cell(m.awsService)}](${m.docUrl.replace(/[()\s|\\]/g, "")}): ${cell(cut(m.note))}`,
      `\`${cell(m.resource).replace(/`/g, "")}\``,
      m.generated ? "yes" : "documented, not generated",
    ].join(" | "),
  );
  return ["| Dead component | AWS service | Resource | Generated |", "| --- | --- | --- | --- |", ...rows.map((r) => `| ${r} |`)].join("\n");
}

// ── starter files ─────────────────────────────────────────────────────────────

const HANDLER_HEAD = `import { randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
`;

const HANDLER_API = `
const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export async function api(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const TableName = process.env.TABLE_NAME;
  if (!TableName) return json(500, { error: "Server misconfigured" });
  try {
    if (event.requestContext.http.method === "POST") {
      const raw = event.isBase64Encoded ? Buffer.from(event.body ?? "", "base64").toString("utf8") : (event.body ?? "");
      let item: unknown;
      try {
        item = JSON.parse(raw);
      } catch {
        return json(400, { error: "Body must be valid JSON" });
      }
      if (typeof item !== "object" || item === null || Array.isArray(item)) return json(400, { error: "Body must be a JSON object" });
      const problem = validate(item);
      if (problem) return json(400, { error: problem });
      const saved = { ...(item as Record<string, unknown>), id: randomUUID() };
      await doc.send(new PutCommand({ TableName, Item: saved }));
      return json(201, saved);
    }
    const page = await doc.send(new ScanCommand({ TableName, Limit: 50 }));
    return json(200, page.Items ?? []);
  } catch {
    return json(500, { error: "Internal error" });
  }
}
`;

const HANDLER_JOB = `
export async function job(): Promise<void> {
  const TableName = process.env.TABLE_NAME;
  if (!TableName) throw new Error("Server misconfigured");
  const items: Record<string, unknown>[] = [];
  let startKey: Record<string, unknown> | undefined;
  do {
    const page = await doc.send(new ScanCommand({ TableName, ExclusiveStartKey: startKey }));
    items.push(...(page.Items ?? []));
    startKey = page.LastEvaluatedKey;
  } while (startKey);
  const keep = new Set(runJob(items).map((item) => item.id));
  for (const item of items) {
    if (!keep.has(item.id)) await doc.send(new DeleteCommand({ TableName, Key: { id: item.id } }));
  }
}
`;

export function renderHandler(plan: AwsPlan): string {
  const imports = plan.needsSchedule ? 'import { runJob, validate } from "./validate";\n' : 'import { validate } from "./validate";\n';
  return `${HANDLER_HEAD}${imports}${HANDLER_API}${plan.needsSchedule ? HANDLER_JOB : ""}`;
}

const TSCONFIG = {
  compilerOptions: {
    target: "ES2022", module: "ESNext", moduleResolution: "Bundler", lib: ["ES2022"], types: ["node"],
    strict: true, noEmit: true, esModuleInterop: true, skipLibCheck: true, isolatedModules: true,
  },
  include: ["src/**/*.ts", "tests/**/*.ts"],
};

/** A package name made of lowercase letters, digits and hyphens only. */
const pkgName = (slug: string) => slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "resurrected-project";

function renderPackageJson(slug: string): string {
  return JSON.stringify({
    name: pkgName(slug), version: "0.1.0", private: true,
    scripts: { test: "vitest run", typecheck: "tsc --noEmit" },
    dependencies: { "@aws-sdk/client-dynamodb": "^3.1180.0", "@aws-sdk/lib-dynamodb": "^3.1180.0" },
    devDependencies: {
      "@types/aws-lambda": "^8.10.164", "@types/node": "^26.6.6", esbuild: "^0.28.2",
      "fast-check": "^4.11.0", typescript: "^6.0.3", vitest: "^5.1.0",
    },
  }, null, 2) + "\n";
}

function renderReadme(spec: Spec, plan: AwsPlan): string {
  const table = awsAfterlifeMd(plan.mappings);
  const notGenerated = plan.mappings.filter((m) => !m.generated).map((m) => m.deadComponent);
  return [
    `# ${spec.projectName.replace(/[\r\n]+/g, " ").trim() || "Resurrected project"}`,
    "",
    "Resurrected by GhostWriter as an AWS SAM starter: a Node.js 24 Lambda function behind an HTTP API, with a DynamoDB table.",
    "GhostWriter generated these files and did not deploy anything.",
    "",
    "## Run the tests (no AWS account needed)",
    "",
    "```bash",
    "npm install",
    "npm test",
    "```",
    "",
    ...(spec.properties.length === 0
      ? ["No correctness properties were extracted from the original, so `tests/properties.test.ts` is a placeholder with one skipped test.", ""]
      : []),
    "## Validate the template (no AWS account needed)",
    "",
    "```bash",
    "pip install cfn-lint",
    "cfn-lint template.yaml",
    "```",
    "",
    "This check runs locally. It needs no AWS account and calls no AWS API.",
    "",
    "## AWS afterlife",
    "",
    ...(table
      ? [
          table, "",
          notGenerated.length
            ? `The rows marked "documented, not generated" (${notGenerated.join("; ")}) are a migration plan only; \`template.yaml\` does not create them.`
            : "Every row above is generated in `template.yaml`.",
        ]
      : ["No dead components were recognised in the input, so `template.yaml` holds only the default API function and table."]),
    "",
    "## Next steps",
    "",
    "The starter keeps the baseline small. Before production, consider customer-managed KMS keys for the table, a dead-letter queue for failed invocations, CloudWatch alarms and an authoriser on the HTTP API.",
    "",
    "## Build and deploy (needs an AWS account)",
    "",
    "These are your own steps. They create billable resources in your account.",
    "",
    "```bash",
    "sam build",
    "sam deploy --guided",
    "```",
    "",
    "## Clean up",
    "",
    "```bash",
    "sam delete",
    "```",
    "",
  ].join("\n");
}

/** The generated AWS project files: template.yaml, src/handler.ts, package.json, tsconfig.json, README.md. */
export function awsStarterFiles(spec: Spec, plan: AwsPlan): Record<string, string> {
  return {
    "template.yaml": renderTemplate(plan, { projectName: spec.projectName, slug: spec.slug }),
    "src/handler.ts": renderHandler(plan),
    "package.json": renderPackageJson(spec.slug),
    "tsconfig.json": JSON.stringify(TSCONFIG, null, 2) + "\n",
    "README.md": renderReadme(spec, plan),
  };
}

/** Paths that `awsStarterFiles` owns; a model file at one of these is dropped. */
export const AWS_GENERATED_PATHS = ["template.yaml", "src/handler.ts", "package.json", "tsconfig.json", "README.md"] as const;
