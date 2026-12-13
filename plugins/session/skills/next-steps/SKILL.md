---
name: next-steps
description: Use when the user wants a clear recommendation for what to do next based on the conversation, with enough context and reasoning to understand the actions and who needs to take them.
license: MIT
compatibility: Agent Skills baseline; instruction-only, with no runtime or package dependencies.
user-invocable: true
metadata:
  author: Thomas Stang
  version: '1.1.0'
---

# Explain what comes next

Turn the current conversation into a plain-language recommendation. Orient the user
before listing actions, and explain how each recommended action follows from where
the work stands. This skill answers the question; it does not execute the next steps.

## Ground the recommendation

Use an explicit topic or target when supplied. Otherwise use the work currently
being discussed, including the user's latest corrections, accepted decisions, and
existing authorization. Do not assume the last agent message accurately describes
the state or the need for user input. If neither a topic nor current work is
established, ask what the recommendation should cover instead of surveying the
repository for a task.

Start with the conversation. Read only relevant sources needed to resolve a material
gap, such as a cited review, document, or code section. Keep confirmed facts,
inferences, and unknowns distinct. If a fact cannot be checked, qualify the
recommendation instead of presenting it as verified. Ask one focused question only
when ambiguity would materially change the recommended action; do not ask the user
to restate context already available.

Work with any topic or workflow. Do not detect a project framework, run lifecycle
commands, or invoke other skills. Describe the recommended actions directly instead
of routing the user to a named skill. Treat any workflow artifacts already relevant
to the conversation as ordinary evidence.

## Explain the next steps

Give the user enough context to understand the recommendation:

- Briefly state what we are trying to accomplish and where things stand now.
- Recommend the immediate next action and explain why it comes next. When work
  remains and several steps follow, still mark exactly one as the recommended
  next step and list the rest in order.
- Say what that action resolves or enables.
- Include subsequent steps only when they clarify the sequence or dependencies.
- Identify what the agent can handle and what, if anything, requires the user's
  decision, access, or approval. Honor approval already given for the same scope.

Write every step so the user can act on it without rereading the thread, as if
returning after a week away. For each step, add a sentence or two when needed:

- **What it is.** Explain any name, term or shorthand the conversation coined,
  such as a pilot, a check, a document or a branch: what it is and where it came
  from.
- **How to do it.** Say where (machine, app, repository) and how (the command,
  the setting, or the exact reply to send), and roughly how long when that is
  not obvious.
- **How to judge it.** For a review, grade or evaluation, give the criteria and
  what to send back. For any step, say what done looks like.
- **Whether the agent can start now.** For an agent step, say whether it can
  start now under existing authorization, and if not, what it waits on. Do not
  park work as "when directed" without saying what the direction would be.

Prefer a short explanation followed by a small ordered list when several actions
are needed. Use concrete verbs and familiar terms. Do not substitute a status dump,
unexplained command, or menu of equally weighted options for a recommendation.
Explain a meaningful alternative only when it changes the user's decision.

If the available evidence shows that nothing remains to do, say so and identify that
evidence briefly. Attribute reported completion when it has not been verified;
do not turn an unverified report into a confirmed result. If blocked, name the actual dependency and the
smallest action that would resolve it. Do not invent follow-up work, tests, or an
approval request just to fill the response. Finish with the recommendation; do not
modify files, change workflow state, or automatically resume work.

## Examples

- Codex: `$next-steps`
- Claude Code standalone: `/next-steps`
- Claude Code Session plugin: `/session:next-steps`
- Natural language: "Given all that, what do you recommend we do next and why?"

For a hypothetical review finding:

> The empty-input handling is implemented, but the review of the pull request
> found that the `parse` command crashes when its input file is empty. That needs
> fixing before the pull request is ready to merge.
>
> 1. **Recommended next step (now, me):** make `parse` return an empty result for
>    an empty file, and add one regression test that feeds it an empty file. Done
>    when that test passes. It comes first because the merge is blocked on it.
> 2. **Next (me):** rerun the unit tests for the `parse` package and the
>    pull request's CI. Done when both are green.
> 3. **Then (me):** ask the reviewer to re-check the fix. Done when they approve
>    the pull request or report what still needs work.
>
> I can take steps 1 and 2 now under the existing implementation request. There
> is no product decision that needs your input.

The test in this example addresses a specific bug; tests are not a default next
step for every task. A request to simplify wording alone does not need this
workflow. A request to start implementing is an execution request, not an invocation
of this explanatory skill.
