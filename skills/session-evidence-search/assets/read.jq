# Keep only what a reader may see from one page of `seshtk parse --json`.
# Arguments: since (inclusive) and until (exclusive), as UTC dates or times such as
# 2026-12-01 or 2026-12-01T09:30:00Z, or "".
def bound:
  if . == "" then null
  else (capture("^(?<day>\\d{4}-\\d{2}-\\d{2})(T(?<time>\\d{2}:\\d{2})(:(?<sec>\\d{2})(\\.(?<ms>\\d{3}))?)?Z)?$")
    // error("Use a UTC date or time, such as 2026-12-01 or 2026-12-01T09:30:00Z."))
    | "\(.day)T\(.time // "00:00"):\(.sec // "00").\(.ms // "000")Z"
  end;
($since | bound) as $from | ($until | bound) as $to |
if .ok | not then {error: .error} else
.data as $page
| (reduce $page.records[] as $r ({}; .[$r.recordIndex | tostring] = $r.sourceOrdinal)) as $ordinal
| [ $page.messages[]
    | select(.at == null or (($from == null or .at >= $from) and ($to == null or .at < $to))) ] as $kept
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
