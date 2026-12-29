# Developer tooling

This scope inherits the root `AGENTS.md`. Run commands below from the repository root. Scripts here build installation units, validate repository contracts, install standalone skills, probe provider behavior, and initialize worktrees. They are developer tooling; shipped runtime owners live under `src/`.

## Build and validation

- Read [Build & Distribution](../documentation/docs/engineering/architecture/generated-runtime.md) before changing build, packaging, or validation scripts. Inspect canonical source and `src/distributions.ts` first.
- For an existing-drift audit, run `pnpm run build:check` before `pnpm run build`. The check compares complete generated inventories, content, and modes without writing; the build replaces declared output after staging and validation.
- Preserve staged validation and owned-output replacement when editing `build-generated.ts` or `lib/packaging.ts`. Change canonical owners and declarations, then regenerate outputs; do not edit committed `skills/` or `plugins/*/skills/` payloads directly.
- Add focused tooling tests under `tests/tooling/` or the existing source owner. Verify the changed boundary with the relevant test and `pnpm run build:check` when distribution output is involved.

## GitHub Actions

- Follow the [public TypeScript workflow convention](https://github.com/tkstang/foundations/blob/main/conventions/git-ci-release.md#external-typescript-workflow-logic). The companion vault guide is `03 - Areas/Engineering/Conventions/CI/Writing GitHub Actions with TypeScript.md`. Keep events, permissions and step eligibility visible in YAML. Put decisions in dependency-free, erasable TypeScript under `scripts/ci/` with explicit `.ts` imports. The standalone selector below shares the Git checks.
- Run `pnpm run type-check:ci` (included in `pnpm run type-check`), `pnpm exec vitest run tests/tooling/ci-workflows.test.ts tests/tooling/session-toolkit-selection.test.ts tests/release/versioning.test.ts tests/release/validate-script.test.ts` and `actionlint`. Native execution needs Node 22.18+ on the 22 line. Keep installed `tsx` for the generator and manifest checker.
- Keep separate lint and format steps and pass the catalog's generated roots to both. On plugin tags capture roots before building, then check tracked drift and the selected plugin's manifests.
- Tag Main runs trusted workflow code on Node 26 and targets only the successful main push SHA. An unavailable commit fails verification. A known commit outside main is skipped. Test tagging exclusively against a disposable local remote. Keep `queue: max` and remove its file-specific actionlint exception when the linter understands it.

## Session Toolkit CI selection

- `select-session-toolkit-checks.ts` runs on a PR-only Node 26 setup after a full
  checkout, before dependency installation. Keep it dependency-free and erasable;
  `pnpm run type-check` checks its types separately.
- Preserve exact SHA validation, merge-base comparison and NUL-delimited paths
  covering both sides of renames. Unknown paths run full checks; failures write
  no output. Non-PR events emit `relevant=true` without the helper so historical
  tags remain retryable.
- Run `pnpm exec vitest run tests/tooling/session-toolkit-selection.test.ts`.
  This helper requires no skill/plugin version bump.

## Session Toolkit benchmark

Run `pnpm run build:toolkit` first on macOS or Linux. The benchmark cannot
prove that `seshtk` refuses duplicate sessions, so the discovery tests must
pass first. Run `tiny --check` after changing CLI output.

```sh
pnpm run test:vitest tests/release/session-toolkit-discovery.test.ts
bin=packages/session-toolkit/dist/bin.js
node scripts/benchmark-session-toolkit.mjs tiny "$bin" "$other_bin" --check
node scripts/benchmark-session-toolkit.mjs many
node scripts/benchmark-session-toolkit.mjs bytes "$bin" "$other_bin" --samples 6
```

Set `other_bin` to a second build with its dependencies. Synthetic presets
are `tiny` (24 files, 8 MiB), `many` (5000, 1600 MiB) and `bytes` (400, 1536 MiB
with a long tail). Override `--files` and `--mib` independently. `--keep`
retains the temporary home. An account `.sqliterc` prevents isolation.

After one warm-up per command and build, fresh processes alternate AB and BA
for an even number of rounds (default six). Check `issues` before comparing
pairs. Timed runs keep samples when checks fail or output differs. `--check`
runs once untimed and fails on either. Only read/index `data.capturedAt` and
search `data.diagnostics.elapsedMs` are excluded from byte comparisons.

## Session Toolkit release tooling

- `session-toolkit-package.ts` owns archive inventory/dependency inspection and
  isolated installed API/declaration/CLI proof. Its development dry run is not
  a clean release binding.
- `session-toolkit-release.ts` prepares clean HEAD/tree/version/notes-bound
  archives, verifies downloaded candidates and publishes only the validated
  tarball. Keep build/pack in preparation, never in publication; preserve actual
  tag/source checks and integrity-only registry idempotency.
- PR/main CI packs and validates the current archive without release preparation:
  an already published version and its existing tag must not block development.
  Package-tag/manual-release runs retain clean source/tag binding and publication
  dry runs; do not weaken those release gates to repair ordinary CI.
- Publication runs on Node 24/npm >=11.5.1 after the source is merged. Live
  account, protected-environment and enable settings are root-owned; follow
  RELEASING.md rather than treating local validation as publishing authority.

## Worktree scripts

- `pnpm run worktree:init` is a mutating bootstrap. It copies local environment files, local OAT config and projects, MCP configuration, and Claude local settings from the main worktree, then runs `pnpm install`. When `oat` is available, it may sync S3 archives (unless `SKIP_S3_ARCHIVE_SYNC=1`), syncs local paths for a separate worktree, and refreshes project provider views (never user-level ones). Run it only when that setup is needed; it is not a read-only inspection command.
- `pnpm run worktree:validate` runs the full pre-merge validation and expects a clean tree. See [Development conventions](../documentation/docs/engineering/contributing/development/conventions.md#worktrees) for the maintained worktree workflow.

## Done

Confirm the intended source and generated output boundaries, run focused verification, and leave no unintended file changes. Keep repository-wide version, changelog, and formatting policy in the root instructions.
