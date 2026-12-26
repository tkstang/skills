import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  chmodSync,
  existsSync,
  readFileSync,
  statSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  indexSessions,
  type IndexOptions,
} from '../../packages/session-toolkit/src/index.js';
import {
  claudeTitle,
  claudeToolUse,
  claudeUser,
  codexMcpToolCall,
  codexMessage,
  codexSessionMeta,
  makeTempHome,
  searchEnv,
  writeClaudeSession,
  writeCodexRollout,
  writeJsonl,
  type ClaudeEnvelope,
  type TempHome,
} from '../helpers/session-toolkit-search.js';

let temp: TempHome;
beforeEach(() => {
  temp = makeTempHome('seshtk-index-');
});
afterEach(() => temp.cleanup());

const index = (input: IndexOptions) =>
  indexSessions({ home: temp.home, env: searchEnv(temp), ...input });
const claude = (
  records: (env: ClaudeEnvelope) => unknown[],
  cwd = '/work/app',
) => writeClaudeSession(temp.home, { cwd, records });
const at = (env: ClaudeEnvelope, timestamp: string) => ({ ...env, timestamp });

describe('what the index lists', () => {
  it('lists every match, oldest first, beyond the search caps', async () => {
    for (let day = 18; day > 0; day--)
      claude((env) => [
        claudeUser(
          at(env, `2026-09-${String(day).padStart(2, '0')}T10:00:00.000Z`),
          'needle',
        ),
      ]);
    claude((env) =>
      Array.from({ length: 40 }, () =>
        claudeUser(at(env, '2026-09-30T10:00:00.000Z'), 'needle needle'),
      ),
    );
    const { sessions, totals, coverage } = await index({
      patterns: ['needle', 'need'],
    });
    expect(coverage).toMatchObject({ complete: true, reasons: [] });
    expect(totals).toMatchObject({ sessions: 19, authors: { person: 58 } });
    expect(sessions[0].firstAt).toBe('2026-09-01T10:00:00.000Z');
    expect(sessions[18].matches?.records).toBe(40);
  });

  it('filters by folder without widening', async () => {
    claude((env) => [claudeUser(env, 'needle')]);
    claude((env) => [claudeUser(env, 'needle')], '/work/app/tools');
    claude((env) => [claudeUser(env, 'needle')], '/work/app-tools');
    const inside = await index({ cwd: ['/work/app'] });
    expect(inside.sessions.map(({ cwd }) => cwd).toSorted()).toEqual([
      '/work/app',
      '/work/app/tools',
    ]);
    expect((await index({ cwd: ['/'] })).totals.sessions).toBe(3);
    const none = await index({ patterns: ['needle'], cwd: ['/work/other'] });
    expect(none).toMatchObject({ sessions: [], coverage: { complete: true } });
  });

  it('uses the folder a transcript records, wherever it is stored', async () => {
    claude((env) => [
      ...Array.from({ length: 300 }, () => ({ type: 'progress' })),
      { ...claudeUser(env, 'hi'), cwd: '/work/moved' },
    ]);
    const id = '019a0000-0000-7000-8000-000000000302';
    const meta = codexSessionMeta({ id, cwd: '/x' });
    writeCodexRollout(temp.home, {
      id,
      startedAtMs: Date.parse('2026-09-20T10:00:00Z'),
      records: [
        { ...meta, payload: { ...meta.payload, cwd: undefined } },
        { type: 'turn_context', payload: { cwd: '/work/moved' } },
        codexMessage('user', 'hi', 2),
      ],
    });
    const { sessions, coverage } = await index({ cwd: ['/work/moved'] });
    expect(sessions.map(({ cwd }) => cwd)).toEqual([
      '/work/moved',
      '/work/moved',
    ]);
    expect(coverage.complete).toBe(true);
  });

  it('counts only matches and messages inside the time window', async () => {
    claude((env) => [
      claudeUser(at(env, '2026-09-01T10:00:00.000Z'), 'needle'),
      claudeUser(at(env, '2026-09-20T10:00:00.000Z'), 'other'),
    ]);
    const window = {
      since: '2026-09-19T00:00:00Z',
      until: '2026-09-20T10:00:00.001Z',
    };
    const active = await index(window);
    expect(active.sessions[0]).toMatchObject({
      firstAt: '2026-09-01T10:00:00.000Z',
      lastAt: '2026-09-20T10:00:00.000Z',
      authors: { person: 1 },
    });
    expect((await index({ ...window, patterns: ['needle'] })).sessions).toEqual(
      [],
    );
    const exclusive = { ...window, until: '2026-09-20T10:00:00Z' };
    expect((await index(exclusive)).sessions).toEqual([]);
  });

  it('separates matches in injected text from real ones', async () => {
    const skills = '<system-reminder>skills: needle</system-reminder>';
    const notice =
      'Delegated task "needle" [completed] in child thread t. Done.';
    claude((env) => [claudeUser(env, skills)]);
    claude((env) => [claudeUser(env, notice)]);
    claude((env) => [claudeUser(env, skills), claudeUser(env, 'needle')]);
    const { sessions, totals } = await index({ patterns: ['needle'] });
    expect(totals).toMatchObject({ sessions: 1, contextOnlySessions: 2 });
    expect(sessions[0].matches).toMatchObject({ records: 1, contextOnly: 1 });
  });

  it('finds slash commands, and tool names only on request', async () => {
    claude((env) => [
      claudeUser(
        env,
        '<command-message>plan</command-message>\n<command-name>/plan</command-name>',
      ),
      claudeToolUse(env, 't', 'mcp__docs__lookup', { q: 'x' }),
    ]);
    const id = '019a0000-0000-7000-8000-000000000301';
    writeCodexRollout(temp.home, {
      id,
      startedAtMs: Date.parse('2026-09-20T10:00:00Z'),
      records: [
        codexSessionMeta({ id, cwd: '/work/app' }),
        codexMcpToolCall({ server: 'docs', tool: 'lookup', content: ['r'] }, 1),
      ],
    });
    const count = async (input: IndexOptions) =>
      (await index(input)).totals.sessions;
    expect(await count({ patterns: ['/plan'] })).toBe(1);
    expect(await count({ patterns: ['docs.*lookup'] })).toBe(0);
    expect(
      await count({ patterns: ['docs.*lookup'], includeTools: true }),
    ).toBe(2);
  });

  it('counts a queued prompt once, when delivered', async () => {
    claude((env) => [
      {
        type: 'queue-operation',
        operation: 'enqueue',
        content: 'needle',
        timestamp: '2026-09-20T10:00:00.000Z',
        sessionId: env.sessionId,
      },
      { type: 'queue-operation', operation: 'dequeue' },
      claudeUser(env, 'needle'),
    ]);
    const { sessions, totals } = await index({ patterns: ['needle'] });
    expect(sessions[0].matches?.records).toBe(1);
    expect(totals.authors).toEqual({
      person: 1,
      agent: 0,
      automatic: 0,
      answer: 0,
      unmarked: 0,
    });
  });

  it('names a child’s direct parent and skips history copied from it', async () => {
    const root = '019a0000-0000-7000-8000-000000000401';
    const parent = '019a0000-0000-7000-8000-000000000402';
    const id = '019a0000-0000-7000-8000-000000000403';
    writeCodexRollout(temp.home, {
      id,
      startedAtMs: Date.parse('2026-09-20T10:00:00Z'),
      records: [
        codexSessionMeta({
          id,
          sessionId: root,
          cwd: '/work/app',
          subagentHistoryStartOrdinal: 2,
          source: {
            subagent: { thread_spawn: { parent_thread_id: parent, depth: 2 } },
          },
        }),
        codexMessage('user', 'needle from the parent', 1),
        codexMessage('user', 'needle for the child', 2),
      ],
    });
    const { sessions, totals } = await index({ patterns: ['needle'] });
    expect(sessions[0]).toMatchObject({
      parentSession: `codex:${parent}`,
      authors: { agent: 1, unmarked: 0 },
      matches: { records: 1 },
    });
    expect(totals.subagents).toBe(1);
  });

  it('takes a child’s folder from its own header, not from copied history', async () => {
    const child = (id: string, cwd: string | undefined) => {
      const meta = codexSessionMeta({
        id,
        sessionId: '019a0000-0000-7000-8000-000000000401',
        cwd: '/x',
        subagentHistoryStartOrdinal: 2,
      });
      writeCodexRollout(temp.home, {
        id,
        startedAtMs: Date.parse('2026-09-20T10:00:00Z'),
        records: [
          { ...meta, payload: { ...meta.payload, cwd } },
          {
            type: 'turn_context',
            ordinal: 1,
            payload: { cwd: '/work/parent' },
          },
          { type: 'turn_context', ordinal: 2, payload: { cwd: '/work/child' } },
          codexMessage('user', 'hi', 3),
        ],
      });
    };
    child('019a0000-0000-7000-8000-000000000404', '/work/app');
    child('019a0000-0000-7000-8000-000000000405', undefined);
    const cwds = async (cwd: string) =>
      (await index({ cwd: [cwd] })).sessions.map((row) => row.cwd);
    expect(await cwds('/work/app')).toEqual(['/work/app']);
    expect(await cwds('/work/child')).toEqual(['/work/child']);
    expect(await cwds('/work/parent')).toEqual([]);
  });

  it('matches a long answer in full and counts it as an answer', async () => {
    const answer = `${'x'.repeat(600)} needle`;
    claude((env) => [
      claudeToolUse(env, 'ask', 'AskUserQuestion', {
        questions: [{ question: 'Why?', header: 'Why', options: [] }],
      }),
      claudeUser(env, '', {
        message: {
          role: 'user',
          content: [
            { type: 'tool_result', tool_use_id: 'ask', content: answer },
            {
              type: 'text',
              text: 'Delegated task "notice" [completed] in child thread t. Done.',
            },
          ],
        },
        toolUseResult: { answers: { 'Why?': answer } },
      }),
    ]);
    const { sessions } = await index({ patterns: ['needle'] });
    expect(sessions[0]).toMatchObject({
      authors: { answer: 1, person: 0 },
      matches: { records: 1 },
    });
    expect((await index({ patterns: ['notice'] })).totals).toMatchObject({
      sessions: 0,
      contextOnlySessions: 1,
    });
  });

  it('counts a live and archived copy once, and says when they differ', async () => {
    const id = '019a0000-0000-7000-8000-000000000303';
    const copy = (
      archived: boolean,
      texts: string[],
      day: number,
      cwd = '/work/new',
    ) =>
      writeCodexRollout(temp.home, {
        id,
        archived,
        startedAtMs: Date.parse('2026-09-20T10:00:00Z'),
        mtimeMs: Date.parse(`2026-09-${day}T10:00:00Z`),
        records: [
          codexSessionMeta({ id, cwd }),
          ...texts.map((text, n) => codexMessage('user', text, n + 1)),
        ],
      });
    copy(false, ['needle'], 20);
    copy(true, ['needle'], 21);
    const same = await index({ patterns: ['needle'] });
    expect(same.totals).toMatchObject({
      sessions: 1,
      authors: { unmarked: 1 },
    });
    expect(same.coverage.complete).toBe(true);

    // The archived copy is newer but smaller, and only the live one is in /old.
    copy(false, ['needle', 'needle again'], 20, '/work/old');
    const differ = await index({ patterns: ['needle'] });
    expect(differ.sessions[0]).toMatchObject({
      archived: true,
      matches: { records: 1 },
    });
    expect(differ.coverage.reasons).toEqual(['conflicting-copies']);
    expect(await index({ cwd: ['/work/old'] })).toMatchObject({
      sessions: [],
      coverage: { reasons: ['conflicting-copies'] },
    });
  });

  it('marks Cursor times and folders as approximate', async () => {
    writeJsonl(
      join(
        temp.home,
        '.cursor/projects/work-app/agent-transcripts/c1/c1.jsonl',
      ),
      [{ role: 'user', message: { content: [{ type: 'text', text: 'hi' }] } }],
      Date.parse('2026-09-20T10:00:00Z'),
    );
    const { sessions } = await index({ cwd: ['/work/app'] });
    expect(sessions[0]).toMatchObject({
      session: 'cursor:c1',
      cwd: 'work-app',
      cwdBasis: 'slug',
      lastAt: '2026-09-20T10:00:00.000Z',
      timeBasis: 'file',
      authors: { unmarked: 1 },
    });
  });
});

describe('what the index could not cover', () => {
  it('reports an unknown session and a transcript without a folder', async () => {
    const known = claude((env) => [claudeUser(env, 'hi')]);
    claude((env) => [{ ...claudeUser(env, 'hi'), cwd: undefined }]);
    const { sessions, coverage } = await index({
      sessions: [`claude-code:${known.sessionId}`, 'codex:missing'],
    });
    expect(sessions).toHaveLength(1);
    expect(coverage).toMatchObject({
      complete: false,
      reasons: ['session-not-found'],
      notFound: ['codex:missing'],
    });
    expect((await index({ cwd: ['/work/app'] })).coverage).toMatchObject({
      complete: false,
      reasons: ['unresolved-cwd'],
      unresolvedCwd: 1,
    });
  });

  it('reports a malformed record but not the unfinished end of a live session', async () => {
    const { path } = claude((env) => [claudeUser(env, 'needle')]);
    appendFileSync(path, '{"type":"us');
    expect((await index({ patterns: ['needle'] })).coverage.complete).toBe(
      true,
    );
    appendFileSync(path, '\n');
    expect((await index({ patterns: ['needle'] })).coverage.reasons).toEqual([
      'malformed-record',
    ]);
  });

  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
    'reports folders and files it may not read',
    async () => {
      const { path } = claude((env) => [claudeUser(env, 'needle')]);
      chmodSync(path, 0o000);
      expect((await index({ patterns: ['needle'] })).coverage.reasons).toEqual([
        'unreadable-file',
      ]);
      chmodSync(dirname(path), 0o000);
      try {
        const { coverage } = await index({ patterns: ['needle'] });
        expect(coverage.reasons).toEqual(['source-degraded']);
      } finally {
        chmodSync(dirname(path), 0o700);
      }
      const store = join(temp.home, '.claude');
      chmodSync(store, 0o000);
      try {
        const { coverage } = await index({ patterns: ['needle'] });
        expect(coverage.reasons).toEqual(['source-degraded']);
      } finally {
        chmodSync(store, 0o700);
      }
    },
  );

  it('reports a passed deadline, not known sessions as missing', async () => {
    const sessions = Array.from({ length: 40 }, () => {
      const { sessionId } = claude((env) =>
        Array.from({ length: 200 }, () => claudeUser(env, 'needle')),
      );
      return `claude-code:${sessionId}`;
    });
    const { coverage } = await index({ sessions, deadlineMs: 1 });
    expect(coverage).toMatchObject({ complete: false, notFound: [] });
    expect(coverage.reasons).toEqual(['deadline']);
  });

  it('looks for a folder only near the start of a transcript', async () => {
    claude((env) => [
      { type: 'progress', filler: 'x'.repeat(9 * 1024 * 1024), cwd: env.cwd },
    ]);
    const { coverage } = await index({ cwd: ['/work/app'] });
    expect(coverage).toMatchObject({
      reasons: ['unresolved-cwd'],
      unresolvedCwd: 1,
    });
  });

  it('reports an older copy whose folder it cannot find', async () => {
    const id = '019a0000-0000-7000-8000-000000000304';
    const meta = codexSessionMeta({ id, cwd: '/work/new' });
    const copy = (archived: boolean, records: unknown[], day: number) =>
      writeCodexRollout(temp.home, {
        id,
        archived,
        startedAtMs: Date.parse('2026-09-20T10:00:00Z'),
        mtimeMs: Date.parse(`2026-09-${day}T10:00:00Z`),
        records,
      });
    copy(false, [meta], 21);
    copy(true, [{ ...meta, payload: { id } }], 20);
    const { sessions, coverage } = await index({ cwd: ['/work/app'] });
    expect(sessions).toEqual([]);
    expect(coverage).toMatchObject({
      reasons: ['unresolved-cwd'],
      unresolvedCwd: 1,
    });
  });
});

describe('seshtk index', () => {
  const cli = (args: string[]) => {
    const run = spawnSync(
      process.execPath,
      [
        resolve('packages/session-toolkit/dist/bin.js'),
        'index',
        ...args,
        '--json',
      ],
      { env: { ...process.env, ...searchEnv(temp) }, encoding: 'utf8' },
    );
    return { status: run.status, text: run.stdout, ...JSON.parse(run.stdout) };
  };

  it('writes a new private file, returns totals only and redacts titles', () => {
    const secret = `ghp_${'a1B2'.repeat(9)}`;
    claude((env) => [
      claudeUser(env, 'needle'),
      claudeTitle('custom-title', env.sessionId, `Rotate ${secret}`),
    ]);
    const out = join(temp.root, 'index.json');
    const result = cli(['-p', 'needle', '--out', out]);
    expect(result.data).toMatchObject({ out, totals: { sessions: 1 } });
    expect(result.text).not.toContain('Rotate');
    if (process.platform !== 'win32')
      expect(statSync(out).mode & 0o777).toBe(0o600);
    const written = readFileSync(out, 'utf8');
    expect(written).toContain('Rotate');
    expect(written).not.toContain(secret);

    expect(cli(['-p', 'other', '--out', out])).toMatchObject({
      ok: false,
      error: { code: 'E_IO' },
    });
    expect(readFileSync(out, 'utf8')).toBe(written);
  });

  it('needs a scope, and permission for a large one, before it writes', () => {
    claude((env) => [
      claudeUser(env, 'needle'),
      claudeTitle('custom-title', env.sessionId, 'Private title'),
    ]);
    expect(cli([]).error.code).toBe('E_USAGE');
    const out = join(temp.root, 'index.json');
    const args = ['-p', 'needle', '--large-scan-bytes', '1', '--out', out];
    const refused = cli(args);
    expect(refused.error).toMatchObject({
      code: 'E_SCAN_CONFIRMATION',
      details: { estimate: { fileCount: 1 } },
    });
    expect(refused.text).not.toContain('Private title');
    expect(existsSync(out)).toBe(false);
    expect(cli([...args, '--allow-large-scan']).ok).toBe(true);
  });
});
