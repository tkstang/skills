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

  it('treats a control message as automatic even with a human origin', async () => {
    const text =
      '<session_observer_wake automatic="true" schema_version="2" runtime="codex" lease_id="lease" peer="claude-code:peer" index_base="zero-based-jsonl-record-index" records="1-2">Review.</session_observer_wake>';
    const [author] = await claudeAuthors((env) => [claudeUser(env, text)]);
    expect(author).toEqual({ kind: 'automatic', basis: 'automatic-control' });
  });

  it('applies an opening marker to every block of the same message', async () => {
    const blocks = (...texts: string[]) => ({
      message: {
        role: 'user',
        content: texts.map((text) => ({ type: 'text', text })),
      },
    });
    const reminder = '<system-reminder>x</system-reminder>';
    const kinds = (texts: string[]) =>
      claudeAuthors((env) => [claudeUser(env, '', blocks(...texts))]).then(
        (authors) => authors.map(({ kind }) => kind),
      );
    expect(await kinds([reminder, MARKER, 'ship it'])).toEqual([
      'automatic',
      'agent',
      'agent',
    ]);
    // Further on, the marker may be quoted: then nobody is named.
    expect(await kinds(['they sent this:', MARKER, 'agree?'])).toEqual([
      'unmarked',
      'agent',
      'unmarked',
    ]);
    const wake =
      '<session_observer_wake automatic="true" schema_version="2" runtime="codex" lease_id="lease" peer="claude-code:peer" index_base="zero-based-jsonl-record-index" records="1-2">Review.</session_observer_wake>';
    for (const before of ['', wake, '<command-name>/x</command-name>'])
      expect((await kinds([before, MARKER, 'ship it'])).slice(-2)).toEqual([
        'agent',
        'agent',
      ]);
    const inContent = await claudeAuthors((env) => [
      claudeUser(env, '', {
        message: {
          role: 'user',
          content: [
            { type: 'text', content: MARKER },
            { type: 'text', text: 'ship it' },
          ],
        },
      }),
    ]);
    expect(inContent.map(({ kind }) => kind)).toEqual(['agent', 'agent']);
    // The reader drops text with a command tag, but not who opened the message.
    const command = `${MARKER} <command-name>/x</command-name>`;
    expect(await kinds([command, 'ship it'])).toEqual(['agent']);
  });

  it('labels a message the same with and without tool results', async () => {
    const { path } = writeClaudeSession(temp.home, {
      cwd: '/work/app',
      records: (env) => [
        claudeUser(env, '', {
          message: {
            role: 'user',
            content: [
              { type: 'tool_result', tool_use_id: 't', content: 'output' },
              { type: 'text', text: MARKER },
              { type: 'text', text: 'ship it' },
            ],
          },
        }),
      ],
    });
    for (const includeToolResults of [false, true]) {
      const page = await parseTranscript({
        runtime: 'claude-code',
        path,
        includeToolResults,
      });
      expect(page.messages.at(-1)).toMatchObject({
        text: 'ship it',
        author: { kind: 'agent' },
      });
    }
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

  it('labels prompts in child sessions, but not in forks', async () => {
    const { subagentPaths } = writeClaudeSession(temp.home, {
      cwd: '/work/app',
      records: () => [],
      subagents: [
        {
          agentId: 'abc',
          records: (env) => [
            claudeUser({ ...env, isSidechain: false }, 'find the parser'),
          ],
        },
      ],
    });
    const claude = await parseTranscript({
      runtime: 'claude-code',
      path: subagentPaths[0],
    });
    expect(claude.messages[0].author?.kind).toBe('agent');

    const other = '019a0000-0000-7000-8000-000000000203';
    const codex = async (payload: Record<string, unknown>, fromOffset = 0) => {
      const id = '019a0000-0000-7000-8000-000000000202';
      const meta = codexSessionMeta({ id, cwd: '/work/app', source: 'cli' });
      const path = writeCodexRollout(temp.home, {
        id,
        startedAtMs: Date.parse('2026-09-20T10:00:00Z'),
        records: [
          { ...meta, payload: { ...meta.payload, ...payload } },
          codexMessage('user', 'check the parser', 1),
        ],
      });
      const page = await parseTranscript({
        runtime: 'codex',
        path,
        fromOffset,
      });
      return page.messages[0].author?.kind;
    };
    expect(await codex({ parent_thread_id: other })).toBe('agent');
    expect(await codex({ session_id: other, forked_from_id: other })).toBe(
      'unmarked',
    );
    // Without the header the page cannot tell, and must not guess a person.
    expect(await codex({ parent_thread_id: other }, 1)).toBe('unmarked');
  });
});

describe('copied history', () => {
  it('does not call a parent’s own messages agent-written', async () => {
    const id = '019a0000-0000-7000-8000-000000000205';
    const path = writeCodexRollout(temp.home, {
      id,
      startedAtMs: Date.now(),
      records: [
        codexSessionMeta({
          id,
          sessionId: '019a0000-0000-7000-8000-000000000206',
          cwd: '/work/app',
          subagentHistoryStartOrdinal: 2,
        }),
        codexMessage('user', 'asked in the parent', 1),
        codexMessage('user', 'asked of the child', 2),
      ],
    });
    const page = await parseTranscript({ runtime: 'codex', path });
    expect(page.messages.map(({ author }) => author?.kind)).toEqual([
      'unmarked',
      'agent',
    ]);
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

  it('reports Codex record times in both directions', async () => {
    const id = '019a0000-0000-7000-8000-000000000204';
    const path = writeCodexRollout(temp.home, {
      id,
      startedAtMs: Date.now(),
      records: [
        codexSessionMeta({ id, cwd: '/work/app' }),
        codexMessage('user', 'one', 1),
      ],
    });
    for (const fromEnd of [false, true]) {
      const page = await parseTranscript({ runtime: 'codex', path, fromEnd });
      expect(page.messages[0].at).toBe('2026-09-20T10:01:00.000Z');
    }
  });

  it('reports null where the runtime records no time', async () => {
    // A project folder may be called "subagents"; that makes no child session.
    const path = writeJsonl(
      `${temp.root}/projects/subagents/agent-transcripts/main/main.jsonl`,
      [
        {
          role: 'user',
          message: {
            content: [
              { type: 'text', text: 'same' },
              { type: 'tool_result', content: 'same' },
            ],
          },
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: '', content: 'ignored' },
            { type: 'tool_result', content: 'output' },
          ],
        },
        { type: 'turn_ended', status: 'success' },
      ],
    );
    const { messages } = await parseTranscript({ runtime: 'cursor', path });
    expect(messages.map(({ at }) => at)).toEqual([null, null, null]);
    expect(messages.map(({ author }) => author?.kind)).toEqual([
      'unmarked',
      undefined,
      undefined,
    ]);
  });
});
