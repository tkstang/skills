---
title: 'Session Index'
description: 'List every matching session with its dates, folder, size, match count and likely message authors.'
---

# Session Index

`seshtk index` lists every session that matches, with enough facts to decide which
ones to read. Use it to review a whole set of sessions. To find one session you
remember, use [`search`](search.md), which ranks the likeliest few.

Added in Session Toolkit 0.3.0; check for the `index.v1` [capability](cli.md#capabilities).

```sh
seshtk index -p 'release.*script' --since 2w --out ./sessions.json --json
seshtk index --cwd ~/Code/project --since 2026-12-01 --json
seshtk index --session 'codex:SESSION_ID' --session 'claude-code:SESSION_ID' --json
```

Give it at least one of `--pattern`, `--cwd`, `--since` or `--session`.

## How it differs from search

| Behavior       | `search`                                | `index`                                               |
| -------------- | --------------------------------------- | ----------------------------------------------------- |
| Results        | Ranked, 15 by default                   | All, oldest first                                     |
| Pattern        | Required                                | Optional; without one, every session in scope         |
| `--cwd`        | A hint that widens when nothing matches | A filter that includes folders below and never widens |
| Subagents      | Usually folded into the parent          | Listed separately with `parentSession`                |
| Tool text      | Searched when nothing else matches      | Searched only with `--include-tools`                  |
| Slash commands | Not searched                            | Searched                                              |
| Output         | Snippets                                | Counts and dates, no message text                     |

## What each session reports

| Field                            | Meaning                                                                                                                |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `session`, `parentSession`       | Provider-qualified native IDs.                                                                                         |
| `forkedFrom`                     | The session this one was copied from. Its early history can repeat that session.                                       |
| `cwd`, `cwdBasis`                | First recorded folder. `slug` means Cursor's encoded project name, which cannot separate `app/tools` from `app-tools`. |
| `title`                          | Redacted and shortened.                                                                                                |
| `firstAt`, `lastAt`, `timeBasis` | Range of the whole session. `file` means the runtime records no times, so these are file times.                        |
| `authors`                        | Delivered user messages by [likely author](transcripts.md#message-times-and-authors).                                  |
| `matches.records`                | Records with a match in a message, or in tool text with `--include-tools`. No cap.                                     |
| `matches.contextOnly`            | Records that match only in injected text.                                                                              |

With `--since` or `--until`, `authors` and `matches` count only records inside the
window, and a session with none is left out. In a session that qualifies, records
without a time still count. A plain calendar date for `--until` includes that whole day.

A session that exists twice, for example live and archived, is listed once from its
newest copy.

Injected text, such as the list of installed skills, can contain a word in every
session. A match there does not qualify a session; `totals.contextOnlySessions` says
how many were left out for that reason.

A Cursor prompt whose turn has not ended is counted, although `parse` usually shows it only
once the turn ends. A reply to a pending question is shown earlier. A transcript that grows during the scan is read up to the reported `bytes`.

A provider can record one tool result twice. Treat match counts as counts of
records, not of events.

## Coverage

`coverage.complete` is true when every supported transcript found at the start was read
to its end. Otherwise `coverage.reasons` says why:

| Reason               | Meaning                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------ |
| `source-degraded`    | A session folder or index could not be read; see the source's `note`.                      |
| `unreadable-file`    | A transcript exists but could not be read.                                                 |
| `malformed-record`   | A record was not valid JSON. An unfinished last line does not count.                       |
| `oversized-record`   | A record was larger than 64 MiB and was skipped.                                           |
| `unresolved-cwd`     | With `--cwd`, some transcripts record no folder in their first 8 MiB; see `unresolvedCwd`. |
| `conflicting-copies` | An older copy of a session has a different size; only the newest was read.                 |
| `session-not-found`  | A requested `--session` is not in the local stores; see `notFound`.                        |
| `deadline`           | `--deadline-ms` passed. The session being read at that moment is not listed.               |

Sessions without a local transcript cannot appear, even if a provider's prompt
history mentions them.

## Large scans and private output

A scan over 2 GiB returns `E_SCAN_CONFIRMATION` with the size and file count. Until
then, `--cwd` reads only the start of each transcript, to find its folder. Narrow the scope, or authorize it with
`--allow-large-scan`.

`--out` writes the full index to a new file that only you can read (`0600`), refuses
an existing path, and returns a summary: totals, coverage, the output path, the capture
time, and the host and store locations. Titles, folders and file
paths can be private.

## Open one record

Use the row's `transcriptPath` with `parse`. This also opens archived and subagent
sessions. `--from-offset` takes a [`sourceOrdinal`](transcripts.md#source-coordinates),
and the byte budget must reach that far into the file, so pass the row's `bytes`:

```sh
seshtk parse /path/to/transcript.jsonl --runtime codex \
  --from-offset 3879 --max-records 1 --max-bytes 13400000 --json
```

Library callers use `indexSessions` with the same scope; see the
[library reference](library.md).
