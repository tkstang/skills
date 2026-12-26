/**
 * `seshtk index`: list every transcript that matches, not the likeliest few.
 *
 * Each candidate file is read once as a stream, keeping counts rather than
 * text, because one transcript can exceed 400 MB. `rg` is not used: it reads
 * raw bytes and can miss text the classifiers derive from a record.
 */
import { homedir, hostname } from 'node:os';
import path from 'node:path';

import { isChildTranscript, recordAuthors, recordTime } from './author.js';
import type { AuthorKind } from './author.js';
import { ToolkitError, selector, type Provider } from './domain.js';
import {
  extractMetaFromRecords,
  normalizeEntries,
} from './provider-runtime.js';
import type { JsonObject } from './provider-runtime.js';
import { isInheritedRecord } from './search-codex.js';
import { cursorSlugMatchesCwd } from './search-cursor.js';
import { parseJsonObject, readLines } from './search-jsonl.js';
import { compileMatcher } from './search-matcher.js';
import { resolveOptions, UsageError } from './search-options.js';
import { prepare, sourceStatus, type RuntimeState } from './search-pipeline.js';
import { cwdMatchesHint, presentText, TITLE_MAX_CHARS } from './search-rank.js';
import { probeTools } from './search-tools.js';
import type {
  Matcher,
  SearchOptions as ResolvedOptions,
  SessionFile,
  SourceStatus,
} from './search-types.js';
import { usage } from './search.js';

export const INDEX_SCHEMA = 'session-index/v1';
/** One JSONL record; a longer one is skipped and reported. */
const MAX_RECORD_BYTES = 64 * 1024 * 1024;
/** How far into a transcript to look for its folder before giving up. */
const MAX_FOLDER_BYTES = 8 * 1024 * 1024;

export interface IndexOptions {
  patterns?: string[];
  literal?: boolean;
  runtime?: Provider | 'auto';
  /** Strict folder filter: the folder itself and anything below it. */
  cwd?: string[];
  since?: string;
  until?: string;
  /** Qualified native sessions, for a set the caller already knows. */
  sessions?: string[];
  includeTools?: boolean;
  allowLargeScan?: boolean;
  largeScanBytes?: number;
  deadlineMs?: number;
  home?: string;
  env?: Readonly<Record<string, string | undefined>>;
}

export type AuthorCounts = Record<AuthorKind, number>;

export interface IndexedSession {
  /** `<provider>:<native id>`. */
  session: string;
  parentSession: string | null;
  /** The session this one was copied from. Its early history may repeat it. */
  forkedFrom: string | null;
  archived: boolean;
  /** First recorded folder, or Cursor's encoded project name. */
  cwd: string | null;
  cwdBasis: 'recorded' | 'slug' | null;
  /** Redacted and capped. */
  title: string | null;
  transcriptPath: string;
  bytes: number;
  firstAt: string | null;
  lastAt: string | null;
  /** `file`: the runtime records no times, so these are file times. */
  timeBasis: 'records' | 'file';
  /** Delivered user messages in the window, by likely author. */
  authors: AuthorCounts;
  /** Matching records in the window; null when no pattern was given. */
  matches: {
    /** Records matching in a message, or in tool text with `includeTools`. */
    records: number;
    /** Records matching only in injected text, such as a list of skills. */
    contextOnly: number;
    firstAt: string | null;
    lastAt: string | null;
  } | null;
}

export type IndexGap =
  | 'source-degraded'
  | 'unreadable-file'
  | 'malformed-record'
  | 'oversized-record'
  | 'unresolved-cwd'
  | 'conflicting-copies'
  | 'session-not-found'
  | 'deadline';

export interface IndexResult {
  schema: typeof INDEX_SCHEMA;
  host: { hostname: string; platform: string };
  capturedAt: string;
  query: {
    patterns: string[];
    literal: boolean;
    includeTools: boolean;
    since: string | null;
    until: string | null;
    cwd: string[];
    runtimes: Provider[];
    sessions: string[];
  };
  coverage: {
    /** Every supported transcript found at capture time was read to its end. */
    complete: boolean;
    reasons: IndexGap[];
    notFound: string[];
    unresolvedCwd: number;
    sources: {
      runtime: Provider;
      root: string;
      status: SourceStatus;
      files: number;
      note?: string;
    }[];
  };
  totals: {
    sessions: number;
    subagents: number;
    /** Left out: the pattern matched only injected text. */
    contextOnlySessions: number;
    bytes: number;
    byRuntime: Partial<Record<Provider, number>>;
    authors: AuthorCounts;
  };
  sessions: IndexedSession[];
}

const noAuthors = (): AuthorCounts => ({
  person: 0,
  agent: 0,
  automatic: 0,
  answer: 0,
  unmarked: 0,
});
const iso = (ms: number | null) =>
  ms === null ? null : new Date(ms).toISOString();

interface Span {
  first: number | null;
  last: number | null;
}
function extend(span: Span, ms: number | null): void {
  if (ms === null) return;
  if (span.first === null || ms < span.first) span.first = ms;
  if (span.last === null || ms > span.last) span.last = ms;
}

function resolve(input: IndexOptions): ResolvedOptions {
  const options = resolveOptions(
    {
      pattern: input.patterns ?? [],
      literal: input.literal,
      runtime: input.runtime === 'auto' ? undefined : input.runtime,
      cwd: input.cwd,
      since: input.since,
      until: input.until,
      'include-tools': input.includeTools,
      'allow-large-scan': input.allowLargeScan,
      ...(input.largeScanBytes === undefined
        ? {}
        : { 'large-scan-bytes': String(input.largeScanBytes) }),
      ...(input.deadlineMs === undefined
        ? {}
        : { 'deadline-ms': String(input.deadlineMs) }),
    },
    { home: input.home },
  );
  if (
    options.patterns.length === 0 &&
    options.cwdHints.length === 0 &&
    options.since === null &&
    !input.sessions?.length
  )
    throw new UsageError(
      'Narrow the index with --pattern, --cwd, --since or --session.',
    );
  return options;
}

type Scope = 'in' | 'out' | 'unresolved';

/** Folder a record states, for the runtimes that record one. */
function recordFolder(runtime: Provider, record: JsonObject): string | null {
  const source =
    runtime === 'claude-code'
      ? record
      : record.type === 'session_meta' || record.type === 'turn_context'
        ? (record.payload as JsonObject | undefined)
        : undefined;
  const cwd = source?.cwd;
  return typeof cwd === 'string' && path.isAbsolute(cwd) ? cwd : null;
}

/**
 * What a transcript says about its own session. `own` takes each record in
 * order and returns false for history copied from a parent.
 */
function sessionFacts(file: SessionFile) {
  const { runtime } = file;
  const facts = {
    cwd: null as string | null,
    parent: file.parentSessionId,
    forkedFrom: null as string | null,
    child: isChildTranscript(runtime, file.path),
  };
  let header = false;
  let inherited: Pick<SessionFile, 'subagentHistoryStartOrdinal'> = file;
  const own = (record: JsonObject): boolean => {
    // Only the first header is the session's own; copied parents can follow it.
    if (runtime === 'codex' && record.type === 'session_meta' && !header) {
      header = true;
      facts.child = isChildTranscript(runtime, file.path, record);
      const meta = extractMetaFromRecords(runtime, [record], file.path);
      if (meta) {
        facts.parent = meta.parentSessionId ?? facts.parent;
        facts.forkedFrom = meta.forkedFromSessionId ?? null;
        inherited = {
          subagentHistoryStartOrdinal: meta.subagentHistoryStartOrdinal,
        };
      }
    } else if (isInheritedRecord(inherited, record)) return false;
    facts.cwd ??= recordFolder(runtime, record);
    return true;
  };
  return { facts, own };
}

/**
 * Strict folder test on the first folder the transcript itself records. Store
 * folder names are not used for Claude Code: they are lossy, and a session can
 * be stored under another one. Cursor records nothing better.
 */
async function folderScope(
  file: SessionFile,
  folders: readonly string[],
  deadline: number | null,
): Promise<Scope> {
  if (folders.length === 0) return 'in';
  if (file.runtime === 'cursor')
    return folders.some((folder) =>
      cursorSlugMatchesCwd(file.projectSlug ?? '', folder),
    )
      ? 'in'
      : 'out';
  const { facts, own } = sessionFacts(file);
  const read = await readLines(
    file.path,
    {
      maxLineBytes: MAX_FOLDER_BYTES,
      maxBytes: Math.min(file.size, MAX_FOLDER_BYTES),
      deadline,
    },
    (event) => {
      const record = event.kind === 'line' ? parseJsonObject(event.text) : null;
      if (record) own(record);
      return facts.cwd === null;
    },
  );
  if (read.timedOut) return 'out';
  const { cwd } = facts;
  if (cwd === null) return 'unresolved';
  return cwdMatchesHint(cwd, folders) ? 'in' : 'out';
}

/**
 * Copies of one session, newest first. A session can exist twice, for example
 * live and archived; the newest counts.
 */
function copiesOf(files: readonly SessionFile[]): SessionFile[][] {
  const groups = new Map<string, SessionFile[]>();
  for (const file of files) {
    // Child IDs are only unique within their parent.
    const key = JSON.stringify([file.sessionId, file.parentSessionId]);
    groups.set(key, [...(groups.get(key) ?? []), file]);
  }
  return [...groups.values()].map((copies) =>
    copies.toSorted((a, b) => b.mtimeMs - a.mtimeMs || b.size - a.size),
  );
}

/** Records that ask the user a question, keyed by the ID an answer cites. */
function questionIds(record: JsonObject): string[] {
  const payload = record.payload as JsonObject | undefined;
  if (payload?.type === 'function_call')
    return payload.name === 'request_user_input' &&
      typeof payload.call_id === 'string'
      ? [payload.call_id]
      : [];
  return contentBlocks(record).flatMap((block) =>
    block.type === 'tool_use' &&
    block.name === 'AskUserQuestion' &&
    typeof block.id === 'string'
      ? [block.id]
      : [],
  );
}
function answeredIds(record: JsonObject): string[] {
  const payload = record.payload as JsonObject | undefined;
  if (payload?.type === 'function_call_output')
    return typeof payload.call_id === 'string' ? [payload.call_id] : [];
  return contentBlocks(record).flatMap((block) =>
    block.type === 'tool_result' && typeof block.tool_use_id === 'string'
      ? [block.tool_use_id]
      : [],
  );
}
function contentBlocks(record: JsonObject): JsonObject[] {
  const content = (record.message as JsonObject | undefined)?.content;
  return Array.isArray(content)
    ? content.filter((block) => block && typeof block === 'object')
    : [];
}

const isTitle = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

interface Scan {
  row: IndexedSession;
  selected: boolean;
  /** Active in the window, but matched only in injected text. */
  contextOnly: boolean;
  gaps: Set<IndexGap>;
}

async function scanFile(
  file: SessionFile,
  state: RuntimeState,
  matcher: Matcher | null,
  options: ResolvedOptions,
  deadline: number | null,
): Promise<Scan> {
  const { runtime } = file;
  const { since, until } = options;
  const inWindow = (ms: number) =>
    (since === null || ms >= since) && (until === null || ms < until);
  const gaps = new Set<IndexGap>();
  const session: Span = { first: null, last: null };
  const matched: Span = { first: null, last: null };
  const authors = noAuthors();
  let matches = 0;
  let contextOnly = 0;
  let timedInWindow = false;
  // Claude Code records its titles in the transcript itself.
  let custom: unknown;
  let generated: unknown;
  const { facts, own } = sessionFacts(file);
  const questions = new Map<string, JsonObject>();

  const visit = (record: JsonObject): void => {
    if (record.type === 'custom-title') custom = record.customTitle ?? custom;
    if (record.type === 'ai-title') generated = record.aiTitle ?? generated;
    if (!own(record)) return;
    const at = recordTime(record);
    const ms = at === null ? null : Date.parse(at);
    extend(session, ms);
    for (const id of questionIds(record)) questions.set(id, record);
    if (ms !== null) {
      if (!inWindow(ms)) return;
      timedInWindow = true;
    }

    // A queued prompt counts when it is delivered, not when it is queued.
    const entries =
      record.type === 'queue-operation'
        ? []
        : userEntries(record, runtime, questions);
    const labels = recordAuthors(runtime, entries, record, facts.child);
    // One record is one message; injected blocks can sit beside the real text.
    const label =
      labels.find((author) => author && author.kind !== 'automatic') ??
      labels.find((author) => author);
    if (label) authors[label.kind]++;

    if (!matcher) return;
    const hit = (text: string) => matcher.match(text) !== null;
    const real =
      entries.some(
        ({ kind, text }, position) =>
          labels[position] !== undefined &&
          labels[position].kind !== 'automatic' &&
          // The normalizer shortens answers; the full text is matched below.
          kind !== 'ask_user' &&
          hit(text),
      ) ||
      state.adapter
        .classifyRecord(record, options.includeTools)
        .some(
          ({ role, text }) =>
            (role === 'assistant' || role === 'tool') && hit(text),
        ) ||
      answerTexts(record, state, questions).some(hit);
    if (real) {
      matches++;
      extend(matched, ms);
    } else if (
      entries.some(
        ({ text }, position) =>
          labels[position]?.kind === 'automatic' && hit(text),
      )
    )
      contextOnly++;
  };

  const read = await readLines(
    file.path,
    // Stop at the size that was counted, authorized and is reported, even if a
    // live transcript has grown since.
    { maxLineBytes: MAX_RECORD_BYTES, maxBytes: file.size, deadline },
    (event) => {
      if (event.kind === 'oversize') {
        gaps.add('oversized-record');
        return;
      }
      // A live session can end mid-record. That is not a gap in what exists,
      // and Cursor's reader never delivers an unfinished frame.
      if (event.open && runtime === 'cursor') return;
      const record = parseJsonObject(event.text);
      if (record) visit(record);
      else if (!event.open) gaps.add('malformed-record');
    },
  );
  if (read.timedOut) gaps.add('deadline');

  const untimed = session.first === null;
  if (untimed) {
    extend(session, file.createdAtMs ?? file.mtimeMs);
    extend(session, file.mtimeMs);
  }
  const active = untimed
    ? (since === null || session.last! >= since) &&
      (until === null || session.first! < until)
    : timedInWindow;
  const { cwd, parent, forkedFrom } = facts;
  const slug = runtime === 'cursor' ? (file.projectSlug ?? null) : null;
  return {
    selected: active && (matcher === null || matches > 0),
    contextOnly: active && matches === 0 && contextOnly > 0,
    gaps,
    row: {
      session: `${runtime}:${file.sessionId}`,
      parentSession: parent === null ? null : `${runtime}:${parent}`,
      forkedFrom: forkedFrom === null ? null : `${runtime}:${forkedFrom}`,
      archived: file.archived,
      cwd: cwd ?? slug,
      cwdBasis: cwd ? 'recorded' : slug ? 'slug' : null,
      title: [custom, generated].find(isTitle) ?? null,
      transcriptPath: file.path,
      bytes: file.size,
      firstAt: iso(session.first),
      lastAt: iso(session.last),
      timeBasis: untimed ? 'file' : 'records',
      authors,
      matches: matcher
        ? {
            records: matches,
            contextOnly,
            firstAt: iso(matched.first),
            lastAt: iso(matched.last),
          }
        : null,
    },
  };
}

/** Question records that this record answers. */
function askedIn(
  record: JsonObject,
  questions: ReadonlyMap<string, JsonObject>,
): JsonObject[] {
  return answeredIds(record).flatMap((id) => {
    const question = questions.get(id);
    return question ? [question] : [];
  });
}

/** User-side entries of one record, pairing an answer with its question. */
function userEntries(
  record: JsonObject,
  runtime: Provider,
  questions: ReadonlyMap<string, JsonObject>,
) {
  const asked = askedIn(record, questions);
  // Cursor holds messages back until a turn ends; one record has no turn.
  const records: JsonObject[] =
    runtime === 'cursor'
      ? [record, { type: 'turn_ended', status: 'success' }]
      : [...asked, record];
  return normalizeEntries(runtime, records, {
    includeCommandMessages: true,
  }).filter(
    (entry) =>
      entry.role === 'user' &&
      (runtime === 'cursor' || entry.recordIndex === asked.length),
  );
}

/** Full-length answers to the agent's questions; the normalizer cuts them. */
function answerTexts(
  record: JsonObject,
  state: RuntimeState,
  questions: ReadonlyMap<string, JsonObject>,
): string[] {
  const classify = state.adapter.fileClassifier?.();
  if (!classify) return [];
  const asked = askedIn(record, questions);
  if (asked.length === 0) return [];
  for (const question of asked) classify(question, false);
  // Leave out text that sits beside the answer in the same record.
  const message = record.message as JsonObject | undefined;
  const answer = message
    ? {
        ...record,
        message: {
          ...message,
          content: contentBlocks(record).filter(
            ({ type }) => type === 'tool_result',
          ),
        },
      }
    : record;
  return classify(answer, false).flatMap(({ role, text }) =>
    role === 'user' ? [text] : [],
  );
}

/** List every session in scope with its times, authors and match counts. */
export async function indexSessions(input: IndexOptions): Promise<IndexResult> {
  try {
    return await run(input);
  } catch (error) {
    return usage(error);
  }
}

async function run(input: IndexOptions): Promise<IndexResult> {
  const options = resolve(input);
  const wanted = [...new Set(input.sessions ?? [])];
  for (const id of wanted) selector(id);
  const matcher =
    options.patterns.length > 0
      ? compileMatcher(options.patterns, { literal: options.literal })
      : null;
  const deadline =
    options.deadlineMs === null ? null : Date.now() + options.deadlineMs;
  const expired = () => deadline !== null && Date.now() >= deadline;
  const capturedAt = new Date().toISOString();
  const env = input.env ?? process.env;
  const probe = probeTools(env);
  const states = await prepare(
    options,
    { home: input.home ?? homedir(), env },
    { rg: null, sqlite3: probe.sqlite3 },
    deadline,
    true,
  );

  const reasons = new Set<IndexGap>();
  let unresolvedCwd = 0;
  const known = new Set<string>();
  const candidates: { file: SessionFile; state: RuntimeState }[] = [];
  // Only the last change can rule a file out here. A creation time can be
  // later than the contents, after a restore or a move to another computer.
  const recent = (file: SessionFile) =>
    options.since === null || file.mtimeMs >= options.since;
  for (const state of states) {
    const scopeOf = (file: SessionFile) =>
      folderScope(file, options.cwdHints, deadline).catch((): Scope => {
        reasons.add('unreadable-file');
        return 'out';
      });
    for (const file of state.files)
      known.add(`${file.runtime}:${file.sessionId}`);
    for (const [file, ...older] of copiesOf(state.files)) {
      const id = `${file.runtime}:${file.sessionId}`;
      if (!recent(file) || (wanted.length && !wanted.includes(id))) continue;
      if (expired()) break;
      const scope = await scopeOf(file);
      if (scope === 'unresolved') unresolvedCwd++;
      if (scope === 'in') candidates.push({ file, state });
      // A different older copy matters when either one is in scope.
      for (const copy of older) {
        if (copy.size === file.size) continue;
        const other = scope === 'in' ? 'in' : await scopeOf(copy);
        if (other === 'unresolved') unresolvedCwd++;
        if (other === 'in') reasons.add('conflicting-copies');
      }
    }
  }
  const notFound = wanted.filter((id) => !known.has(id));
  if (notFound.length) reasons.add('session-not-found');
  if (unresolvedCwd) reasons.add('unresolved-cwd');

  const estimatedBytes = candidates.reduce((sum, c) => sum + c.file.size, 0);
  if (!options.allowLargeScan && estimatedBytes > options.largeScanBytes)
    throw new ToolkitError(
      'E_SCAN_CONFIRMATION',
      'The transcripts in scope exceed the authorized byte threshold.',
      'Narrow the scope, or rerun with --allow-large-scan to authorize it.',
      {
        estimate: {
          reason: 'large-scan',
          estimatedBytes,
          fileCount: candidates.length,
          rerunFlag: '--allow-large-scan',
        },
      },
    );

  const sessions: IndexedSession[] = [];
  let subagents = 0;
  let contextOnlySessions = 0;
  for (const { file, state } of candidates) {
    if (expired()) break;
    let scan: Scan;
    try {
      scan = await scanFile(file, state, matcher, options, deadline);
    } catch {
      reasons.add('unreadable-file');
      continue;
    }
    for (const gap of scan.gaps) reasons.add(gap);
    // A half-read transcript would look like a whole one.
    if (scan.gaps.has('deadline')) break;
    if (scan.contextOnly) contextOnlySessions++;
    if (!scan.selected) continue;
    let { title } = scan.row;
    if (file.runtime !== 'claude-code') {
      const info = await state.adapter.sessionInfo(file);
      title = info.title;
      // The adapter caches this object; first prompts can be very large.
      info.firstPrompt = null;
    }
    sessions.push({ ...scan.row, title: presentText(title, TITLE_MAX_CHARS) });
    if (file.isSubagent || scan.row.parentSession !== null) subagents++;
  }
  if (expired()) reasons.add('deadline');
  if (states.some((state) => sourceStatus(state) === 'degraded'))
    reasons.add('source-degraded');

  sessions.sort(
    (a, b) =>
      (a.firstAt ?? '').localeCompare(b.firstAt ?? '') ||
      a.session.localeCompare(b.session),
  );
  const authors = noAuthors();
  const byRuntime: Partial<Record<Provider, number>> = {};
  for (const row of sessions) {
    for (const kind of Object.keys(authors) as AuthorKind[])
      authors[kind] += row.authors[kind];
    const { runtime } = selector(row.session);
    byRuntime[runtime] = (byRuntime[runtime] ?? 0) + 1;
  }
  return {
    schema: INDEX_SCHEMA,
    host: { hostname: hostname(), platform: process.platform },
    capturedAt,
    query: {
      patterns: options.patterns,
      literal: options.literal,
      includeTools: options.includeTools,
      since: iso(options.since),
      until: iso(options.until),
      cwd: options.cwdHints,
      runtimes: options.runtimes,
      sessions: wanted,
    },
    coverage: {
      complete: reasons.size === 0,
      reasons: [...reasons],
      notFound,
      unresolvedCwd,
      sources: states.map((state) => ({
        runtime: state.runtime,
        root: state.roots.root,
        status: sourceStatus(state),
        files: state.files.filter(recent).length,
        ...(state.notes.length ? { note: state.notes.join('; ') } : {}),
      })),
    },
    totals: {
      sessions: sessions.length,
      subagents,
      contextOnlySessions,
      bytes: sessions.reduce((sum, row) => sum + row.bytes, 0),
      byRuntime,
      authors,
    },
    sessions,
  };
}
