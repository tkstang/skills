---
title: 'Standalone Skills'
description: 'Find independently installable skills by capability, including members also available through Consensus or Session.'
---

# Standalone Skills

Session skills can be installed individually or through Session. Align,
Debrief, Sitrep, Reorient, Next Steps, Explain Options, Must We, Catch Up, Keep It Moving (`kim`), and Seshtk CLI
keep the same names in both forms; other Session members use the canonical names listed in their
guides. Observer and Collaborative Observer are standalone skills and Consensus
members only. `author-skill`, `complexity-review`, `babysit-pr`, and `land-pr`
are standalone only.

Choose by what the next session needs:

Consensus also offers standalone [Delegate](../consensus/delegate.md),
[Phone-a-friend](../consensus/phone-a-friend.md), and
[Review](../consensus/review.md). Choose the standalone or plugin form of a
skill to avoid duplicate entries.

| Goal                                                                          | Use                                                           | What carries forward                                                                                                                                                       |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repair a PR until CI and reviews are green                                    | [Babysit PR](babysit-pr.md)                                   | Focused fixes, pushed commits, review responses, and readiness evidence; the PR stays open.                                                                                |
| Repair and merge a PR when it is green                                        | [Land PR](land-pr.md)                                         | The shared babysitting loop followed by a head-guarded merge and verified remote outcome.                                                                                  |
| Check shared understanding of the goal, problem, and success criteria         | [Align](align.md)                                             | A revised restatement, material unknowns, and any correction to the current direction; no project changes.                                                                 |
| Catch up on what happened while you were away                                 | [Debrief](debrief.md)                                         | A short account of changes, decisions, shown versus reported results, and open questions, from session history only.                                                       |
| See where the current work stands against its goal                            | [Sitrep](sitrep.md)                                           | A snapshot of what is complete, in progress, remaining, at risk, and waiting on you, from the session and the artifacts it already uses.                                   |
| Rebuild the big picture of a long or compacted thread                         | [Reorient](reorient.md)                                       | The thread's arc, recent exchanges, current state with drift checked, and a recommendation, closing with a Goal, Done, Now, Next, and Needs you block.                     |
| Understand what to do next and why                                            | [Next Steps](next-steps.md)                                   | A contextual recommendation that identifies the next justified action and who can take it, without executing it.                                                           |
| Choose between options the agent just offered                                 | [Explain Options](explain-options.md)                         | Background, each option's costs and reversibility, what decides it, and a recommendation, ending with a question; nothing is acted on.                                     |
| Decide whether a requirement or proposal is necessary                         | [Must We?](must-we.md)                                        | An evidence-based verdict, consequence of skipping, and the smallest sufficient path.                                                                                      |
| Get ready to act: next steps and every decision waiting on you                | [Catch Up](catch-up.md)                                       | Where it stands, each waiting decision or action with a recommendation, and ordered next steps with one recommended; a briefing or progress report when needed; read-only. |
| Keep the work moving past anything that does not need you                     | [Keep It Moving (kim)](kim.md)                                | Continued work, plain-language briefs for real blockers with confidence-rated recommendations, and irreversible actions held for confirmation.                             |
| Create, revise, migrate, or review an agent skill                             | [Author Skill](author-skill.md)                               | A skill shaped by the target repository’s conventions, with focused verification and explicit live-evidence limits.                                                        |
| Review one bounded branch diff, file set, or document independently           | [Consensus Review](../consensus/review.md)                    | Validated JSON and OAT-compatible Markdown with findings, provenance, checks, and explicit detection limits; no automatic fixes.                                           |
| Ask one provider-backed peer for a focused second opinion                     | [Phone-a-friend](../consensus/phone-a-friend.md)              | A structured advisory take the host dispositions, with bounded follow-up on request; no automatic application.                                                             |
| Answer a question from many past sessions                                     | [Session Evidence Search](session-evidence-search.md)         | Sourced, checked cases and failures, what could not be established, and coverage; asks what counts as evidence before it reads.                                            |
| Learn from one skill invocation or a bounded session episode                  | [Session Retro](session-retro.md)                             | Evidence-backed findings and validation proposals; the review does not apply its own changes.                                                                              |
| Let any agent or person continue the work                                     | [Session Handoff](session-handoff.md)                         | A concise, portable packet of goal, state, decisions, evidence, remaining work, and approval boundaries. It does not preserve native provider history or runtime state.    |
| Keep a durable record of the conversation                                     | [Session Export Transcript](session-export-transcript.md)     | A sanitized Markdown transcript for reference. It is an archive, not a continuation packet or a session transfer.                                                          |
| Continue session history in another existing worktree                         | [Session Fork to Destination](session-fork-to-destination.md) | Alpha native-fork instructions, with optional Claude/Codex history import as a seed. The user runs the native fork; Git changes and runtime state are not transferred.     |
| Use Session Toolkit commands for identity, search, reads, export, or activity | [Seshtk CLI](seshtk-cli.md)                                   | A verified CLI workflow using the external toolkit, with explicit selection, coverage, and artifact paths.                                                                 |
| Find a past Claude Code, Codex, or Cursor session from a fuzzy description    | [Session Search](session-search.md)                           | A ranked, redacted candidate list with resume hints. It reads local session stores only and never writes to them.                                                          |
| Exchange addressed questions, blockers, and handoffs among local sessions     | [Agent Messaging](agent-messaging.md)                         | Durable per-recipient messages, explicit acknowledgments, exact takeover, and optional finite delivery without an exactly-once action claim.                               |

Debrief, Sitrep, and Next Steps answer three adjacent questions about work in
progress: what happened, where it stands, and what to do. Each can be installed
and used alone or selected through the Session plugin. Reorient covers all three for a whole thread you have lost track
of, reading the full transcript so it can see past compaction. Catch Up combines
them for a returning user who wants to act: where the work stands, every decision
waiting on you with a recommendation, and next steps, adding a briefing only when
needed.

These skills are grouped by user-facing behavior. The grouping does not mean
that they share one implementation, and it does not require installing an
entire plugin: see [Installation](../installation.md) for the supported plugin
and standalone choices.

- **babysit-pr** — fix CI and valid review findings, validate, push, and repeat until green; report without merging.
- **land-pr** — run the shared babysitting loop, optionally add cross-provider Consensus Review for "review and land it", then merge the verified head and confirm the result; requires **babysit-pr**.
- **align** (session-local `align`) — check shared understanding at the start of work or when its
  direction feels off, through a focused exchange you can correct or end.
- **debrief** (session-local `debrief`) — report what happened in a session while you were away,
  from its visible history, without recommending what comes next.
- **sitrep** (session-local `sitrep`) — report where the current work stands against its goal,
  without recapping an interval or recommending what comes next.
- **reorient** (session-local `reorient`) — rebuild a long or compacted thread
  from its full transcript: the original goal, side quests, current state, and
  a recommendation; requires **session-export-transcript** to see past compaction.
- **next-steps** (session-local `next-steps`) — explain the current situation and recommend justified
  actions without executing them.
- **explain-options** (session-local `explain-options`) — explain the choices the agent just offered, with
  background, trade-offs, and a recommendation, then ask which to take.
- **must-we** (session-local `must-we`) — evaluate whether a blocker, requirement, or proposed action is
  necessary and identify a smaller path when warranted.
- **catch-up** (session-local `catch-up`) — get ready to act on a thread: where it stands, everything
  waiting on the user with a recommendation, and ordered next steps with one recommended; read-only.
- **kim** (Keep It Moving; session-local `kim`) — keep the current work moving, stop only on real
  blockers, and hold irreversible actions for confirmation.
- **author-skill** — create, revise, migrate, or review a skill using the target
  repository’s source, distribution, version, and verification conventions.
- **session-evidence-search** (session-local `evidence-search`) — answer a question from many
  past sessions with checked evidence; requires the external Session Toolkit CLI.
- **session-retro** (session-local `retro`) — review a bounded episode and
  report evidence-backed findings; the complete workflow requires
  **session-export-transcript** (session-local `export-transcript`).
- **session-handoff** (session-local `handoff`) — prepare a concise,
  evidence-grounded continuation brief; observer and transcript export are
  optional integrations.
- **session-export-transcript** (session-local `export-transcript`) — export the current agent session to a
  sanitized Markdown transcript, named after the current git branch and written
  by default to `~/Downloads`.
- **session-fork-to-destination** (session-local `fork-to-destination`, alpha) — discover and preview an explicit
  source session, then prepare destination-safe native fork guidance without
  invoking a provider or creating a fork; supported cross-provider import can
  write a seed after a reviewed plan. Provider coverage and
  end-to-end verification are incomplete.
- **seshtk-cli** (session-local `seshtk-cli`) — explain or run Session Toolkit
  commands after checking the external CLI; covers identity, discovery, search,
  reads, export, sensitive activity, and Codex evidence.
- **session-search** (session-local `search`) — find a past Claude Code,
  Codex, or Cursor session from a fuzzy description and return ranked, redacted
  candidates with resume hints; requests such as "find the session where…"
  route to it.
- **session-observer** — review what another coding agent just did in this
  project, render a tool-free digest, and track per-session read offsets so
  `catch-up` shows only new content.
- **session-observer-collab** — coordinate a user and two mutually observing
  agent sessions with exact pins, bounded wake behavior, and explicit
  authority and closeout rules.
- **agent-messaging** (session-local `messaging`) — exchange durable addressed
  messages among three or more local sessions with explicit receipts and a
  shared collaboration log; manual inbox checks remain the fallback when the
  exact host boundary lacks live evidence.
- **complexity-review** — judge whether each schema, script, test, harness,
  agent pass, or abstraction in a plan or implementation earns its ongoing
  cost, and get the minimum sufficient version with reintroduction triggers.
- **consensus-review** (consensus-local `review`) — run one bounded,
  provider-backed read-only review and render receivable findings without
  applying them.
- **phone-a-friend** (consensus-local `phone-a-friend`) — ask one peer for a
  structured second opinion, optionally follow up within a bound, and explain
  the host's disposition.

## Contents

### Decide what to do

- [Align](align.md) — Check shared understanding of the goal, problem, and success criteria before or during work. Available standalone or as Session `align`.
- [Debrief](debrief.md) — Report what happened in a session while you were away, from its visible history only. Available standalone or as Session `debrief`.
- [Sitrep](sitrep.md) — Report where the current work stands against its goal: complete, in progress, remaining, and at risk. Available standalone or as Session `sitrep`.
- [Reorient](reorient.md) — Rebuild the arc of a long or compacted thread, check what changed since, and recommend what comes next; available standalone or as Session `reorient`.
- [Next Steps](next-steps.md) — Explain the current state and recommend justified actions without executing them. Available standalone or as Session `next-steps`.
- [Explain Options](explain-options.md) — Explain the choices an agent just offered well enough to decide, with a recommendation, without acting on it. Available standalone or as Session `explain-options`.
- [Must We?](must-we.md) — Decide whether a blocker or proposal is necessary and find the smallest sufficient path. Available standalone or as Session `must-we`.
- [Catch Up](catch-up.md) — Get where the work stands, everything waiting on you with options and a recommendation, and ordered next steps with one recommended, without acting. Available standalone or as Session `catch-up`.
- [Keep It Moving (kim)](kim.md) — Keep the work moving past anything that does not need you, with blockers explained and carried forward. Available standalone or as Session `kim`.

### Review and improve

- [Babysit PR](babysit-pr.md) — Repair CI and review findings until green without merging.
- [Land PR](land-pr.md) — Repair, verify, and merge an explicitly selected PR.

- [Author Skill](author-skill.md) — Create, revise, migrate, or review a skill using the target repository’s conventions.
- [Consensus Review](../consensus/review.md) — Review a branch diff, selected files, or one document through one independent provider invocation.
- [Phone-a-friend](../consensus/phone-a-friend.md) — Get one structured advisory take from another provider and decide what to do with it.
- [Complexity Review](complexity-review.md) — Decide whether each piece of machinery in a plan or implementation is justified by the contract, and get the minimum sufficient version.
- [Session Evidence Search](session-evidence-search.md) — Answer a question from many past sessions with sourced, checked evidence. Requires `seshtk`; available standalone or as Session `evidence-search`.
- [Session Retro](session-retro.md) — Review one invocation or bounded episode without applying findings; requires Session Export Transcript and is available standalone or as Session `retro`.

### Preserve and continue

- [Session Handoff](session-handoff.md) — Prepare portable continuation context with optional observer and transcript-export integrations.
- [Session Export Transcript](session-export-transcript.md) — Export the current session to a sanitized, descriptively named Markdown transcript.
- [Session Fork to Destination](session-fork-to-destination.md) — Prepare alpha, read-only destination-tab fork guidance without invoking a provider.
- [Seshtk CLI](seshtk-cli.md) — Explain or run the external Session Toolkit CLI with capability checks, explicit selection, and coverage.
- [Session Search](session-search.md) — Find a past local Claude Code, Codex, or Cursor session and get ranked, redacted candidates; available standalone or as Session `search`.

### Observe and collaborate

- [Agent Messaging](agent-messaging.md) — Exchange addressed messages among local sessions without sharing transcripts, with manual fallback and optional finite delivery.
- [Session Observer](session-observer.md) — Review a peer coding agent's session with tool-free digests, per-session read offsets, and foreground watch mode.
- [Collaborative Observer](session-observer-collab.md) — Run the bounded N=2 collaboration protocol, choose an honest wake tier, and close out safely.
