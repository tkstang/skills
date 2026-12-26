# skills

Agent Skills and plugins for independent perspectives, clearer decisions, and
continuity between coding sessions. Use them with Claude Code, Codex, or Cursor;
installation and available capabilities vary by host.

[Get started](https://tkstang.github.io/skills/user-guide/getting-started/) ·
[Browse the documentation](https://tkstang.github.io/skills/) ·
[Contribute](https://tkstang.github.io/skills/engineering/contributing/development/)

## Choose what you need

| I want to…                                                                   | Start with                                                                                                                                                                                |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create, refine, evaluate, review, or decide with independent AI peers        | [Consensus plugin](https://tkstang.github.io/skills/user-guide/consensus/)                                                                                                                |
| Ask an agent to explain or run Session Toolkit commands                      | [Seshtk CLI skill](https://tkstang.github.io/skills/user-guide/skills/seshtk-cli/)                                                                                                        |
| Search, read, or export local sessions from a terminal or application        | [Session Toolkit](https://tkstang.github.io/skills/user-guide/session-toolkit/)                                                                                                           |
| Exchange addressed work across local coding-agent sessions                   | [Agent Messaging](https://tkstang.github.io/skills/user-guide/skills/agent-messaging/)                                                                                                    |
| Hand off work, export a transcript, find a past session, or review a session | [Session plugin](https://tkstang.github.io/skills/user-guide/plugins/session/)                                                                                                            |
| Check goals or progress and get a justified next action                      | [Session plugin](https://tkstang.github.io/skills/user-guide/plugins/session/)                                                                                                            |
| Understand offered choices or question proposed extra work                   | [Session plugin](https://tkstang.github.io/skills/user-guide/plugins/session/)                                                                                                            |
| Get ready to act: next steps and each decision waiting on you                | [Session plugin](https://tkstang.github.io/skills/user-guide/plugins/session/)                                                                                                            |
| Keep the work moving without stopping on non-blockers                        | [Session plugin](https://tkstang.github.io/skills/user-guide/plugins/session/)                                                                                                            |
| Review complexity in a plan or implementation                                | [Complexity Review](https://tkstang.github.io/skills/user-guide/skills/complexity-review/)                                                                                                |
| Observe another session or collaborate across two sessions                   | [Observer](https://tkstang.github.io/skills/user-guide/skills/session-observer/) or [Collaborative Observer](https://tkstang.github.io/skills/user-guide/skills/session-observer-collab/) |

Plugins group related capabilities; standalone skills let you install one
capability. Consensus `phone-a-friend`, `review`, and `delegate` are also available as the
standalone skills `phone-a-friend`, `consensus-review`, and `delegate`; the other six peer
workflows are plugin-only. Where both forms exist, they
share one implementation and one guide.
Choose one form of a skill to avoid duplicate entries in your agent.

## Try one skill

Next Steps recommends an action and explains why, without starting the work.
From the project where you want to use it, install its generated standalone
payload for Codex:

```bash
npx skills add https://github.com/tkstang/skills/tree/main/skills/next-steps --agent codex
```

For other hosts, local-checkout sources, and verification, see
[Installation](https://tkstang.github.io/skills/user-guide/installation/#install-one-standalone-skill).
The command uses the [Skills CLI](https://github.com/vercel-labs/skills) and
installs at project scope by default. Review its confirmation before proceeding.

In a new Codex session, invoke `$next-steps` with a bounded request:

> The feature is implemented, but review found one empty-input bug. Recommend
> what to do next and why. Do not change files yet.

Prefer a plugin? The [plugin installation guide](https://tkstang.github.io/skills/user-guide/installation/#install-matrix)
covers Claude Code, Codex, and Cursor without requiring every skill in this repo.

Already installed? For a marketplace install, updating is not just a
`git pull`: the provider copies the plugin into its own pinned cache, so a
refresh is a per-provider command — and Claude Code can report
`already at the latest version` when the plugin release version is unchanged
but its skills are not. See
[Updating an install](https://tkstang.github.io/skills/user-guide/installation/#updating-an-install).

## What the plugins do

**Consensus** asks provider-backed peers for independent work, rather than
assigning several personas to one conversation. It offers artifact creation,
planning, decisions, refinement, evaluation, one bounded independent review,
panels without synthesis, and advice from one peer (one-shot, or bounded follow-up rounds). Disagreement is preserved, and an impasse is a valid outcome.
It also includes Observer and Collaborative Observer.

**Session** helps you check shared goals, catch up on what happened, report
current progress, regain a long thread, and choose a justified next action.
Explain Options makes offered choices clear; Must We checks whether proposed
extra work is needed. Both recommend without executing. Catch Up is read-only too: it says where the work stands,
lays out everything waiting on you, and gives ordered next steps with one recommended. Keep It Moving (kim) acts: it
keeps the work moving, stops only on real blockers, and holds irreversible actions
for confirmation.
It also offers addressed messaging, handoffs, transcript export, past-session
search, evidence searches across many sessions, toolkit CLI guidance, and
evidence-backed retrospectives. All members
also have standalone forms. Its **alpha** Fork to Destination skill prepares
native-fork guidance with optional supported history import; it does not create
the native fork. Provider coverage and end-to-end verification remain incomplete.

Provider-backed workflows need the local provider CLIs they invoke. Executable
skills with bundled runtime require Node.js 22+ but no runtime dependency installation. See each
guide for supported behavior and verification limits.

## Development

Authored product skills live in `src/skills/`, shared runtime in `src/shared/`,
and plugin runtime in `src/plugins/`. `src/distributions.ts` declares generated
installation units under `skills/` and `plugins/`. Edit source, not generated
payloads; TypeScript, tests, and bundling are contributor tools only.

```bash
pnpm install
pnpm run premerge
```

[Development](https://tkstang.github.io/skills/engineering/contributing/development/) ·
[Architecture](https://tkstang.github.io/skills/engineering/architecture/) ·
[CI and releases](https://tkstang.github.io/skills/engineering/operations/)

## Session Toolkit

[Session Toolkit](https://tkstang.github.io/skills/user-guide/session-toolkit/)
provides the `seshtk` CLI and a typed JavaScript library for local Claude Code,
Codex, and Cursor sessions. Search past conversations, read transcripts and tool
activity, or export Markdown for a selected session.

```bash
npm install --global @tkstang/session-toolkit@0.3.0
seshtk search -p 'deployment failed' --literal
```

For agent-guided use, install [Seshtk CLI](https://tkstang.github.io/skills/user-guide/skills/seshtk-cli/)
standalone or through Session. The skill checks the external CLI and does not
automatically download it.

Requires Node.js 22 or later. See the [package README](packages/session-toolkit/README.md)
for a quick start and the [full documentation](https://tkstang.github.io/skills/user-guide/session-toolkit/)
for command and API reference.
