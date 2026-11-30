---
inclusion: fileMatch
fileMatchPattern: "{lib/aws*.ts,tests/aws*.ts,scripts/lint-cfn.ts}"
---

# AWS Serverless Target Rules

These rules apply when generating SAM templates for GhostWriter's "AWS serverless" starter output.
Sources: official AWS SAM documentation (links inline).

## Runtime

- Use `nodejs24.x` as the Lambda runtime identifier (Amazon Linux 2023, supported until Apr 2028).
  Reference: [Lambda Runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html)
- Never hard-code a region. Use `!Sub "${AWS::Region}"` or omit the region and let SAM resolve it.
- Never include account IDs in templates.

## HTTP API

- Expose Lambda functions via `Type: HttpApi` events (API Gateway v2 HTTP API, not REST API).
- Always set `Path` and `Method` explicitly on the event.
- If no custom authorizer is needed, omit `Auth`; SAM creates a default `AWS::Serverless::HttpApi`.
  Reference: [SAM HttpApi event](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-property-function-httpapi.html)

```yaml
Events:
  Api:
    Type: HttpApi
    Properties:
      Path: /items
      Method: GET
```

## DynamoDB Table

- Use `AWS::Serverless::SimpleTable` for single-primary-key tables.
- Omit `ProvisionedThroughput`; SAM defaults to `PAY_PER_REQUEST` (pay-per-use, no idle cost).
- Attach permissions via `DynamoDBCrudPolicy` (SAM policy template), not inline IAM statements.
  Reference: [AWS::Serverless::SimpleTable](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-resource-simpletable.html)

```yaml
MyTable:
  Type: AWS::Serverless::SimpleTable
  Properties:
    PrimaryKey:
      Name: id
      Type: String
```

```yaml
Policies:
  - DynamoDBCrudPolicy:
      TableName: !Ref MyTable
```

## Scheduled / Cron Jobs

- Use `Type: ScheduleV2` events (EventBridge Scheduler); SAM generates `AWS::Scheduler::Schedule`.
- Prefer `ScheduleExpression: "rate(1 hour)"` or cron syntax `"cron(0 * * * ? *)"`.
- Set `FlexibleTimeWindow: Mode: "OFF"` unless jitter is intentional.
  Reference: [SAM ScheduleV2 event](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-property-function-schedulev2.html)

```yaml
Events:
  Hourly:
    Type: ScheduleV2
    Properties:
      ScheduleExpression: "rate(1 hour)"
      FlexibleTimeWindow:
        Mode: "OFF"
```

## Least-Privilege Policy Templates

Prefer SAM policy templates over inline `Action: "*"` policies:

| Use case | SAM policy template |
|---|---|
| DynamoDB read + write | `DynamoDBCrudPolicy` |
| DynamoDB read-only | `DynamoDBReadPolicy` |
| S3 read | `S3ReadPolicy` |
| SQS send | `SQSSendMessagePolicy` |
| SES send | `SESSendBouncePolicy` |

## General Rules

- `Globals.Function.Timeout` ≤ 30 seconds for HTTP-triggered functions.
- `Globals.Function.MemorySize` default 128 MB; only raise with justification.
- All environment variables via `!Sub`, `!Ref`, or SSM parameters — never literal secret values.
- `AutoPublishAlias: live` for functions that need gradual traffic shifting.
- Output the API URL via `Outputs.ApiUrl`: `!Sub "https://${ServerlessHttpApi}.execute-api.${AWS::Region}.${AWS::URLSuffix}/"`. The implicit HttpApi uses the `$default` stage, so the URL has no stage path (pattern from the `AWS::Serverless::HttpApi` docs example).
- ESM bundles of the AWS SDK fail at runtime with "Dynamic require of node:https is not supported". Mark `@aws-sdk/*` as `External` in the esbuild `BuildProperties` (the `nodejs24.x` runtime ships SDK v3) and set `NODE_OPTIONS: --enable-source-maps` when `Sourcemap: true`. Both are documented on the SAM "Building TypeScript" page.
- Validate templates with `cfn-lint` only (`npm run lint:cfn`); do not run `sam` or call AWS from scripts or tests.
