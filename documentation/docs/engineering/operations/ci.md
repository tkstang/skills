---
title: 'CI & Quality Gates'
description: 'Know which checks run on PRs, main pushes, manual live-provider runs, and release tags.'
---

# CI & Quality Gates

The workflows distinguish deterministic repository checks from documentation
deployment and opt-in live-provider verification.

## What runs when

| Workflow                                                                                        | Trigger                                   | What it establishes                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Validate](https://github.com/tkstang/skills/blob/main/.github/workflows/validate.yml)          | Ready PRs and pushes to `main`            | Generated-output freshness, type checks, tests, structure validation, and mocked smoke behavior. One PR-only `static` job checks skill and plugin release versions, internal flags, commit conventions, and changed-file lint/format with named steps and shared setup. |
| [Docs CI](https://github.com/tkstang/skills/blob/main/.github/workflows/docs-ci.yml)            | PRs changing `documentation/**`           | The docs app builds at the `/skills` base path and passes its formatting check. It does not publish.                                                                                                                                                                    |
| [Deploy Docs](https://github.com/tkstang/skills/blob/main/.github/workflows/deploy-docs.yml)    | Manual dispatch or relevant `main` pushes | Builds a static export and publishes `documentation/out/` to GitHub Pages.                                                                                                                                                                                              |
| [Live Provider E2E](https://github.com/tkstang/skills/blob/main/.github/workflows/live-e2e.yml) | Manual dispatch only                      | Exercises the provider submit boundary against a real authenticated provider, spending real quota.                                                                                                                                                                      |
| [Release](https://github.com/tkstang/skills/blob/main/.github/workflows/release.yml)            | `consensus-v*` or `session-v*` tags       | Rebuilds, checks committed generated output, runs deterministic gates, and checks the selected plugin's version. It does not itself publish a GitHub Release.                                                                                                           |
| [Tag Main](https://github.com/tkstang/skills/blob/main/.github/workflows/tag-main.yml)          | Validate succeeding on a `main` push      | Tags the validated commit with the next patch release (`v0.1.2` → `v0.1.3`) so standalone installs can pin current `main`. Skips commits already tagged, not on `main`, or older than the newest release tag.                                                           |

The [Session Toolkit workflow](https://github.com/tkstang/skills/blob/main/.github/workflows/session-toolkit.yml)
also runs on PRs and `main` pushes. It packs current source once and tests the
same archive on Node 22.0.0 and 24, without requiring an unpublished version or
a matching release tag. The named input-selection step sets `relevant=true|false`
before toolchain setup; that output gates archive and installed-consumer checks.
PR archive and consumer checks skip only unrelated root
README/contributor/instruction files, the separate documentation app and Markdown
PJM notes; the [contributor input map](https://github.com/tkstang/skills/blob/main/CONTRIBUTING.md#session-toolkit)
names the exact paths. All other changes run full. Package-tag pushes and manual release retries instead
prepare and verify a clean source-bound release candidate; publication also
requires the release-enable setting and protected `npm` environment. See
[RELEASING.md](https://github.com/tkstang/skills/blob/main/RELEASING.md#session-toolkit-package)
for the release gates.

## Reproduce deterministic checks

From the repository root, with the documented Node and pnpm prerequisites:

```bash
pnpm install --frozen-lockfile
pnpm run build:check
pnpm run type-check
pnpm test
pnpm run validate
pnpm run smoke
```

Run `build:check` before repairing generated output so drift is visible. If the
change intentionally affects installation units, edit canonical source and
run `pnpm run build`, inspect the generated diff, then repeat the checks. See
[Generated installation units](../architecture/generated-runtime.md).

Draft PRs skip both Validate jobs, Docs CI and Session Toolkit archive/consumer jobs before runner allocation. All three normal PR workflows preserve their existing base-branch coverage and include `ready_for_review`. Opening, reopening,
synchronizing or marking a PR ready runs the eligible checks, with the Toolkit
input selection above still applied.
Title edits, body edits and base-branch changes start no run. After changing the
base branch of a ready PR, push a commit or close and reopen the PR to run the
checks against the new base. The workflows leave out the `edited` event on
purpose: a run whose jobs are all skipped becomes the newest Validate run on the
commit, and the ruleset on `main` then reports the required `static` check as
expected and blocks the merge. Draft runs use separate concurrency groups and
job-name expressions, so they cannot cancel pending checks or replace failed
verification with a skipped check. GitHub can display the raw name expression
for a skipped job; the normal verification names apply when those jobs run.
The `validate` job still runs on every push to `main`.

PR-only policies are additional gates, not implied by the command set above.
The local pre-push hook runs validate, build freshness, type checking, skill
versions, and internal flags; it deliberately does not run tests or smoke.
For their local behavior, see [Hooks & Safety](../contributing/development/hooks-and-safety.md)
and [Commit Conventions](../contributing/development/commit-conventions.md).
Repository lint/format checks are changed-file scoped; do not format the entire
tree to resolve a scoped PR failure.

## Workflow helpers

Keep triggers, permissions and job conditions in YAML. The helpers under
`scripts/ci/` and the Session Toolkit selector run directly with Node.
`pnpm run type-check` includes a separate check for erasable TypeScript.
Use current Node 22 LTS (22.18 or later on that line) or newer for local checks.

```bash
actionlint
pnpm run type-check:ci
pnpm exec vitest run tests/tooling/ci-workflows.test.ts tests/tooling/session-toolkit-selection.test.ts tests/release/versioning.test.ts tests/release/validate-script.test.ts
```

The static job verifies the exact PR checkout and shares its merge base with
the version, commit, lint and format checks. The two file checks read
NUL-delimited Git paths and exclude the roots listed by the generator. Plugin
release verification captures the same roots before rebuilding and checks
tracked drift afterward. The generator and plugin manifest checker still use
the installed `tsx` runtime.

Tag Main runs the helper from the trusted workflow revision on Node 26. It
fetches main and tags, checks ancestry and targets the SHA from the successful
Validate push even if main has advanced. The offline tests use a disposable
bare Git remote. Running the helper directly can push a real tag.
Keep `queue: max` so concurrent completions wait their turn. The actionlint
1.7.12 exception covers only that unrecognized key in Tag Main.

## Documentation build and deployment

The docs app has its own dependencies and lockfile, including its pinned OAT
CLI. To reproduce Docs CI:

```bash
pnpm --dir documentation install --frozen-lockfile
PATH="$PWD/documentation/node_modules/.bin:$PATH" oat docs check --target-dir documentation
NEXT_PUBLIC_BASE_PATH=/skills pnpm --dir documentation build
git diff --exit-code -- documentation/index.md
pnpm --dir documentation run docs:format:check
```

The build includes generated MDX and inventory steps. Docs CI regenerates the
committed `documentation/index.md` after the build and fails if it changed, so
commit the regenerated inventory with the pages that changed it. Inspect their
changes; never fix a generated inventory by hand. Also check the actual sidebar, links,
images, and light/dark rendering: a successful export is not a visual review.

GitHub Pages must be configured to use GitHub Actions. Docs CI runs on pull
requests that change `documentation/**`, the shared OAT config, or the Docs CI
workflow, and only checks; the separate deployment workflow publishes. Its push
filter includes changes under `documentation/**` and changes to the deployment
workflow itself.

## Live checks are opt-in

Ordinary tests use deterministic fixtures; the live submit test is skipped
unless its live guard is enabled. `pnpm run test:live-e2e` enables that guard
and requires an authenticated provider plus permission to spend quota.
`CONSENSUS_LIVE_SUBMIT_PROVIDER` selects the provider.

The checked-in manual workflow provisions Codex or Claude on its GitHub-hosted
runner. Selecting Cursor fails explicitly: it has no pinned provisioning path
there. Cursor verification needs a separately prepared, authenticated environment;
choosing the input does not automatically switch this workflow to a self-hosted
runner.

Static checks and live submit E2E still do not replace all installation,
permission, and workflow acceptance checks. Use
[Releases & Versioning](releases-and-versioning.md) for that boundary.
