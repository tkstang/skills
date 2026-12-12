# Contributing

This repo keeps authored skill ownership separate from generated installation
layouts and provider adapters.

## Rules

- Put every authored product skill in `src/skills/<canonical-name>/`, including
  its instructions, references, assets, runtime source, and skill-owned tests.
- Declare standalone and plugin membership in `src/distributions.ts`. A plugin
  may expose a short local name while the canonical/standalone name stays
  descriptive. For example, `src/skills/consensus-create` produces only the
  Consensus plugin-local `create` skill; `src/skills/phone-a-friend` produces
  both `phone-a-friend` forms.
- Treat `skills/` and `plugins/<plugin-name>/skills/` as generated installation
  units. Run `pnpm run build`; never hand-edit generated payloads.
- Keep plugin manifests plugin-root-relative; do not reference `.oat/` or generated local paths.
- Keep shipped skill/hook runtime code dependency-free. The public
  `packages/session-toolkit/` library/CLI may declare intentional npm runtime
  dependencies; this does not change existing skill prerequisites.
- Bundle shared runtime closure into each installation unit that needs it. A
  declared workflow dependency on another skill is different: check it early,
  give the canonical install link when missing, and never auto-install it.
- Use additive skill frontmatter for portable skills. Fields such as `allowed-tools` may appear when ignored fields are tolerated by other providers. Fields with conflicting provider semantics belong in provider-specific manifests.
- Use quoted stable SemVer in `metadata.version` as the sole authored skill
  version field. Plugin release versions are separate from member skill
  versions, but any change to a plugin's shipped content (everything under
  `plugins/<name>/` except its root `AGENTS.md`, `README.md` and `.gitkeep`
  placeholders) must raise that plugin's release version with
  `pnpm tsx scripts/bump-version.ts <x.y.z> --plugin <name>`. A skill change
  that regenerates a plugin payload needs both bumps.
- Treat cross-provider testing as a release requirement: validate Claude Code, Cursor, Codex Git/local, and `npx skills add` install paths before claiming support in docs or release notes.
- Update tests and `scripts/validate.ts` when changing repository invariants.
- Prefer clean breaks: do not add backward-compatibility machinery (aliases,
  wrapper commands, compatibility READMEs, legacy name maps, deprecated flags)
  without explicit user approval recorded in the same change.
- Add a `## [Unreleased]` entry to `CHANGELOG.md` in the same change whenever you
  bump a skill or plugin version or change user-facing behavior, naming the
  affected skills and their new versions.

## Verification

Use current Node 22 LTS or newer for development and tests. The native TypeScript
workflow helpers and tests need built-in type stripping (22.18+ on Node 22).
The shipped consumer floor stays 22.0.0. For workflow changes run `actionlint`
and `pnpm run type-check:ci`. See [CI & Quality Gates](documentation/docs/engineering/operations/ci.md)
for the offline Git tests and release boundaries.

Run:

```bash
pnpm run build
pnpm run type-check
pnpm run build:check
pnpm run test
pnpm run validate
pnpm run smoke
```

## Session Toolkit

The private root workspace includes only `packages/session-toolkit/`;
`documentation/` is separately locked and excluded. Build the public package
with `pnpm run build:toolkit`; root `build` and `type-check` include it. Root `test` builds its ignored
output before running the suite; build first for scoped CLI tests. Read
[package instructions](packages/AGENTS.md) and the
[package README](packages/session-toolkit/README.md) before editing it. Its
Node 22.0.0 consumer floor is separate from Node 24 release tooling.

The workflow step "Select archive and installed-consumer checks from PR inputs"
sets `relevant=true|false` before dependency installation. That output gates archive
verification and the installed-consumer jobs. PR archive selection skips only root `README.md`, `CONTRIBUTING.md` and
`AGENTS.md`, the separate `documentation/` app, and Markdown notes under
`.oat/repo/`. Every other path runs the full archive and installed-consumer
checks, including package source, build/release tooling, tests, package metadata,
shared config, runtime, lockfile and workflow inputs. The selector uses the actual
PR base/head and fails when comparison is unavailable; renamed files contribute
both paths. Main pushes, package tags and manual release retries always run full.

On PRs and ordinary `main` pushes, the `Session Toolkit` workflow packs current
source and checks the same downloaded archive on Node 22.0.0 and 24. Package-tag
pushes and manual release retries instead prepare a clean source-bound candidate
on Node 24 and verify it on both runtimes. Its publication job is separately gated by a protected `npm` environment and explicit repository
variable; only that job has OIDC write permission. For local development, use
`pnpm run release:toolkit:dry-run --out <new-directory>` and
`pnpm run toolkit:pack:check --archive <tarball> --node <node-executable>`.
For a release candidate, commit first, then use
`pnpm run release:toolkit:prepare --out <new-directory-outside-repo>` and
`pnpm run release:toolkit:verify --directory <candidate-directory>`.
See [Releasing](RELEASING.md#session-toolkit-package) for exact-archive review,
bootstrap and trusted-publication prerequisites. Preparation does not publish
or change consumer dependencies.
