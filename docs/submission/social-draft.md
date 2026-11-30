# Social post drafts (NOT PUBLISHED, needs Suganthi's approval)

Official Social Blitz rules: the post must **start** with `#KiroweenHackathon26`, be public, be posted during the submission period (before 4 Dec 2026, 2:00 PM PT / 5 Dec 3:30 AM IST), share **your favourite thing about Kiro and how it changed the way you approach development**, and its URL goes in the Devpost form. 5 winners, judged on original thoughts (not AI-sounding writing), real insights about Kiro, and the quality of any image or video. Attach `docs/video-assets/contract-01-parse-com-cloud-code.png` or a short clip. Rewrite the favourite-thing sentence in your own words before posting.

## X / Bluesky (fits 280 with a link, which X counts as 23)
#KiroweenHackathon26 Favourite Kiro thing: spec mode. I now write what old code must keep doing before any new code. GhostWriter turns dead Parse, Yahoo Pipes and Pebble code into a Kiro spec plus property tests that prove it. <VIDEO_URL>

## LinkedIn
#KiroweenHackathon26

My favourite thing about Kiro: spec mode, and the way it changed how I start. I used to open an editor and start typing. Now I write down what the old code must keep doing (as EARS requirements and correctness properties) before any new code exists, and Kiro implements against that, task by task.

I built GhostWriter, "the afterlife of sunset platforms". Parse.com gave thousands of apps a year to migrate; Yahoo Pipes and Pebble left people with code that runs nowhere. Paste what's left of a dead platform and GhostWriter gives you:
- a Kiro spec (EARS requirements, design, tasks) to open straight in Kiro
- a behavioural contract: property-based tests (fast-check, or hypothesis for Python) in every generated starter, and a Proof panel that runs them live in the browser
- an AWS serverless starter (Lambda + DynamoDB + HTTP API, SAM), checked with cfn-lint

What surprised me: the property tests tested the tests. A deliberately broken Snake core slipped past 100 random runs about a quarter of the time, so we raised that check to 500.

Built with Kiro specs, steering, hooks, custom agents, the aws-sam power and the AWS Documentation MCP server. Every session log is in the repo.

Demo: <VIDEO_URL>
Entry: <DEVPOST_URL>
