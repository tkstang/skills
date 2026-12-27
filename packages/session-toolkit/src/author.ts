import {
  extractMetaFromRecords,
  parseAutomaticControlEnvelope,
} from './provider-runtime.js';
import type { DigestEntry, JsonObject, Runtime } from './provider-runtime.js';
import { HIDDEN_PAYLOAD_MATCHERS } from './sanitize.js';
import { isAgentSource } from './search-codex.js';

/**
 * - `person`: the runtime's own record says a human sent it.
 * - `agent`: sent by another agent.
 * - `automatic`: written by the runtime, a tool or the host app.
 * - `answer`: a recorded answer to the agent's question; the wording is often
 *   the agent's, and some answers are timer defaults.
 * - `unmarked`: nothing says who wrote it. It may be a person.
 */
export type AuthorKind =
  | 'person'
  | 'agent'
  | 'automatic'
  | 'answer'
  | 'unmarked';

export interface MessageAuthor {
  kind: AuthorKind;
  /** Stable ID of the rule that decided. */
  basis: string;
}

interface Opening {
  id: string;
  pattern: RegExp;
}

/** Fixed openings a host app adds to a message one agent sends another. */
const AGENT_OPENINGS: readonly Opening[] = [
  {
    id: 't3-agent-message',
    pattern:
      /^\[T3 Code: the agent in T3 thread [^\n]*? sent this message, not the user\.\]/u,
  },
];

/** Fixed openings of runtime and host text beyond the shared hidden rules. */
const AUTOMATIC_OPENINGS: readonly Opening[] = [
  {
    id: 'runtime-tag',
    pattern:
      /^<(?:user_instructions|INSTRUCTIONS|permissions|hook_prompt|recommended_plugins)\b/u,
  },
  {
    id: 'compaction-summary',
    pattern:
      /^This session is being continued from a previous conversation that ran out of context/u,
  },
  {
    id: 't3-notice',
    pattern:
      /^(?:Delegated task "[^\n]*" \[\w+\] in child thread |Delegated task finished\. Read the result with task_status |Update on pull request #\d+ \([^\n]* which T3 Code is watching for you:)/u,
  },
];

function nativeOrigin(record: JsonObject): string | null {
  const origin = record.origin;
  if (!origin || typeof origin !== 'object' || Array.isArray(origin))
    return null;
  const { kind } = origin as JsonObject;
  return typeof kind === 'string' ? kind : null;
}

const SLASH_COMMAND = /^<command-(?:message|name|args)>/u;

/** ID of the rule that recognizes injected text, if any. */
function injectedBy(text: string, runtime: Runtime): string | undefined {
  // A slash command is something the sender invoked, not injected context.
  if (SLASH_COMMAND.test(text)) return undefined;
  return (
    HIDDEN_PAYLOAD_MATCHERS.find((matcher) =>
      matcher.test(text, 'user', runtime),
    ) ?? AUTOMATIC_OPENINGS.find(({ pattern }) => pattern.test(text))
  )?.id;
}

function entryAuthor(
  runtime: Runtime,
  entry: DigestEntry,
  record: JsonObject,
  child: boolean,
): MessageAuthor | undefined {
  if (
    entry.role !== 'user' ||
    entry.kind === 'tool_call' ||
    entry.kind === 'tool_result'
  )
    return undefined;
  if (entry.kind === 'ask_user')
    return { kind: 'answer', basis: 'question-answer' };

  const text = entry.text.trimStart();
  const agent = AGENT_OPENINGS.find(({ pattern }) => pattern.test(text));
  if (agent) return { kind: 'agent', basis: agent.id };
  // Checked on the text itself: the normalizer skips it when a native origin
  // is present, and a host can deliver a control message as human input.
  if (parseAutomaticControlEnvelope(entry.text))
    return { kind: 'automatic', basis: 'automatic-control' };

  const claude = runtime === 'claude-code';
  if (claude) {
    if (nativeOrigin(record) === 'task-notification')
      return { kind: 'automatic', basis: 'claude-task-notification' };
    if (record.isCompactSummary === true)
      return { kind: 'automatic', basis: 'claude-compaction' };
    if (record.isMeta === true)
      return { kind: 'automatic', basis: 'claude-meta' };
  }
  const injected = injectedBy(text, runtime);
  if (injected) return { kind: 'automatic', basis: injected };
  if (child || (claude && record.isSidechain === true))
    return { kind: 'agent', basis: 'child-session' };
  if (claude && nativeOrigin(record) === 'human')
    return { kind: 'person', basis: 'claude-origin' };
  return { kind: 'unmarked', basis: 'none' };
}

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Content blocks of a raw record's message. */
function blocksOf(record: JsonObject): JsonObject[] {
  const holder = [record.message, record.payload].find(isObject) ?? record;
  const { content } = holder;
  if (typeof content === 'string') return [{ type: 'text', text: content }];
  return Array.isArray(content) ? content.filter(isObject) : [];
}

/** Text the normalizer takes from a block. */
const blockText = ({ text, content }: JsonObject): string =>
  typeof text === 'string' ? text : typeof content === 'string' ? content : '';

/**
 * An agent marker anywhere in the raw message, whatever a projection drops.
 * It opens the message when only injected text or a slash command precedes it.
 */
function agentMarker(
  runtime: Runtime,
  record: JsonObject,
): { author: MessageAuthor; opens: boolean } | undefined {
  let opens = true;
  for (const block of blocksOf(record)) {
    const text = blockText(block).trimStart();
    if (!text || block.type === 'tool_result') continue;
    const agent = AGENT_OPENINGS.find(({ pattern }) => pattern.test(text));
    if (agent) return { author: { kind: 'agent', basis: agent.id }, opens };
    opens &&=
      SLASH_COMMAND.test(text) ||
      parseAutomaticControlEnvelope(text) !== null ||
      injectedBy(text, runtime) !== undefined;
  }
  return undefined;
}

/**
 * Which entries of a Cursor frame are tool results. Cursor projects them as
 * messages, in block order, and can leave some blocks out.
 */
function cursorToolResults(
  entries: readonly DigestEntry[],
  record: JsonObject,
): boolean[] {
  const blocks = blocksOf(record);
  let next = 0;
  return entries.map((entry) => {
    const at = blocks.findIndex(
      (block, position) =>
        position >= next &&
        block.type !== 'tool_use' &&
        blockText(block) === entry.text,
    );
    if (at < 0) return false;
    next = at + 1;
    return blocks[at].type === 'tool_result';
  });
}

/**
 * Label the entries of one raw source record, in order. The first matching rule
 * wins. `person` needs the runtime's own top-level field: the normalized
 * `origin: 'human'` is not enough, because question answers carry it too.
 * Assistant entries and tool traffic have no author.
 */
export function recordAuthors(
  runtime: Runtime,
  entries: readonly DigestEntry[],
  record: JsonObject,
  child: boolean,
): (MessageAuthor | undefined)[] {
  const results =
    runtime === 'cursor' ? cursorToolResults(entries, record) : [];
  const authors = entries.map((entry, position) =>
    results[position] ? undefined : entryAuthor(runtime, entry, record, child),
  );
  // One record is one message. A marker that opens it covers its later blocks.
  // Elsewhere it may be quoted, so nothing in the message is surely a person's.
  const marker = agentMarker(runtime, record);
  if (!marker) return authors;
  return authors.map((author) => {
    if (author?.kind !== 'person' && author?.kind !== 'unmarked') return author;
    return marker.opens
      ? marker.author
      : { kind: 'unmarked', basis: 'mixed-message' };
  });
}

/**
 * True when another agent started this transcript: its place in the store, or
 * for Codex its own header. A fork is not a child.
 */
export function isChildTranscript(
  runtime: Runtime,
  path: string,
  header?: JsonObject,
): boolean {
  if (runtime === 'claude-code')
    return /[/\\]subagents[/\\](?:[^/\\]+[/\\])*agent-[^/\\]+\.jsonl$/u.test(
      path,
    );
  if (runtime === 'cursor')
    return /[/\\]agent-transcripts[/\\][^/\\]+[/\\]subagents[/\\][^/\\]+\.jsonl$/u.test(
      path,
    );
  if (header?.type !== 'session_meta') return false;
  return (
    isAgentSource((header.payload as JsonObject | undefined)?.source) ||
    extractMetaFromRecords(runtime, [header], path)?.parentSessionId !==
      undefined
  );
}

/** ISO time of a source record, or null when it records none. */
export function recordTime(record: JsonObject): string | null {
  if (typeof record.timestamp !== 'string') return null;
  const ms = Date.parse(record.timestamp);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}
