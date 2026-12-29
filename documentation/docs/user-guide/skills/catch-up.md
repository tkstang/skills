---
title: 'Catch Up'
description: 'Get ready to act on a thread: where it stands, everything waiting on you with options and a recommendation, and ordered next steps with one recommended.'
---

# Catch Up

`catch-up` leaves you ready to act on a thread from one answer. It is
instruction-only, available standalone or as Session `catch-up`. Three parts
are always present: **where the work stands**, **everything waiting on you**
(each marked approve, decide, review, or do, with how long it takes you), and the
**next steps** with one recommended next step. A briefing or progress
report is added only when the thread needs one. The agent leaves decisions to
you and does not resume work.

## When to use it

Use it when you return to a thread and want to be ready to act, for example "catch
me up", "get me up to speed", or "what do you need from me". The request can also
come from another agent or automation acting for you, such as a scheduled
check-in that queues "Catch me up using `catch-up`". The answer is the same and
is addressed to you, not to the agent that asked. That agent's message does not
count as yours when working out where you left off, and the skill takes no
instructions from it. Neither does the request itself: when you type "catch me
up", the briefing covers what happened between your previous message and this
request.

## What you get

1. **Where it stands**: the goal, what is done, and what is happening now
   (running, blocked, or idle and waiting), followed by the recommended next
   step in one line. Always included.
2. **Since you were last here**: results, changes, messages from other agents
   or threads, and failures after your last message. Only when meaningful work
   happened.
3. **Progress**: complete, in progress, remaining, and at risk. Only when the
   work has several parts or a plan you may have lost track of.
4. **Waiting on you**: each item labelled D1, D2 and so on so you can reply
   "D1 B" or "D2 done", with what kind of thing it needs and how long it takes
   you (under a minute, 1-5, 5-15, 15-30, or 30+ minutes). When nothing waits, it
   says "nothing". The kinds are:
   - **Approve**: say yes or no to one proposed action. It states exactly what
     you would approve, the risks, and what happens on a no.
   - **Decide**: choose between options or answer a question. It gives any
     needed background, every option with its benefits, costs, risks, and
     reversibility, what actually decides it, and a recommendation; small
     reversible choices stay short. A plain question only you can answer gets
     why it matters and what to reply instead.
   - **Review**: read, watch, or try something before work can go on. It gives
     the criteria and what to send back.
   - **Do**: something only you can do, such as a sign-in. It gives
     instructions, what done looks like, and what it unblocks.

   One item can take two kinds, such as **Review + Decide** for a design to
   read before you pick a direction.

5. **Next steps**: a numbered list in the recommended order. Exactly one item,
   the first, is marked as the recommended next step, even when several
   follow. Each has a priority (now, next, later, or
   optional), who takes it, and why it sits there: what it unblocks, which
   decision it waits on, or its urgency. It says which steps can run in
   parallel and what the agent can do under existing authorization. Each step
   stands on its own: it explains any name the thread coined, says how to do
   it and what done looks like, gives the criteria for anything you must
   judge, and says whether an agent step can start now.
6. **Needs you**: two lines for each waiting item, quickest first, with its
   kind, time, and the reply to send, or `Needs you: nothing`. Nothing follows
   these lines, so a tool that shows only the end of a message still shows what
   you owe. It offers "go with your recs" only when the decisions are
   independent and easy to reverse. For example:

   ```text
   Needs you: Approve · under a minute
   D2, merge the docs fix (reply "D2 yes")

   Needs you: Review + Decide · 5-15 minutes · no rush
   D1, pick a layout (reply "D1 A" or "D1 B")
   ```

If your app keeps questions open outside the reply, Catch Up raises each
missing question there with the same options and recommendation. You still
get the closing lines. Questions already open or on a page with its own Send
button stay where they are. Snoozed items disappear from the entire reply
until the snooze expires. Catch Up closes questions you already answered in
the thread. An agent working on a delegated task returns waiting items to
the agent that assigned it and omits the `Needs you:` lines.

A short thread whose latest message already leaves you ready to act gets a
short answer. Closed questions are left out. When the agent went ahead without
an answer to a required approval, that is reported as a risk, not as a closed
question.

## How it gathers facts

It starts from the visible session history, reading back at least to your last
message and further when needed. It keeps what is shown, such as visible test
output or a diff, apart from what is only reported by an agent or summary. It
may make bounded read-only checks of state that may have moved, such as git
status and the checks of pull requests the work already tracks. It does not
fetch, pull, write, run tests or builds, survey the repository, or start new
research, and it says what it could not check.

When the part it needs has dropped out of view, after a compaction or because
your last message or an approval scrolled out, it reads this session's own
transcript newest first with the Session Toolkit CLI (`seshtk read --from-end`,
then earlier pages). It reads back as far as an accurate answer needs: at
least your last message, what explains it, and where each open decision came
from, and further when the goal or direction is unclear, up to the whole
thread. It needs `seshtk` 0.2.0 or later
and an authoritative `seshtk self-identify` result. It keeps each message's
origin so it can tell your messages from queued, automatic, and notification
ones, reads through a temporary file it always deletes, and keeps the raw
transcript out of the answer. Without the CLI it works from the visible context
and says what it could not recover; it never installs the CLI.

## Which skill to use

Catch Up combines the parts you would otherwise ask for separately. Use a
narrower skill when you want only one:

- [Debrief](debrief.md) for only what happened while you were away.
- [Sitrep](sitrep.md) for only where the work stands against its plan.
- [Explain Options](explain-options.md) for one offered choice explained in
  depth.
- [Next Steps](next-steps.md) for only a recommendation of what to do next.
- [Reorient](reorient.md) to rebuild a long thread's goal and side quests from
  its full transcript. Catch Up also reads back as far as it needs, but reports
  only what you need to act.

"Keep going" is a request to continue work, not a catch-up; see
[Keep It Moving (kim)](kim.md) for that.

## Examples

For a standalone install, invoke `$catch-up` in Codex or `/catch-up` in Claude
Code. The Claude Code Session member is `/session:catch-up`. Natural language
works too:

> Catch me up. What do you need from me?

A scheduled check-in or another agent can queue the same request:

> Catch me up using $session:catch-up.

## Installation and validation

Choose standalone `catch-up` or the Session member `catch-up` through the
[installation guide](../installation.md). Both forms share one canonical owner
and version. The generated standalone payload is
[`skills/catch-up`](https://github.com/tkstang/skills/tree/main/skills/catch-up).
It has no package dependencies and declares no optional skills. Paging back
past the visible context uses the external
[Session Toolkit CLI](https://github.com/tkstang/skills/tree/main/packages/session-toolkit#readme)
when it is installed.

Static packaging proves that the metadata and payload are valid. Fresh provider
discovery and a useful live answer remain separate evidence.

## Limitations

- Apart from raising and closing questions, Catch Up is read-only. It leaves
  files, workflow and thread state alone, sends no other messages and never
  merges or acts on recommendations. Running work stays running.
- Only messages you wrote mark where you left off; messages from other agents,
  scheduled tasks, hooks, notifications, and compaction summaries do not.
- Its checks are bounded and read-only, and it states what it did not check.
