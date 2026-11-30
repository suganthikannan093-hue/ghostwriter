# Design Document: AWS Afterlife

## Overview

Under the product tagline "The afterlife of sunset platforms.", a new stack option `aws-sam` plus a pure module `lib/aws.ts` that maps dead components to AWS services, renders a SAM `template.yaml`, and renders the "AWS afterlife" table. Scope is **templates and docs only**: no AWS account, no deployment, no runtime AWS calls from GhostWriter. The template is validated with **`cfn-lint` only**, through `npm run lint:cfn` (cfn-lint 1.61.0 at `~/.local/bin/cfn-lint`). There is no Vitest YAML parser; Vitest and `fast-check` check only the generator's text output.

Decisions:

| Decision | Choice | Why |
|---|---|---|
| Who writes `template.yaml` | `lib/aws.ts` (deterministic), never the model | A template must be valid every time; models drift on property names. In LLM mode the model writes only `src/core.ts`. |
| Schedule event type | `ScheduleV2` (EventBridge Scheduler), `FlexibleTimeWindow.Mode: "OFF"` | Per `aws-target.md`; the SAM docs recommend it over the legacy `Schedule` event. `"OFF"` must be quoted or YAML turns it into boolean `false`. |
| Table type | `AWS::Serverless::SimpleTable`, no `ProvisionedThroughput` | Defaults to `PAY_PER_REQUEST`. Single `id` key keeps the starter small. |
| Functions | `ApiFunction` for HTTP, `JobFunction` only when a schedule exists | One function per trigger shape; scheduled input is not an HTTP event. |
| TypeScript build | `Metadata.BuildMethod: esbuild`, `CodeUri: src/`, `EntryPoints: [handler.ts]` | Mirrors the SAM docs example (directory plus entry file), so the handler path `handler.api` resolves without guessing. |
| Derived `afterlife` field | In `SpecSchema` with `.default([])`, excluded from `specJsonSchema` | The mapping is computed, so asking the model for it wastes tokens and invites errors. A named `DERIVED_FIELDS` list keeps the schema-parity test honest. |
| Validation | `cfn-lint` only, via `scripts/lint-cfn.ts` run by `tsx` (`npm run lint:cfn`) | Owner scope. A real linter knows CloudFormation and the SAM transform; a hand-rolled YAML parse in Vitest would only check our own assumptions. No `yaml` dependency, no `sam` in any script. |
| Where `validate` lives | `src/validate.ts`, separate from `src/core.ts` | The demo `src/core.ts` must stay byte-identical to the Proof panel's reference core (`proof-of-resurrection` req 6.5), so the Lambda-facing `validate`/`runJob` go in their own file. |
| Property test file | Reused from `proof-of-resurrection` `contractFiles` | One renderer for every stack; this spec adds no second copy and no second `fast-check` entry. |
| Rows not generated | Step Functions and S3 + CloudFront are documented, not generated | Keeps the template small and verifiable. The table says so in a `Generated` column. |
| Security baseline | SSE and point-in-time recovery on the table, X-Ray `Tracing: Active`, SAM policy templates only | From the `aws-sam` power's CloudFormation guide. Customer-managed KMS keys, DLQs and alarms are out of scope for a starter and are listed in the README as next steps. |

## Architecture

```mermaid
flowchart LR
  subgraph lib [lib/ pure]
    ER["eras.ts\nmatchesKeyword, galleryMatch"]
    AWS["aws.ts\nCOMPONENTS table\nmapComponents, planFor\nrenderTemplate, awsAfterlifeMd\nawsStarterFiles"]
    SC["schema.ts\nstack: + aws-sam\nSpec.afterlife (derived)"]
    MD["markdown.ts\ndesignMd: ## AWS afterlife\nallFiles(spec, stack)"]
    DM["demo.ts / llm.ts\nfill afterlife"]
    CT["contract.ts\ntests/properties.test.ts"]
  end
  subgraph app [app/]
    UI["GhostWriter.tsx\nstack option, AfterContent: AWS afterlife"]
  end
  subgraph checks [checks]
    L["scripts/lint-cfn.ts\nnpm run lint:cfn"]
    T["tests/aws.property.test.ts\n(text-level fast-check)"]
  end
  ER --> AWS
  AWS --> SC
  AWS --> MD
  AWS --> DM
  CT --> MD
  MD --> ZIP[("zip: template.yaml, src/handler.ts,\nREADME, package.json, tests/")]
  MD --> UI
  AWS --> L
  L -. "tmp dir, cfn-lint" .-> CFN[("cfn-lint 1.61.0")]
  AWS --> T
  ZIP -. "user runs: cfn-lint, then\nsam build, sam deploy --guided" .-> AWSCLOUD[("AWS (user's account)")]
```

## Components and Interfaces

```typescript
// lib/aws.ts  (pure)
export type AwsService = "Lambda" | "DynamoDB" | "EventBridge Scheduler" | "Step Functions" | "S3 + CloudFront";

export interface AwsMapping {
  componentId: string;       // "parse-hook"
  deadComponent: string;     // "Parse Cloud Code beforeSave/afterSave hook"
  awsService: AwsService;
  resource: string;          // "AWS::Serverless::Function"
  note: string;              // one sentence
  generated: boolean;        // true only for Lambda, DynamoDB, EventBridge Scheduler rows
  docUrl: string;            // docs.aws.amazon.com
}

export interface AwsPlan {
  mappings: AwsMapping[];
  needsSchedule: boolean;               // true iff the scheduler row is present
  scheduleExpression: string;           // "cron(0 3 * * ? *)" for jobs, else "rate(1 day)"
}

export const COMPONENT_IDS: readonly string[];
export function mapComponents(text: string): AwsMapping[];   // keyword detection, whole-word
export function planFor(text: string): AwsPlan;              // gallery -> curated plan, else mapComponents
export function planFromIds(ids: readonly string[]): AwsPlan; // used by tests and planFor

export interface TemplateOptions { projectName: string; slug: string }
export function renderTemplate(plan: AwsPlan, opts: TemplateOptions): string;
export function awsAfterlifeMd(mappings: readonly AwsMapping[]): string; // "" when empty
export function awsStarterFiles(spec: Spec, plan: AwsPlan): Record<string, string>;
// template.yaml, src/handler.ts, package.json, tsconfig.json, README.md
```

```typescript
// lib/schema.ts
// InputSchema.stack: z.enum(["nextjs", "node-cli", "python-fastapi", "aws-sam"])
const AwsMappingSchema = z.object({ componentId: z.string(), deadComponent: z.string(), awsService: z.enum([...]),
  resource: z.string(), note: z.string(), generated: z.boolean(), docUrl: z.string() });
// SpecSchema: afterlife: z.array(AwsMappingSchema).default([])
export const DERIVED_FIELDS = ["afterlife"] as const;   // excluded from specJsonSchema

// lib/prompt.ts
// STACKS["aws-sam"] = "AWS SAM (Node.js 24 Lambda, TypeScript); write ONLY src/core.ts: pure logic, no AWS imports"

// lib/markdown.ts
// designMd: after "## Architecture" insert "## AWS afterlife" + awsAfterlifeMd(s.afterlife) when non-empty
// allFiles(spec, stack): stack === "aws-sam" ? { ...model, ...awsStarterFiles(spec, planFor(spec.intro)), ...contractFiles } : unchanged
```

```typescript
// scripts/lint-cfn.ts  (run: npm run lint:cfn -> "tsx scripts/lint-cfn.ts")
// for each GalleryEntry:
//   spec  = demoSpec({ text: entry.snippet, mode: "legacy", stack: "aws-sam" })
//   files = allFiles(spec, "aws-sam")
//   write files["template.yaml"] to <tmp>/<entry.id>/template.yaml
//   spawnSync(cfnLint, ["template.yaml"], { cwd: <tmp>/<entry.id> })   // no shell
// print "<id>: ok" or the cfn-lint output; exit 1 on any failure or when cfn-lint is not found
// cfnLint = process.env.CFN_LINT ?? "cfn-lint" (PATH) ?? `${HOME}/.local/bin/cfn-lint`
// finally: rmSync(<tmp>, { recursive: true, force: true })
```

UI: `app/components/GhostWriter.tsx` adds `<option value="aws-sam">AWS serverless: Lambda + DynamoDB + HTTP API (SAM)</option>`; `AfterContent` adds a `☁️ AWS afterlife` section (`<ul>` of "dead component → AWS service") when `spec.afterlife.length > 0`; `allFiles(res.spec, stack)` receives the stack that was submitted.

## Data Models

### Component table (`COMPONENTS` in `lib/aws.ts`)

Keywords use `matchesKeyword` (whole word, case-insensitive). Rows with no keywords come only from curated gallery plans.

| componentId | Dead component | AWS service | Resource | Generated | Keywords |
|---|---|---|---|---|---|
| `parse-hook` | Parse Cloud Code beforeSave/afterSave hook | Lambda | `AWS::Serverless::Function` | yes | `parse.cloud`, `beforesave`, `aftersave` |
| `parse-class` | Parse class | DynamoDB | `AWS::Serverless::SimpleTable` | yes | `parse.object`, `parse.query` |
| `parse-job` | Parse background job | EventBridge Scheduler | `ScheduleV2` event (`AWS::Scheduler::Schedule`) | yes | `parse.cloud.job` |
| `pipes-module` | Yahoo Pipes module | Step Functions | `AWS::Serverless::StateMachine` | no | `yahoo pipes`, `pipe.run`, `pipes.yahoo.com` |
| `static-assets` | Static pages and assets (GeoCities pages, Flash SWF files) | S3 + CloudFront | `AWS::S3::Bucket` + `AWS::CloudFront::Distribution` | no | `geocities`, `webring`, `swf` |
| `cgi-script` | CGI script | Lambda | `AWS::Serverless::Function` | yes | `cgi-bin`, `counter.cgi` |
| `flat-file` | Flat file | DynamoDB | `AWS::Serverless::SimpleTable` | yes | `flat file`, `flatfile`, `buddy list`, `guestbook.txt`, `.m3u` |
| `wml-deck` | WML deck | Lambda (HTTP API) | `AWS::Serverless::Function` | yes | `wml`, `.wml` |
| `pebble-companion` | PebbleKit JS / companion app | Lambda (HTTP API) | `AWS::Serverless::Function` | yes | `pebblekit`, `appmessage` |
| `batch-job` | Cron or batch job | EventBridge Scheduler | `ScheduleV2` event | yes | `crontab`, `cron job`, `batch job` |
| `pebble-settings` | Synced watchface settings | DynamoDB | `AWS::Serverless::SimpleTable` | yes | (curated only) |
| `session-state` | Per-session game state | DynamoDB | `AWS::Serverless::SimpleTable` | yes | (curated only) |

For rows whose AWS service is Lambda behind an HTTP API, the table cell reads "Lambda" and the note says "behind an HTTP API". `AwsService` stays a closed set of five.

Curated gallery plans (requirement 3.5):

| Gallery id | Component ids |
|---|---|
| `parse-cloud-code` | `parse-hook`, `parse-class`, `parse-job` |
| `yahoo-pipes` | `pipes-module` |
| `pebble-watchface` | `pebble-companion`, `pebble-settings` |
| `geocities-guestbook` | `cgi-script`, `flat-file`, `static-assets` |
| `winamp-playlist` | `flat-file` |
| `flash-game` | `static-assets`, `session-state` |
| `icq-buddy-list` | `flat-file` |
| `wap-snake` | `wml-deck`, `session-state` |

Generated `template.yaml` (Parse, with schedule). Property names are confirmed against the docs listed under "Sources" except where the assumptions table says otherwise.

```yaml
AWSTemplateFormatVersion: "2010-09-09"
Transform: AWS::Serverless-2016-10-31
Description: "Parse.com Cloud Code Reborn: resurrected by GhostWriter"

Globals:
  Function:
    Runtime: nodejs24.x
    Architectures: [arm64]
    MemorySize: 128
    Timeout: 10
    Tracing: Active
    Environment:
      Variables:
        TABLE_NAME: !Ref ItemsTable

Resources:
  ItemsTable:
    Type: AWS::Serverless::SimpleTable
    Properties:
      PrimaryKey:
        Name: id
        Type: String
      SSESpecification:
        SSEEnabled: true
      PointInTimeRecoverySpecification:
        PointInTimeRecoveryEnabled: true

  ApiFunction:
    Type: AWS::Serverless::Function
    Metadata:
      BuildMethod: esbuild
      BuildProperties:
        Format: esm
        Target: es2022
        Sourcemap: true
        OutExtension:
          - .js=.mjs
        EntryPoints:
          - handler.ts
    Properties:
      CodeUri: src/
      Handler: handler.api
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref ItemsTable
      Events:
        ListItems:
          Type: HttpApi
          Properties:
            Path: /items
            Method: GET
        CreateItem:
          Type: HttpApi
          Properties:
            Path: /items
            Method: POST

  JobFunction:                      # only when plan.needsSchedule
    Type: AWS::Serverless::Function
    Metadata: { ...same esbuild block... }
    Properties:
      CodeUri: src/
      Handler: handler.job
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref ItemsTable
      Events:
        Nightly:
          Type: ScheduleV2
          Properties:
            ScheduleExpression: cron(0 3 * * ? *)
            FlexibleTimeWindow:
              Mode: "OFF"

Outputs:
  ApiUrl:
    Description: HTTP API base URL
    Value: !Sub "https://${ServerlessHttpApi}.execute-api.${AWS::Region}.${AWS::URLSuffix}/"
  TableName:
    Value: !Ref ItemsTable
```

`Description` is produced by `JSON.stringify(sanitisedName)` so quotes, backslashes and line breaks are escaped. `sanitisedName` replaces control characters, U+2028/U+2029 and lone surrogates with a space and is cut at 80 characters.

Generated `src/handler.ts` (about 40 lines; abbreviated):

```typescript
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { validate } from "./validate";   // the model/demo writes validate(item) -> string | null in src/validate.ts

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 =>
  ({ statusCode, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export async function api(event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> {
  const TableName = process.env.TABLE_NAME;
  if (!TableName) return json(500, { error: "Server misconfigured" });
  if (event.requestContext.http.method === "POST") { /* parse JSON (400), validate (400), PutCommand, 201 */ }
  /* GET: ScanCommand with Limit 50, 200 */
}
export async function job(): Promise<void> { /* calls core.purge-style job; only emitted when plan.needsSchedule */ }
```

For the demo and for LLM mode, `src/validate.ts` must export `validate(item: unknown): string | null` (and `runJob(items)` for scheduled plans). The prompt line for `aws-sam` says so. The handler imports only from `./validate`, so `src/core.ts` stays byte-identical to the Proof panel's reference core. `src/validate.ts` may import from `./core`; the 8 demo blueprints ship both files.

README outline: purpose, "Run the tests (no AWS account needed)", `npm install`, `npm test`, "Validate the template", `pip install cfn-lint` and `cfn-lint template.yaml` (needs no AWS account), "Build and deploy (needs an AWS account)", `sam build`, `sam deploy --guided`, "Clean up", `sam delete`, "AWS afterlife" table, "Next steps" (KMS keys, DLQ, alarms, authoriser), and a statement that GhostWriter deployed nothing.

## Error Handling

- `mapComponents` never throws; a text with no keyword returns `[]`, `needsSchedule` is false and no `ScheduleV2` is emitted. The template is still valid with only `ApiFunction` and `ItemsTable`.
- `renderTemplate` escapes the project name as a JSON string and takes every other value from constants, so no user text reaches a YAML key or an intrinsic function.
- In LLM mode, any model file at a generated path (`template.yaml`, `src/handler.ts`, `package.json`, `tsconfig.json`, `README.md`) is dropped; `.kiro/` paths are already dropped by `safePath`.
- The handler returns generic 400 and 500 bodies and never echoes `process.env`.
- If `spec.afterlife` is absent (older saved response), `SpecSchema.default([])` fills it and the section is omitted.
- `cfn-lint` missing: `npm run lint:cfn` exits non-zero with an install hint; `npm test` does not depend on it. The `sam` CLI is never called by any script or test.
- `scripts/lint-cfn.ts` uses `spawnSync` with an argument array (no shell), writes only inside a directory it created under `os.tmpdir()`, and removes it in a `finally` block.
- Table cells escape `|`, backslashes and line breaks; a long `note` is cut at 160 characters.

## Assumptions and open verification

| Assumption | Status | Verified by |
|---|---|---|
| `Runtime: nodejs24.x` is valid | Confirmed, Lambda runtimes page | none needed |
| `FlexibleTimeWindow.Mode` is required inside the block and must be quoted | Confirmed in CloudFormation `AWS::Scheduler::Schedule FlexibleTimeWindow` page | none needed |
| `Outputs.ApiUrl` pattern `https://${ServerlessHttpApi}.execute-api.${AWS::Region}.${AWS::URLSuffix}/` | **Confirmed in shape (task 10)**: the `AWS::Serverless::HttpApi` docs example builds its URL with `https://${HttpApi}.execute-api.${AWS::Region}.${AWS::URLSuffix}/${StageName}/`, and `StageName` defaults to `$default`, which has no path segment. `cfn-lint` resolves `${ServerlessHttpApi}` and rejects an unknown reference (E6001). The deployed URL itself is not checked: nothing is deployed | Task 10 |
| `SSESpecification.SSEEnabled` and `PointInTimeRecoverySpecification.PointInTimeRecoveryEnabled` | **Confirmed (task 10)** by `cfn-lint`: a misspelt `PointInTimeRecoveryEnabledX` gives E3002 and a misspelt `SSEEnabledX` gives E3003 (`SSEEnabled` is required) | Task 10 |
| esbuild artefact resolves `Handler: handler.api` with `CodeUri: src/` and `OutExtension: .js=.mjs` | **Partly confirmed (task 10)**: the SAM TypeScript page uses `OutExtension: - .js=.mjs` with `Format: esm`, `EntryPoints`, `Sourcemap` and `External`. A direct `esbuild` run with the same options produced `handler.mjs`, which imported and exported `api` and `job`. That run found a defect: bundling the AWS SDK into an ESM file fails with "Dynamic require of node:https", so the template now sets `External: ["@aws-sdk/*"]` and `NODE_OPTIONS: --enable-source-maps`. `sam build` itself was never run | Not verified in this repository (no `sam` in any script); README tells the user to run `sam build` |
| `cfn-lint` understands the SAM transform | **Confirmed by running it (task 10)**: cfn-lint 1.61.0 passes all 8 gallery templates, expands the transform (its error text lists `ServerlessHttpApi`, `ApiFunctionRole` and the schedule permission) and reports bad `ScheduleV2` and `FlexibleTimeWindow` values | Task 10 |

## Sources (AWS documentation, confirmed during this session)

- Lambda runtimes: https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html
- `AWS::Serverless::Function`: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-resource-function.html
- Globals section: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-specification-template-anatomy-globals.html
- HttpApi event: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-property-function-httpapi.html
- ScheduleV2 event: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-property-function-schedulev2.html
- Legacy Schedule event: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-property-function-schedule.html
- `FlexibleTimeWindow` (CloudFormation): https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-properties-scheduler-schedule-flexibletimewindow.html
- `AWS::Serverless::SimpleTable`: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-resource-simpletable.html and https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-property-simpletable-primarykeyobject.html
- Policy templates: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-policy-templates.html and https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-policy-template-list.html (`DynamoDBCrudPolicy` and `DynamoDBReadPolicy` take `TableName`)
- Generated resources for functions (implicit `ServerlessHttpApi`): https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-specification-generated-resources-function.html
- TypeScript with esbuild: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-sam-cli-using-build-typescript.html
- `sam build`: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference-sam-build.html
- `sam deploy`: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference-sam-deploy.html
- cfn-lint in the CloudFormation guide: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/cfn-lint.html
- `AWS::Serverless::StateMachine`: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-resource-statemachine.html
- Step Functions states: https://docs.aws.amazon.com/step-functions/latest/dg/state-task.html, https://docs.aws.amazon.com/step-functions/latest/dg/state-map.html, https://docs.aws.amazon.com/step-functions/latest/dg/state-pass.html
- EventBridge Scheduler: https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html
- CloudFront with S3 and Origin Access Control: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html, https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-cloudfront-originaccesscontrol.html, https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-cloudfront-distribution.html
- DynamoDB: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html

## Research log (this spec-authoring session)

Research was delegated to a sub-agent (`invoke_sub_agent`, agent `general-task-execution`, read-only). The authoring agent itself called no `aws-docs` tool. Exact calls made by the sub-agent (47):

- `tool_load` ×2: `aws-docs::read_documentation`, `aws-docs::read_sections`, `aws-docs::search_documentation`, `fetch::fetch` in the first call; `aws-docs::search_table` in the second.
- `kiro_powers` action `activate`, power `aws-sam`: succeeded, but its servers (`awslabs.aws-serverless-mcp-server`, `fetch`) listed no tools, so no power MCP tool could be called. The authoring agent then read the power's steering guide with `kiro_powers` action `readSteering`, file `cloudformation.md`, and took the baseline items (SSE, point-in-time recovery, X-Ray tracing, SAM policy templates, pay-per-request) from it.
- `aws-docs::read_documentation` ×33 (one failed: `building-typescript.html` does not exist and returned the docs root).
- `aws-docs::read_sections` ×4 (one failed: the page only exposes Syntax, Properties, Return Values and Examples sections).
- `aws-docs::search_table` ×3 (one failed because the tool had not been loaded yet).
- `aws-docs::search_documentation` ×4 (two searches for the `ServerlessHttpApi` URL pattern and one for the cfn-lint SAM transform found nothing conclusive).
- `fetch::fetch` and `web_fetch`: never called.

Discrepancies found: none against `aws-target.md` (`nodejs24.x`, `DynamoDBCrudPolicy`, `ScheduleV2`, pay-per-request default). Two additions: quote `"OFF"`, and note that the SAM page marks `FlexibleTimeWindow` optional while the CloudFormation schema requires `Mode` inside it. SAM's `Timeout` default is 3 seconds and `MemorySize` has no documented default, so the template sets both. The docs examples use older runtimes (`nodejs20.x`, `nodejs12.x`); they are examples only.

### Implementation session (task 10)

The implementing agent had `read`, `write` and `shell` only: no `aws-docs` MCP tools and no `aws-sam` power tools. It read public AWS documentation pages with `curl` (the SAM TypeScript build page, `AWS::Serverless::HttpApi`, `AWS::Serverless::SimpleTable`, generated resources for functions) and probed `cfn-lint` with deliberately broken templates. The two nested SimpleTable key names were checked by `cfn-lint`, not by a docs page. Nothing was deployed and `sam` was never run.

Changes from this session: `Outputs.ApiUrl` uses `${AWS::URLSuffix}`; the esbuild block gained `External: ["@aws-sdk/*"]`; `Globals.Function` gained `NODE_OPTIONS: --enable-source-maps`; `allFiles` builds the AWS plan from `spec.afterlife` (the derived field) instead of `planFor(spec.intro)`, because the intro holds only 280 characters of the input and cannot match a gallery snippet; `planFromIds` keeps the order it is given so curated plans keep their order.

## Correctness Properties

Properties for GhostWriter's own tests, in `tests/aws.property.test.ts` unless noted. They check generator text only: no test parses YAML, and CloudFormation validity is checked by `npm run lint:cfn`. Each uses `fc.assert(fc.property(...))`, default runs, and a `// REQ-x.y` comment. Arbitraries in `tests/arbitraries.ts`: `componentIdsArb = fc.subarray([...COMPONENT_IDS])`, `projectNameArb = fc.string({ unit: "binary" })`, `slugArb`, `textArb = fc.string()`.

- **A1. Every rendered template has the required skeleton.** For any subset of component ids and any project name (including quotes, backslashes, line breaks, `*`, `: `, `#`, emoji), the text of `renderTemplate(planFromIds(ids), opts)` starts with `AWSTemplateFormatVersion: "2010-09-09"`, contains the lines `Transform: AWS::Serverless-2016-10-31`, `Resources:` and `Outputs:`, contains exactly one `Description:` line, and `JSON.parse` of that line's value succeeds (the name is escaped on one line). _Validates: Requirements 2.1, 2.9_
- **A2. Schedule appears if and only if the plan needs one.** For any subset of ids, the template text contains `Type: ScheduleV2` exactly when `plan.needsSchedule` is true; then it also contains the line `Mode: "OFF"` (quoted) and `Handler: handler.job`, and otherwise it contains none of `ScheduleV2`, `AWS::Scheduler`, `Schedule:`, `JobFunction`. _Validates: Requirements 2.5, 2.6, 3.6_
- **A3. No account ids, regions or wildcards.** For any subset of ids and any project name, the template text, with the `Description` line removed (it carries user text), has no run of 12 digits, no AWS region literal matching `/\b(us|eu|ap|sa|ca|me|af|il|mx)(-gov)?-[a-z]+-\d\b/`, and no `Action: "*"`, `Resource: "*"` or `AKIA` token. (The Description line is excluded from the 12-digit check because the project name is user text.) _Validates: Requirements 2.7_
- **A4. Least privilege and runtime.** For any subset of ids, the template text contains `Runtime: nodejs24.x` exactly once, the count of `Type: AWS::Serverless::Function` is 1, or 2 exactly when `needsSchedule`; the count of `DynamoDBCrudPolicy:` equals that function count; every `TableName:` under it is `!Ref ItemsTable`; the text contains `Type: AWS::Serverless::SimpleTable` and no `ProvisionedThroughput`. _Validates: Requirements 2.2, 2.3, 2.4_
- **A5. HTTP events are explicit.** For any subset of ids, each `Type: HttpApi` line is followed within 3 lines by a `Path: /...` line and a `Method:` line with value in `GET|POST|PUT|PATCH|DELETE`, and the text contains no `AWS::Serverless::Api` and no `AWS::ApiGateway::`. _Validates: Requirements 2.4, 2.10_
- **A6. Mapping is total, deterministic and whole-word.** For any string, `mapComponents` does not throw, returns unique `componentId`s in table order, and equals a second call. For any keyword `k` of any component and any non-empty `[A-Za-z0-9_]` string `w` (when the keyword's edge is a word character), `mapComponents(w + k + w)` does not contain that component unless another keyword of it matches. _Validates: Requirements 3.4, 3.7_
- **A7. Every mapping row is well-formed.** For any subset of ids, each `AwsMapping` has non-empty strings, `awsService` in the closed set, `docUrl` starting with `https://docs.aws.amazon.com/`, `generated` true exactly when the service is Lambda, DynamoDB or EventBridge Scheduler, and `awsAfterlifeMd` has one table row per mapping with no unescaped `|` from `note` or `deadComponent` (checked by splitting each row on unescaped `|` into exactly the 4 columns `Dead component`, `AWS service` (with the doc link inside the cell), `Resource`, `Generated`). _Validates: Requirements 3.8, 3.9, 4.3, 4.5_
- **A8. Gallery plans are curated.** For every one of the 8 `GalleryEntry` values, `planFor(entry.snippet).mappings` has the component ids from the curated table in order, and `needsSchedule` is true only for `parse-cloud-code`. Arbitrary: `fc.constantFrom(...GALLERY)`. _Validates: Requirements 3.5, 3.6_
- **A9. Starter files are safe and complete.** For every `GalleryEntry` and for specs from `specArb` with stack `aws-sam`, `allFiles` includes `template.yaml`, `src/handler.ts`, `package.json`, `tsconfig.json`, `README.md` and `tests/properties.test.ts` (a placeholder when the spec has no properties); every path satisfies `safePath(p) === p`; `package.json` parses as JSON, lists the dependencies from requirement 1.6 and contains no `yaml` entry; `src/handler.ts` imports from `./validate`, contains `process.env.TABLE_NAME` and no other `process.env` access; a model file at a generated path never survives. _Validates: Requirements 1.4, 1.5, 1.6, 5.1, 5.2, 6.6, 6.7_
- **A10. README commands are present and ordered.** For every gallery spec on `aws-sam`, the README contains `npm install`, `npm test`, `cfn-lint template.yaml`, `sam build`, `sam deploy --guided`, `sam delete` in that order, and the text "needs an AWS account" appears after `sam deploy --guided`'s section heading. _Validates: Requirements 5.5, 5.6, 5.7_
- **A11. Other stacks are unchanged.** For any spec and each of `nextjs`, `node-cli`, `python-fastapi`, `allFiles(spec, stack)` has no `template.yaml`, and its non-design files equal the output of the previous revision of `allFiles` (compared with a recorded snapshot of the key set). _Validates: Requirements 1.7_
- **A12. Derived fields stay out of the model schema.** The keys of `SpecSchema.shape` minus `DERIVED_FIELDS` equal `specJsonSchema.required`; `DERIVED_FIELDS` equals `["afterlife"]`; `SpecSchema.parse` of a spec without `afterlife` yields `[]`. (Example-based; shapes are finite.) _Validates: Requirements 4.1, 4.2_

Not a Vitest test: `npm run lint:cfn` (requirement 6) runs `cfn-lint` on the `aws-sam` template of every gallery entry; it is the only template validation and is run in the verify task.
