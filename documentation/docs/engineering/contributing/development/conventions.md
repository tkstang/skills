---
title: 'Conventions'
description: 'Repository conventions: canonical skill owners, generated distributions, dependency-free runtime, metadata.version bumps, and worktree checks.'
---

# Conventions

## Bundled runtime needs no dependency install

Keep shipped runtime plugin code dependency-free and use Node standard library
APIs. Bundled skills/plugins run with no dependency install step; provider CLI
subprocesses are their external execution boundary.

The instruction-only `seshtk-cli` skill uses the separately installed
`@tkstang/session-toolkit` CLI for execution. It checks that prerequisite before
use and does not bundle or automatically install it. Explanations need no CLI.

## Dev tooling may take dependencies

**Developer tooling** (git hooks, commit linting, future formatters) may take
dependencies. Developer dependencies use **pnpm** (`packageManager` is pinned in
`package.json`; `pnpm-lock.yaml` is committed). Install with `pnpm install`; CI
runs `pnpm install --frozen-lockfile`. Never add runtime dependencies to shipped
skills.

## Canonical skill ownership and generated distributions

Every product skill is authored under `src/skills/<canonical-name>/`, including
its instruction file, resources, runtime source, and skill-owned tests.
`src/distributions.ts` declares which owners produce standalone output and which
plugins expose them under local names. Prompt-only skills need no empty runtime
or build manifest.

Run `pnpm run build` to regenerate complete committed installation units under
`plugins/` and `skills/`, and use `pnpm run build:check` or
`tests/tooling/generated-output-sync.test.ts` to catch inventory, content, and
mode drift. Never hand-edit generated instructions, resources, schemas, or
`.mjs` outputs.

Shared runtime imports are materialized into every installation unit that needs
them. A genuine workflow dependency is declared separately, checked before use,
and never auto-installed.

## Skill version-bump-on-edit

When you ship a behavior or content change to a skill, bump the quoted stable
SemVer at `metadata.version` in its canonical `src/skills/<name>/SKILL.md`.
That is the sole authored skill version; top-level `version` is rejected. Every
generated form inherits it. Plugin release versions are separate numbers with
their own bump rule, below.

Changed skills must bump their version. Any change under a canonical skill
directory (`src/skills/<name>/`) — `SKILL.md`, runtime source, tests,
references/assets, or build declaration — requires that skill's
`metadata.version` to increase. This is enforced by
`scripts/validate-skill-versions.ts`
(run `pnpm run validate:skill-versions -- --base-ref <ref>`), wired into the
PR-only `static` CI job and the local `pre-push` hook. Only
`skills/`, `plugins/*/skills/`, `.agents/skills/`, `.claude/skills/`, and
`.cursor/skills/` are generated payloads or mirrors; never treat them as
canonical sources.

The guard also attributes changes through declared source roots and generated
outputs. This fan-out is deliberately conservative rather than an exact
per-import graph:

| Changed surface                                                     | Version impact                                                                                                                         |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `src/skills/<owner>/`, including tests, resources, and `build.json` | Bump that canonical owner's `metadata.version`.                                                                                        |
| A declared shared or allowed source root                            | Bump every declaration that lists that root. For example, a `src/shared/transcript/` change affects each declared transcript consumer. |
| A declared generated output                                         | Bump its canonical owner; never fix the output directly.                                                                               |
| Plugin-shared `scripts/`, `agents/`, or `references/` output        | Conservatively bump every owner distributed through that plugin.                                                                       |
| Provider or marketplace release metadata only                       | Follow that plugin's independent release version; it does not by itself rewrite member skill versions.                                 |
| Any shipped file under `plugins/<name>/`                            | Raise that plugin's release version above the base (see below), in addition to any skill bump above.                                   |
| Clean-break rename                                                  | The current owner is compared with the historical owner mapping; no legacy payload is emitted.                                         |

### Plugin release bump-on-edit

Any change to a plugin's shipped content requires that plugin's provider-manifest
version to be strictly greater than at the base:

```bash
pnpm exec tsx scripts/bump-version.ts <x.y.z> --plugin <name>
```

Shipped content is everything under `plugins/<name>/`: generated `skills/**`
payloads, `scripts/`, `agents/`, `references/`, and the provider manifests
themselves. The plugin-root `AGENTS.md` (maintainer guidance) and `README.md`
(human package docs) and `.gitkeep` placeholders are exempt: no provider loads
them automatically as plugin components. A plugin with no manifest at the base is new and exempt. The
same validator enforces it, and the changelog rule applies to the new plugin
version. Provider-manifest agreement is checked by `pnpm run validate`. The rule
exists because Claude Code's `plugin update` compares manifest versions only, so
same-version content never reaches existing installs.

Always pass an explicit resolvable base to the validation command. Missing or
shallow history fails closed instead of fetching or silently skipping the
comparison.

## Session Toolkit CI selection

The archive job in `.github/workflows/session-toolkit.yml` runs
`scripts/select-session-toolkit-checks.ts` after its full checkout and an explicit
PR-only Node 26 setup. The helper uses native TypeScript and Node standard library APIs,
so selection needs no dependency installation. `pnpm run type-check` checks it
separately; native execution does not type-check. The archive verification runtime
and installed-consumer minimum remain separate workflow settings.

For PRs, the selector validates exact base/head commit SHAs and compares the
merge-base with the PR head. NUL-delimited paths preserve unusual filenames;
rename detection is disabled so both old and new paths are classified. Only
`README.md`, `CONTRIBUTING.md`, `AGENTS.md`, `documentation/` and Markdown files
under `.oat/repo/` can skip archive and installed-consumer checks. Unknown paths
run them. Invalid revisions or failed Git operations fail selection without
writing a skip result. Main pushes, package tags and manual retries run full
proof regardless of paths. A short workflow bridge emits that result without
invoking the helper for non-PR events, so manual retries can check out historical
release tags that predate this helper.

Run the focused CLI behavior tests with:

```bash
pnpm run test:vitest tests/tooling/session-toolkit-selection.test.ts
```

## Worktrees

After `git worktree add`, run `pnpm run worktree:init` in the new worktree to copy
local-only files (env, `.oat/config.local.json`, local/archived projects, MCP
configs), sync OAT local paths, install dependencies, and refresh
project provider views.

Run `pnpm run worktree:validate` for a full pre-merge check: it asserts a clean
tree, runs `test` + `validate` + `smoke`, and re-asserts cleanliness (catching
generated-file drift).
