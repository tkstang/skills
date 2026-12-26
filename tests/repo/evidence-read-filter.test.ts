import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { parseTranscript } from '../../packages/session-toolkit/src/index.js';
import {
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
  ) =>
    JSON.parse(
      execFileSync(
        'jq',
        ['--arg', 'since', since, '--arg', 'until', until, '-f', filter],
        {
          encoding: 'utf8',
          input: JSON.stringify({
            ok: true,
            data: await parseTranscript({ runtime, path }),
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

  it('cites where a Cursor message was written and marks it untimed', async () => {
    const { path } = writeCursorTranscript(temp.home, {
      cwd: '/work/app',
      records: [cursorUser('ask'), cursorAssistant('reply'), cursorTurnEnded()],
    });
    const { messages } = await read('cursor', path, '2026-12-01');
    expect(messages).toMatchObject([
      { role: 'user', sourceOrdinal: 0, untimed: true },
      { role: 'assistant', sourceOrdinal: 1, untimed: true },
    ]);
  });
});
