---
inclusion: manual
---

> Status (30 Nov 2026): the `fresh-graveyard` spec (8 platform-sunset cards, `web-2.0` and `wearable` tombstones, tailored offline demo for every card) and the `proof-of-resurrection` spec (a `properties` contract in every spec, `tests/properties.test.ts` or `tests/test_properties.py` in every zip, a 🧪 Contract tab and a browser Proof panel for 4 reference cores) and the `aws-afterlife` spec (an `aws-sam` stack option, `lib/aws.ts` mapping dead components to AWS services, an "AWS afterlife" table in `design.md` and Before/After, and `npm run lint:cfn`) have shipped. The AWS part is templates and docs, validated locally with cfn-lint; nothing is deployed and no AWS account is used.

# GhostWriter — Judge Pitch

**The afterlife of sunset platforms.**

When a platform dies, its behaviour shouldn't. GhostWriter resurrects dead tech (sunset platforms like Parse.com, Yahoo Pipes, Pebble, Flash) into a Kiro spec, a behavioural contract enforced by property-based tests, and an AWS serverless starter.

## What it does

Paste any artefact from a dead or abandoned platform — Parse.com Cloud Code, a Yahoo Pipes pipe, a Pebble watchface, a GeoCities guestbook, a Winamp playlist, a Flash game stub, an ICQ buddy list, a WAP/Snake loop — and GhostWriter outputs:

1. **A Kiro spec** — requirements, design, and tasks in the structured format Kiro understands, ready to open and run.
2. **Property-based tests** — EARS-linked behavioural contracts written with fast-check that survive any implementation rewrite.
3. **An AWS serverless starter** — a SAM template wired to Lambda (Node.js 24), DynamoDB (pay-per-request), and API Gateway HTTP API, with least-privilege policies.

## Why it matters

Abandonware is a knowledge problem, not a code problem. The logic lives in formats nobody reads anymore. GhostWriter extracts the *what* from the *how*, so a maker can rebuild the behaviour on modern infrastructure in minutes rather than months.

## Hackathon angle (Kiroween 2026 / AWS sponsor)

- **Kiro-native**: output is a spec zip that opens directly in Kiro and runs tasks out of the box.
- **AWS-native**: the starter template uses SAM, EventBridge Scheduler, and DynamoDB — all pay-per-use, zero idle cost.
- **Offline demo mode**: every gallery card (Parse.com Cloud Code, Yahoo Pipes, Pebble, GeoCities, Winamp, Flash, ICQ, WAP/Snake) has a deterministic, tailored spec — no API key needed for a live demo.
- **Spooky tone, serious output**: the UI speaks in epitaphs and causes of death; the generated specs are clean, production-ready, and earnest.
