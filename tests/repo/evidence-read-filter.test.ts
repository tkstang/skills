import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { parseTranscript } from '../../packages/session-toolkit/src/index.js';
import {
  claudeToolResult,
  claudeToolUse,
  claudeUser,
  makeTempHome,
  writeClaudeSession,
  writeCursorTranscript,
  cursorAssistant,
  cursorTurnEnded,
  cursorUser,
  type TempHome,
} from '../helpers/session-toolkit-search.js';

const filter = fileURLToPath(
  new URL(
    '../../src/skills/session-evidence-search/assets/read.jq',
    import.meta.url,
  ),
);
const jq = spawnSync('jq', ['--version']).status === 0;

// Readers see session text only through this filter, so a fault either shows a
// model messages the user put out of bounds or makes a citation point nowhere.
describe.skipIf(!jq)('evidence-search reading filter', () => {
  let temp: TempHome;
  beforeEach(() => {
    temp = makeTempHome('evidence-filter-');
  });
  afterEach(() => temp.cleanup());

  const read = async (
    runtime: 'claude-code' | 'cursor',
    path: string,
    since = '',
    until = '',
    words = '',
  ) =>
    JSON.parse(
      execFileSync(
        'jq',
        [
          '--arg',
          'since',
          since,
          '--arg',
          'until',
          until,
          ...(words ? ['--arg', 'words', words] : []),
          '-f',
          filter,
        ],
        {
          encoding: 'utf8',
          stdio: ['pipe', 'pipe', 'pipe'],
          input: JSON.stringify({
            ok: true,
            data: await parseTranscript({
              runtime,
              path,
              includeToolCalls: true,
              includeToolResults: true,
            }),
          }),
        },
      ),
    );

  it('withholds messages outside the agreed dates and keeps problems visible', async () => {
    const { path } = writeClaudeSession(temp.home, {
      cwd: '/work/app',
      records: (env) => [
        claudeUser({ ...env, timestamp: '2026-10-01T10:00:00Z' }, 'october'),
        '{not json}',
        claudeUser({ ...env, timestamp: '2026-12-01T00:00:00Z' }, 'december'),
        claudeUser({ ...env, timestamp: '2026-12-26T00:00:00Z' }, 'too late'),
      ],
    });
    const page = await read('claude-code', path, '2026-12-01', '2026-12-26');
    expect(JSON.stringify(page)).not.toMatch(/october|too late/u);
    expect(page).toMatchObject({
      outsideDates: 2,
      problems: [{ kind: 'malformed', sourceOrdinal: 1 }],
      messages: [{ text: 'december', author: 'person', sourceOrdinal: 2 }],
    });
  });

  it('applies exact bounds, whatever precision they are written in', async () => {
    const { path } = writeClaudeSession(temp.home, {
      cwd: '/work/app',
      records: (env) =>
        ['11:59:59.999', '12:00:00.000', '12:00:00.700'].map((time) =>
          claudeUser({ ...env, timestamp: `2026-12-26T${time}Z` }, time),
        ),
    });
    const texts = async (since: string, until: string) =>
      (await read('claude-code', path, since, until)).messages.map(
        ({ text }: { text: string }) => text,
      );
    for (const noon of [
      '2026-12-26T12:00Z',
      '2026-12-26T12:00:00Z',
      '2026-12-26T12:00:00.000Z',
    ]) {
      expect(await texts('', noon)).toEqual(['11:59:59.999']);
      expect(await texts(noon, '')).toEqual(['12:00:00.000', '12:00:00.700']);
    }
    await expect(read('claude-code', path, 'last week')).rejects.toThrow();
  });

  it('marks a shortened message as cut', async () => {
    const { path } = writeClaudeSession(temp.home, {
      cwd: '/work/app',
      records: (env) => [
        claudeUser(env, 'a'.repeat(2000)),
        claudeUser(env, `${'a'.repeat(2000)}b`),
      ],
    });
    const { messages } = await read('claude-code', path);
    expect(messages[0]).toMatchObject({ text: 'a'.repeat(2000) });
    expect(messages[0].cut).toBeUndefined();
    expect(messages[1]).toMatchObject({ text: 'a'.repeat(2000), cut: true });
  });

  it('cites where a Cursor message was written and marks it untimed', async () => {
    const { path } = writeCursorTranscript(temp.home, {
      cwd: '/work/app',
      records: [cursorUser('ask'), cursorAssistant('reply'), cursorTurnEnded()],
    });
    const { messages } = await read('cursor', path, '2026-12-01');
    expect(messages).toMatchObject([
      {
        role: 'user',
        sourceOrdinal: 0,
        untimed: true,
        text: expect.stringContaining('ask'),
      },
      { role: 'assistant', sourceOrdinal: 1, untimed: true, text: 'reply' },
    ]);
  });

  it('hides only tool calls that cannot match the agreed words', async () => {
    const { path } = writeClaudeSession(temp.home, {
      cwd: '/work/app',
      records: (env) => [
        claudeUser(env, 'please publish'),
        claudeToolUse(env, 't1', 'Bash', { command: 'relctl publish' }),
        claudeToolUse(env, 't2', 'Bash', { command: 'git status' }),
        claudeToolResult(env, 't2', 'clean'),
        // The match lies in the part the preview cuts off.
        claudeToolUse(env, 't3', 'Bash', {
          command: `${'x'.repeat(400)} relctl status`,
        }),
        claudeToolUse(env, 't4', 'AskUserQuestion', {
          questions: [{ question: 'Which color?', header: 'Color' }],
        }),
        claudeToolResult(env, 't4', 'Which color? Blue'),
      ],
    });
    const page = await read('claude-code', path, '', '', 'relctl');
    expect(page.hiddenTools).toBe(2);
    expect(
      page.messages.map((m: { sourceOrdinal: number }) => m.sourceOrdinal),
    ).toEqual([0, 1, 4, 5, 6]);
  });
});
