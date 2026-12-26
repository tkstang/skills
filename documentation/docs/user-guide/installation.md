---
title: 'Installation'
description: 'Install the consensus or session plugin, choose optional standalone skill forms, and check prerequisites and release evidence.'
---

# Installation

The supported development path is **local marketplace installation from this
checkout**. The repo root contains provider marketplace entries for two
independently versioned plugins:

- `consensus` — peer workflows plus plugin-local `observer` and
  `observer-collab`.
- `session` — plugin-local `messaging`, `retro`, `evidence-search`, `handoff`,
  `export-transcript`, `search`, `reorient`, `fork-to-destination`, `seshtk-cli`,
  `align`, `debrief`, `sitrep`, `next-steps`, `explain-options`, `must-we`, `catch-up`, and `kim`.

Run the commands below from the repository root. Choose a plugin or a declared
standalone form; installing both forms of the same skill may expose duplicate
host entries, and co-installation has not been verified across providers.

> Published Git / marketplace discovery (e.g. skills.sh) is not a release claim
> until indexing is verified after publication; local install is the supported
> v0.1 path.

## Install matrix

### Claude Code

```bash
claude plugin marketplace add "$PWD" --scope user
claude plugin install consensus@skills --scope user
claude plugin details consensus

# Session is a separate install and release boundary.
claude plugin install session@skills --scope user
claude plugin details session
```

### Codex

```bash
codex plugin marketplace add "$PWD"
codex plugin add consensus --marketplace skills
codex plugin list | rg 'consensus@skills'

# Session is a separate install and release boundary.
codex plugin add session --marketplace skills
codex plugin list | rg 'session@skills'
```

### Cursor Agent

```bash
cursor agent --plugin-dir "$PWD/plugins/consensus"
# or load the session plugin for that run:
cursor agent --plugin-dir "$PWD/plugins/session"
```

`--plugin-dir` is session-scoped: the plugin loads for that run only and
**installs nothing** — no plugin state is written under `~/.cursor/plugins/`.
The run still writes ordinary session state elsewhere under `~/.cursor/`
(chat transcript, `projects/`, `cli-config.json`, telemetry cache), as any
cursor-agent run does, so do not treat the directory as untouched. Verified on
cursor-agent 2026.09.18-9a7762b: a `--plugin-dir` run modified six files under
`~/.cursor/` and none under `~/.cursor/plugins/`. (`cursor agent`,
`cursor-agent`, and `agent` are interchangeable entry points.)

Cursor Agent does expose `cursor agent plugin marketplace add|list|remove|update`,
but `add` indexes a **git repository URL**, not a local path — so the `"$PWD"`
local-marketplace pattern used for Claude Code and Codex does not apply here.
Adding a marketplace only makes the plugin discoverable; there is no
`plugin install` verb on the CLI, and installing is done from the interactive
plugin picker.

Cursor Agent also lists plugins that **Claude Code** has enabled, tagged
`(Claude Code)` and matching the `enabledPlugins` entries in
`~/.claude/settings.json`. On a machine where consensus is installed for Claude
Code, Cursor Agent picks it up with no separate Cursor install and no
`--plugin-dir` flag. Re-confirmed on cursor-agent 2026.09.18-9a7762b: with
`consensus@skills` and `session@skills` enabled in `~/.claude/settings.json`,
the Cursor plugin picker lists both tagged `(Claude Code)`. Treat it as current
behavior rather than a guaranteed contract, and prefer `--plugin-dir` on
machines without a Claude Code install.

The session plugin has passed static packaging and isolated export execution.
Its live provider discovery and permission behavior remain unverified, so these
commands are local release-candidate instructions rather than a published
availability claim.

> If `skills` is already configured as a marketplace from a different local
> checkout, provider CLIs may reject adding this checkout under the same
> marketplace name. Remove or update the existing local marketplace first.

## Prerequisites

- Node.js 22 or newer.
- `seshtk-cli` (standalone or Session member): the external
  `@tkstang/session-toolkit` CLI for execution, with verified baseline 0.3.0.
  Installing the skill/plugin does not install this package. The skill checks
  version, schema, and required capabilities; it never downloads, installs, or
  upgrades without authorization. Explanations need no CLI installation. See the
  [Seshtk CLI guide](skills/seshtk-cli.md#prerequisites) for the pinned npm command.
- `session-evidence-search` (standalone or Session `evidence-search`): the same CLI, 0.3.0 or
  newer, for listing and reading sessions. Without it the skill stops.
- `catch-up` (standalone or Session member), optional: the same CLI, 0.2.0 or
  newer, lets it page back through a session's transcript when the history it
  needs has dropped out of view. Without it, `catch-up` works from the visible
  context and says what it could not recover.
- Consensus plugin workflows: the generated consensus CLI from the plugin,
  used for provider inventory, preflight, and peer invocation. Standalone
  `phone-a-friend` and `delegate` each bundle their own helper; standalone
  `consensus-review` carries its own review runtime. These standalone skills do
  not need the plugin installed.
- Provider-backed workflows: authenticated local provider CLIs for the selected
  peers. The first supported provider floor is `claude`, `codex`, and `cursor`;
  these external CLIs are not bundled.
- `observer-collab` / `session-observer-collab`: the `session-observer`
  workflow must be present, either as standalone `session-observer` or as the
  consensus plugin-local `observer`. The collaboration skill checks the local
  inventory and stops with the canonical install link when neither identity is
  available; it never installs the dependency automatically.

The consensus wrappers invoke peers through their generated provider helper.
Review uses its own bundled review runtime. There is no alternate backend
selector in v0.1.

Shared TypeScript/runtime imports are a packaging concern rather than an
installed-skill prerequisite. The build materializes each skill's shared runtime
closure into its standalone or plugin installation unit, so installed payloads
do not import a sibling skill, this checkout, or developer dependencies.

## Install one standalone skill

### First-party installer

The first-party installer requires Node.js 22 or newer and Git. It reads only
the generated `skills/<name>/` payload at the exact tag selected by `--ref`.
The default repository is `https://github.com/tkstang/skills.git`; an optional
`--repository` accepts another Git URL or a local tagged repository.

`--skill`, `--agent`, `--scope`, and `--ref` are required. There is no default
scope. Project scope writes beneath your physical current directory; user
scope writes beneath `HOME`.

`v0.1.2` is the pinned example below. A commit on `main` that passes
validation gets the next patch tag unless a newer tag already covers it, so use the newest `vX.Y.Z` tag for current
skills. Tags are not tested live with each provider. Use that release's
checkout, including both `install.sh` and `scripts/install-standalone.mjs`:

```bash
mkdir skills-installer
git -C skills-installer init --quiet
git -C skills-installer remote add origin https://github.com/tkstang/skills.git
git -C skills-installer fetch --no-tags --depth=1 origin refs/tags/v0.1.2
git -C skills-installer checkout --detach --quiet 'FETCH_HEAD^{commit}'
INSTALLER="$PWD/skills-installer/install.sh"
cd /path/to/your/project
```

Choose one command for the host and scope you intend to install. For project
scope, run it from the project that should receive the skill:

```bash
bash "$INSTALLER" --skill next-steps --agent codex --scope project --ref v0.1.2
bash "$INSTALLER" --skill next-steps --agent claude-code --scope project --ref v0.1.2
bash "$INSTALLER" --skill next-steps --agent cursor --scope project --ref v0.1.2
bash "$INSTALLER" --skill next-steps --agent amp --scope project --ref v0.1.2
```

User scope is a deliberate operator action that writes to the selected host's
directory under your real `HOME`. Choose it only when you want the skill
available across projects:

```bash
bash "$INSTALLER" --skill next-steps --agent codex --scope user --ref v0.1.2
bash "$INSTALLER" --skill next-steps --agent claude-code --scope user --ref v0.1.2
bash "$INSTALLER" --skill next-steps --agent cursor --scope user --ref v0.1.2
bash "$INSTALLER" --skill next-steps --agent amp --scope user --ref v0.1.2
```

| Host        | Directory beneath the selected root | Printed invocation                                                    |
| ----------- | ----------------------------------- | --------------------------------------------------------------------- |
| Codex       | `.agents/skills/next-steps/`        | `$next-steps`                                                         |
| Claude Code | `.claude/skills/next-steps/`        | `/next-steps`                                                         |
| Cursor      | `.cursor/skills/next-steps/`        | `next-steps`, with skill inventory guidance                           |
| Amp         | `.agents/skills/next-steps/`        | Ask Amp to use the `next-steps` skill, with discovery/reload guidance |

Amp uses `.agents/skills/next-steps/` at project scope and
`~/.agents/skills/next-steps/` at user scope, sharing the same destinations as
Codex. An existing shared install is refused rather than replaced unless you
add `--update` (see [Updating a standalone skill](#updating-a-standalone-skill)).
[Official Amp skill documentation](https://ampcode.com/docs/customize/skills)
lists these discovery roots. User discovery can be disabled by
`amp.skills.disableGlobalAgentsSkills`, and a same-name skill from
`~/.config/agents/skills/` takes precedence over the shared user root.

For Amp, ask it to use the `next-steps` skill. Inspect `amp skills list` from
the selected project, then start a fresh thread or ask Amp to reload skills.
Running the list command in another shell does not reload an existing thread.
This selector copies a payload; it does not certify Amp discovery, live
execution, or Amp support in a skill's provider-specific runtime.

For account-wide personal or workspace publication, use [Amp Hosted Skills](getting-started/amp-hosted-skills.md).
Those hosted repositories are separate from this installer's project and user roots.

The installer writes only the selected discovery directory, plus, with
`--update`, a temporary `.standalone-staging-<skill>-*` directory and a
`.standalone-backups/` directory beside `skills/` in the same host directory.
It does not create
cross-provider mirrors or run `oat sync`. It requires a generated `SKILL.md`
and copies the whole payload, including runtime and resources. It never falls
back to `src/skills/` and never builds or executes the selected source.

An existing destination is refused, including a symlink or a previous partial
install, unless you add `--update`. Symlinked provider ancestors are always
refused. A failure after reserving a new
destination retains the partial directory with `.standalone-install-incomplete`
and reports its path. Inspect that exact directory and preserve anything you
need before deliberately moving or removing it to retry. The installer never
automatically deletes a partial destination.

### Updating a standalone skill

Add `--update` to the same command with the newer tag to replace an existing
copy of the skill:

```bash
bash "$INSTALLER" --skill next-steps --agent codex --scope user --ref v0.1.3 --update
```

`--update` replaces only a real directory whose `SKILL.md` names the same
skill; it refuses a symlink or a directory holding a different skill. It
writes and verifies the new copy beside `skills/`, moves the old copy to
`<host>/.standalone-backups/<skill>-<timestamp>/`, and moves the new copy into
place. Backups are never deleted automatically. When the installed copy
already matches the tag, nothing changes. Any tag is accepted, so an older
tag replaces a newer copy. Local edits in the old copy are not merged; they
remain only in the backup. Without an existing copy, `--update` installs
normally.

Success reports the selected tag, scope, verified path, and invocation. The
installer resolves the exact tag and verifies copy fidelity by comparing every
payload path, SHA-256 of its bytes, and executable mode. This is not signed-tag
verification or independent release attestation. It also does not prove
fresh-session discovery or live behavior. Start a fresh host session, check
its skill inventory, and try the bounded request in
[Getting Started](getting-started/index.md) when live verification is authorized.

Automated installer tests use local tagged repositories, temporary project
roots, and a temporary `HOME`. Real user-level installation and live host
acceptance require separate operator authorization; passing these tests does
not perform either step.

### Skills CLI

Run this from the project where you want the skill available. This example
installs the generated Next Steps payload for Codex:

```bash
npx skills add https://github.com/tkstang/skills/tree/main/skills/next-steps --agent codex
```

Use `--agent claude-code` or `--agent cursor` for those hosts. The
[Skills CLI](https://github.com/vercel-labs/skills#install-a-skill) defaults to
project scope; review the installer confirmation and avoid `--global` unless
you want a user-wide install. This direct source URL does not depend on a
skills.sh search listing.

For a local checkout, replace the URL with the absolute path to the generated
payload, such as `/path/to/skills/skills/next-steps`. Do not install from
`src/skills/`: executable owners need their generated runtime and resources.

Verify the installer lists the intended skill and target agent, then start a
fresh agent session and check its skill inventory. Try the bounded request in
[Getting Started](getting-started/index.md). A successful file install alone
does not establish fresh-session discovery or live workflow behavior.

## Standalone catalog

Only skills explicitly declared for standalone output have a generated directory
under `skills/`:

| Canonical standalone name         | Plugin-local form             | Source link                                                                                         |
| --------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------- |
| `babysit-pr`                      | none                          | [standalone source](https://github.com/tkstang/skills/tree/main/skills/babysit-pr)                  |
| `land-pr` (requires `babysit-pr`) | none                          | [standalone source](https://github.com/tkstang/skills/tree/main/skills/land-pr)                     |
| `align`                           | session `align`               | [standalone source](https://github.com/tkstang/skills/tree/main/skills/align)                       |
| `agent-messaging`                 | session `messaging`           | [standalone source](https://github.com/tkstang/skills/tree/main/skills/agent-messaging)             |
| `author-skill`                    | none                          | [standalone source](https://github.com/tkstang/skills/tree/main/skills/author-skill)                |
| `debrief`                         | session `debrief`             | [standalone source](https://github.com/tkstang/skills/tree/main/skills/debrief)                     |
| `sitrep`                          | session `sitrep`              | [standalone source](https://github.com/tkstang/skills/tree/main/skills/sitrep)                      |
| `reorient`                        | session `reorient`            | [standalone source](https://github.com/tkstang/skills/tree/main/skills/reorient)                    |
| `next-steps`                      | session `next-steps`          | [standalone source](https://github.com/tkstang/skills/tree/main/skills/next-steps)                  |
| `explain-options`                 | session `explain-options`     | [standalone source](https://github.com/tkstang/skills/tree/main/skills/explain-options)             |
| `must-we`                         | session `must-we`             | [standalone source](https://github.com/tkstang/skills/tree/main/skills/must-we)                     |
| `catch-up`                        | session `catch-up`            | [standalone source](https://github.com/tkstang/skills/tree/main/skills/catch-up)                    |
| `kim`                             | session `kim`                 | [standalone source](https://github.com/tkstang/skills/tree/main/skills/kim)                         |
| `session-evidence-search`         | session `evidence-search`     | [standalone source](https://github.com/tkstang/skills/tree/main/skills/session-evidence-search)     |
| `session-retro`                   | session `retro`               | [standalone source](https://github.com/tkstang/skills/tree/main/skills/session-retro)               |
| `session-observer`                | consensus `observer`          | [standalone source](https://github.com/tkstang/skills/tree/main/skills/session-observer)            |
| `session-observer-collab`         | consensus `observer-collab`   | [standalone source](https://github.com/tkstang/skills/tree/main/skills/session-observer-collab)     |
| `session-handoff`                 | session `handoff`             | [standalone source](https://github.com/tkstang/skills/tree/main/skills/session-handoff)             |
| `session-export-transcript`       | session `export-transcript`   | [standalone source](https://github.com/tkstang/skills/tree/main/skills/session-export-transcript)   |
| `session-fork-to-destination`     | session `fork-to-destination` | [standalone source](https://github.com/tkstang/skills/tree/main/skills/session-fork-to-destination) |
| `seshtk-cli`                      | session `seshtk-cli`          | [standalone source](https://github.com/tkstang/skills/tree/main/skills/seshtk-cli)                  |
| `session-search`                  | session `search`              | [standalone source](https://github.com/tkstang/skills/tree/main/skills/session-search)              |
| `complexity-review`               | none                          | [standalone source](https://github.com/tkstang/skills/tree/main/skills/complexity-review)           |
| `phone-a-friend`                  | consensus `phone-a-friend`    | [standalone source](https://github.com/tkstang/skills/tree/main/skills/phone-a-friend)              |
| `delegate`                        | consensus `delegate`          | [standalone source](https://github.com/tkstang/skills/tree/main/skills/delegate)                    |
| `consensus-review`                | consensus `review`            | [standalone source](https://github.com/tkstang/skills/tree/main/skills/consensus-review)            |

Qualified invocation syntax depends on the host. Claude Code and Codex include
the plugin namespace; Cursor's local `--plugin-dir` load exposes the local name
without a universal namespace promise. Standalone `phone-a-friend` and
`delegate` use the same names as their plugin-local forms, but no plugin namespace.

## Updating an install

Claude Code and Codex install this repo as a **local directory marketplace**, so
each installed plugin tracks your checkout rather than a published release. A
pull is the first step, but on its own it does not change what a provider loads:

```bash
git -C /path/to/skills pull
```

What the pull is enough for depends on how the plugin was installed:

- **Marketplace installs** (Claude Code, Codex, and Cursor marketplace entries)
  copy the plugin tree into a per-provider cache and pin that copy. These need
  the explicit refresh commands below.
- **Cursor `--plugin-dir`** loads from your checkout for that run only and
  installs nothing under `~/.cursor/plugins/`, so the pull is the whole update
  — just start a new run.
- **Cursor picking up a Claude Code-enabled plugin** has no separate Cursor
  install; refreshing it is the Claude Code procedure below.

Restart the provider CLI after any refresh so the new copy is loaded.

### Claude Code

Claude Code copies the plugin to
`~/.claude/plugins/cache/<marketplace>/<plugin>/<version>/` and records the
resolved commit in `~/.claude/plugins/installed_plugins.json`:

```json
"consensus@skills": [
  {
    "scope": "user",
    "installPath": "~/.claude/plugins/cache/skills/consensus/0.2.0",
    "version": "0.2.0",
    "gitCommitSha": "be6cab1e85..."
  }
]
```

Because that copy is pinned to a commit, the pull alone leaves the running
plugin untouched. Refresh each plugin explicitly:

```bash
claude plugin update consensus@skills
claude plugin update session@skills
```

`claude plugin update` compares the **plugin manifest version** in
`plugins/<plugin>/.claude-plugin/plugin.json`, not individual skill `SKILL.md`
versions. When skills changed but the plugin release version did not, it
reports `already at the latest version` and keeps the stale copy. A PR check
requires every merged change to a plugin's shipped content to raise its
version, so this mainly affects installs from an unmerged branch or a local
checkout with uncommitted changes. There is no `--force`; reinstall to
re-copy at the current checkout:

```bash
claude plugin uninstall consensus@skills --keep-data
claude plugin install consensus@skills
```

`--keep-data` matters: without it, uninstalling the last installation of a
plugin also deletes its persistent data directory at
`~/.claude/plugins/data/{id}/`. Pass it whenever you are uninstalling only to
force a content refresh. On a CLI old enough to lack the flag, back that
directory up first.

Qualified `consensus@skills` ids are used above so the selection is
unambiguous. A bare `consensus` also resolves on Claude Code 2.1.278 when
exactly one installed marketplace entry matches; it fails only when the name is
ambiguous or absent.

Superseded version directories are left behind under
`~/.claude/plugins/cache/`; removing them is optional cleanup.

`claude plugin marketplace update skills` re-validates the marketplace
manifest. That matters for git-backed marketplaces; for a directory source it
fetches nothing.

### Codex

```bash
codex plugin add consensus@skills
codex plugin add session@skills
```

Codex copies to `~/.codex/plugins/cache/<marketplace>/<plugin>/<version>/` and
prints the installed plugin root on success. A bare plugin name is rejected:
pass `<plugin>@<marketplace>`, or `--marketplace <name>`. Note that the path
column in `codex plugin list` shows the marketplace **source** directory, not
the installed copy under `~/.codex/`.

### Cursor Agent

Cursor marketplaces are **git URL** sources, so Cursor clones the repository to
`~/.cursor/plugins/marketplaces/github.com/<owner>/<repo>/<sha>/`, one directory
per resolved commit.

`plugin marketplace update` is intended to refresh that clone, and the CLI does
contain a path that resolves the remote ref before cloning. It cannot be relied
on blindly: on cursor-agent 2026.09.18-9a7762b a `skills` marketplace stayed
pinned to a clone that was roughly two months old, and `update` reported
`✓ Updated marketplace skills: 1 plugin indexed` for a manifest that declared
two plugins, leaving the second undiscoverable.

Check the reported count against the marketplace manifest and use
`cursor-agent plugin marketplace list --format json` to compare the registered
`gitRef` with the expected pushed commit. If the catalog is stale, try removing
and re-adding the same marketplace. Cursor Agent can import an unregistered
marketplace from a Claude Code Git clone on startup. If that clone tracks the
same ref and is stale, refresh it with Claude's marketplace update first.
Record any branch, tag, or commit you explicitly pinned and pass it back with
`--git-ref` when re-adding. These commands use the default branch:

```bash
cursor-agent plugin marketplace remove skills
cursor-agent plugin marketplace add https://github.com/tkstang/skills
```

After `add`, check the indexed count and registered `gitRef` again. Cursor reads
the **pushed** repository for Git URL imports. Push your changes before refreshing
the catalog.

The installed plugin can still point to an older commit after the catalog is
current. To refresh a user-scope install from the repository's default branch,
start an authenticated interactive Cursor Agent session. Open `/plugin`, switch
to **Marketplace**, paste `https://github.com/tkstang/skills` into **Search or
Paste Link**, and select the plugin. Choose **Install for you (user scope)**.
On Cursor Agent `2026.11.13-eacade1`, importing the Git URL this way refreshed
Consensus after searching by name in the picker kept resolving the old revision.

Cursor Agent has no non-interactive `plugin install` command in that version.
To automate the picker, run `cursor-agent` in a terminal with a pseudo-TTY
(locally or over SSH) and send input as each expected screen appears. Confirm the
plugin name and scope before selecting Install. A locked login keychain can
prevent Cursor authentication over SSH.

Start a fresh Agent session to load the update. Check which revision the session
selects. Compare its payload under `~/.cursor/plugins/cache/skills/<plugin>/<sha>/`
with `plugins/<plugin>/` at the intended commit. Compare relative paths, file
contents, and executable bits, excluding Cursor's `.cache-complete` marker. If
you can only verify a directory on disk, report file parity and leave the active
revision unverified. The picker can report success while the install stays stale.

## Update a standalone skill

The first-party installer refuses an existing destination and has no update
mode, so refreshing a standalone skill means replacing its payload. Where a
user-level install is the canonical copy under `~/.agents/skills/<name>/` with
provider entries symlinked to it, replace that directory from the generated
payload in an updated checkout:

Stage the new payload, keep the old one as a backup, and delete that backup
only after the replacement is verified. Run it with `set -euo pipefail` so a
failed step stops the sequence instead of continuing toward the cleanup:

```bash
set -euo pipefail
name=<name>
repo=/path/to/skills
staged=~/.agents/skills/"$name".new
backup=~/.agents/skills/"$name".bak

# Refuse leftovers from an interrupted run: cp and mv would nest inside them
# rather than replace them, which silently produces an invalid payload.
for leftover in "$staged" "$backup"; do
  if [ -e "$leftover" ] || [ -L "$leftover" ]; then
    printf 'Leftover from a previous run: %s\n' "$leftover" >&2
    exit 1
  fi
done

git -C "$repo" pull
test -f "$repo/skills/$name/SKILL.md"

cp -R "$repo/skills/$name" "$staged"
test -f "$staged/SKILL.md"

mv ~/.agents/skills/"$name" "$backup"
mv "$staged" ~/.agents/skills/"$name"
test -f ~/.agents/skills/"$name"/SKILL.md

ln -sfn "../../.agents/skills/$name" ~/.claude/skills/"$name"
```

If the guard fires, reconcile by hand before retrying: `<name>.bak` is the
previous payload and `<name>.new` is an unfinished copy. Decide which one is
authoritative, restore it, and remove the other.

Now confirm the installed version is the one you expect:

```bash
sed -n 's/^  version: *.\(.*\).$/\1/p' ~/.agents/skills/"$name"/SKILL.md | head -1
```

Only then remove the backup:

```bash
rm -rf ~/.agents/skills/"$name".bak
```

To roll back, clear the destination before restoring — a bare
`mv <name>.bak <name>` would move the backup _inside_ the new directory rather
than replace it:

```bash
rm -rf ~/.agents/skills/"$name"
mv ~/.agents/skills/"$name".bak ~/.agents/skills/"$name"
```

The two `mv` calls leave a brief window in which `~/.agents/skills/<name>` does
not exist and provider symlinks pointing at it dangle. Run the swap when no
provider session is loading skills, and re-check the symlink afterwards. If you
need to eliminate that window entirely, keep payloads in versioned directories
and make `~/.agents/skills/<name>` a symlink you repoint atomically — that is a
different install layout than the one described here.

This replaces the directory wholesale, so any local edits inside an installed
payload are lost — copy them out first. Copy from the generated
`skills/<name>/` payload, never `src/skills/<name>/`. Repeat the symlink for
each provider directory you mirror into, and re-run any provider view sync your
setup uses.

A renamed skill is a new directory, not an in-place upgrade: install the new
name and remove the old directory together with its provider symlinks, or the
retired name keeps resolving.

To confirm what a machine actually has, read the version out of each installed
payload:

```bash
for d in ~/.agents/skills/*/; do
  printf '%s\t' "$(basename "$d")"
  sed -n 's/^  version: *.\(.*\).$/\1/p' "$d/SKILL.md" | head -1
done
```

Compare that against the `metadata.version` values in `src/skills/*/SKILL.md`
on the branch you expect to be installed.

## Standalone consensus recovery

This shared-helper recovery applies to copied plugin wrappers that depend on
the plugin tree. Standalone `phone-a-friend` and `delegate` each bundle
`<skill-dir>/scripts/consensus.mjs`; Phone also bundles its advisory schema.
Standalone `consensus-review` has its own bundled review runtime. For these
standalone skills, compare an incomplete installation with its generated
`skills/<name>/` payload and update that skill. None uses the shared helper
under `~/.consensus/`.

For a copied plugin wrapper that looks for `~/.consensus/consensus.mjs`,
provision the shared helper with the pinned installer:

```bash
curl -fsSL https://raw.githubusercontent.com/tkstang/skills/v0.1.2/install.sh | bash
```

Use a newer release tag in the URL to get later changes. To run the installer
from a clone instead:

```bash
bash install.sh
```

Checkout mode copies `plugins/consensus/scripts/consensus.mjs` into
`~/.consensus/consensus.mjs` without network access. Re-run the installer after
updating the checkout if the consensus runtime changes.

## Check provider readiness

Check the selected provider before an expensive run:

```bash
node plugins/consensus/scripts/consensus.mjs preflight --json --provider <selected-provider-id> --capability run
```

In an installed plugin environment, the same provider CLI may be exposed as
`consensus`. Standalone Phone uses its bundled helper from the caller project:

```bash
node <skill-dir>/scripts/consensus.mjs preflight --json --provider <selected-provider-id> --capability run
```

Here `<skill-dir>` is the absolute directory containing the loaded Phone
`SKILL.md`. Check each provider that the run will invoke. An unscoped
`provider ls` probes unselected CLIs and is not a prerequisite. These checks
do not establish live provider behavior; follow [Review](consensus/review.md)
for its separate invocation and limits.

Next: head to [Consensus](consensus/index.md) to run peer workflows and the
plugin-local observer skills, or [Skills](skills/index.md) for the session plugin
map and standalone forms.
