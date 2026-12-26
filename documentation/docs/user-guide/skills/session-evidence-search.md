---
title: 'Session Evidence Search'
description: 'Answer a question from many past sessions with sourced, checked evidence, including where things failed and what could not be established.'
---

# Session Evidence Search

`session-evidence-search` answers a question from a whole set of your past
sessions, with evidence you can check. It is available standalone or as Session
`evidence-search`. It has no runtime of its own: it uses the Session Toolkit CLI and,
when your host has them, parallel read-only subagents.

## When to use it

Use it for questions about a pattern over time:

- "How do I really use the release script, and where does it fail?"
- "Has the new linter helped, and are the early problems fixed?"
- "Where do agents keep asking me the same thing?"

| You want to…                                | Use                                                   |
| ------------------------------------------- | ----------------------------------------------------- |
| Find one session you remember               | [Session Search](session-search.md)                   |
| Learn from one session or skill run         | [Session Retro](session-retro.md)                     |
| Know what happened in this thread           | [Debrief](debrief.md)                                 |
| List matching sessions without reading them | [`seshtk index`](../session-toolkit/session-index.md) |

## What happens

1. **Index.** It lists the matching sessions with dates, folders, sizes and likely
   message authors. No model reads the transcripts at this point.
2. **Agree on the evidence.** You get one message with the plan (how many sessions, how
   they are split, which model and provider will read them, what is not covered) and
   two to four questions, each with a suggested answer. They settle what counts as a strong
   example, what would change your mind, and what is off limits.
3. **Prepare.** It writes one shared brief, with version dates and a map from app threads
   to transcripts when the question needs them.
4. **Read.** Each session goes to one reader. One or two more may follow a single question
   across all groups. Every report starts with a short table of cases.
5. **Check.** The lead agent opens every case it will use, the worst failure and the source of
   each headline number, checks who wrote each quote, and looks for evidence against
   the findings.
6. **Confirm reasons.** If a case depends on why you did something, it asks you.
7. **Report.** The answer first, then cases, failures, numbers, open questions and
   coverage.

It starts reading without waiting only when your request already names the scope and
the model and nothing about the evidence is open. It still shows the plan.

## How to read the report

| Label                      | Meaning                                                                          |
| -------------------------- | -------------------------------------------------------------------------------- |
| Shown                      | The record shows it happening.                                                   |
| Reported                   | Someone says it happened.                                                        |
| Inferred                   | The agent's own conclusion.                                                      |
| Fixed since                | There is a fix, and later sessions where it could have happened again were read. |
| Still happens / can't tell | It happened again, or the record does not settle it.                             |

Each case also says what else could explain it. Quotes name their author. Transcripts
often store messages from other agents, skills and notices as user messages, so a quote
nobody can attribute says "author unclear".

## Prerequisites and privacy

- Node.js 22 or later and `seshtk` 0.3.0 or later, with the `index.v1` and
  `transcript.attribution.v1` [capabilities](../session-toolkit/cli.md#capabilities). If
  they are missing, the skill stops and gives the install command. It installs nothing
  without your yes.
- It searches this computer only, unless you name another.
- Reading a session sends its contents to the reader's model provider. The skill asks before
  using a provider you have not named, other than the one running your conversation.
- Readers see only messages inside the dates you agreed. A local filter removes the rest first; it
  uses `jq`. Cursor records no times, so its messages are marked untimed.
- The index, brief and full reports stay in a private folder outside your repositories. The
  skill changes nothing else.

## Examples

- "How do I really use the release script? Last month, this repo."
- Claude Code plugin: `/session:evidence-search where do my test runs get stuck?`
- Codex standalone: `$session-evidence-search how do agents use our style guide?`
