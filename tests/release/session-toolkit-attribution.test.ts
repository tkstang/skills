import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { parseTranscript } from '../../packages/session-toolkit/src/index.js';
import {
  claudeAssistant,
  claudeToolUse,
  claudeUser,
  codexFunctionCall,
  codexMessage,
  codexSessionMeta,
  codexToolOutput,
  makeTempHome,
  writeClaudeSession,
  writeCodexRollout,
  writeJsonl,
  type ClaudeEnvelope,
  type TempHome,
} from '../helpers/session-toolkit-search.js';

const MARKER =
  '[T3 Code: the agent in T3 thread "thread-1" sent this message, not the user.]';
const unmarkedOrigin = { origin: undefined, promptSource: 'sdk' };
const question = {
  questions: [
    {
      question: 'Which store?',
      header: 'Store',
      options: [{ label: 'Use SQLite', description: 'One file' }],
    },
  ],
};
const answered = (env: ClaudeEnvelope, extra: Record<string, unknown> = {}) =>
  claudeUser(env, '', {
    message: {
      role: 'user',
      content: [
        { type: 'tool_result', tool_use_id: 'ask', content: 'Use SQLite' },
      ],
    },
    toolUseResult: {
      questions: question.questions,
      answers: { 'Which store?': 'Use SQLite' },
    },
    ...extra,
  });

let temp: TempHome;
beforeEach(() => {
  temp = makeTempHome('seshtk-attribution-');
});
afterEach(() => temp.cleanup());

async function claudeAuthors(records: (env: ClaudeEnvelope) => unknown[]) {
  const { path } = writeClaudeSession(temp.home, { cwd: '/work/app', records });
  const page = await parseTranscript({ runtime: 'claude-code', path });
  return page.messages.flatMap(({ author }) => author ?? []);
}

describe('message authors', () => {
  it.each([
    ['native human origin', 'ship it', {}, 'person'],
    ['no native origin', 'ship it', unmarkedOrigin, 'unmarked'],
    [
      'an agent marker over native human origin',
      `${MARKER}\nship it`,
      {},
      'agent',
    ],
    [
      'an agent marker in an injected record',
      `${MARKER}\nhi`,
      { isMeta: true },
      'agent',
    ],
    [
      'a marker quoted mid-message',
      `why does it say ${MARKER}`,
      unmarkedOrigin,
      'unmarked',
    ],
    [
      'a loaded skill',
      'Base directory for this skill: /s',
      { isMeta: true },
      'automatic',
    ],
    [
      'a compaction summary',
      'Earlier work…',
      { isCompactSummary: true },
      'automatic',
    ],
    [
      'a runtime notification',
      'done',
      { origin: { kind: 'task-notification' } },
      'automatic',
    ],
    [
      'injected context',
      '<system-reminder>x</system-reminder>',
      {},
      'automatic',
    ],
    [
      'a host notice',
      'Delegated task "Review" [completed] in child thread t',
      unmarkedOrigin,
      'automatic',
    ],
    [
      'a prompt to a subagent',
      'find it',
      { ...unmarkedOrigin, isSidechain: true },
      'agent',
    ],
  ])('labels %s', async (_name, text, extra, kind) => {
    const [author] = await claudeAuthors((env) => [
      claudeUser(env, text, extra),
    ]);
    expect(author.kind).toBe(kind);
  });

  it('never presents an answer to the agent as the person’s own words', async () => {
    const authors = await claudeAuthors((env) => [
      claudeToolUse(env, 'ask', 'AskUserQuestion', question),
      answered(env),
    ]);
    expect(authors).toEqual([{ kind: 'answer', basis: 'question-answer' }]);

    const id = '019a0000-0000-7000-8000-000000000201';
    const path = writeCodexRollout(temp.home, {
      id,
      startedAtMs: Date.now(),
      records: [
        codexSessionMeta({ id, cwd: '/work/app' }),
        codexFunctionCall(
          'ask',
          'request_user_input',
          { questions: [{ id: 'q', ...question.questions[0] }] },
          1,
        ),
        codexToolOutput(
          'function_call_output',
          'ask',
          JSON.stringify({ answers: { q: { answers: ['Use SQLite'] } } }),
          2,
        ),
      ],
    });
    const page = await parseTranscript({ runtime: 'codex', path });
    expect(page.messages.at(-1)?.author?.kind).toBe('answer');
  });

  it('knows a Codex child session on a page that omits its header', async () => {
    const id = '019a0000-0000-7000-8000-000000000202';
    const path = writeCodexRollout(temp.home, {
      id,
      startedAtMs: Date.now(),
      records: [
        codexSessionMeta({
          id,
          sessionId: '019a0000-0000-7000-8000-000000000203',
          cwd: '/work/app',
        }),
        codexMessage('user', 'check the parser', 1),
      ],
    });
    const page = await parseTranscript({
      runtime: 'codex',
      path,
      fromOffset: 1,
    });
    expect(page.records).toHaveLength(1);
    expect(page.messages[0].author?.kind).toBe('agent');
  });
});

describe('message times', () => {
  it('reports the source record time on forward and backward pages', async () => {
    const { path } = writeClaudeSession(temp.home, {
      cwd: '/work/app',
      records: (env) => [
        claudeUser({ ...env, timestamp: '2026-09-20T10:00:00.000Z' }, 'one'),
        claudeAssistant(
          { ...env, timestamp: '2026-09-20T12:05:00+02:00' },
          'two',
        ),
      ],
    });
    const times = ['2026-09-20T10:00:00.000Z', '2026-09-20T10:05:00.000Z'];
    for (const fromEnd of [false, true]) {
      const page = await parseTranscript({
        runtime: 'claude-code',
        path,
        fromEnd,
      });
      expect(page.messages.map(({ at }) => at)).toEqual(times);
      expect(page.messages[1].author).toBeUndefined();
    }
  });

  it('reports null where the runtime records no time', async () => {
    const path = writeJsonl(`${temp.root}/cursor.jsonl`, [
      { role: 'user', message: { content: [{ type: 'text', text: 'hi' }] } },
      { type: 'turn_ended', status: 'success' },
    ]);
    const page = await parseTranscript({ runtime: 'cursor', path });
    expect(page.messages[0]).toMatchObject({
      at: null,
      author: { kind: 'unmarked' },
    });
  });
});
