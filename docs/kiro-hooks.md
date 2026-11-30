# GhostWriter Hook Reference

This file catalogues every hook defined in this repository and states honestly where each one runs.

**Two different hook systems are in use here:**

- **Kiro IDE file-save hooks** — `.kiro/hooks/*.json` (v1 schema). The IDE watches for file-save and task events and fires these hooks inside the IDE session.
- **Kiro CLI agent hooks** — `hooks` field inside `.kiro/agents/*.json` (2.x schema). The CLI loads these when the named agent is started in a terminal session via `kiro-cli chat --agent <name>`.

---

## IDE hooks — `.kiro/hooks/`

| File | Trigger | Matcher / Event | Action type | Where it runs |
|---|---|---|---|---|
| `lint-on-save.json` | `PostFileSave` | `\.(ts\|tsx)$` | command: `npx eslint --fix` | Kiro IDE — fires on every TypeScript file save |
| `test-on-save.json` | `PostFileSave` | `^(lib\|tests\|scripts)/.*\.ts$` | command: `npx vitest run --reporter=dot` | Kiro IDE — fires when any lib, test or script file is saved |
| `schema-guard.json` | `PostFileSave` | `^lib/(schema\|demo\|demo-entries\|demo-entries-py\|demo-entries-aws\|aws\|contract\|proof\|reborn/.*)\.ts$` | agent prompt: verify schema/demoSpec parity | Kiro IDE — fires when schema, demo, blueprint, aws, contract, proof or reborn files are saved |
| `update-readme.json` | `PostFileSave` | `^(lib/schema\.ts\|app/api/.*)$` | agent prompt: update README and tasks.md | Kiro IDE — fires when schema or API routes change |
| `spec-sync.json` | `PostFileSave` | `^(lib/.*\|scripts/lint-cfn)\.ts$` | agent prompt: sync all specs' tasks.md | Kiro IDE — fires on any lib/ save or scripts/lint-cfn.ts save |
| `era-guard.json` | `PostFileSave` | `^lib/(eras\|demo\|demo-entries\|demo-entries-py\|demo-entries-aws)\.ts$` | command: `npx vitest run tests/eras.test.ts tests/core.test.ts` | Kiro IDE — fires when eras, demo or demo-entries files are saved |
| `gallery-demo-parity.json` | `PostFileSave` | `^lib/(eras\|demo-entries\|demo-entries-py\|demo-entries-aws)\.ts$` | agent prompt: check gallery/demoSpec parity, add missing tests | Kiro IDE — fires when eras or demo-entries files are saved |
| `a11y-contrast-check.json` | `PostFileSave` | `^app/globals\.css$` | agent prompt: verify WCAG AA contrast and prefers-reduced-motion | Kiro IDE — fires when globals.css is saved |
| `proof-parity.json` | `PostFileSave` | `^lib/(reborn/.*\|demo-entries)\.ts$` | agent prompt: run `npx vitest run tests/reborn.property.test.ts tests/proof.property.test.ts` and confirm each reference core matches the shipped `src/core.ts` byte for byte | Kiro IDE — fires when lib/reborn/** or lib/demo-entries.ts is saved |
| `cfn-lint-on-aws-save.json` | `PostFileSave` | `^lib/aws\.ts$` | command: `npm run -s lint:cfn` | Kiro IDE — fires when lib/aws.ts is saved |

---

## CLI agent hooks — `.kiro/agents/ghostwriter-builder.json`

These hooks are embedded in the agent config and run only inside a Kiro CLI session started with `kiro-cli chat --agent ghostwriter-builder`. They do **not** fire in the IDE.

| Hook trigger | Matcher | Command | Where it runs |
|---|---|---|---|
| `agentSpawn` | — | `git status --short` + `grep -rn '\- \[ \]' .kiro/specs/*/tasks.md` — prints git diff summary and all unchecked tasks on startup | Kiro CLI — once when the agent session begins |
| `postToolUse` | `write` | `npx vitest run --reporter=dot 2>&1 \| tail -5` — runs the test suite after every file write | Kiro CLI — after each write-tool call |
| `stop` | — | `npm run -s typecheck 2>&1 \| tail -5` — runs TypeScript type-check at the end of each turn | Kiro CLI — when the agent finishes each response |

---

## Verified behaviour (kiro-cli 2.37.1, 23 Nov 2026)

- `postToolUse` and `stop` CLI hooks **executed** in `--no-interactive` sessions: a probe agent's marker files were written.
- `agentSpawn` **did not run** in `--no-interactive` mode: there was no marker file and Kiro reported no spawn output. It may still work in interactive sessions, but that was not verified.
- IDE `PostFileSave` hooks were **not** exercised from the CLI. They need Kiro IDE.

## Notes

- The IDE hooks and CLI hooks are **independent**. Saving a file in the IDE never triggers CLI agent hooks, and vice versa.
- `era-guard.json` and `gallery-demo-parity.json` both fire on `lib/eras.ts` saves. The command hook runs first (fast test signal), then the agent prompt runs for deeper review.
- The `postToolUse` CLI hook uses the 2.x `matcher: "write"` selector, which matches the `write` tool category (fs_write, fs_append). It is **not** a regex; it is an exact tool-category alias recognised by the CLI 2.x hook runner.
- None of the hook commands read or echo `.env` files or secrets.
