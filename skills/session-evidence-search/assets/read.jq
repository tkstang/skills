# Keep only what a reader may see from one page of `seshtk parse --json`.
# Arguments: since (inclusive) and until (exclusive), as UTC ISO times or "".
if .ok | not then {error: .error} else
.data as $page
| (reduce $page.records[] as $r ({}; .[$r.recordIndex | tostring] = $r.sourceOrdinal)) as $ordinal
| [ $page.messages[]
    | select(.at == null or (($since == "" or .at >= $since) and ($until == "" or .at < $until))) ] as $kept
| {
    nextCursor: $page.nextCursor,
    coverage: $page.coverage,
    problems: [$page.diagnostics[] | {kind, sourceOrdinal}],
    records: ($page.records | length),
    outsideDates: (($page.messages | length) - ($kept | length)),
    messages: [ $kept[] | {
        # Cursor delivers messages at the end of a turn; cite where they were written.
        sourceOrdinal: $ordinal[(.sourceRecordIndex // .recordIndex) | tostring],
        at, role, author: .author.kind, kind, toolName,
        text: .text[0:2000]
      }
      + (if (.text | length) > 2000 then {cut: true} else {} end)
      + (if .at == null then {untimed: true} else {} end) ]
  }
end
