# Changelog

## [Unreleased]

### Added

- `catch-up` 1.3.0, standalone and in `session` 0.9.11, raises missing questions
  when the host can keep them open outside the reply. It skips questions on
  pages with a Send button and leaves snoozed items out until they are due.

- `session-evidence-search` 1.1.0, standalone and in `session` 0.9.10, always settles what to
  leave out and whether tool calls are read before any reader starts. It lists every project
  found and suggests leaving out nothing. It also gives a token range, checks that no message of
  the user's is missing from what readers see, and has the main findings of a report someone will act
  on challenged by another model, or by a fresh agent.

- `session-evidence-search` 1.0.0, standalone and as `evidence-search` in `session` 0.9.6,
  answers a question from many past sessions with checked evidence. It indexes the
  sessions, asks what counts as evidence before any reader starts, reads with parallel
  read-only agents, checks every case it uses, and reports what it
  could not establish. It requires `seshtk` 0.3.0.

- `@tkstang/session-toolkit` 0.3.0 adds `seshtk index`, which lists every matching
  session with dates, folder, size, match count and likely message authors, and
  reports what it could not cover. In JSON output, messages from `read` and `parse` gain a
  time and a likely author, so text from other agents, skills and notices can be told
  apart from the user's. `search` now reports unreadable session folders instead of skipping them
  silently. `seshtk-cli` 1.2.0, standalone and in `session` 0.9.5, covers the new
  command and labels and moves its verified baseline to 0.3.0.

- `catch-up` 1.2.0, standalone and in `session` 0.9.9, marks each item waiting on
  the user as Approve, Decide, Review or Do, with how long it takes them, and ends
  with a plain `Needs you:` line and a line saying what it is for each item,
  quickest first, in place of one combined line.

- `author-skill` 1.4.0 suggests a closing self-improvement step for skills run
  repeatedly against changing systems, without assuming the person running the
  skill can open pull requests against it.

- `catch-up` 1.0.0, standalone and in `session` 0.9.3, is a read-only catch-up
  that always says where the work stands, marks one recommended next step, gives
  the next steps in a recommended order with priorities and owners and enough context to act on each without
  rereading the thread, and lays out each decision waiting on the
  user with options, trade-offs and a recommendation, adding a briefing or
  progress report when the thread needs one. When the part it needs has
  dropped out of view, it pages back through the session's own transcript with
  `seshtk read --from-end`, if installed, as far back as an accurate answer
  needs.

- `consensus` 0.2.14 registers three experimental extended providers,
  Antigravity (`antigravity`), Gemini CLI (`gemini`) and Factory Droid
  (`droid`). Each passed a live smoke test on 2026-11-21 (agy 1.5.13 on its
  desktop login and `GEMINI_API_KEY`, Gemini CLI 0.70.0 on `GEMINI_API_KEY`,
  Droid 1.16.0 on its desktop login; see
  `.oat/repo/reference/evidence/2026-11-21-extended-provider-smoke.md`). They
  run only when named, read-only and text-only, with one attempt, no effort,
  no `--env-allow` and no native resume. The provider CLI drives each agent's
  ACP command through its own stdio JSON-RPC client (no new dependency): it
  confirms the provider's read-only mode and the model before the prompt and
  watches the mode through the turn (a mode report that arrives before setup
  counts as the starting state, and one dropped from the full early buffer
  leaves it unknown), denies every permission request, offers no
  file system, terminal or MCP servers, prepends read-only brief lines, and
  stops the agent's process group on every exit; a teardown that cannot
  confirm the group exited adds a warning, which a later failure to remove
  the private settings directory keeps in its error. Extended runs need a model:
  `--model`, or the new `defaults.provider_models.<id>` consensus-config key,
  recorded in the receipt as `default_model`; with neither the run is refused
  before launch. Every extended read-only turn is bracketed by a git
  working-tree check, so the working directory must be a git checkout. The
  check compares HEAD, the `git status` entries, and the content and
  permission bits of tracked and non-ignored untracked files, runs no filter
  driver and passes git no credentials; it fails rather than run when a
  filter driver or submodule name is not valid UTF-8. A change fails the run with the new
  code `PROVIDER_WORKTREE_CHANGED`, which lists `HEAD` and the paths in
  `diagnostics.working_tree_changes`; a run that throws and changed the
  checkout returns it too, with the redacted error in `diagnostics.warnings`
  (`turn: not_started` and no attempt when it threw before launch), and on
  an unchanged checkout the CLI prints only the redacted error. Ignored files, byte changes git's built-in
  conversions normalize back, case-only renames on case-insensitive file
  systems and files inside untracked nested repositories are not covered.
  A peer that is denied a tool and ends without an answer
  fails with the new code `PROVIDER_PERMISSION_DENIED`. Extended run
  envelopes add `diagnostics.acp` (agent, auth route, phase, stop reason,
  setup evidence, teardown) and `diagnostics.permission_denials.requests`,
  which gives each denied request's tool, ACP kind and first path (relative
  to the working directory) and never tool input. Envelope `stdout`, on
  success and failure, is the answer text only; the values of the provider's
  credential variables and provider patterns such as Droid's pairing code are
  redacted from answer text, metadata, denial details, change paths and
  stderr, and everything but answer text, plus the answer of an error-text or
  limit failure, also loses common credential shapes (API keys, tokens, JWTs,
  `Bearer` values). Stderr is kept up to 64 KiB and ends at its last
  complete line before the first cut. Preflight
  probes extended providers with `--version` only, without their
  credentials, and reports only MAJOR.MINOR.PATCH plus a plain prerelease
  tag, or no version when the version output holds anything redaction would
  alter. The docs state the trust boundary: extended peers, like core ones,
  load their CLI's configuration, so repository and user hooks and MCP
  servers can run without a permission request, and the working-tree check is
  a backstop, not isolation.
  `phone-a-friend` 0.3.5 tells the host that the extended providers are
  text-only and offers a core peer instead.
  `consensus-delegate` 0.2.2 (standalone `delegate`, `consensus:delegate`)
  accepts the extended providers as read-only peers and reports both codes.
  Its brief template adds a read-only verification block that asks for
  file:line evidence instead of a command, which the host checks, and its
  report adds a "comparison unavailable" outcome for runs where no
  working-tree comparison completed, without running Git in the checkout to
  fill the gap.
  The other skill versions in this release are listed under Changed.

### Changed

- `@tkstang/session-toolkit` 0.3.2: `seshtk index`, and searches that include tool output,
  are faster on large histories. Results are unchanged.

- `catch-up` 1.4.0, standalone and in `session` 0.9.12, gives the time an item
  takes the user as under a minute, 1-5, 5-15, 15-30 or 30+ minutes, in place of
  "a few minutes" and "10+ minutes", and gives the longer range when torn.

- `babysit-pr` 1.0.3 starts T3 Code's PR watch only once the real CI run shows.
  The watch counts a draft's skipped checks as passed, then never reports the
  real run on the same commit.

- `next-steps` 1.1.0, standalone and in `session` 0.9.3, always marks one
  recommended next step even when several follow, and writes each step so it
  stands on its own: it explains names the conversation coined, says how to do
  the step and what done looks like, gives criteria for anything the user must
  judge, and says whether an agent step can start now.

- `pnpm run validate:skill-versions` now also fails a PR that changes a
  plugin's shipped content (anything under `plugins/<name>/` except the
  plugin-root `AGENTS.md`, `README.md` and `.gitkeep` placeholders) without
  raising that plugin's release version above the merge-base. Claude Code's
  `plugin update` is version-keyed, so same-version content never reached
  existing installs. Plugins new at the base are exempt.

- `seshtk-cli` 1.1.0 describes bounded post-compaction readback with Session
  Toolkit 0.2.0. The CLI adds backward paging to `read` and `parse` and names
  the omitted end in forward byte-budget warnings. Addresses #172.

- `consensus` 0.2.14 adds provider-CLI groundwork for an extended provider
  tier, and `claude`, `codex` and `cursor` run as before. Adapters now carry their tier, executable override
  and credential variables, and own their provider-specific run rules through
  hooks. `provider ls` lists core providers only; a named `--provider` still
  resolves any registered adapter, and panel auto-fill and delegate fallback
  select core providers only. Adapters can declare probe prerequisites with
  presence checks or inclusive version pins that keep prerelease tags for exact
  matches; inventory and preflight report a missing or out-of-pin prerequisite
  with an `install_hint`, and `consensus run` checks prerequisites before
  spawning. A registered provider awaiting admission probes as `unsupported`
  with a "registered, not admitted" diagnostic and `run` refuses it before
  launch. Probes and runs search only absolute `PATH` entries, and both start
  the absolute program path they resolve; a run whose program is missing now
  fails with `PROVIDER_MISSING` before spawning. The lookup skips directories
  named like the program and, on Windows, also tries `.exe` and `.com`. Exact
  pins compare the complete version token as written, build metadata
  included; ranges ignore build metadata; and an invalid pin, including
  `exact` combined with `min` or `max`, reports
  `PROVIDER_PREREQUISITE_PIN_INVALID`.
  Checked prerequisite paths reach the adapter's invocation builder, and
  wrapper unavailable errors keep install hints and probe warnings. Internal
  `FIRST_SCOPE_PROVIDER_IDS` is renamed `CORE_PROVIDER_IDS`.
  The shared runtime refresh bumps `consensus-create` 0.1.26, `consensus-decide` 0.1.26, `consensus-plan` 0.1.26, `consensus-refine` 0.1.29, `consensus-evaluate` 0.1.30, `consensus-review` 0.3.1, `consensus-panel` 0.1.23, `consensus-delegate` 0.2.2, `phone-a-friend` 0.3.5, `session-observer` 1.1.7, `session-observer-collab` 1.0.85, and `session-fork-to-destination` 0.3.12.

- `kim` 1.0.1 (`session` 0.9.1) leads its description with "Keep it moving
  (kim)", and the docs label it Keep It Moving (kim), so skill lists and
  navigation explain the short name. Behavior is unchanged.

- `consensus-review` 0.3.0 (`consensus` 0.2.13) adds exact committed-tree review
  via `range=<base>..<head>`, with immutable endpoint evidence and workspace
  drift checks. Reports now show requested and passed reviewer settings and
  preserve provider-reported model sets without inferring effort or backend
  identity. Host-owned result schema `v2` replaces `reviewer.observed.model`
  with `reviewer.observed.models`. Verdict derivation and saved provider evidence
  from PR #159 remain in effect. Addresses #146.

- `consensus-delegate` 0.2.0, standalone `delegate` and `consensus:delegate`,
  automatically resumes the same peer for ordinary host-verification failures
  within the original task. Every turn keeps the same session and permissions
  and is checked by the host. Timeouts, unknown execution, unusable replies,
  blocked work, and lack of progress still stop for reporting.

- Split the Consensus configuration reference into saved workflow configuration,
  provider setup, and provider run controls. Updated links and sidebar navigation.
  Corrected the trust-boundary diagram for text output and host verification;
  its SVG now has a white background to keep labels legible in both themes.

### Fixed

- `@tkstang/session-toolkit` 0.3.2: `seshtk list` and commands that open a session by ID no
  longer miss other sessions in a folder when a file there is deleted during the scan.
  `seshtk-cli` 1.2.2 and `session-evidence-search` 1.1.1, both in `session` 0.9.13, name the
  new version.

- `@tkstang/session-toolkit` 0.3.1: `seshtk list` and `read --session` cope with
  large histories and archived Codex sessions, and `read --session` opens a session whose
  folder was deleted.
  `seshtk-cli` 1.2.1 and `session-evidence-search` 1.0.1, both in `session` 0.9.7, name the
  new version.

- `consensus` 0.2.15 raises the minimum version of the experimental Droid
  provider from 1.16.0 to 1.41.0, so older installs now fail preflight
  (`consensus run` itself does not check the version).
  Read-only runs rely on Droid asking permission, and 1.16.0 ran a
  file-writing `git diff --output=<file>` without asking. In the same direct
  ACP test, 1.41.0 asked, and rejecting the request prevented the write. The provider docs now say that signed-in Droid sessions
  are copied to Factory by default and how to turn that off. See the
  2026-12-24 section of
  `.oat/repo/reference/evidence/2026-11-21-extended-provider-smoke.md`.
  The shared runtime refresh bumps `consensus-create` 0.1.27, `consensus-decide` 0.1.27, `consensus-delegate` 0.2.3, `consensus-evaluate` 0.1.31, `consensus-panel` 0.1.24, `consensus-plan` 0.1.27, `consensus-refine` 0.1.30, `consensus-review` 0.3.2, `phone-a-friend` 0.3.6, `session-observer` 1.1.8, `session-observer-collab` 1.0.86 and
  `session-fork-to-destination` 0.3.13 (`session` 0.9.4).

- `seshtk-cli` 1.1.1 (`session` 0.9.2) names Session Toolkit 0.2.0 as its verified
  baseline and in its install and `npx` commands. They still named 0.1.0, which
  cannot read a transcript backward. The root README, the package README and the
  guides under `documentation/docs/` now name 0.2.0 as well. A repository test
  now fails when an install pin or verified baseline in the READMEs,
  `documentation/docs/` or `src/skills/` names a version other than the package's.

- `complexity-review` 1.0.4 allows Claude Code to load the skill without a slash
  command. Delegated reviewers report a missing target to the agent that assigned
  the review.

- Session Toolkit renders a queued Claude Code prompt once when the captured
  records include its delivery. API request snapshots stay available as raw
  records and are omitted from the conversation.

- `consensus` 0.2.12 forwards Cursor `--model` in default and read-only profiles.
  Provider-reported usage, quota, and rate limits now return
  `PROVIDER_LIMIT_REACHED` without retries within the run and surface the human
  message. Claude's captured zero-token first-turn rejection reports
  `turn: not_started`; missing or prior work remains `unknown`. Delegate stops
  and reports exhaustion. Cursor model observation stays absent without output
  evidence. The shared runtime refresh bumps `consensus-create` 0.1.25, `consensus-decide` 0.1.25, `consensus-plan` 0.1.25, `consensus-refine` 0.1.28, `consensus-evaluate` 0.1.29, `consensus-review` 0.2.2, `consensus-panel` 0.1.22, `consensus-delegate` 0.2.1, `phone-a-friend` 0.3.4, `session-observer` 1.1.6, `session-observer-collab` 1.0.84, and `session-fork-to-destination` 0.3.11.

- `consensus-delegate` 0.2.0 isolates accounting and worktree Git commands from
  inherited repository-location variables and rejects initialized submodules
  that snapshots cannot account for. Its guidance now states the ignored-file
  and writable-temp limits and keeps read-only host verification out of the
  user's checkout when a command may write.

- The consensus CLI now requires Claude Code 2.1.259, the documented minimum
  for `--permission-prompts`, redacts Bash grant contents in diagnostics, and
  rejects text-plus-schema requests at the direct runner boundary. Provider
  fixtures verify exact multiline stdin and clean up the CLI even when
  readiness fails. Interrupted runs are documented as signal exits.

- `agent-messaging` 1.0.26 uses private temporary worktree paths in its message
  and log tests, with cleanup, so existing files under `/tmp` cannot break them.
  Consensus provider fixtures now supply their own environment instead of
  inheriting executable overrides or host-session settings from the shell.

### Added

- `kim` 1.0.0 (keep it moving), standalone and in `session` 0.9.0,
  continues the current work, moving everything that does not need the user. Before stopping it checks that a blocker is real. It explains each real
  blocker in plain terms with a recommendation rated low to very high, and
  carries open blockers forward under stable labels. Arguments such as
  `kim high` or `kim B2` apply recommendations, while irreversible or
  outward-facing actions are held until the user confirms them. It grants no
  new authority.

- `consensus-delegate` 0.1.1 also ships standalone as `delegate`, with its own
  bundled consensus CLI and the same worktree accounting as `consensus:delegate`.
  Provider discovery of the new standalone form remains unverified.

- `consensus-delegate` 0.1.0, the Consensus plugin skill `delegate`
  (`consensus` plugin 0.2.11). It hands one task to another provider through
  `consensus run --output text` with a single attempt. A task that changes
  code runs in write mode in a dedicated linked worktree the host creates
  (Codex `workspace-write` with approval `never`, or Claude
  `workspace-write` with `--allow-bash` grants); questions, reviews,
  investigations, and host-initiated consultations run read-only. The host
  computes every change from its own git baseline, reports any peer commit,
  reads the full diff, and reruns the brief's verification command. Claude and
  Codex sessions can be continued; Cursor is read-only. The skill never merges
  or pushes. The plugin manifests, README, and docs list the new skill.

- The shared consensus provider CLI (`consensus` plugin 0.2.10) composes
  Claude's permission flags from an explicit table. A new
  `--permission-mode workspace-write` runs Claude in `acceptEdits` with
  `--tools Read,Glob,Grep,Edit,Write` and, through the new repeatable
  `--allow-bash <pattern>` grant (`runtime_policy.bash_patterns`), `Bash` with
  one `Bash(<pattern>)` rule per grant. `read-only` now also accepts
  `--allow-read` grants (`dontAsk` with `Read,Glob,Grep`). Every other pairing
  of mode and grants is rejected before spawn, and unknown Claude modes are no
  longer passed through. Diagnostics gain the additive `permission_profile`
  field (mode, tool list, and allow list, with file paths redacted). The
  configuration guide documents the table, the live-checked Claude and Codex
  write behaviour, and its limits; a resumed write turn repeats the same policy
  flags.

- `consensus run --output text|json` (`consensus` plugin 0.2.10).
  `--output text` (request JSON `output: "text"`) returns the provider's final
  reply as free-form text without a schema; `--output json`, the default,
  still requires `--schema`, and passing a schema with text output is a usage
  error. Text mode
  turns submit capture off and strips every `CONSENSUS_SUBMIT_*` variable from
  the provider environment, even when allowlisted. Extraction is strict, with
  two new failure codes, `PROVIDER_EMPTY_OUTPUT` and
  `PROVIDER_MALFORMED_RESULT`, which the loop maps to the data exit code.
  Cursor text mode accepts only `--permission-mode read-only`. Success
  envelopes gain the additive `output_kind` field (`"json"` or `"text"`), and a
  text success adds `text` with `json: null`; `schema_path` is now optional in
  the request type.

- `consensus-review` 0.2.0 (`consensus` plugin 0.2.9) completes large reviews
  and keeps every completed review's output (#146 item 1, #133):
  - Scope errors give the count or bytes, the five largest offenders, and the
    workaround (`--files`, a closer base, or `base_branch=<sha>`). A rename
    counts once toward the 100-file limit and keeps both versions.
  - Binary files of any size are skipped as `binary_skipped` versions with
    their size and hash, listed under limitations, and still drift-checked. A
    scope with no textual change is still rejected.
  - Evidence is charged per path as the larger of its live and base versions,
    and the limit rises from 2 MiB to 8 MiB. A base blob that cannot be read is
    now a scope error instead of a recorded deletion.
  - The prompt lists at most 20 paths and points at `evidence.json` for the
    full manifest. The 64 KiB check covers the assembled prompt and names its
    largest contributor.
  - New `--max-output-bytes` flag, default 10 MiB (previously a fixed 1 MiB).
  - The host validates the whole reply, derives the verdict from every finding
    and check, then truncates the stored report to its caps. The reviewer's
    schema no longer carries those caps, because Claude and Codex both shorten
    a reply to fit them and would choose what to drop. The reviewer's own
    verdict is kept as `claimed_verdict`, with a warning when it differs.
  - Provider stdout, stderr, the Codex last-message capture, and the transport
    result are saved to `provider-evidence.json` before any later check, and
    every diagnostic references it. Successful Codex runs retain raw JSONL
    stdout separately from the extracted last-message reply. Retention is at most
    2 MiB per captured stream, subject to the combined transport cap.
  - Malformed replies stop validation after 100 diagnostic errors rather than
    building an unbounded error list. Valid replies still receive full validation.
  - The skill and `--help` document the limits.

  The `v1` result gains additive fields: `claimed_verdict`, `warnings`,
  `truncation`, `host_limitations`, `paths.provider_evidence`,
  `paths.codex_last_message`, and `scope.chargedBytes`. Diagnostics gain
  `provider_evidence` (or `provider_evidence_error`) and `codex_last_message`.

- `consensus` plugin 0.2.8 reads `CONSENSUS_CLAUDE_EXECUTABLE`,
  `CONSENSUS_CODEX_EXECUTABLE`, and `CONSENSUS_CURSOR_EXECUTABLE` from the
  parent environment. Each replaces that provider's CLI with an absolute-path
  program, such as a wrapper that loads `CURSOR_API_KEY` from the OS keychain,
  for readiness probes and runs. A relative value reports the provider as
  missing, and a run request cannot forward the variables to a peer. The
  configuration guide explains when to use one. The shared provider CLI bundle
  requires version-only bumps; their workflows are unchanged:
  - `consensus-create` 0.1.22
  - `consensus-decide` 0.1.22
  - `consensus-evaluate` 0.1.26
  - `consensus-panel` 0.1.19
  - `consensus-plan` 0.1.22
  - `consensus-refine` 0.1.25
  - `consensus-review` 0.1.24
  - `phone-a-friend` 0.3.1
  - `session-observer` 1.1.3
  - `session-observer-collab` 1.0.81
  - `session-fork-to-destination` 0.3.8 (`session` plugin 0.8.1)

- The `session` plugin 0.8.0 adds `explain-options` 1.0.1 and `must-we` 1.0.2
  alongside their standalone forms. Both include standalone and Session
  invocation examples. Explain Options helps with offered choices; Must We
  evaluates disputed requirements and proposed extra work.

- The `session` plugin 0.7.0 adds `align` 1.0.2, `sitrep` 1.0.1,
  `debrief` 1.0.1, and `next-steps` 1.0.2 alongside their standalone forms.
  Session documentation distinguishes intent alignment, current status,
  interval recap, long-thread reorientation, and next-action recommendations;
  the four new members include standalone and Session invocation examples.

- `seshtk-cli` 1.0.0 guides Session Toolkit command workflows, compatibility
  checks, bounded reads and exports, and sensitive activity handling. It ships
  standalone and in the `session` plugin 0.6.0; the CLI remains a separate npm package.

- Session Toolkit documentation now includes a short package quick start, an
  accessible workflow diagram, and dedicated CLI, search, transcript/export,
  activity, and library reference pages.

- Session Toolkit 0.1.0: clean source/tag/notes-bound exact-archive release
  preparation, supported-runtime installation checks and protected, explicitly
  enabled trusted publication with integrity-only idempotent retries. Bootstrap
  publishes the validated tarball; consumer cutover remains separate.

- Session Toolkit 0.1.0: cached stable-release notices on interactive CLI operations only, with quiet machine/library/hook execution and best-effort offline behavior.

- Session Toolkit 0.1.0: sensitive full activity API/CLI capture with raw records, correlations, usage, source coordinates and explicit Cursor capability gaps.

- Session Toolkit 0.1.0: stateless raw-evidence search and estimates with tiered widening, explicit scan authorization, redaction and optional accelerators.

### Changed

- The shared consensus provider CLI (`consensus` plugin 0.2.10) sends
  Claude's prompt on stdin instead of as a positional argument, as it already
  did for Codex and Cursor, so a large prompt can no longer exceed the
  operating-system argv limit. Claude's inline `--json-schema` stays in argv;
  an oversized one still fails as `PROVIDER_ARGV_TOO_LARGE`, whose message
  now names the argument rather than the prompt. The skills that bundle the
  CLI take version-only bumps for this and every other `consensus` plugin
  0.2.10 entry in this release:
  - `consensus-create` 0.1.24
  - `consensus-decide` 0.1.24
  - `consensus-evaluate` 0.1.28
  - `consensus-panel` 0.1.21
  - `consensus-plan` 0.1.24
  - `consensus-refine` 0.1.27
  - `consensus-review` 0.2.1
  - `phone-a-friend` 0.3.3
  - `session-observer` 1.1.5
  - `session-observer-collab` 1.0.83
  - `session-fork-to-destination` 0.3.10 (`session` plugin 0.8.3)

- `consensus run` (`consensus` plugin 0.2.10) accepts `--max-attempts`
  above 1 only for an explicitly read-only profile: Codex with
  `--sandbox read-only`, Claude with `--permission-mode read-only` and no edit
  or Bash grant, or Cursor with `--permission-mode read-only`. Any other
  profile, including an omitted Codex sandbox and Claude's default
  non-interactive mode, now fails with `CONSENSUS_CLI_USAGE` instead of
  possibly repeating a turn's writes. No in-repo caller requested retries.

### Fixed

- The Consensus plugin's Codex `interface.defaultPrompt` entries (`consensus`
  plugin 0.2.11) now fit the 128-character limit. All three were longer, so
  Codex ignored them; they now also mention `delegate`.

- The shared consensus provider CLI (`consensus` plugin 0.2.10) stops a
  timed-out or output-capped provider's whole process group on macOS and
  Linux. The provider is spawned as a group leader; SIGTERM goes to the group,
  and the SIGKILL escalation keeps running after the leader exits, so a
  descendant that ignores SIGTERM no longer survives the run. A group that is
  already gone (`ESRCH`) settles at once, settlement stays time-bounded, and
  the additive `diagnostics.termination` field records the signals sent and
  the step that ended the run. Normal exits are never signalled. SIGINT,
  SIGTERM, or SIGHUP sent to the consensus CLI, such as Ctrl-C, is forwarded to
  the provider's group and escalates to SIGKILL after the grace period (at once
  on a repeated signal). The interrupted run is never retried, and the CLI
  then re-raises the signal and exits by it unless another listener in the
  process owns it, so interrupting a run no longer orphans the provider or a
  descendant that ignores the signal. Windows is unchanged.

- The shared consensus provider CLI (`consensus` plugin 0.2.9) reports
  arguments or an environment too large for the operating system (`E2BIG`) as
  `PROVIDER_ARGV_TOO_LARGE` instead of `PROVIDER_MISSING` or an uncaught
  exception. `consensus-review` takes this with 0.2.0 above; the other skills
  that bundle it take version-only bumps:
  - `consensus-create` 0.1.23
  - `consensus-decide` 0.1.23
  - `consensus-evaluate` 0.1.27
  - `consensus-panel` 0.1.20
  - `consensus-plan` 0.1.23
  - `consensus-refine` 0.1.26
  - `phone-a-friend` 0.3.2
  - `session-observer` 1.1.4
  - `session-observer-collab` 1.0.82
  - `session-fork-to-destination` 0.3.9 (`session` plugin 0.8.2)

- `session-observer` 1.1.2 keeps its duplicate-watcher test fixture alive through
  the competing claim, preserving real ownership assertions under slow test runs.
  `session-fork-to-destination` 0.3.7 and `session-observer-collab` 1.0.80 receive
  required metadata-only version bumps for their declared observer source closure.

- Session 0.8.0 Codex starter prompts now fit the provider's three-entry,
  128-character-per-entry limits so Codex retains them.

- Session Toolkit CI validates PR/main archives after a package version is published; release-tag runs retain source binding and publication gates.

- Session Toolkit 0.1.0 creates sensitive activity JSON artifacts with owner-only
  permissions while preserving exclusive creation.

- Session Toolkit 0.1.0 reports incomplete search coverage when bounded history or index readers skip malformed/oversized records or cannot read the metadata index.

- Session Toolkit 0.1.0 honors the independent Codex tool-result opt-in for ordinary reads and sanitized Markdown export.

- Session Toolkit 0.1.0 reads generic Cursor transcript carriers returned by listing and accepts canonical Codex cwd aliases while keeping evidence cutoffs bound to their original directory.

- Session Toolkit 0.1.0 filters unrelated Codex sessions during exact selection, recognizes current Claude project slugs containing spaces or underscores, and avoids repeated growing-prefix projection on ordinary bounded reads while preserving whole-record message limits.

### Added

- Session Toolkit 0.1.0 library and built `seshtk` identity/list/read/parse/export CLI, exact-archive fixture checks on Node 22.0.0/24, and sanitized Markdown export with marker/batch selection and confined destinations, redacted Codex cutoff/expansion evidence and opt-in page activity summaries, exact identity, revalidation, bounded historical discovery and session reads, plus provider evidence substrate and bounded stateless parsing, with independent source coordinates and generation-bound continuation.

### Added

- `@tkstang/session-toolkit` 0.1.0 package boundary with the `seshtk` CLI,
  import-safe ESM capability discovery and typed JSON envelopes. Consumer migration remains separate from package publication.

### Changed

- `session-export-transcript` 2.0.43 instructs agents to select descriptive
  provider/model/session filenames through `--out`, omit unknown models, honor
  explicit filenames, and avoid accidental overwrites. CLI fallback naming is unchanged. Dependent skills
  `session-fork-to-destination` 0.3.6 and `session-search` 0.1.4 are bumped under
  the runtime-closure version policy.

- `session-export-transcript` 2.0.42, `session-fork-to-destination` 0.3.5,
  `session-observer` 1.1.1, `session-observer-collab` 1.0.79, and
  `session-search` 0.1.3 replace a real local username and an internal repo path
  in test fixtures and one doc comment with neutral placeholders. Behavior is
  unchanged.

### Removed

- `session-fork-to-destination` 0.3.4 removes retired handoff discovery and its
  obsolete tests and executor behavior-contract support. Live preview ordering and
  current guidance discovery are preserved.

### Added

- `explain-options` 1.0.0 standalone skill: when an agent has just offered
  choices, explains them well enough to decide. It restates the decision, gives
  the background, covers each option's benefits, costs, and reversibility, names
  what actually decides it, recommends with a confidence level, and asks which to
  take without acting. It adds a small diagram or chart when that explains the
  choice faster and the host can render it. It makes only a bounded check of a load-bearing claim and
  states its boundaries against from-scratch comparison, design history,
  re-explanation, and next-step recommendation.
- `reorient` 1.0.0 skill, standalone and as Session plugin member `reorient`
  (`session` plugin 0.5.0): rebuilds the big picture of a long or compacted
  thread. It exports the full session transcript through the required
  `session-export-transcript` workflow, reads it inline under about 60 KB or
  through one subagent above that, checks read-only git and PR state for drift,
  and ends with a recommendation and a Goal / Done / Now / Next / Needs you
  status block. When the user invokes it, it asks before acting. Its `references/end-of-run-status.md` is the
  versioned copy of a matching standing instruction for user-level agent
  instructions.

- Tag Main workflow: a commit on `main` that passes Validate is tagged with the
  next patch release unless a newer tag already covers it (`v0.1.2` was cut by hand on 2026-10-21), so
  `install.sh --ref` can always pin current `main`.

- First-party standalone installer: `install.sh ... --update` replaces an
  existing copy of the same skill with the selected tag, keeps the previous copy
  under `<host>/.standalone-backups/`, and leaves an already-current copy
  untouched. Plain installs still refuse an existing destination.

- `debrief` 1.0.0 standalone skill: a concise account of what happened in a
  session since the user's last message, from visible history only. It separates
  shown results from reported ones, lists unanswered questions from the whole
  session, and points to `next-steps` (optional) instead of recommending actions.

- `sitrep` 1.0.0 standalone skill: a snapshot of where the current work stands
  against its goal (complete, in progress, remaining, at risk, waiting on the
  user), from session history plus read-only checks of the tracking artifacts the
  session already uses. It does not recap an interval or recommend actions, and
  points to `next-steps` (optional).

- Document selective Amp hosted personal/workspace onboarding from generated standalone payloads, with static compatibility limits, reviewed publication, and upstream revision/version provenance for updates.

- Standalone installer accepts explicit `--agent amp` for shared project and user `.agents/skills/` roots, with Amp discovery/reload and invocation guidance. Payload verification remains separate from live Amp acceptance.

- `session-observer` 1.1.0 adds exact stateless own-session Codex review, generation-bound cutoffs, attributable source references, and selective original-source tool expansion with redaction and explicit coverage limits. Claude Code and Cursor retain existing behavior and reject the new evidence flags.

### Changed

- `land-pr` 1.1.0 adds opt-in cross-provider Consensus Review for "review and
  land it" and "land it with review": high-capability/high-effort routing via
  subagent-orchestration, explicit finding dispositions, uncontested repairs
  while disagreements are raised, and one review loop by default (up to two
  for very large PRs). Plain landing and existing merge protections remain.

- Regenerate bounded transcript-reader consumers: `session-observer-collab` 1.0.78, `session-export-transcript` 2.0.41, `session-fork-to-destination` 0.3.3, and `session-search` 0.1.2. Existing delivery protocols and sanitized export defaults are preserved.

### Added

- `babysit-pr` 1.0.2 and `land-pr` 1.0.2 standalone skills repair CI failures
  and valid review findings, validate, commit, push, and repeat. Babysitting
  reports current-head readiness without merging; landing reuses that gate
  and merges with a head-SHA guard, verifying the final remote state. Both
  support host-native PR watching and evidence-backed review responses.
  Conversational requests such as “babysit it” and “land it” resolve the PR
  currently under discussion without requiring its URL again.
  Exhausted free/OSS review allowance is a disclosed, non-blocking exception;
  existing findings, CI failures, and required approvals remain blocking.

- `session-search` 0.1.0 (standalone) and `session` plugin 0.4.0 member
  `search` find a past Claude Code, Codex, or Cursor session on the local
  machine from agent-expanded patterns plus optional time and directory hints.
  A bundled, dependency-free, read-only CLI searches history, metadata, and
  conversation content cheapest-first, with directory-first auto-widening, a
  deep tool-output rung, a large-scan confirmation (exit 3), and redacted,
  ranked candidates with resume hints. Remote search over SSH is opt-in and
  injection-safe; ChatGPT data is encrypted locally and is not searched.

- `session-fork-to-destination` 0.3.1 adds reviewed-plan Claude/Codex history import
  into a target-native seed, followed by a user-run native fork in the canonical
  destination worktree. Imports preserve supported text and completed tool exchanges,
  report omissions, and refuse unsupported histories or existing changed seeds.
  Same-provider fork guidance remains available; provider execution remains manual.
  Completion checks reject trailing Codex abort/error state and Claude errors hidden
  by omitted trailing context.

- `phone-a-friend` 0.3.0 standalone distribution, with its bundled provider CLI
  and advisory schema. Its standalone and Consensus plugin names both remain
  `phone-a-friend`; external provider CLIs must be installed and authenticated.

- `align` 1.0.1 standalone instruction-only skill for explicitly checking
  shared understanding of the user's goal, underlying problem, and success
  criteria before or during work.

- `phone-a-friend` 0.1.15 and `consensus` plugin 0.2.5 add an opt-in,
  Claude-only scoped research path: exact absolute Read/Edit file grants,
  WebSearch, and domain-scoped WebFetch. The skill now routes tool-using peers
  through a permission runbook while keeping advice-only calls short.

- `author-skill` 1.3.1 standalone, instruction-only skill for creating,
  revising, migrating, and reviewing agent skills using the target repository’s
  authoring, versioning, distribution, and verification conventions. Promoted
  from the 1.2.1 source while preserving its version history.

### Fixed

- `session-export-transcript` 2.0.40 verifies filesystem directory identity for
  exact Codex cwd selection, accepting equivalent case variants and aliases
  while preserving native session selection and wrong-directory rejection.
  Unresolved or non-directory exact cwd paths fail explicitly before writes.
  `session-retro` 1.0.4 adds native-metadata preflight and permits a same-target
  corrected-cwd retry only after a verified zero-output failure before analysis.
  `session-fork-to-destination` 0.3.2 and `session-search` 0.1.1 are version-only
  bumps for their declared exporter source closure; their behavior is unchanged.

- `session-export-transcript` 2.0.39, `session-observer` 1.0.88,
  `session-observer-collab` 1.0.76 and `session-fork-to-destination` 0.2.56
  correct the Codex rollout transcript path in their store-location docs
  (`session-<id>.jsonl` to `rollout-<timestamp>-<uuid>.jsonl`). The observer
  collaboration and fork owners are version-only bumps for the shared source
  roots; runtime behavior is unchanged.

- `session-observer-collab` 1.0.77 gives the generated Codex/Cursor hook packaging
  tests a bounded five-second wait window so filesystem contention does not turn
  package verification into a 100 ms deadline test. Runtime deadline behavior is unchanged.
- `session-fork-to-destination` 0.3.1 preserves concurrent exact seed publication
  when staging-hardlink cleanup changes inode metadata without changing seed bytes.

- Refresh the `session` plugin manifest assertion for 0.3.5 and the copied
  `agent-messaging` payload assertion for 1.0.25. The `agent-messaging` version
  bump covers its colocated test edit; its runtime behavior is unchanged.

- `consensus` plugin 0.2.5 surfaces Claude `permission_denials` as redacted
  count/tool-name diagnostics, avoids instructing a no-Bash scoped peer to
  submit via Bash, and makes clear that schema-valid blocked replies are
  transport success rather than task completion. No permission is elevated
  without explicit flags. `consensus-review` 0.1.21 is a version bump for the
  shared provider CLI bundle; its review workflow is unchanged. The same
  shared provider CLI closure requires version-only bumps for `create` 0.1.19,
  `decide` 0.1.19, `evaluate` 0.1.23, `panel` 0.1.16, `plan` 0.1.19,
  `refine` 0.1.22, `session-observer` 1.0.85,
  `session-observer-collab` 1.0.73, and `session-fork-to-destination` 0.2.53;
  their own workflows are unchanged.

- `consensus run` can continue one peer consultation across calls.
  `--resume <session-uuid>` natively resumes an exact provider session.
  Claude and Codex are verified by live same-session smokes on Claude Code
  2.1.284 and codex-cli 0.157.1. Cursor stays unverified and refuses native
  resume. `--continuation reconstructed` starts a new session from a
  host-built packet, and the wrapper adds a disclosure that the peer has no
  memory of earlier rounds. `--resume-fallback reconstructed` with
  `--fallback-prompt-file` allows that fallback only after a definitive
  session-not-found rejection or for an unverified adapter.
  `--consultation-id` and `--round` label rounds. Envelopes gain a
  `continuation` receipt beside the advisory `json`, and the error taxonomy
  adds `PROVIDER_SESSION_NOT_FOUND` and `PROVIDER_SESSION_MISMATCH`. Native
  resume accepts only session UUIDs, is single-attempt, and never falls back
  or resubmits after a timeout, an authentication failure, or an ambiguous
  exit. Existing one-shot calls are unchanged. Ships in the
  `consensus` plugin 0.2.6.
- `phone-a-friend` 0.2.0 adds bounded follow-up rounds. Explicit requests such
  as "deliberate until you reach consensus" or "collaborate with <model> until
  you agree" continue the same peer: natively where verified, otherwise by a
  disclosed reconstructed continuation. The default budget is 3 calls and 10
  minutes, each round asks about an exact candidate revision, and every
  exchange ends in one honest outcome (agreement, evidence gap, impasse,
  exhausted budget, or provider failure). New continuation-packet example and
  operator QA scenario. One-shot advice remains the default.
- Version bumps for the shared provider-CLI runtime change only; their own
  content is unchanged:
  - `consensus-review` 0.1.22
  - `create` 0.1.20, `decide` 0.1.20, `evaluate` 0.1.24
  - `panel` 0.1.17, `plan` 0.1.20, `refine` 0.1.23
  - `session-observer` 1.0.86, `session-observer-collab` 1.0.74
  - `session-fork-to-destination` 0.2.54

- Cursor peers can run read-only: `consensus run --provider cursor
--permission-mode read-only` invokes
  `cursor-agent --print --output-format json --trust --mode ask --sandbox enabled`
  instead of `--force`. Ask mode allows only read-only tools, including read-only
  commands such as `ls`, and refuses writes. `consensus submit` writes a
  file, so the peer answers through its final message instead. The default policy still uses `--force`, so existing
  workflows are unchanged. Ships in the `consensus` plugin 0.2.6, and
  `phone-a-friend` 0.2.0 uses it for Cursor follow-up rounds.

### Changed

- Prefix the canonical source directories and names for `consensus-create`
  0.1.21, `consensus-decide` 0.1.21, `consensus-evaluate` 0.1.25,
  `consensus-panel` 0.1.18, `consensus-plan` 0.1.21, and `consensus-refine`
  0.1.24. They remain plugin-only with short plugin names such as `plan`.
  `consensus` plugin 0.2.7 carries these metadata updates and the standalone-capable
  Phone-a-Friend payload.
- Correct shared source references to the renamed Consensus owners.
  `consensus-review` 0.1.23, `session-observer` 1.0.87,
  `session-observer-collab` 1.0.75, and `session-fork-to-destination` 0.2.55
  receive the required source-closure version bumps without workflow changes.
  `session` plugin 0.3.6 carries the updated destination-fork metadata.

- Normalize `metadata.author` to `Thomas Stang` across all 18 canonical
  skills and their generated distributions. Newly affected skills receive
  patch bumps: `agent-messaging` 1.0.24, `complexity-review` 1.0.3,
  `must-we` 1.0.1, `next-steps` 1.0.1,
  `session-export-transcript` 2.0.38, `session-handoff` 1.1.3,
  and `session-retro` 1.0.3. The `session` plugin advances to 0.3.5
  so plugin consumers can receive the metadata update.
  The remaining skills retain the unreleased bumps already in this change.
  Preserve the existing single-quoted version style in `phone-a-friend`.

- `session-observer` 1.0.84 prunes its test surface and the shared transcript
  runtime tests. The suites keep every contract, repair assertions that could
  not fail, and remove only test-only production hooks: the `realpathSafe`
  and `tierOf` exports and the `tieWindowSec` and `globalRecentProvider` rank
  options, the `renderJson` digest export, the `clearStaleControlDirectives`
  export, and the pid-less watch control-directive write. Watchers still read
  and consume a pid-less legacy `watch.control.json`. The observer's behavior
  is unchanged apart from the fixes listed below. The shared
  `src/shared/transcript` changes are test-only apart from dropping the
  `codexRetryEvidenceFragment` export, so `session-export-transcript` 2.0.37
  is a version bump for shared-source changes only. The same release also
  carries `session-observer-collab` 1.0.72, `session-fork-to-destination`
  0.2.52, the `consensus` plugin 0.2.4 and the `session` plugin 0.3.4.

- `session-export-transcript` 2.0.35 clarifies that complete structured capture
  validates its exact-session contract before ordinary selector precedence, so
  every `--activity-output` and `--match` combination is rejected even when
  `--session` is also present.

- `session-retro` 1.0.2 reviews exact paired narrative/activity captures from a
  different session, preserves native identity, origins, usage ownership and
  all seven coverage states, and separates frozen observations from
  interpretation and proposed changes. The exact-session workflow requires
  Session Export Transcript and removes the former optional Session Observer
  enrichment path; active or unknown-ended targets remain captured-activity
  reviews.

### Fixed

- `session-observer` 1.0.84:
  - `review`, `catch-up`, `locate`, `whoami` and `state` now print usage for
    `--help` and exit 0. Previously they ran the command: a live discovery or
    review, or an unknown-operation error for `state`. A help request never
    runs discovery or touches observer state.
  - Corrupt and v0-migration state backups now carry a per-process sequence
    number, so two backups in the same millisecond no longer overwrite each
    other.
  - `load()` no longer writes a duplicate backup of an unchanged corrupt state
    file.
  - An exact Claude Code pin that finds a transcript through both its real
    path and a symlink now reports the real path regardless of directory
    order. It used to keep whichever copy the filesystem listed first, so
    the reported path, and the path saved state binds to, could differ
    between machines. The symlink-alias test failed on Linux CI from
    2026-09-22 for this reason.
  - An exact Cursor pin made through a raw cwd alias no longer depends on
    directory order either. When the canonical-cwd and raw-cwd project
    directories reach the same transcript, the canonical copy is now kept.
    Previously the raw-alias copy could win, and it can only resolve as
    diagnostic, so an otherwise exact pin was rejected.
- Shared-source version bumps only, with unchanged content:
  - `session-observer-collab` 1.0.72
  - `session-fork-to-destination` 0.2.52
  - `consensus` plugin 0.2.4
  - `session` plugin 0.3.4

- Generated CLI scripts no longer throw when imported from `node -e` code
  with a positional argument. Node sets `process.argv[1]` to that argument,
  which need not be a file, and the real-path entrypoint guards added for
  symlinked installs called `realpathSync` on it, failing the import with
  `ENOENT`. A non-path `argv[1]` now means "not run as the CLI". The change
  applies to:
  - `session-observer-collab` 1.0.71 (`collab-control.mjs`,
    `claude-monitor.mjs`, and the Codex and Cursor stop hooks)
  - `agent-messaging` 1.0.23, including its Claude Code and Codex hooks
  - `consensus-review` 0.1.20
  - `create` 0.1.18, `decide` 0.1.18, `evaluate` 0.1.22
  - `panel` 0.1.15, `plan` 0.1.18, `refine` 0.1.21
  - `consensus` plugin 0.2.3 (`consensus.mjs`, `consensus-loop.mjs`) and
    `session` plugin 0.3.3

  `phone-a-friend` 0.1.14, `session-observer` 1.0.83, and
  `session-fork-to-destination` 0.2.51 are version bumps for shared-runtime
  changes only; their own content is unchanged.

- The consensus provider CLI now invokes Cursor as
  `cursor-agent --print --output-format json --force`. It previously omitted
  `--print`, and Cursor applies `--output-format` only in print mode. The
  `--force` policy is unchanged. Ships in the `consensus` plugin 0.2.6.

- Generated CLI scripts now run when invoked through a symlinked skill
  directory, such as `~/.claude/skills/<name>` pointing at
  `~/.agents/skills/<name>`. Their entrypoint guards compared unresolved paths
  or URLs, so a symlinked invocation skipped `main()` and exited 0 with no
  output. Every guard now compares real paths:
  - `session-observer-collab` 1.0.70 (`collab-control.mjs`)
  - `consensus-review` 0.1.19
  - `create` 0.1.17, `decide` 0.1.17, `evaluate` 0.1.21
  - `panel` 0.1.14, `plan` 0.1.17, `refine` 0.1.20
  - `consensus` plugin 0.2.2 (`consensus.mjs`, `consensus-loop.mjs`)
  - `phone-a-friend` 0.1.13, `session-observer` 1.0.82, and
    `session-fork-to-destination` 0.2.50 are version bumps for shared runtime
    changes only; their own content is unchanged.
- The shared consensus loop's CLI entrypoint moved to
  `src/plugins/consensus/core/consensus-loop-cli.ts`. Wrappers that bundle the
  loop (`create`, `decide`, `evaluate`, `plan`, and the `refine` scripts) no
  longer also run the loop's `main()` when executed, which previously printed
  a duplicate error and let helper scripts such as `refine-args.mjs` start the
  loop.

- `consensus-review` 0.1.18 captures tracked branch-diff and explicitly selected
  symlinks as unfollowed link-target text with Git mode `120000`, includes them
  in hash-based drift detection, and continues rejecting other non-regular
  filesystem entries before provider dispatch.

- `session-export-transcript` 2.0.36 protects external hardlink aliases to
  ordinary files recursively nested under both the effective and fixed-default
  Session Observer state roots without following symlinks.
  `session-fork-to-destination` 0.2.49 receives the required validation-only
  exporter source closure; its runtime behavior is unchanged.

- `session-export-transcript` 2.0.34 adds the opt-in Structured Activity Capture
  Index contract to its canonical instructions: one stable invocation key per
  captured call, a potentially large list, and the sensitive JSON as graph
  source of truth. `session-fork-to-destination` 0.2.48 receives the required
  validation-only exporter source closure; its runtime behavior is unchanged.

- `session-observer` 1.0.81 and `session-export-transcript` 2.0.33 distinguish a
  source-wide usage extraction failure as `not-read` with a content-free
  diagnostic instead of reporting runtime capability absence; the exporter now
  also documents its opt-in narrative invocation-key index.
  `session-observer-collab` 1.0.69 and `session-fork-to-destination` 0.2.47
  receive the required shared activity source closure.

- `session-export-transcript` 2.0.32 protects external hardlink aliases to any
  ordinary file directly inside the effective or default Session Observer state
  root, including Cursor state, backup-temporary, and future state files.
  `session-fork-to-destination` 0.2.46 receives validation-only exporter source
  dependency closure; its runtime behavior is unchanged.

- `session-export-transcript` 2.0.31 strengthens bounded-versus-complete
  projection evidence and atomic-write cleanup coverage, protects current
  Observer watch/control state hardlink aliases, and clarifies checkpoint roots
  and partial paired-output failures. `session-observer` 1.0.80,
  `session-observer-collab` 1.0.68, and `session-fork-to-destination` 0.2.45
  receive validation-only shared activity test closure; their runtime behavior
  is unchanged.

- `session-observer` 1.0.78 and `session-export-transcript` 2.0.29 keep optional
  source metadata out of the last-resort coverage budget, require ownership
  evidence at usage extraction, and make `source-skill-names` coverage include
  both native Claude source carriers. `session-observer-collab` 1.0.66 and
  `session-fork-to-destination` 0.2.43 receive validation-only shared-runtime
  version closure.

- `session-observer` 1.0.77 and `session-export-transcript` 2.0.28 preserve
  delivered activity before optional source metadata under byte pressure,
  identify Codex response usage by native thread, keep usage ownership and
  model/reset boundaries honest, retain bounded Claude `Skill` caller input,
  and make source-name coverage and deduplication explicit.
  `session-observer-collab` 1.0.65 and `session-fork-to-destination` 0.2.42
  receive validation-only shared-runtime version closure.

- `panel` 0.1.13 adds matching schema/local-validation response size limits and a stable schema identifier. `consensus-review` 0.1.15 documents exclusive finding locations and confidence semantics, and expresses the existing path restrictions without regex lookaround.
- `consensus` 0.2.1 packages the Review timeout control and Review/Panel schema compatibility fixes.
- `create` 0.1.16, `decide` 0.1.16, `evaluate` 0.1.20, `phone-a-friend` 0.1.12, `plan` 0.1.16, `refine` 0.1.19 receive the required version bumps for shared Claude provider schema regression coverage; their runtime behavior is unchanged.
- `consensus-review` 0.1.16 accepts nonempty POSIX filenames beginning with line terminators while preserving absolute-path and parent-traversal restrictions.
- `consensus-review` 0.1.15 and `panel` 0.1.13 ship Draft-07 response schemas accepted by Claude Code 2.1.278, preserving response constraints and provider validation. The strict Claude fixture now rejects unsupported schema dialects.
- `consensus-review` 0.1.15 exposes `--timeout-sec` (1–3,600 seconds, default 900) so callers can budget longer reviews without changing the wall-clock timeout policy.

### Added

- `session-export-transcript` 2.0.30 adds exact-session complete structured
  activity captures with one-snapshot native identity evidence, stable
  narrative anchors and physical provenance, unbounded total report retention
  with bounded previews, and guarded atomic JSON replacement.
  `session-observer` 1.0.79, `session-observer-collab` 1.0.67, and
  `session-fork-to-destination` 0.2.44 receive validation-only shared activity
  projection closure; their existing defaults remain unchanged.

- `session-observer` 1.0.76 and `session-export-transcript` 2.0.27 add
  captured-source token metadata with exact Claude Code message deduplication,
  separate Codex cumulative, last-turn, and response semantics, explicit reset
  and uncertainty diagnostics, model attribution only from native joins, and
  Cursor `not-recorded` status. `session-observer-collab` 1.0.64 and
  `session-fork-to-destination` 0.2.41 receive the shared runtime closure while
  their default behavior remains unchanged.

- `session-observer` 1.0.75 and `session-export-transcript` 2.0.26 add
  captured-source skill metadata, native Claude Code attribution and structured
  Skill invocation evidence, inferred Cursor `Read`/`ReadFile` skill-file
  loads, and the historical experimental Codex `read_file.file_path` carrier
  without parsing shell commands or instruction bodies.
  `session-observer-collab` 1.0.63 and `session-fork-to-destination` 0.2.40
  receive the shared activity runtime closure while their default behavior
  remains unchanged.

- `session-observer` 1.0.73 reports metadata-only unsuccessful terminal turns
  from native Claude Code, Codex, and Cursor lifecycle evidence while preserving
  exact-range checkpoint deduplication and keeping terminal events visible under
  `--quiet-empty`. `session-observer-collab` 1.0.61 proves those events do not
  create peer-message authority; `session-export-transcript` 2.0.24 and
  `session-fork-to-destination` 0.2.38 receive the shared transcript decoder
  closure without changing their user-facing behavior.

- `session-observer-collab` 1.0.45 completes the finite Claude Monitor's
  critical-path fixture proof across shared-cap exhaustion, lifecycle changes,
  identity and continuity failures, private no-op progress, concurrent runners,
  interrupted event/slot/output stages, real Claude transcript digestion, and
  Codex, Claude Code, and Cursor peers without public-offset mutation.

- `agent-messaging` 1.0.13 and `session-observer-collab` 1.0.37 add the
  fixture-tested finite Claude composed Monitor: exact activation and peer pins,
  inbox-first selection, shared message/observation slots, slot-before-private-
  cursor-CAS ordering, bounded range-only notifications, explicit re-arm without
  budget reset, and truthful non-retryable observation-attempt status. Live
  Claude receipt remains separately authorized and unverified.

- `agent-messaging` 1.0.9 and `session-observer-collab` 1.0.35 compose one
  fixture-tested, composition-capable Codex Stop owner with inbox-first
  selection, a shared finite continuation budget, observer-CAS loss containment,
  exact-ID dedup guidance, and fail-closed Claude/Cursor fallbacks. Exact expiry
  equality is now inactive, and output-attempt diagnostics are recorded only
  after the final veto check.

- `session-observer-collab` 1.0.34 opens and joins the shared collaboration
  container without enabling messaging delivery, bundles the immutable shared
  log runtime in both distributions, and replaces hand-edited Markdown logs
  with append/show/render commands while preserving separate observer offsets.

- `agent-messaging` 1.0.7 adds explicit bounded host-probe plans, sanitized
  receipt and owned-cleanup contracts, a fixture-tested 4,096-receipt validation
  benchmark, and an honest host acceptance matrix; live Codex, Claude Code, and
  Cursor rows remain unverified/manual, and no Cursor adapter is fabricated.

- `agent-messaging` 1.0.6 adds a finite foreground request-only watch with
  deterministic batch claims, shared continuation slots, ownership rechecks,
  a 30-minute/activation-expiry cap, explicit Claude Monitor reconfirmation,
  and no daemon, self-rearm, or automatic provider claim.

- `agent-messaging` 1.0.5 adds fail-closed Codex and Claude Code prompt/Stop
  adapters, exact-session observer ownership detection, scoped third-party hook
  fingerprints, Claude Monitor attestation, explicit registration generation,
  bounded untrusted envelopes, and separate fixture-versus-live capability
  labels; no live hook, trust, provider, or global configuration is changed.

- `agent-messaging` 1.0.4 adds immutable activation epochs, fixed or
  provenance-bound human-idle expiry, finite non-reusable continuation slots,
  retryable event/message claims, redacted bounded diagnostics, and honest
  attempt-versus-delivery status without enabling any live host integration.

- `agent-messaging` 1.0.0 adds a dependency-free manual mailbox and immutable
  collaboration log for three or more local coding-agent sessions, shipped as
  a standalone skill and Session plugin-local `messaging` with exact identity,
  explicit takeover, addressed messages, recipient acknowledgments, and
  retained closeout history.
- `session-observer` 1.0.66 delivers opt-in Cursor activity through the existing terminal checkpoint and atomic delivery state, including activity-only settlement deltas without replay; `session-export-transcript` 2.0.20 exports settled and pending-lifecycle Cursor calls with separate source and delivery coordinates, while `session-observer-collab` 1.0.55 and `session-fork-to-destination` 0.2.32 receive the required shared runtime closure update without changing their activity defaults.
- `session-observer` 1.0.65 and `session-export-transcript` 2.0.19 add the shared internal Cursor activity extractor with terminal-settled frame/block identity, snapshot-scoped pending calls, separate pending counts, explicit not-recorded result coverage, and distinct source/delivery frame coordinates; `session-observer-collab` 1.0.54 and `session-fork-to-destination` 0.2.31 receive the required shared runtime closure update without enabling Cursor activity delivery.
- `session-export-transcript` 2.0.16 adds opt-in bounded source-attributed Claude Code and Codex activity to sanitized Markdown exports, including explicit sensitive-data labels, preview and size limits, source locators, omission counts, and unread external-output and child-trajectory coverage while preserving default exports and filenames; `session-fork-to-destination` 0.2.28 receives the required exporter runtime closure update without enabling activity in fork previews.
- `session-observer` 1.0.61 delivers opt-in activity-only Claude Code and Codex watch updates without a separate activity cursor, retains activity and new coverage under `--quiet-empty`, marks activity-only deltas, and keeps event logs metadata-only; `session-observer-collab` 1.0.50 and `session-fork-to-destination` 0.2.26 receive the required shared observer runtime closure update without enabling collaboration activity.
- `session-observer` 1.0.59 exposes opt-in source-attributed activity in review and catch-up digests while preserving the outer digest schema, conversation budgets, ask-user context, and existing state advancement; `session-observer-collab` 1.0.48 and `session-fork-to-destination` 0.2.24 receive the required shared observer runtime closure update without enabling activity in collaboration flows.
- `session-observer` 1.0.56, `session-observer-collab` 1.0.45, `session-export-transcript` 2.0.13, and `session-fork-to-destination` 0.2.21 add the shared detailed-read-to-projection activity entrypoint, verified end to end against the obscured Claude Code and Codex captures.
- `session-observer` 1.0.54, `session-observer-collab` 1.0.43, `session-export-transcript` 2.0.11, and `session-fork-to-destination` 0.2.19 add pure mode-bounded activity projection with deterministic UTF-8 size guards, source-scoped counts and locators, late-call context, failure-first selection, and honest global omission counts.
- `session-observer` 1.0.52, `session-observer-collab` 1.0.41, `session-export-transcript` 2.0.9, and `session-fork-to-destination` 0.2.17 add internal exact-ID activity correlation, native tool categories, Codex inherited-history ownership, and separate response-stream and standalone-item evidence counts without inferred links.
- `session-observer` 1.0.50, `session-observer-collab` 1.0.39, `session-export-transcript` 2.0.7, and `session-fork-to-destination` 0.2.15 add internal schema-v1 Claude Code and Codex activity extraction with source attribution, stable physical and logical locators, and bounded diagnostics; extraction preserves native call arguments without reading sidecars or enabling a consumer.
- `session-observer` 1.0.49, `session-observer-collab` 1.0.38, `session-export-transcript` 2.0.6, and `session-fork-to-destination` 0.2.14 add shared detailed transcript reads with stable physical-line diagnostics and zero-based decoded-record positions while preserving legacy reader output and warnings; lightly obscured Claude Code, Codex, and Cursor activity fixtures record the observed native carriers without raw session content.
- `consensus-review` 0.1.7 completes the three-selector non-interactive CLI, deterministic OAT-compatible Markdown rendering, absolute artifact handoffs, explicit post-drift export, and host-facing scope-selection workflow; the `consensus` plugin 0.2.0 adds plugin-local `review` and is the first plugin release supporting strict `defaults.reviewers` configuration (older binaries reject that key).
- `consensus-review` 0.1.5 adds bounded branch, selected-file, and document scope capture; canonical external run state; ordered reviewer configuration and selection; bounded request prompts; one-shot deep result validation and host-owned JSON persistence; and selected-path drift evidence with explicit coverage limits.
- Review-default configuration propagation updates `create` 0.1.13, `decide` 0.1.13, `evaluate` 0.1.17, `panel` 0.1.10, `phone-a-friend` 0.1.9, `plan` 0.1.13, `refine` 0.1.16, `session-observer` 1.0.44, `session-observer-collab` 1.0.33, and `session-fork-to-destination` 0.2.9.
- `pnpm run validate:skill-versions` now also requires a new line under `## [Unreleased]` in `CHANGELOG.md` whenever a canonical skill `metadata.version` or a plugin release version changes, so a bump cannot ship without release notes.
- `next-steps` 1.0.0 standalone skill for contextual, justified recommendations
  that do not execute the proposed work.
- `must-we` 1.0.0 standalone skill for evidence-based necessity verdicts and
  smaller sufficient alternatives; “do we need to” remains a natural-language
  cue rather than an installed alias.
- `session-retro` 1.0.0 as a standalone skill and Session plugin member
  `retro`, with a bundled report template, optional observer integration, and
  read-only privacy boundaries.
- `session` plugin 0.2.0 adds `retro` without requiring the Consensus plugin.
- `complexity-review` 1.0.2 standalone instruction-only skill, promoted from its newer public-safe personal source with its evidence guide: restates the contract and minimum proof, establishes the simplest viable baseline, inventories complexity including process ceremony, applies the deletion test, and reports a keep/simplify/defer/delete ledger with graded evidence and reintroduction triggers.
- `consensus-create` skill for generating a new artifact from a brief with v3 defaults (`independent_draft`, `parallel_synthesized`, `maximum`), optional templates, generated runtime output, bundled brief examples, a deliberation log, and `consensus-resolution` metadata including peer and synthesis call counts.
- `consensus-decide` skill for choosing between documented options with v3 defaults (`independent_draft`, `parallel_synthesized`, `minimal`), required markdown headings including `## Dissent / Unresolved Disagreement`, generated runtime output, bundled options examples, a deliberation log, and `consensus-resolution` metadata.
- `consensus-plan` skill for turning a goal and inline constraints into a structured markdown plan with v3 defaults (`independent_draft`, `parallel_synthesized`, `moderate`), required `## Steps`, `## Dependencies`, and `## Risks` headings, generated runtime output, bundled goal examples, a deliberation log, and `consensus-resolution` metadata.
- `consensus-panel` skill for single-round neutral moderator panels with attributed provider-backed responses, `--panelists`, `--panel-size`, JSONL status events, generated runtime output, bundled question examples, and shortfall diagnostics.
- `phone-a-friend` skill for one-shot advisory peer consultation, with a reusable advisory JSON schema, schema contract test, operator reference, and example prompt/advisory payloads; the host keeps responsibility for context selection, peer choice, and dispositioning the take.
- `consensus config get/list/set/clear` for JSON-first user/project/effective panel and consensus defaults, with documented config paths and precedence integrated across the consensus-family wrappers and panel workflow.
- `session-observer-collab` standalone skill for a bounded N=2 collaboration protocol (one user, two mutually observing agent sessions) with exact peer pins, bounded lifecycle continuation, capability disclosure, versioned XDG lease state, and deterministic closeout; composes the base `session-observer` CLI for transcript discovery, normalization, and offsets.
- `install.sh` supports optional integrity verification: set `CONSENSUS_INSTALL_SHA256` to the expected checksum and the installer fails closed on mismatch before anything lands in the install target (checksum publication added to the release checklist).
- `session` plugin 0.1.0 with plugin-local `handoff`, `export-transcript`, and
  `fork-to-destination` skills, independently versioned from the consensus
  plugin and from its member skills.
- `session-handoff` 1.1.2 as an authored public skill with optional
  `session-observer` and `session-export-transcript` integrations and no
  implicit installation or active user-install replacement.
- Documentation site retheme (dark terminal-serif palette with a derived light mode, site-palette Mermaid, accessible horizontally scrollable diagrams, base-path-safe images) and a Markdown & Visuals catalog with copyable syntax and rendered examples.
- Twelve source-verified diagrams across the User Guide and Engineering pages, three with hand-authored SVG counterparts (source-to-distribution, peers-not-personas, provider process boundary).
- Engineering guides: TypeScript & Build Tooling, Testing, Consensus Runtime, CI & Quality Gates, Releases & Versioning; User Guide reorganized into Getting Started, Plugins (Consensus, Session), and capability-grouped Standalone Skills, with the README as a task-oriented entry point.
- `defaults.peers` model and effort now reach dispatch in Create, Decide, Plan, Refine, and Evaluate (`create`/`decide`/`plan` 0.1.10, `refine` 0.1.13, `evaluate` 0.1.14); peer agents travel to the standalone loop as JSON (`--peer-agents`) so model IDs may contain delimiters, and the configuration page's model/effort limitation is removed.
- Deterministic observer re-arm tests covering SIGTERM, control-stop, max-runtime expiry, filtered-only ranges, startup appends, and competing consumers (`session-observer` 1.0.41); the Claude Code collaboration reference now records live Monitor evidence, the 30-minute cap, the re-arm gap read, and an explicit worktree handback rule (`session-observer-collab` 1.0.30).

### Changed

- `consensus-review` 0.1.17 clarifies background execution and polling versus hard host timeouts while preserving the configurable 900-second default.

- `session-observer` 1.0.72 makes the SIGTERM re-arm regression wait for the
  exact delivered delta and durable checkpoint before a clean second shutdown,
  removing its fixed 120 ms subprocess lifetime assumption;
  `session-observer-collab` 1.0.60 and `session-fork-to-destination` 0.2.37
  receive the required observer-owner version closure without behavior changes.

- `agent-messaging` 1.0.15 and `session-observer-collab` 1.0.39 share Claude
  hook inventory and automatic-owner assessment from the canonical
  collaboration runtime instead of bundling those read-only primitives from a
  sibling skill.

- `agent-messaging` 1.0.10 documents the shipped bounded delivery
  and Codex observer-composition contract across the standalone and Session
  forms; Collaborative Observer documentation records its 1.0.35 shared-log and
  single-owner behavior. All live delivery rows remain unverified/manual, Cursor
  remains manual-only, and Claude composed Monitor remains pending.

- `session-observer` 1.0.69 and `session-export-transcript` 2.0.22 correct the documented activity-coverage boundary: schema v1 reports recorded Claude persisted-output references and recorded Claude/Codex child IDs, while Cursor `agent-tools/` and child-transcript surfaces remain unopened without dedicated per-reference coverage. The exporter checklist now describes its stable metadata version and separates default conversation sanitization from the opt-in bounded activity appendix.
- `session-observer` 1.0.67 and `session-export-transcript` 2.0.21 document and package the opt-in activity contract across canonical skill guidance, transcript references, and the documentation site: mode-specific budgets, one-read/stateless behavior, late-call context, explicit unread/unavailable evidence, Cursor settlement and retrospective pending-lifecycle review, and sensitive-data boundaries; `session-observer-collab` 1.0.56 and `session-fork-to-destination` 0.2.33 receive the required dependent-owner version closure without enabling activity in their flows.
- `consensus-review` 0.1.13 emits OAT's `Critical` / `High` / `Medium` / `Low` review tiers and matching `C` / `H` / `M` / `L` finding IDs; retired `important` and `minor` severities are rejected instead of producing artifacts that current OAT review receivers fail closed on.
- Clean-break session names: `export-session-transcript` is now
  `session-export-transcript`, and `coding-session-handoff` is now
  `session-fork-to-destination`. No aliases, redirects, wrappers, or old-name
  payloads are generated.
- Authored skills now live under `src/skills/`; declared standalone and plugin
  installation units are generated under `skills/` and `plugins/`.
- Skill frontmatter now uses quoted stable `metadata.version` as its sole
  authored version. Generated forms share that skill version, while consensus
  and session plugin release versions remain independent.
- `session-fork-to-destination` is described as alpha with explicit limits rather than "experimental, not released" (0.2.5); its CLI status string is unchanged.
- "Collaborative Observer" is the navigation label for `session-observer-collab` site-wide.
- Loop-free helpers extracted to `src/plugins/consensus/shared/cli-helpers-core.ts`; Panel imports the core and drops nine duplicated helpers (`panel` 0.1.7, `phone-a-friend` 0.1.6); the loop-coupled layer re-exports the core.
- Repository validation moved the provider install-matrix gate from the README to the canonical Installation page; the README keeps a standalone quick start and links to the matrix.

### Removed

- The `legacySkillOwners` rename map in `src/distributions.ts`. Skill-version
  validation no longer carries a repository-wide pre-rename attribution table;
  both renames are on `main`, and a caller can still inject `legacyOwners` for
  an explicitly older base. The clean-break guard on the renamed-away output
  paths stays, now as an explicit `obsoleteDistributionOutputs` list.
- The paused, unverified `coding-session-handoff` executor: its CLI, handoff,
  provider, reconcile, and behavior-gate source and tests, the generated
  `tools/coding-session-handoff/coding-session-handoff.mjs`, its build
  declaration, and its README and capability matrix. The shipped
  `session-fork-to-destination` guidance skill is unaffected; its docs page and
  `SKILL.md` are now the only operator-facing entry-point reference
  (`session-fork-to-destination` 0.2.7).
- The `shared/transcript-core/` compatibility README and the
  `pnpm run sync:transcript-core` compatibility script. `pnpm run build` is the
  only generated-output command; the canonical source stays at
  `src/shared/transcript/runtimes.ts` (`session-export-transcript` 2.0.1,
  `session-fork-to-destination` 0.2.6).

### Fixed

- `session-observer` 1.0.74 preserves meaningful Claude content alongside
  aborted, truncated, and interruption terminal metadata while omitting and
  explicitly accounting only provider API-error records. Claude interruption
  joins now require a prior assistant and fold abort evidence across repeated
  message blocks, and watch totals are labeled as all emitted events.
  `session-observer-collab` 1.0.62 receives the corrected observer runtime.
  `session-export-transcript` 2.0.25 and `session-fork-to-destination` 0.2.39
  carry validation-required version bumps because their distributions
  transitively declare the changed shared transcript source; their generated
  runtime content is unchanged by this fix.

- Installation docs correct the plugin update model. Claude Code and Codex do
  copy the plugin tree into a pinned per-provider cache, so a `git pull` alone
  does not refresh an install; `claude plugin update` is keyed on the plugin
  manifest version and reports `already at the latest version` when only skill
  versions changed. Records an observed cursor-agent 2026.09.18 case where
  `plugin marketplace update` left a git-URL marketplace on a stale clone and
  under-reported its plugins, with remove/re-add as the recovery step. Adds a
  standalone-skill update procedure
  and an installed-version audit snippet, and points `AGENTS.md` and the README
  at the per-provider refresh commands. Also re-verifies the Install matrix
  Cursor claims on cursor-agent 2026.09.18: Claude Code plugin discovery is
  confirmed and re-stamped, and `--plugin-dir` "nothing is written under
  `~/.cursor/`" is corrected to `~/.cursor/plugins/`, since the run still writes
  ordinary session state.

- `session-observer` 1.0.71, `session-observer-collab` 1.0.59, `session-export-transcript` 2.0.23, and `session-fork-to-destination` 0.2.36 reconcile the merged Session Fidelity runtime closure with Agent Messaging's portable Codex and Cursor Stop-hook stdin handling, preserving activity-aware observer/export behavior and Linux socket-backed hook execution.
- `session-observer-collab` 1.0.48 reads Codex and Cursor Stop-hook payloads
  directly from the stdin stream so socket-backed Linux hook invocations no
  longer fail while reopening `/dev/stdin`.

- `session-observer-collab` 1.0.47 decodes URL-derived repository paths in its
  generated shared-log integration test before filesystem access.

- `agent-messaging` 1.0.22 decodes URL-derived repository paths in its
  standalone and Session payload packaging test before filesystem access.

- `agent-messaging` 1.0.21 removes only owned entries from valid Codex hook
  arrays during uninstall, preserving primitive, array, absent-event, malformed,
  and unrelated configuration shapes.

- `agent-messaging` 1.0.20 times the first activity-receipt activation read as
  cold and the second as warm, tests their true invocation order, and honestly
  relabels the earlier primed-call measurements as historical warm evidence.

- `agent-messaging` 1.0.19 classifies malformed JSON in `--command` and
  `--installed-plugins` as invalid CLI input while retaining strict array and
  string-map shape validation.

- `session-observer-collab` 1.0.46 makes every lifecycle command honor a
  validated absolute `--root`, rejects command-specific unknown options, proves
  generated Codex/Cursor Stop hooks through symlinked bundles, and cleans
  Monitor packaging fixtures after execution.

- `session-observer-collab` 1.0.45 lets private no-op cursor progress advance
  from an armed lease; previously the composed Monitor stopped with `armed`
  instead of continuing its finite poll.

- `agent-messaging` 1.0.18 makes the Claude composed-ownership fixture use a
  real resolved settings source instead of relabeling an empty Codex inventory,
  preserving the fail-closed production inventory contract in the full suite.

- `session-observer-collab` 1.0.44 aligns composed Claude Monitor polling at
  1000 ms, rejects relative state roots, and documents that selected requests
  must be acknowledged before re-arm can yield to observation.

- `session-observer-collab` 1.0.43 gives the finite Claude Monitor an explicit
  redacted terminal status, nonzero refusal exits, detailed input diagnostics,
  message-attempt diagnostics, and complete consistent
  arm/enable/launch/re-arm invocation guidance.

- `session-observer-collab` 1.0.42 requires an armed or waiting lease when a
  composed Claude Monitor starts or iterates, and accepts the triggered state
  after cursor CAS only when no identity or continuity refusal is present.

- `agent-messaging` 1.0.17 and `session-observer-collab` 1.0.41 keep
  interrupted and outcome-unknown observation attempts out of message retry
  status, leaving pinned-range recovery as their only advertised path.

- `agent-messaging` 1.0.16 and `session-observer-collab` 1.0.40 resolve the
  standard bounded Claude settings inventory by default, persist its exact
  sources in each activation, and re-inspect the same sources at every delivery
  boundary; absent, unreadable, unresolved, or changed inventories stay manual.

- `agent-messaging` 1.0.14 and `session-observer-collab` 1.0.38 make shipped
  hook and Monitor entrypoints execute correctly through real or symlinked
  installation paths, including URL-escaped paths.

- `agent-messaging` 1.0.12 binds every standalone Stop and foreground-watch
  ownership recheck to the active epoch's immutable controller, so a newly
  composed observer owner makes an in-flight standalone boundary emit nothing
  while preserving its finite claims and activation state.

- `agent-messaging` 1.0.11 and `session-observer-collab` 1.0.36 require the
  versioned, content-bound Phase 3 observer composition capability, keep
  registration bound to the active activation's immutable controller across
  lease changes, and verify that inbox presentation and acknowledgment preserve
  both the real public observer offset and the private collaboration cursor.

- `agent-messaging` 1.0.8 closes Phase 2 fail-closed gaps: host output now
  revalidates activation and ownership after claims, Stop retries consume the
  newest explicit generation, human-idle renewal requires exact host evidence,
  observer leases and hook fingerprints validate their complete effective
  configuration, diagnostics remain confined to allowlisted records, live
  probes require quiescent abort and verified cleanup, and activation timestamps
  enforce the 24-hour cap on every read.

- `agent-messaging` 1.0.3 and `session` plugin 0.3.2 reject ancestor-symlink
  storage paths before reads or mutation, classify records relative to the
  configured root, and recover idempotently from interrupted collaboration
  creation while reporting generated recovery paths.
- `agent-messaging` 1.0.2 and `session` plugin 0.3.1 keep binding-cap winners
  readable, reject stale initial joins, replay takeover mail as actionable,
  contain rendered-log writes across ancestor symlinks, hash every
  authoritative record, and exercise real process-isolated publication and
  sender contention.
- `agent-messaging` 1.0.1 and `session` plugin 0.3.0 complete the maintained
  product inventories, validate every authoritative schema-v1 record, recover
  interrupted initial joins, enforce bounded writers and history output, add
  durable CLI reply references, report closure/takeover races and inactive exit
  states, harden rendered-log inspection, and expand adversarial/copied-runtime
  coverage.
- `session-observer` 1.0.70 reports the effective legacy tool-call and tool-result filters when opt-in activity suppresses duplicate conversation markers, and accounts for those suppressed entries; `session-observer-collab` 1.0.58 and `session-fork-to-destination` 0.2.35 receive the required observer-runtime closure update.
- `session-observer` 1.0.69 documents the watcher stat-failure split: missing paths (`ENOENT`/`ENOTDIR`) emit `WATCH_TRANSCRIPT_PATH_UNAVAILABLE` with scoped reset and re-arm guidance, while other failures such as `EACCES` emit `WATCH_TRANSCRIPT_STAT_FAILED`, preserve state, and require filesystem repair without reset. Cursor schema guidance now distinguishes terminal-settled stateful delivery from snapshot-scoped `pending-lifecycle` evidence in stateless review and export.
- `session-observer` 1.0.68 preserves the original error code and message when a live Claude Code or Codex watcher cannot stat its transcript for a reason other than `ENOENT` or `ENOTDIR`, and reserves path-reset guidance for actual missing-path failures; `session-observer-collab` 1.0.57 and `session-fork-to-destination` 0.2.34 receive the required observer-runtime closure update without changing their workflows.
- `session-observer` 1.0.64 budgets the final escaped activity Markdown emitted by review and watch text paths while retaining an explicitly labelled compact-JSON budget for JSON output; `session-export-transcript` 2.0.18 retains its Markdown-specific 64 MiB activity guard, and `session-observer-collab` 1.0.53 plus `session-fork-to-destination` 0.2.30 receive the required shared-runtime closure update.
- `session-observer` 1.0.63 and `session-export-transcript` 2.0.17 render recorded activity Markdown punctuation as inert data, including links, emphasis, strikethrough, fences and HTML, with adversarial export coverage for hidden instructions, reasoning, synthetic secret-like strings, oversized previews and unread external tails; `session-observer-collab` 1.0.52 and `session-fork-to-destination` 0.2.29 receive the required shared-runtime closure update without enabling activity in collaboration or fork previews.
- `session-observer` 1.0.62 retains activity-only watch deltas when byte limits omit every displayed event but delivered-range counts or omission accounting still prove activity; `session-observer-collab` 1.0.51 and `session-fork-to-destination` 0.2.27 receive the required shared observer runtime closure update without enabling collaboration activity.
- `session-observer` 1.0.60 rejects `--include-activity` before state mutation for unsupported Cursor delivery paths; `session-observer-collab` 1.0.49 and `session-fork-to-destination` 0.2.25 receive the required shared observer runtime closure update.
- `session-observer` 1.0.58, `session-observer-collab` 1.0.47, `session-export-transcript` 2.0.15, and `session-fork-to-destination` 0.2.23 keep activity reports within their serialized byte and displayed-invocation envelopes while preserving explicit metadata and evidence-group omission counts.
- `session-observer` 1.0.57, `session-observer-collab` 1.0.46, `session-export-transcript` 2.0.14, and `session-fork-to-destination` 0.2.22 preserve exact source snapshot and native argument evidence while keeping parse diagnostics and projected output bounded and content-free.
- `session-observer` 1.0.55, `session-observer-collab` 1.0.44, `session-export-transcript` 2.0.12, and `session-fork-to-destination` 0.2.20 retain a linked failed item's sole output preview when its exact-ID-linked result has no output carrier.
- `session-observer` 1.0.53, `session-observer-collab` 1.0.42, `session-export-transcript` 2.0.10, and `session-fork-to-destination` 0.2.18 keep Codex activity ownership unknown when child lineage or history boundaries are incomplete or conflicting, and classify the observed current task and asynchronous ask native names without broadening unknown-name matching.
- `session-observer` 1.0.51, `session-observer-collab` 1.0.40, `session-export-transcript` 2.0.8, and `session-fork-to-destination` 0.2.16 keep extractor exceptions distinct from malformed source input, locate Claude's record-level `toolUseResult` carrier once at its top-level source path, and preserve explicit interruption as cancelled evidence.
- `session-observer` 1.0.49, `session-observer-collab` 1.0.38, `session-export-transcript` 2.0.6, and `session-fork-to-destination` 0.2.14 harden Codex identity boundaries by binding persistent observer cache hits to subsecond filesystem identity, rejecting malformed present lineage fields in the first native header, and preventing transcript export from selecting an invalid native identity through marker or fallback paths.
- `session-observer` 1.0.48, `session-observer-collab` 1.0.37, `session-export-transcript` 2.0.5, and `session-fork-to-destination` 0.2.13 reject ID-less first Codex headers that precede native inherited headers, reject exact-pin ambiguity across distinct canonical Claude/Codex/Cursor sources while deduplicating path aliases, prefer Codex roots for unpinned export marker matches and marker-miss fallback, and fail stateful catch-up before delivery when saved state cannot be read. The observer release notes also cover the existing fail-closed missing-path watcher exit, marked-review state-read error, and transcript-shrink hard stop.
- `session-observer` 1.0.47 and `session-observer-collab` 1.0.36 document the native Codex identity and lineage boundary, Claude human versus runtime-notification provenance, fail-closed saved-position binding, and exact scoped reset/re-arm procedure; `session-fork-to-destination` 0.2.12 aligns its discovery regression with the first physical Codex header contract.
- `session-observer` 1.0.46, `session-observer-collab` 1.0.35,
  `session-export-transcript` 2.0.4, and `session-fork-to-destination` 0.2.11
  distinguish native Claude human input from runtime task notifications across
  observer rendering and ranking, collaboration continuation, transcript
  export, and fork previews.
- Codex transcript identity now uses the first physical `session_meta` header,
  corroborates recognized rollout filenames, and keeps root, direct-parent,
  fork, and inherited-history lineage separate (`session-observer` 1.0.45,
  `session-observer-collab` 1.0.34, `session-export-transcript` 2.0.3,
  `session-fork-to-destination` 0.2.10).
- `consensus-review` 0.1.12 rejects symlink and non-regular request files before opening them, and uses no-follow nonblocking open flags before bounded regular-file reads.
- `consensus-review` 0.1.11 binds the deterministic clean and all-severity receipt fixtures byte-for-byte to `renderReviewMarkdown`, so receiver evidence cannot drift from renderer output.
- Review host verification now treats a matching inherited parent as authoritative despite unrelated ambient markers, rejects explicit mismatches, and retains exact-single-marker verification when no parent is inherited (`consensus-review` 0.1.10, `create` 0.1.15, `decide` 0.1.15, `evaluate` 0.1.19, `panel` 0.1.12, `phone-a-friend` 0.1.11, `plan` 0.1.15, `refine` 0.1.18).
- Mixed host-marker shells now preserve explicit `CONSENSUS_PARENT_HOST` precedence and the established Claude → Codex → Cursor fallback priority, so recursion-depth child state remains enforced (`consensus-review` 0.1.9, `create` 0.1.14, `decide` 0.1.14, `evaluate` 0.1.18, `panel` 0.1.11, `phone-a-friend` 0.1.10, `plan` 0.1.14, `refine` 0.1.17).
- `consensus-review` 0.1.8 now publishes canonical and exported Markdown atomically without overwrite, reports diagnostic paths only after successful persistence, and bounds growing request-file reads to 256 KiB plus one detection byte.
- `consensus-review` 0.1.6 now rejects capture-to-baseline scope drift before dispatch, preserves bounded author provenance without presenting requested reviewer options as observed, supports file and document scopes without a first commit, records resolved Git and comparison identities, and writes one labeled diagnostic after final-result persistence failures.
- `consensus-review` 0.1.2 now fails closed when Codex capture paths resolve through symlinks, alias protected inputs, or reuse pre-existing targets, and when inherited consensus depth is malformed or out of range; source and copied-installed-bundle regressions cover both boundaries.
- The shared p06 provider-runtime hardening is propagated with explicit version impact to `create` 0.1.12, `decide` 0.1.12, `evaluate` 0.1.16, `panel` 0.1.9, `phone-a-friend` 0.1.8, `plan` 0.1.12, and `refine` 0.1.15.
- Generated-runtime and installation-owner reconciliation after the clean-break main merge updates `session-observer` 1.0.43, `session-observer-collab` 1.0.32, `session-export-transcript` 2.0.2, and `session-fork-to-destination` 0.2.8.
- Refine's peer-model forwarding tests no longer inherit the host markers of the process running the suite, so the built-in default peer order (`detectHost` puts the detected host first) is fixed rather than chosen by whether the runner is a Claude Code or Codex shell (`refine` 0.1.14).
- The consensus wrapper subprocess path now supports caller-supplied deadlines with SIGTERM→SIGKILL escalation, guards stdin against failed-spawn writes, and force-settles with stdio teardown when a descendant process holds the pipes open after kill (`refine` 0.1.7, `evaluate` 0.1.8, `panel` 0.1.2; shared-runtime consumers `create`/`decide`/`plan` 0.1.5). No default timeout is wired yet — deadlines apply where a caller passes one.
- The `session-observer` watch loop caches transcript classification and metadata by file signature (path, mtime, size), eliminating full re-reads of unchanged transcripts on every poll tick (`session-observer` 1.0.7, `session-export-transcript` 1.0.4).
- Consensus loop `records.json` and status writes are now atomic (same-directory temp file + fsync + rename), so a crash mid-write can no longer corrupt a resumable deliberation session (`refine` 0.1.6, `evaluate` 0.1.7).
- The provider CLI host-recursion guard now propagates depth and enforces `max_depth` across cross-provider peer chains; alternating-provider spawn chains can no longer bypass the recursion cap.
- `session-observer` state locks now record their owner PID and recover from stale locks left by crashed processes, using a race-hardened rename-based reclaim with post-claim re-verification (a narrow multi-contender window documented in the source remains, funneled through exclusive lock creation); the codex cwd cache is written atomically (`session-observer` 1.0.6).
- `writeSectionOutput` and `seedRecordsFile` in the consensus loop now use the atomic temp+fsync+rename writer, with no-residue and previous-file-survival tests.
- Refine's parallel worker path forwards configured peer model/effort through the standalone loop invoker (previously sent null).

## [0.1.0] - 2026-06-20

### Added

- Initial `consensus` plugin package scaffold.
- `consensus-refine` skill instructions and section-runner contract.
- Multi-provider plugin manifests and repo-root marketplace entries.
- Baseline documentation, structural validation, and CI scaffolding.
- Alternating-mode deliberation loop with hash convergence, impasse handling, section parsing, and publishable deliberation artifacts.
- Sequential wrapper flow plus host-mediated parallel prepare/fan-in orchestration.
- Resume support for canonical artifact state, corrupt-section fail-closed handling, skip flags, and user intervention records.
- Provider CLI setup and verification guidance for local provider availability.
- Mocked smoke test coverage for dependency-free end-to-end validation.
- Node.js 22+ runtime and CI baseline.
- `consensus-evaluate` skill for judging an artifact against a rubric/spec with v3 defaults (`shared_input`, `parallel_revision`, `minimal`), unified findings, embedded per-peer `consensus-verdict` records, and dissent/unresolved-dissent surfacing.
- Generated TypeScript runtime outputs for `consensus-evaluate` and its shared consensus loop copy, with plugin manifests, skill docs, README status, and generated-output drift guards updated.

### Iteration modes

- Two parallel iteration modes selectable with `--iteration`: `parallel_revision` (both peers revise simultaneously each round, converging on emergent agreement; 2x peer calls) and `parallel_synthesized` (parallel revision plus a per-round wrapper-driven synthesis merge; 2x peer calls + 1 synthesis call). `alternating` remains the default and is regression-locked.
- Configurable synthesizer via `--synthesizer` (defaults to the first peer; validated against the provider inventory) so routine merging can run on a cheaper model; synthesizer identity is recorded in every synthesis record and the resolution block.
- Agency-gated escalation ladder: deterministic triggers (persistent disagreement, oscillation, budget exhaustion, near-done drift) emit a structured `escalation_required` event routed by `--agency` to the user or the host. Host decisions re-enter with `--resume --host-direction "<text>"` (and optional `--host-decision-kind`) as attributed orchestrator rounds; genuinely-stuck host escalations promote to the user.
- Unified v1 deliberation record schema across all three modes (mode-aware verdicts, synthesis records, attributed intervention rounds, extended byte caps); v0 artifacts are rejected fail-closed on resume with no migration.
- Cost disclosure: `run_started` carries `iteration_mode` and `calls_per_round`; `run_completed` and the resolution block report `peer_calls` and `synthesis_calls`. Routine events carry no deliberation content — `escalation_required` is the only content-bearing event.
- Resume and host-mediated parallel-section orchestration extended to the new modes and interruption points (mid-pair, pending-synthesis, pending-escalation).

### Release validation

- Local automated verification passed on 2026-06-20: `pnpm run build`, `pnpm run type-check`, `pnpm run build:check`, `pnpm run test` (72 files / 726 tests), `pnpm run validate`, and `pnpm run smoke`.
- Provider CLI local check passed; `consensus provider ls --json` reported `claude`, `codex`, and `cursor` ready.
- Claude Code local marketplace install from the release-candidate checkout passed and exposed both shipped consensus skills (`evaluate`, `refine`) plus the section runner; Codex local install passed from the configured local `skills` marketplace.
- Live provider E2E passed with Cursor as an authenticated peer: direct provider smoke, Refine, and Evaluate all converged with `--peers cursor,codex` (`strategy_used: "prompt_only"`, first-attempt schema success).
- Interactive provider permission/runtime smokes completed on 2026-06-20 against live runtimes: Claude Code and Cursor surfaced and approved a `node` exec prompt before running the wrapper, and Codex ran the wrapper under its sandboxed exec path (no prompt for the read-only command by design, even under `on-request`); all returned `ok: true`. See `RELEASING.md` for the per-provider snapshot.
