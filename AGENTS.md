<!-- OAT tools -->
## Tool Packs

- **Skills directory:** `.agents/skills/`
- **Discover available skills:** scan `.agents/skills/*/SKILL.md`
- **Refresh provider views:** `oat sync --scope all`
- **Update skills to latest versions:** `oat tools update`
- **User-scoped skills:** `~/.agents/skills/` (core, ideas, docs, utility, research, brainstorm packs installed at user scope)

### Installed Packs

- **core** — Diagnostics and documentation (oat-doctor, oat-docs) _(user scope)_
- **ideas** — Idea capture and refinement _(project + user scope)_
- **docs** — Documentation and instruction governance workflows _(project + user scope)_
- **workflows** — Project lifecycle (create, discover, plan, implement, review, complete)
- **utility** — Standalone utilities (skill authoring, maintainability review, code reviews) _(project + user scope)_
- **research** — Research, analysis, verification, and synthesis _(project + user scope)_
- **brainstorm** — Always-on brainstorming entry point with visual companion _(user scope)_
- **project-management** — Local backlog, roadmap, and reference doc management (oat-pjm-* skills)

### Workflow Execution Continuation

- This guidance applies only to OAT project lifecycle execution, such as `oat-project-implement`, and OAT project review/receive flows. It does not apply to non-OAT tasks or ad-hoc work outside the OAT project workflow.
- When executing an OAT project implementation or OAT project review workflow, do not stop at task boundaries, phase boundaries, or other clean checkpoints unless the configured HiLL checkpoint has been reached, a real blocker exists, or explicit user input is required.
- Status summaries, completed bookkeeping, and "clean boundary" pauses are not valid stop reasons. After updating tracking artifacts, continue execution until an allowed stop condition applies.
<!-- END OAT tools -->

<!-- OAT project-management -->
### Project Management

- Installed project-management tools provide capability; they do not prove that this repository adopted PJM.
- Run `oat pjm doctor --json` and inspect `adoption.state` before any PJM write.
- Repository planning and durable context live under `.oat/repo/`.
- Consult it when prioritizing or planning work, checking the backlog, starting or closing tracked work, or looking for established repository context.
- Start with `.oat/repo/AGENTS.md`; it routes to `pjm/` for active state and `reference/` for durable records.
- If adoption is absent or partial, stop and initialize it with `oat pjm init`.
<!-- END OAT project-management -->

<!-- OAT decisions -->
### Decision Records

- Durable repository decisions live under `.oat/repo/reference/decisions/`; read `.oat/repo/reference/decisions/AGENTS.md` before working with them.
- Before finalizing a durable repository decision, review `.oat/repo/reference/decisions/index.md` and any relevant records.
- When the user asks to record a durable decision or confirms a proposed capture, use `oat-pjm-decision` when that skill is installed; otherwise use `oat decision new`.
- Do not hand-edit the generated decision index; run `oat decision regenerate-index` after record changes or to resolve index conflicts.
- Run `oat pjm doctor --json` and inspect `adoption.state` before any decision write.
- If the decision surface is missing, repository adoption is absent or partial; stop and initialize it with `oat pjm init`.
<!-- END OAT decisions -->

## Repository Conventions

- For skill creation, revision, migration, or review, use
  [author-skill](src/skills/author-skill/SKILL.md). It is the canonical authoring
  guide; this repository's source, build, version, and verification conventions
  below supply its repository-specific requirements.
- Shipped runtime supports Node >=22. Use current Node 22 LTS or newer for
  development/tests; the workflow helpers and their tests need native TypeScript support.
- Keep shipped runtime plugin code dependency-free and use Node standard library APIs. Bundled skills/plugins run with no dependency install step; provider CLI subprocesses are their external execution boundary (consensus also runs `git` for its extended-provider working-tree check). The instruction-only `seshtk-cli` skill uses the separately installed `@tkstang/session-toolkit` CLI for execution and must check that prerequisite before use; it does not bundle or automatically install it. **Developer tooling** (git hooks, commit linting, future formatters) may take dependencies.
- Developer dependencies use **pnpm** (`packageManager` is pinned in `package.json`; `pnpm-lock.yaml` is committed). Install with `pnpm install`; CI runs `pnpm install --frozen-lockfile`. Never add runtime dependencies to shipped skills.
- Do not document provider support, marketplace availability, or skills.sh discovery as complete until the release checklist verifies the live provider path.
- Keep plugin-facing documentation accurate to source code and manifests; do not preserve stale workaround notes when the implementation contract changes.
- Codex plugin `interface.defaultPrompt` accepts at most three nonempty starter prompts, each at most 128 characters after whitespace normalization; Codex ignores longer entries. Keep manifest copy within those limits.
- When editing a canonical standalone-capable skill under `src/skills/` for local dogfooding, build its declared output before syncing a user-level install. Refresh the canonical copy at `~/.agents/skills/<skill-name>/` from the generated `skills/<skill-name>/` payload, verify provider-specific user skill entries such as `~/.claude/skills/<skill-name>` and `~/.cursor/skills/<skill-name>` resolve to that canonical install when present, then run `oat sync --scope user`.
- When you ship a behavior or content change to a skill, bump its sole authored version field: quoted stable SemVer at `metadata.version` in `src/skills/<name>/SKILL.md`. Top-level `version` is rejected. Generated standalone and plugin forms inherit the canonical skill version; plugin release versions are separate numbers with their own bump rule (see "Changed plugins must bump" below).
- Changed skills must bump their version. Any change under a canonical skill directory (`src/skills/<name>/`) — `SKILL.md`, runtime source, tests, references, assets, or build declaration — requires that skill's `metadata.version` to increase. This is enforced by `scripts/validate-skill-versions.ts` (run `pnpm run validate:skill-versions -- --base-ref <ref>`), wired into the PR-only `static` CI job and the local `pre-push` hook. Only `src/skills/` is authored product-skill source; `skills/`, `plugins/*/skills/`, `.agents/skills/`, `.claude/skills/`, and `.cursor/skills/` are generated installation or provider views.
- Changed plugins must bump their release version. Any change to a plugin's shipped content — anything under `plugins/<name>/` (generated `skills/**` payloads, `scripts/`, `agents/`, `references/`, provider manifests) except the plugin-root `AGENTS.md` and `README.md` and `.gitkeep` placeholders — requires that plugin's provider-manifest version to be strictly greater than at the merge-base: `pnpm tsx scripts/bump-version.ts <x.y.z> --plugin <name>`. A plugin with no manifest at the base is exempt. Claude Code's `plugin update` is version-keyed, so a same-version content change never reaches existing installs. The same `validate-skill-versions.ts` check enforces it; `pnpm run validate` enforces that a plugin's provider manifests agree. A skill bump that regenerates a plugin payload therefore needs both bumps.
- Keep user-level installs current (start-of-work pull). The authoritative user-level install (`~/.agents/skills/<name>/` and its provider mirrors `~/.claude/skills/`, `~/.cursor/skills/`) should track `main`, not in-progress branches. Before starting work that depends on a shipped skill/plugin, check whether the user-level install's version matches `main`; if it is behind, refresh it from `main` first. Land version bumps in `main` before refreshing the global install — never push a branch's bumped version machine-wide pre-merge. (Exception: while actively dogfooding a skill change locally, sync the branch version per the dogfooding convention above, then reconcile to `main` after merge.) This check is meaningful only because skill and plugin version bumps are enforced on edit — content can otherwise drift with no version change, the exact failure that motivated this convention. A pull refreshes the checkout but not what a marketplace-installed plugin loads: Claude Code and Codex each copy the plugin tree into their own pinned cache, and Cursor clones the marketplace by git URL from the **pushed** repo. After a pull, refresh each marketplace install explicitly; a Cursor run started with `--plugin-dir` reads the checkout directly and needs only a new run. `claude plugin update` reporting `already at the latest version` confirms the plugin release version matches, which is not the same as the content being current — for an install made from an unmerged branch or a local checkout with uncommitted changes, compare the installed payload against the expected generated one before reinstalling. See [Updating an install](documentation/docs/user-guide/installation.md#updating-an-install) for the per-provider commands and their failure modes.
- Generated installation units come from canonical owners under `src/skills/`, shared runtime under `src/shared/`, plugin source under `src/plugins/`, and declarations in `src/distributions.ts`. Run `pnpm run build` to regenerate committed payloads under `plugins/` and `skills/`; `pnpm run build:check` checks complete inventories, content, and modes without repairing them. Never hand-edit generated instructions, resources, or runtime. Collaboration's canonical `.mjs` entrypoints under `src/skills/session-observer-collab/src/` are bundled; adjacent `.d.mts` declarations are build-time inputs, not shipped files.
- Before adding material complexity for a speculative failure mode or unconfirmed future need, explain the concrete problem, evidence that it matters, simpler alternatives, and implementation and maintenance cost, then get the user's buy-in. This applies to production code, tests and fixtures, and operational safeguards. Do not silently expand scope for theoretical robustness, flexibility, or scale. Ordinary regression tests, required checks, and established correctness, security, and durability requirements still apply.
- Do not add backward-compatibility machinery — aliases, wrapper scripts or commands, compatibility READMEs, legacy name maps, deprecated flags kept for old callers, or migration notes in user-facing docs — without explicit user approval recorded in the same change. This repository prefers clean breaks: rename or remove, update every reference, and say so in the changelog. When compatibility is approved, name what it protects and when it can be removed.
- Keep `CHANGELOG.md` current in the same change: any PR that bumps a canonical skill `metadata.version`, changes a plugin release version, or changes user-facing behavior adds an entry under `## [Unreleased]` (Added / Changed / Fixed / Removed) naming the affected skills and their new versions. At release, the maintainer moves the Unreleased entries under the new version heading with its date. A version bump without a changelog entry is a review finding, enforced by `pnpm run validate:skill-versions`.
- Before changing source or colocated tests, read [`src/AGENTS.md`](src/AGENTS.md). For build/packaging/validation tooling under `scripts/`, read [Generated installation units](documentation/docs/engineering/architecture/generated-runtime.md); preserve staged validation, owned-output replacement, and non-mutating freshness checks. Plugin roots also contain maintained manifests and docs: they are not wholesale disposable build directories.

## OAT Tooling Skill Internal Flag

The `.agents/skills/**` directory holds `oat sync`-generated mirrors of upstream
OAT tooling skills. These are framework tooling, **not** public installable
skills, so every `.agents/skills/**/SKILL.md` must carry `metadata.internal: true`
— that is the flag the `npx skills` CLI honors to drop a skill from normal
discovery (it reappears only under `INSTALL_INTERNAL_SKILLS=1`). Because those
files are regenerated by `oat tools update` / `oat sync`, the flag is re-applied
by an idempotent in-repo script and guarded by a gate instead of hand-edited.

**Runbook — after refreshing tooling:**

1. `oat tools update` — pull the latest OAT tooling skills (regenerating
   `.agents/skills/**` can drop the flag).
2. `pnpm tsx scripts/apply-internal-flags.ts` — re-stamp `metadata.internal: true`
   on every `.agents/skills/**/SKILL.md` that lacks it. Idempotent; it skips the
   symlinked `session-observer` entry (a public product skill that must stay
   publicly discoverable).
3. `oat sync` — propagate the canonical skills to the provider mirrors
   (`.claude/skills`, `.cursor/skills`).

**Enforcement:** `pnpm run validate:internal-flags` runs in CI (the PR-scoped
`static` job in `.github/workflows/validate.yml`) and in the local
`pre-push` hook, so a missing flag cannot merge to `main`. If the gate fails,
run step 2 and re-commit the stamped files.

Do **not** add this flag to canonical or generated product skill payloads under
`src/skills/`, `skills/`, or `plugins/*/skills/`; those are intended public
entries. The apply script targets only OAT tooling mirrors and skips the
symlinked product entry automatically.

## Commits

- Commit messages and PR titles follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): subject` (e.g. `feat(consensus): add parallel_revision mode`, `fix(p07-t05): persist routing metadata`, `docs: update README`). Common types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `ci`, `build`, `perf`.
- Commit your work, and keep commits atomic: one logical change per commit, each leaving the tree buildable with its generated payloads, tests, and docs alongside the source they belong to. Split unrelated changes (a new skill, a tooling fix, an instruction edit) into separate commits instead of one end-of-task commit.
- This is enforced locally by the `commit-msg` git hook (`commitlint`) and in CI on pull requests. Hooks install automatically on `pnpm install`; manage them with `pnpm hooks:status` / `pnpm hooks:disable-all`, or bypass a single commit with `git commit --no-verify`. Set `GIT_HOOKS=0` to skip hook setup entirely (CI/Docker).

## Worktrees

- After `git worktree add`, run `pnpm run worktree:init` in the new worktree to copy local-only files (env, `.oat/config.local.json`, local/archived projects, MCP configs), sync OAT local paths, install dependencies, and refresh project provider views.
- Run `pnpm run worktree:validate` for a full pre-merge check: it asserts a clean tree, runs `test` + `validate` + `smoke`, and re-asserts cleanliness (catching generated-file drift).

## Linting & Formatting

- JS and Markdown are linted with **oxlint** (`pnpm lint`) and formatted with **oxfmt** (`pnpm format`; `pnpm format:check` to verify). Config: `.oxlintrc.json`, `.oxfmtrc.json`.
- Adoption is **incremental**: the `pre-commit` hook runs `lint-staged` over staged files only, and CI lints/format-checks only the files a PR changes. The repo has not yet been formatted wholesale; a one-time repo-wide `oxfmt` is a planned follow-up. Until then, do not run `pnpm format` across the whole tree in unrelated PRs.
- Never lint/format generated, OAT-synced, or agent-instruction files: generated installation outputs from `scripts/build-generated.ts`, `.agents/**`, `.claude/skills/**`, `.cursor/skills/**`, `.claude/rules/**`, `.cursor/rules/**`, and `AGENTS.md` at every level. The root `AGENTS.md` carries an `oat sync`-regenerated `<!-- OAT tools -->` block that oat sync does not keep oxfmt-clean, so formatting it fights the generator. `.oxfmtrc.json` and `.oxlintrc.json` `ignorePatterns` cover the generated distribution outputs with globs (`skills/**`, `plugins/*/skills/**`, and the two generated `plugins/consensus/scripts/*.mjs` bundles by path), not one entry per skill; JSON config files cannot import TypeScript. The `covers generated roots in static lint and format configs` case in `tests/tooling/generated-output-sync.test.ts` checks that every generated output root matches some pattern in both configs and that no pattern matches authored paths such as `src/skills/**`. A shared `--ignore-path` file is not an option: oxlint ignores the leading-slash anchor there, so `/skills/` would also exclude `src/skills/`. `.lintstagedrc.mjs` and the CI `oxfmt --check` / `oxlint` helper in `scripts/ci/changed-files.ts` derive their exclusions from the distribution catalog directly. Import rewrites are derived from each source file's actual relative imports rather than hand-transcribed per output.
- oxlint/oxfmt are **dev tooling** — they do not touch what shipped skills run.

## Verification

- Before editing workflows or CI helpers read [workflow tooling](scripts/AGENTS.md#github-actions) and the [TypeScript workflow convention](https://github.com/tkstang/foundations/blob/main/conventions/git-ci-release.md#external-typescript-workflow-logic). Run `pnpm run type-check:ci` and `actionlint` from the root.
- Validate CI runs for ready PRs across the existing base branches, including `ready_for_review`, and for pushes to `main`. Title edits, body edits and base retargeting start no run; after retargeting, push or close and reopen the PR. Keep `edited` out of the PR workflow triggers: an all-skipped run makes the required `static` check read as expected and blocks the merge. Draft PRs skip its jobs and use unique non-cancelling PR run groups so they cannot replace active verification. Docs CI and Session Toolkit archive/consumer jobs use the same ready-PR policy, while Toolkit tag and manual release gates remain separate. The PR-only `static` job shares setup across named policy checks. Session
  Toolkit PR archives and installed consumers skip only known unrelated root
  guidance, the separate documentation app and Markdown PJM notes. The selector
  validates the exact PR base/head and classifies both sides of renames; unknown
  paths run full. Main, package-tag and manual release gates always run in full.
  See [scripts/AGENTS.md](scripts/AGENTS.md#session-toolkit-ci-selection) for the
  selector's runtime and historical-tag constraints.
- Agent instructions are still true: update or create covering instructions in the same PR when changing commands, directories, conventions, workflows, version pins, or known footguns; follow **Keeping instructions current**.
- Update relevant human docs describing changed behavior in the same PR: `README.md`, `CONTRIBUTING.md`, `RELEASING.md`, and the relevant pages under `documentation/docs/` as applicable.

- Run `npm test` (or `pnpm run test`) for the full Vitest suite.
- Run `pnpm run build:check` to verify complete generated installation units match canonical inputs.
- Run `npm run validate` for repository structure, manifest, and docs invariants.
- Run `npm run smoke` for the mocked end-to-end consensus wrapper flow.
- Run `pnpm run test:live-e2e` as the opt-in live-provider gate (requires an authenticated provider CLI and spends real API quota; see `RELEASING.md`).

## Keeping instructions current

- Treat instructions as code. Before editing, check root `AGENTS.md`, changed-directory ancestor `AGENTS.md` files, and any matching `.agents/rules/` globs. Fix or delete false commands, paths, version pins, flags, workflows, and ownership claims; use `git grep -n -F -e '<old-name>' -- '*AGENTS.md' '.agents/rules/'` to find leftovers.
- Keep repo-wide facts short here. Create nested instructions only for distinct commands, runtimes, or footguns; put cross-directory guidance in `.agents/rules/<topic>.md` with exact matching globs and a read-before-edit direction.

  When creating, renaming, removing, or re-scoping instructions, maintain useful routing and canonical rule scopes in **Instruction routing and references** below. Record durable facts, not task notes or guesses.
- Canonical rules generate provider views; after rule changes run `npx @open-agent-toolkit/cli sync --scope project` and commit tracked generated views with `.oat/sync/manifest.json`. Preserve ignored-output policy. Codex has no generated rule views, so the routing below must expose each canonical rule's exact globs and tell readers to read it before editing matching files.
- The PR description lists created/updated instruction files, or says "No instruction changes needed".

## Instruction routing and references

Read the relevant entrypoint before editing its area; ordinary directory inheritance applies. No canonical `.agents/rules/` files currently exist.

- [Source](src/AGENTS.md), [repository tests](tests/AGENTS.md), and [developer tooling](scripts/AGENTS.md) cover their respective owners; [consensus plugin](plugins/consensus/AGENTS.md) distinguishes maintained plugin surfaces from generated payloads.
- [Documentation](documentation/AGENTS.md) governs the docs app; [repository planning](.oat/repo/AGENTS.md) routes to backlog and reference instructions. Generated skill/provider mirrors and shipped payload examples are not repository governance.

- `README.md` — repo overview, layout, and install paths.
- `CONTRIBUTING.md` — contribution workflow.
- `RELEASING.md` — release checklist and provider-path verification.

## Using OAT PJM

This repo tracks work in a file-backed backlog at `.oat/repo/pjm/backlog/`
(roadmap and current-state live alongside it under `.oat/repo/pjm/`).

- Before starting non-trivial work, check whether an open backlog item already
  covers it (`.oat/repo/pjm/backlog/index.md`).
- If your change satisfies an open backlog item's acceptance criteria — even a
  small doc or chore commit made outside an OAT project lifecycle — close and
  archive that item in the same commit/PR, following the **Backlog Lifecycle**
  in `.oat/repo/pjm/AGENTS.md`.
- Offer to capture genuinely new follow-up work as a backlog item
  (`oat-pjm-add-backlog-item`) rather than leaving it in chat.

<!-- OAT docs -->
## Documentation

- **Docs root:** `documentation`
- **Framework:** Fumadocs (Next.js + MDX)
- **Docs source index:** `documentation/docs/index.md`
- **Generated index:** `documentation/index.md` — regenerated by `oat docs generate-index`; do not hand-edit.
<!-- END OAT docs -->

The docs site is the repo's most complete reference (the README is only an entry
point). It is organized into two audience trunks — start at
[`documentation/docs/index.md`](documentation/docs/index.md):

- **User Guide** (`documentation/docs/user-guide/`) — install, use, and configure
  the consensus and session plugins and the standalone skills.
- **Engineering** (`documentation/docs/engineering/`) — architecture, the
  generated-runtime build contract, repository layout, and contributing.

**Authoring or restructuring docs?** Read
[`documentation/AGENTS.md`](documentation/AGENTS.md) first — it is the docs-app
authoring contract (the `## Contents` navigation rules, the `.md`-link
convention, and the generated-index discipline). Project documentation targets
this site via `oat-project-document`, not the README.
