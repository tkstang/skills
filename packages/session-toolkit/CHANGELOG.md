# Session Toolkit changelog

Toolkit SemVer and `session-toolkit-vX.Y.Z` tags are independent of Skills and
plugin versions. These notes describe package content, not publication receipts.

## [Unreleased]

## [0.3.0]

- Add `seshtk index` and `indexSessions()`: every matching session with its dates,
  folder, size, match count and likely message authors, plus an explicit account of
  what could not be covered. `--out` writes the rows to a private file and returns a
  summary with totals, coverage, host and store paths.
- In JSON output, messages from `read` and `parse` gain `at`, the time of the source record, and
  `author`, a likely author for user-side messages. It tells messages from other
  agents, loaded skills, notices and question answers apart from a person's text.
  The `origin` field is unchanged.
- `search` and `search estimate` report a source as degraded when a session folder
  exists but cannot be read. Before, it was skipped silently.

## [0.2.0]

- Read the latest page with `seshtk read --from-end` or `seshtk parse --from-end`.
  Use `--before-cursor` to continue to earlier pages. The source byte budget
  counts backward and coverage reports which ends of the transcript were omitted.
- A forward read that runs out of bytes now identifies the omitted end in its
  text warning. Forward JSON and cursors keep their existing contract.
- Render queued Claude Code prompts once when the captured records include
  their delivery. Keep API request snapshots in the raw records and omit them
  from the conversation.

## [0.1.0]

- Introduce `@tkstang/session-toolkit` and the `seshtk` CLI for Node 22.0.0 and 24,
  with typed, import-safe ESM APIs and stable JSON envelopes/capabilities.
- Share exact current identity, historical discovery and bounded reads for
  Claude Code, Codex and Cursor; preserve provider coordinates, generation-bound
  continuation and explicit incomplete/ambiguous/unavailable evidence.
- Provide Codex cutoff/expansion evidence, stateless tiered search and estimates,
  sanitized conversational Markdown export and separate sensitive full activity.
- Offer cached, best-effort stable-release notices only for interactive CLI
  operations; machine/library/hook contexts do not check for updates.
- Create sensitive activity JSON artifacts with owner-only permissions and
  refuse existing destinations.
- Validate one exact archive through clean installed API, declaration and CLI
  checks on supported runtimes. Skills and ORC migration is separate delivery;
  their state, watch/control and host policy remain consumer-owned.
