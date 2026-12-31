---
title: 'Session'
description: 'Understand the work, choose a next action, continue or coordinate sessions, and inspect or learn from session evidence.'
---

# Session

The Session plugin helps you understand the work, choose what comes next,
continue it elsewhere, coordinate local sessions, and learn from session
evidence. Pick the capability that answers your question; these skills are not
a required sequence.

## Choose by intent

```mermaid
flowchart LR
  accTitle: Choose a Session skill by intent
  accDescr: Four independent choices group Session skills by need. Understand the work with align, debrief, sitrep, or reorient. Choose a next action with next-steps, understand offered choices with explain-options, or evaluate disputed requirements with must-we. Get ready to act with catch-up. Continue or coordinate with kim, handoff, messaging, or fork-to-destination. Inspect or learn with export-transcript, search, evidence-search, seshtk-cli, or retro. The groups are choices, not workflow stages.
  Q{"What do you need?"}
  U["Understand the work<br/>align · debrief<br/>sitrep · reorient"]
  N["Choose a next action<br/>next-steps · catch-up<br/>explain-options · must-we"]
  C["Continue or coordinate<br/>kim · handoff<br/>messaging · fork-to-destination"]
  I["Inspect or learn<br/>export-transcript · search<br/>evidence-search<br/>seshtk-cli · retro"]
  Q --> U
  Q --> N
  Q --> C
  Q --> I
```

_Mermaid updated 2026-12-26_

| What you need                                                  | Skill                                                              | What it produces                                                                                                                                                           |
| -------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Check that the agent understands your goals and problem        | [Align](../../skills/align.md)                                     | An explicit alignment exchange about intent, success criteria, assumptions, and direction; no project changes.                                                             |
| Catch up on what happened while you were away                  | [Debrief](../../skills/debrief.md)                                 | A concise account of an interval from visible session history only; no tools or recommendation.                                                                            |
| See where the work stands against its goal                     | [Sitrep](../../skills/sitrep.md)                                   | Current progress, remaining commitments, risks, and open questions from established sources checked read-only; no recommendation.                                          |
| Regain the big picture of a long or compacted thread           | [Reorient](../../skills/reorient.md)                               | The whole thread's arc from its full transcript, current state with drift checked, and a recommendation.                                                                   |
| Decide the next action and understand why                      | [Next Steps](../../skills/next-steps.md)                           | One recommended next step, then any others, each self-contained, with who takes it; the skill does not execute it.                                                         |
| Understand choices the agent already offered                   | [Explain Options](../../skills/explain-options.md)                 | Context, trade-offs, and a recommendation for one pending decision; it asks you to choose and does not act.                                                                |
| Check whether a claimed blocker or extra work is necessary     | [Must We?](../../skills/must-we.md)                                | An evidence-based verdict, the consequence of skipping it, and the smallest sufficient path; no automatic execution.                                                       |
| Get ready to act: next steps and every decision waiting on you | [Catch Up](../../skills/catch-up.md)                               | Where it stands, each waiting decision or action with a recommendation and ordered next steps. Opens missing questions when the host can keep them open outside the reply. |
| Keep the work moving past anything that does not need you      | [Keep It Moving (kim)](../../skills/kim.md)                        | Continued work, plain-language briefs with confidence-rated recommendations for real blockers, and irreversible actions held for confirmation.                             |
| Let another agent or person continue the work                  | [Handoff](../../skills/session-handoff.md)                         | Portable goals, state, decisions, evidence, remaining work, and approval boundaries.                                                                                       |
| Exchange addressed work across local sessions                  | [Messaging](../../skills/agent-messaging.md)                       | A durable inbox and shared log, with manual fallback and separately verified finite delivery.                                                                              |
| Continue native history in another existing worktree           | [Fork to Destination](../../skills/session-fork-to-destination.md) | Alpha native-fork guidance with optional supported history import; it creates no native fork and transfers no worktree changes.                                            |
| Keep a readable conversation archive                           | [Export Transcript](../../skills/session-export-transcript.md)     | Sanitized Markdown to review before sharing; an archive, not native session transfer.                                                                                      |
| Find a past Claude Code, Codex, or Cursor session              | [Search](../../skills/session-search.md)                           | Ranked, redacted candidates with resume hints; reads local stores without writing to them.                                                                                 |
| Answer a question from many past sessions                      | [Evidence Search](../../skills/session-evidence-search.md)         | Sourced, checked cases and failures with coverage; agrees with you on what counts as evidence first.                                                                       |
| Use or understand Session Toolkit commands                     | [Seshtk CLI](../../skills/seshtk-cli.md)                           | A verified command workflow with explicit session selection, coverage, and artifact paths; execution requires the external CLI.                                            |
| Learn from an invocation or bounded episode                    | [Retro](../../skills/session-retro.md)                             | Evidence-backed lessons and improvement proposals; it does not apply them.                                                                                                 |

### Understand, report, or recommend

Align checks **what you mean** and runs only when explicitly invoked. Debrief
reports **what happened over an interval**, using only history already visible.
Sitrep reports **where the established work stands now**, and can check the
sources it already uses read-only. Next Steps recommends **what should happen
next**, without starting it.

Explain Options focuses on **one choice the agent already offered**. It explains
what separates the options, recommends, and asks you to decide; it does not
choose or execute. Must We checks **whether a claimed blocker, approval request,
or proposed extra work is necessary**. It checks the evidence and existing
authorization, upholds real gates, and recommends the smallest sufficient path.
Neither skill automatically resumes work. Catch Up combines the parts for a
returning user: it always gives **next steps and each decision waiting on you**
with options and a recommendation, adding a briefing or progress report only
when the thread needs one. Apart from raising or closing questions for you, it is
read-only. Another agent such as a scheduled check-in can queue it.

Keep It Moving (kim) is the member that acts. It **continues the work already in scope**,
stops only on real blockers, carries them forward with confidence-rated
recommendations, and holds irreversible actions until you confirm them. It
grants no new authority.

[Complexity Review](../../skills/complexity-review.md) remains a separate
standalone skill. Must We can use it as optional analysis when available and
permitted; it is not included in Session or required for a verdict.

Reorient is the broader choice when the whole thread has become hard to follow.
It recovers the full transcript through Export Transcript, checks current state,
and recommends a next action; it labels the result partial when history cannot
be recovered. Retro instead reviews a bounded episode for lessons, from a
different exact reviewing session, with frozen transcript and activity evidence.

Debrief and Sitrep may point to Next Steps when work remains, but never invoke
it. That pointer uses the local `next-steps` member in Session; standalone
installs can use the standalone skill. Their presence does not make these skills
a required sequence.

[Seshtk CLI](../../skills/seshtk-cli.md) is a broad entrypoint for toolkit
identity, discovery, reads, search, export, sensitive activity, and Codex
evidence. The dedicated Search and Export Transcript skills remain independent
choices with their own bundled runtimes.

## Installation and names

Install the Session plugin using the [Installation guide](../../installation.md).
Every member also has a standalone form. The names for Align, Debrief, Sitrep,
Next Steps, Explain Options, Must We, Catch Up, and Keep It Moving (`kim`) stay the same in both forms:

| Plugin-local name     | Standalone name               |
| --------------------- | ----------------------------- |
| `align`               | `align`                       |
| `debrief`             | `debrief`                     |
| `sitrep`              | `sitrep`                      |
| `reorient`            | `reorient`                    |
| `next-steps`          | `next-steps`                  |
| `explain-options`     | `explain-options`             |
| `must-we`             | `must-we`                     |
| `catch-up`            | `catch-up`                    |
| `kim`                 | `kim`                         |
| `handoff`             | `session-handoff`             |
| `messaging`           | `agent-messaging`             |
| `fork-to-destination` | `session-fork-to-destination` |
| `export-transcript`   | `session-export-transcript`   |
| `search`              | `session-search`              |
| `evidence-search`     | `session-evidence-search`     |
| `seshtk-cli`          | `seshtk-cli`                  |
| `retro`               | `session-retro`               |

The linked guides cover both forms. For example, Claude Code uses `/align` for
a standalone install and `/session:align` for the Session member. Other hosts
use their own invocation syntax; packaging alone does not prove live discovery
or permissions.

Align, Debrief, Sitrep, Next Steps, Explain Options, Must We, Catch Up, and Keep It Moving are
instruction-only and have no runtime or package dependencies. The `seshtk-cli`
member requires Node.js 22+ and the external `@tkstang/session-toolkit` package
for execution (verified baseline 0.3.2). Installing the plugin does not install
that CLI; explanations need no CLI installation, and the skill does not
automatically download it. Catch Up optionally uses the same CLI to page back
through a session's transcript when the history it needs has dropped out of
view, and works from the visible context without it.

Evidence Search is also instruction-only and requires that CLI at 0.3.0 or later.

Session does not require Consensus. [Observer](../../skills/session-observer.md)
and [Collaborative Observer](../../skills/session-observer-collab.md) are available
standalone or through Consensus; neither is a Session member.
Messaging can integrate with an exact active Collaborative Observer owner when
the installed adapter proves that capability; neither observer is a Session
dependency.

Fork to Destination remains alpha, with incomplete provider and end-to-end
verification. Keep the [installation verification limits](../../installation.md)
in view for the plugin and its members.

## Contents

### Understand the work

- [Align](../../skills/align.md) — Explicitly check understanding of goals, problems, and success criteria.
- [Debrief](../../skills/debrief.md) — Explain what happened from the visible history of an interval.
- [Sitrep](../../skills/sitrep.md) — Report current progress against the established goal.
- [Reorient](../../skills/reorient.md) — Rebuild the full thread's arc and recommend what comes next.

### Choose a next action

- [Next Steps](../../skills/next-steps.md) — Recommend a justified action without executing it.
- [Explain Options](../../skills/explain-options.md) — Explain choices already offered, recommend, and ask without choosing or acting.
- [Must We?](../../skills/must-we.md) — Evaluate a claimed requirement and recommend the smallest sufficient path without executing it.
- [Catch Up](../../skills/catch-up.md) — Get next steps and every decision waiting on you, with options and a recommendation.

### Continue or coordinate

- [Keep It Moving (kim)](../../skills/kim.md) — Keep the work moving, stop only on real blockers, and hold irreversible actions for confirmation.
- [Handoff](../../skills/session-handoff.md) — Prepare portable continuation context.
- [Messaging](../../skills/agent-messaging.md) — Exchange addressed messages with explicit receipt and delivery boundaries.
- [Fork to Destination](../../skills/session-fork-to-destination.md) — Prepare alpha native-fork guidance, with optional supported history import.

### Inspect or learn

- [Export Transcript](../../skills/session-export-transcript.md) — Save a sanitized conversation archive.
- [Search](../../skills/session-search.md) — Find a past local session from a fuzzy description.
- [Seshtk CLI](../../skills/seshtk-cli.md) — Explain or run Session Toolkit commands using the external CLI.
- [Retro](../../skills/session-retro.md) — Review a bounded episode and propose improvements.
