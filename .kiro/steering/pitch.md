---
inclusion: manual
---

> Status (23 Nov 2026): this is the *target* pitch for the planned proof-of-resurrection / aws-afterlife / fresh-graveyard specs. Those features are **not implemented yet**: the Kiro account hit its monthly request limit before the specs could be authored. Until they ship, the live app has the dead-tech gallery, period tombstones and Before/After only.

# GhostWriter — Judge Pitch

When a platform dies, its behaviour shouldn't. GhostWriter resurrects dead tech (sunset platforms like Parse.com, Yahoo Pipes, Pebble, Flash) into a Kiro spec, a behavioural contract enforced by property-based tests, and an AWS serverless starter.

## What it does

Paste any artefact from a dead or abandoned platform — a GeoCities guestbook, a Winamp playlist, a Flash game stub, an ICQ buddy list, a MySpace profile, a Google Reader OPML, a WAP/Snake loop — and GhostWriter outputs:

1. **A Kiro spec** — requirements, design, and tasks in the structured format Kiro understands, ready to open and run.
2. **Property-based tests** — EARS-linked behavioural contracts written with fast-check that survive any implementation rewrite.
3. **An AWS serverless starter** — a SAM template wired to Lambda (Node.js 24), DynamoDB (pay-per-request), and API Gateway HTTP API, with least-privilege policies.

## Why it matters

Abandonware is a knowledge problem, not a code problem. The logic lives in formats nobody reads anymore. GhostWriter extracts the *what* from the *how*, so a maker can rebuild the behaviour on modern infrastructure in minutes rather than months.

## Hackathon angle (Kiroween 2026 / AWS sponsor)

- **Kiro-native**: output is a spec zip that opens directly in Kiro and runs tasks out of the box.
- **AWS-native**: the starter template uses SAM, EventBridge Scheduler, and DynamoDB — all pay-per-use, zero idle cost.
- **Offline demo mode**: every gallery card (GeoCities, Winamp, Flash, ICQ, MySpace, Google Reader, WAP/Snake, Clippy) has a deterministic, tailored spec — no API key needed for a live demo.
- **Spooky tone, serious output**: the UI speaks in epitaphs and causes of death; the generated specs are clean, production-ready, and earnest.
