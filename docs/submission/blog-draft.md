# Blog post draft (NOT PUBLISHED, needs Suganthi's approval)

**Title:** The afterlife of sunset platforms: resurrecting Parse, Yahoo Pipes and Pebble with Kiro

#KiroweenHackathon26

## The problem
Platforms die on a schedule someone else sets. Parse.com announced its shutdown in January 2016 and switched off a year later; Yahoo Pipes closed in 2015; Pebble stopped making watches in 2016 and its servers later shut down. What dies with them is not just a runtime. It is *behaviour*: the beforeSave rule that rejected bad scores, the pipe that filtered and sorted a feed, the watchface that formatted time just so. Migrations rewrite code and quietly lose that behaviour.

## What GhostWriter does
Paste the remains of a dead platform (or pick one of 8 cards in the Platform Graveyard) and GhostWriter returns:
1. **A Kiro spec**: EARS requirements, a design with a "Correctness Properties" section, and a task list, ready to open in Kiro.
2. **A behavioural contract**: 3 to 5 properties extracted from the dead code, each linked to requirement ids, shipped as property-based tests (fast-check; hypothesis for the Python stack) in *every* generated zip.
3. **Proof of Resurrection**: for Parse, Yahoo Pipes, Pebble and WAP Snake, the browser actually runs those properties against a small reference core and shows "✓ 100 runs passed", or the shrunk counterexample. Nothing is called verified unless it ran.
4. **An AWS afterlife**: an optional AWS SAM starter (Lambda + DynamoDB + HTTP API, a schedule for old cron jobs), mapped from the dead components and checked with cfn-lint. No AWS account needed.

## How Kiro built it
- **Specs first.** Eight specs in `.kiro/specs/`. This round Kiro's spec mode wrote `fresh-graveyard`, `proof-of-resurrection` and `aws-afterlife`, then a custom `ghostwriter-builder` agent implemented them task by task, ticking each box.
- **Steering.** Always-on product and tech rules, `fileMatch` steering for tests (property-based testing rules) and AWS files (SAM rules with doc citations), and a manual `#pitch` file.
- **Hooks.** CLI hooks ran the test suite after every write and a typecheck when the agent stopped; IDE hooks guard the schema, era rules and gallery/demo parity.
- **MCP and powers.** A Kiro sub-agent researched SAM resources through the AWS Documentation MCP server and read the `aws-sam` power's CloudFormation steering before the design was written.
- **Logs.** Every session transcript is in `docs/kiro-logs/`.

## What I learned
<!-- Suganthi: one or two honest sentences in your own voice, e.g. what surprised you about specs vs vibe coding. -->

Try it: <DEMO_URL> · Code: <REPO_URL> · Video: <VIDEO_URL>
