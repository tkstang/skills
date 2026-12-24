# Git Hooks

Automated git hooks for commit hygiene and pre-push verification. These are
**developer tooling** — they have no effect on the skills/plugins this repo
ships, which stay Node-stdlib-only with no install step.

## Available Hooks

- `commit-msg`: validates the message against Conventional Commits (`commitlint`).
- `pre-commit`: runs `lint-staged` (oxlint `--fix` + oxfmt `--write` on staged files), then the OAT drift check (`oat status --scope project --hook`). Fails closed with an actionable message if `pnpm` is not on `PATH`.
- `pre-push`: fast pre-flight (~3s) of cheap static checks — `pnpm run validate`, `build:check`, `type-check`, and the skill-version check (`scripts/validate-skill-versions.ts`, which requires a SKILL.md version bump for any affected authored or generated skill closure, and a plugin release version bump for any changed shipped plugin content, against `main`). The full Vitest suite and `smoke` run in CI, not here, to keep the hook fast. Fails closed with an actionable message if `pnpm` is not on `PATH`.
- `post-checkout`: runs `pnpm install --frozen-lockfile` in a new worktree, or when `pnpm-lock.yaml` changes between branches (skipped, not failed, if `pnpm` is not on `PATH`).

`pre-commit` carries OAT's marked drift-check block verbatim, so `oat` treats the
block as already present and leaves the managed hook in place. If OAT ever
rewrites it, restore the tracked file.

Linting/formatting is **incremental**: `lint-staged` only touches staged files,
so the (currently unformatted) rest of the repo is migrated as files are edited.
A one-time repo-wide `oxfmt` lands in a separate follow-up.

## Setup

`pnpm install` turns the hooks on, from the main checkout or any worktree. Its
`prepare` script runs `tools/install-hooks.mjs`, which sets `core.hooksPath` to
`tools/git-hooks`. All worktrees share that setting, and each runs the hooks from
its own branch.

pnpm skips `prepare` when dependencies are already up to date. To turn the hooks
on without reinstalling, run:

```bash
pnpm run prepare
```

## Skipping Hooks

Set `GIT_HOOKS=0` for one command. It does not skip setup.

```bash
GIT_HOOKS=0 git commit ...
```

## Hooks Not Running

`git config core.hooksPath` should print `tools/git-hooks`. If it prints nothing,
run `pnpm run prepare` on a current branch.

Installing on a branch from before `tools/install-hooks.mjs` removes the setting
for every worktree. Git then falls back to `.git/hooks`, so leave the old hook
files there until those branches are gone.
