# Requirements Document

## Introduction

AWS Afterlife gives a resurrected platform a place to live: a new starter stack option **`aws-sam`** ("AWS serverless: Lambda + DynamoDB + HTTP API (SAM)") and a pure mapping from dead components to AWS services. A Parse `beforeSave` hook becomes a Lambda function, a Parse class becomes a DynamoDB table, a Parse background job becomes an EventBridge Scheduler schedule, a Yahoo Pipes module becomes a Step Functions state, applet and static assets become S3 plus CloudFront, a CGI script becomes Lambda, and a flat file becomes DynamoDB. The mapping is shown as an **AWS afterlife** table in `design.md` and in the Before/After view.

Scope is **templates and docs only**. No AWS account is used, nothing is deployed, nothing calls AWS at runtime. The generated `template.yaml` is checked locally by a Vitest test that parses it as YAML (tolerating CloudFormation intrinsic tags) and asserts required keys. `sam validate --lint` and `cfn-lint` are documented as optional steps for the user. Generated templates follow `.kiro/steering/aws-target.md` (`nodejs24.x`, HttpApi events, `SimpleTable`, `DynamoDBCrudPolicy`, `ScheduleV2`, no account ids, no hard-coded region).

Depends on `.kiro/specs/fresh-graveyard` (gallery ids, `matchesKeyword`) and `.kiro/specs/proof-of-resurrection` (properties, `allFiles(spec, stack)`, property test generation). Resource property names in this spec were confirmed against the AWS documentation; the sources are listed in `design.md`.

## Requirements

### Requirement 1: `aws-sam` starter stack option

**User Story:** As a maker migrating off a dead platform, I want to pick an AWS serverless starter, so that the resurrection lands on infrastructure with no idle cost.

#### Acceptance Criteria

1.1. `InputSchema.stack` SHALL accept `"aws-sam"` in addition to `"nextjs"`, `"node-cli"` and `"python-fastapi"`, and the default SHALL stay `"nextjs"`.
1.2. The starter-stack `<select>` SHALL contain an option with value `aws-sam` and label "AWS serverless: Lambda + DynamoDB + HTTP API (SAM)".
1.3. WHEN the stack is `aws-sam` THEN `userPrompt` SHALL tell the model to write only `src/core.ts` (pure TypeScript logic with no AWS imports) and no infrastructure files, and `STACKS` SHALL describe the stack in one line.
1.4. WHEN the stack is `aws-sam` THEN `allFiles` SHALL contain exactly these generated paths in addition to the model's or demo's `src/core.ts`: `template.yaml`, `src/handler.ts`, `package.json`, `tsconfig.json`, `README.md` and `tests/properties.test.ts`; generated files SHALL win over model files with the same path.
1.5. WHEN the stack is `aws-sam` AND the spec has no properties THEN `tests/properties.test.ts` SHALL be omitted and the README SHALL say that no properties were extracted.
1.6. The generated `package.json` SHALL list `vitest`, `fast-check`, `typescript`, `esbuild`, `@types/aws-lambda` and `@types/node` in `devDependencies` and `@aws-sdk/client-dynamodb` and `@aws-sdk/lib-dynamodb` in `dependencies`, and SHALL contain no secrets.
1.7. WHEN the stack is any other value THEN the generated files SHALL be unchanged from before this feature, except for the afterlife table in `design.md`.

### Requirement 2: SAM template content

**User Story:** As a developer, I want a template that follows current SAM conventions, so that `sam build` and `sam deploy --guided` work without hand edits.

#### Acceptance Criteria

2.1. The `template.yaml` SHALL start with `AWSTemplateFormatVersion: "2010-09-09"` and `Transform: AWS::Serverless-2016-10-31` and SHALL contain `Resources` and `Outputs`.
2.2. `Globals.Function` SHALL set `Runtime: nodejs24.x`, `Architectures: [arm64]`, `MemorySize: 128`, `Timeout` of at most 30 and `Tracing: Active`, and an `Environment.Variables.TABLE_NAME` set to `!Ref ItemsTable`.
2.3. The template SHALL define `ItemsTable` as `AWS::Serverless::SimpleTable` with `PrimaryKey: { Name: id, Type: String }`, `SSESpecification.SSEEnabled: true` and `PointInTimeRecoverySpecification.PointInTimeRecoveryEnabled: true`, and SHALL NOT set `ProvisionedThroughput`.
2.4. The template SHALL define `ApiFunction` as `AWS::Serverless::Function` with `CodeUri: src/`, `Handler: handler.api`, `Metadata.BuildMethod: esbuild`, `BuildProperties.EntryPoints: [handler.ts]`, `Policies` containing `DynamoDBCrudPolicy` with `TableName: !Ref ItemsTable`, and `Events` of `Type: HttpApi` for `GET /items` and `POST /items`, each with explicit `Path` and `Method`.
2.5. WHEN the plan contains a scheduled or batch component THEN the template SHALL also define `JobFunction` with `Handler: handler.job`, the same policy, and an event of `Type: ScheduleV2` with `ScheduleExpression` and `FlexibleTimeWindow: { Mode: "OFF" }` (the string `"OFF"` quoted).
2.6. WHEN the plan contains no scheduled or batch component THEN the template SHALL NOT contain `ScheduleV2`, `Schedule`, `AWS::Scheduler` or `JobFunction`.
2.7. The template SHALL NOT contain a 12-digit account id, an ARN with an account id, an AWS region literal (for example `us-east-1`), a literal secret value, `Action: "*"` or `Resource: "*"`.
2.8. `Outputs.ApiUrl.Value` SHALL be a `!Sub` string built from `${ServerlessHttpApi}` and `${AWS::Region}`, and `Outputs.TableName.Value` SHALL be `!Ref ItemsTable`.
2.9. The template SHALL carry a `Description` that includes the project name as a double-quoted YAML scalar with quotes, backslashes and line breaks escaped, so any project name keeps the YAML valid.
2.10. The template SHALL use `AWS::Serverless::HttpApi` only implicitly (through `HttpApi` events) and SHALL NOT define a REST API.

### Requirement 3: Dead-component to AWS mapping (`lib/aws.ts`)

**User Story:** As a maker, I want to see where each dead component lives on AWS, so that I can plan the migration.

#### Acceptance Criteria

3.1. `lib/aws.ts` SHALL be pure (no React, no I/O, no `Date`, no randomness) and SHALL export `mapComponents(text): AwsMapping[]`, `planFor(text): AwsPlan`, `renderTemplate(plan, opts): string`, `awsAfterlifeMd(mappings): string` and `awsStarterFiles(spec, plan): Record<string, string>`.
3.2. The mapping table SHALL contain at least these rows: "Parse Cloud Code beforeSave/afterSave hook" → Lambda; "Parse class" → DynamoDB table; "Parse background job" → EventBridge Scheduler; "Yahoo Pipes module" → Step Functions state; "Java applet / static assets" → S3 + CloudFront; "CGI script" → Lambda; "Flat file" → DynamoDB.
3.3. The table SHALL also contain: "Google Wave gadget shared state" → DynamoDB; "WML deck" → Lambda behind an HTTP API; "PebbleKit JS / companion app" → Lambda behind an HTTP API; "cron or batch job" → EventBridge Scheduler.
3.4. `mapComponents` SHALL detect components with whole-word keyword matching (`matchesKeyword`) and SHALL return each component at most once, in table order.
3.5. WHEN the input text is one of the 7 gallery snippets THEN `planFor` SHALL return the curated plan for that gallery id: Parse → hook, class and job rows; Pipes → module row; Pebble → companion row and a settings row; Wave → state row and static-assets row; applet → static-assets row; WAP Snake → deck row and a session-state row; ICQ → buddy-list (flat file) row.
3.6. `AwsPlan.needsSchedule` SHALL be true if and only if the plan contains the EventBridge Scheduler row.
3.7. `mapComponents` SHALL never throw and SHALL return `[]` for text with no recognisable component.
3.8. Every `AwsMapping` SHALL have a non-empty `deadComponent`, an `awsService` from the closed set `Lambda`, `DynamoDB`, `EventBridge Scheduler`, `Step Functions`, `S3 + CloudFront`, a `resource` naming the concrete resource type (for example `AWS::Serverless::Function`), a one-sentence `note`, and a `docUrl` on `docs.aws.amazon.com`.
3.9. The template SHALL generate resources only for Lambda, DynamoDB, HTTP API and EventBridge Scheduler; rows for Step Functions and S3 + CloudFront SHALL be marked "documented, not generated" in the table.

### Requirement 4: AWS afterlife table in design.md and Before/After

**User Story:** As a judge, I want to see the AWS migration plan beside the dead remains.

#### Acceptance Criteria

4.1. `Spec` SHALL contain `afterlife: AwsMapping[]` as a derived field: `SpecSchema` SHALL define it with `.default([])`, `specJsonSchema` SHALL NOT request it from the model, and `demoSpec` and `resurrect` SHALL fill it with `planFor(input.text).mappings`.
4.2. The derived-field rule SHALL be recorded in `.kiro/steering/structure.md`: derived fields are computed in `lib/`, appear in `SpecSchema` with a default, and are excluded from `specJsonSchema` by a named `DERIVED_FIELDS` list that the schema-parity test reads.
4.3. WHEN `spec.afterlife` is non-empty THEN `designMd` SHALL emit `## AWS afterlife` after `## Architecture` with a markdown table of columns `Dead component`, `AWS service`, `Resource`, `Generated`, and a link to each row's documentation.
4.4. WHEN `spec.afterlife` is empty THEN `designMd` SHALL omit the section.
4.5. Table cells SHALL escape `|` and line breaks so the table cannot break.
4.6. WHEN the Before/After tab is selected AND `spec.afterlife` is non-empty THEN the right-hand panel SHALL show a "☁️ AWS afterlife" section listing each row as "dead component → AWS service".
4.7. The AWS afterlife section SHALL be present for every stack, not only `aws-sam`.

### Requirement 5: Generated handler and README

**User Story:** As a maker, I want a handler and README that match the template, so that the starter is a coherent project.

#### Acceptance Criteria

5.1. `src/handler.ts` SHALL export `api` (HTTP API payload v2 handler for `GET /items` and `POST /items`) and, WHEN the plan needs a schedule, `job`; both SHALL read the table name only from `process.env.TABLE_NAME`.
5.2. `src/handler.ts` SHALL import `@aws-sdk/client-dynamodb` and `@aws-sdk/lib-dynamodb`, create the client outside the handler, and return JSON with `statusCode`, `headers` and a string `body`.
5.3. IF `TABLE_NAME` is missing THEN `api` SHALL return status 500 with a generic message and SHALL NOT include the environment in the response.
5.4. IF the request body of `POST /items` is not valid JSON or fails the `core` validation THEN `api` SHALL return status 400 with an error message.
5.5. `README.md` SHALL contain these commands in order: `npm install`, `npm test`, `sam validate --lint`, `sam build`, `sam deploy --guided`, and SHALL end with `sam delete` as the clean-up step.
5.6. The README SHALL state that tests and validation need no AWS account, that `sam deploy --guided` needs one and creates billable resources, and that GhostWriter itself deployed nothing.
5.7. The README SHALL document optional `cfn-lint` use (`pip install cfn-lint`, `cfn-lint template.yaml`) and SHALL note that `sam validate` may ask for a region (`--region` or `AWS_DEFAULT_REGION`).
5.8. The README SHALL list which dead components map to which AWS services (the same table as `design.md`) and which rows are not generated.
5.9. Generated `tsconfig.json` SHALL enable `strict`, and generated source SHALL pass `tsc --noEmit` against the listed devDependencies.

### Requirement 6: Template validation tests

**User Story:** As a developer, I want a test that fails when a generated template is malformed, so that no one ships a broken `template.yaml`.

#### Acceptance Criteria

6.1. `tests/cfn-yaml.ts` SHALL export `parseCfn(text: string): unknown` using the `yaml` package with custom tags for `!Ref`, `!GetAtt`, `!Sub`, `!Join`, `!Select`, `!Split`, `!If`, `!Equals`, `!Not`, `!And`, `!Or`, `!FindInMap`, `!ImportValue`, `!Base64`, `!Cidr`, `!GetAZs` and `!Condition`, mapping each to its long form (`!Ref x` → `{ Ref: "x" }`, `!Sub x` → `{ "Fn::Sub": "x" }`, `!GetAtt A.B` → `{ "Fn::GetAtt": ["A", "B"] }`).
6.2. `parseCfn` SHALL throw on invalid YAML and SHALL NOT throw on any of the supported tags.
6.3. `tests/aws-template.test.ts` SHALL run `parseCfn` on the `template.yaml` of every gallery demo spec generated with stack `aws-sam` and assert requirements 2.1 to 2.8, including that exactly the Parse spec contains a `ScheduleV2` event.
6.4. The test SHALL assert that `FlexibleTimeWindow.Mode` is the string `"OFF"` (not boolean `false`).
6.5. WHERE `cfn-lint` is on the `PATH` THEN an additional test SHALL run `cfn-lint template.yaml` on a temp copy of each gallery template and expect exit code 0; WHERE it is not installed THEN the test SHALL be skipped with a visible reason and SHALL NOT fail.
6.6. The `yaml` package SHALL be a `devDependency` only.
6.7. WHEN the generated files are listed for the `aws-sam` stack THEN every path SHALL pass `safePath(p) === p`.

### Requirement 7: Documentation and sponsor evidence

**User Story:** As a hackathon judge, I want to see that AWS tooling was used for real, not name-dropped.

#### Acceptance Criteria

7.1. `design.md` SHALL cite the AWS documentation URL for each resource type and property family used by the template.
7.2. `design.md` SHALL include a "Research log" listing exactly which MCP and power tools were called to confirm those properties, which calls failed, and which facts remain unconfirmed.
7.3. WHEN a fact in the template depends on an unconfirmed assumption (the `Outputs.ApiUrl` pattern, `cfn-lint` handling of the SAM transform, whether `sam validate` needs a region) THEN the design SHALL name the assumption and the task that verifies it.
7.4. `.kiro/steering/aws-target.md` SHALL be updated if the research shows a discrepancy; the steering file's `fileMatchPattern` SHALL cover `lib/aws*.ts` and `tests/aws*.ts`.
7.5. `README.md` and `docs/submission/devpost.md` SHALL describe the AWS afterlife as "templates and docs, validated locally, nothing deployed".
7.6. The header's second line SHALL read "Paste what's left of a sunset platform. Get a Kiro spec, a behavioural contract, a runnable starter and an AWS migration plan." once this spec ships.
