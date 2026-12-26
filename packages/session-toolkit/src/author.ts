import type { DigestEntry, JsonObject, Runtime } from './provider-runtime.js';
import { HIDDEN_PAYLOAD_MATCHERS } from './sanitize.js';
import { readCodexHeader } from './search-codex.js';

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

/**
 * Label one user-role entry from its raw source record. The first matching rule
 * wins. `person` needs the runtime's own top-level field: the normalized
 * `origin: 'human'` is not enough, because question answers carry it too.
 * Returns undefined for assistant entries and tool traffic.
 */
export function entryAuthor(
  runtime: Runtime,
  entry: DigestEntry,
  record: JsonObject,
  childSession: boolean,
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
  if (entry.origin === 'automatic-control')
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
  // A slash command is something the sender invoked, not injected context.
  if (entry.kind !== 'command_message') {
    const hidden = HIDDEN_PAYLOAD_MATCHERS.find((matcher) =>
      matcher.test(text, 'user', runtime),
    );
    if (hidden) return { kind: 'automatic', basis: hidden.id };
    const opening = AUTOMATIC_OPENINGS.find(({ pattern }) =>
      pattern.test(text),
    );
    if (opening) return { kind: 'automatic', basis: opening.id };
  }
  if (childSession || (claude && record.isSidechain === true))
    return { kind: 'agent', basis: 'child-session' };
  if (claude && nativeOrigin(record) === 'human')
    return { kind: 'person', basis: 'claude-origin' };
  return { kind: 'unmarked', basis: 'none' };
}

/** ISO time of a source record, or null when it records none. */
export function recordTime(record: JsonObject): string | null {
  if (typeof record.timestamp !== 'string') return null;
  const ms = Date.parse(record.timestamp);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/**
 * True when a Codex transcript belongs to a session another agent started.
 * Read from the file header, so later pages of a transcript know it too.
 */
export async function isCodexChild(
  path: string,
  size: number,
): Promise<boolean> {
  const header = await readCodexHeader(path, size).catch(() => null);
  return (
    header !== null &&
    (header.agentAuthored ||
      (header.rootId !== null &&
        header.id !== null &&
        header.rootId !== header.id))
  );
}
