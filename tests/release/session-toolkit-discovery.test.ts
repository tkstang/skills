import {
  mkdtemp,
  mkdir,
  writeFile,
  rm,
  realpath,
  stat,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { describe, it, expect, vi } from 'vitest';

import {
  exportMarkdown,
  identifyCurrentTranscript,
  listSessions,
  readTranscript,
} from '../../packages/session-toolkit/src/index.js';

vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>();
  return { ...fs, stat: vi.fn(fs.stat) };
});

const ID = '11111111-1111-4111-8111-111111111111';
const PARENT = '22222222-2222-4222-8222-222222222222';
async function fixture(run: (home: string, cwd: string) => Promise<void>) {
  const home = await realpath(
    await mkdtemp(join(tmpdir(), 'seshtk-discover-')),
  );
  const cwd = join(home, 'repo');
  await mkdir(cwd);
  try {
    await run(home, cwd);
  } finally {
    await rm(home, { recursive: true, force: true });
  }
}
async function put(path: string, records: unknown[]) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(
    path,
    records.map((r) => JSON.stringify(r)).join('\n') + '\n',
  );
}
describe('historical listing and exact identity remain separate', () => {
  it('lists all providers with cwd provenance while refusing cwd-only current identity', async () =>
    fixture(async (home, cwd) => {
      await put(
        join(
          home,
          '.claude/projects',
          cwd.replace(/[/.]/gu, '-'),
          `${ID}.jsonl`,
        ),
        [{ sessionId: ID, cwd, type: 'user', message: { content: 'hello' } }],
      );
      await put(
        join(
          home,
          '.codex/sessions/2026/10/29',
          `rollout-2026-10-29T10-00-00-${ID}.jsonl`,
        ),
        [{ type: 'session_meta', payload: { id: ID, cwd } }],
      );
      await put(
        join(
          home,
          '.cursor/projects',
          cwd.split(/[/.]/u).filter(Boolean).join('-'),
          'agent-transcripts',
          ID,
          `${ID}.jsonl`,
        ),
        [
          {
            role: 'user',
            message: { content: [{ type: 'text', text: 'hello' }] },
          },
        ],
      );
      const listed = await listSessions({ homeDir: home, cwd });
      expect(listed.kind).toBe('historical');
      expect(listed.candidates.map((c) => c.runtime).toSorted()).toEqual([
        'claude-code',
        'codex',
        'cursor',
      ]);
      expect(
        listed.candidates.find((c) => c.runtime === 'cursor')?.cwdEvidence,
      ).toBe('project-layout');
      expect(
        await identifyCurrentTranscript({ homeDir: home, cwd, env: {} }),
      ).toMatchObject({ status: 'unavailable', runtimeId: null, path: null });
      const read = await readTranscript({
        homeDir: home,
        session: `claude-code:${ID}`,
      });
      expect(read.messages[0].text).toBe('hello');
      for (const [name, runtime] of [
        ['CLAUDE_SESSION_ID', 'claude-code'],
        ['CODEX_THREAD_ID', 'codex'],
        ['CURSOR_CONVERSATION_ID', 'cursor'],
      ] as const)
        expect(
          await identifyCurrentTranscript({
            homeDir: home,
            cwd,
            env: { [name]: ID },
          }),
        ).toMatchObject({ runtime, status: 'authoritative', runtimeId: ID });
    }));
  it('preserves native/root/parent/fork identity without treating grouping env as the native thread', async () =>
    fixture(async (home, cwd) => {
      await put(
        join(
          home,
          '.codex/sessions/2026/10/29',
          `rollout-2026-10-29T10-00-00-${ID}.jsonl`,
        ),
        [
          {
            type: 'session_meta',
            payload: {
              id: ID,
              cwd,
              session_id: PARENT,
              parent_thread_id: PARENT,
              forked_from_id: PARENT,
              subagent_history_start_ordinal: 7,
            },
          },
        ],
      );
      const exact = await identifyCurrentTranscript({
        homeDir: home,
        cwd,
        env: { CODEX_THREAD_ID: ID, CODEX_SESSION_ID: PARENT },
      });
      expect(exact).toMatchObject({
        status: 'authoritative',
        runtimeId: ID,
        parentSessionId: PARENT,
        lineage: {
          nativeSessionId: ID,
          rootSessionId: PARENT,
          parentSessionId: PARENT,
          forkedFromSessionId: PARENT,
          subagentHistoryStartOrdinal: 7,
        },
      });
      expect(
        await identifyCurrentTranscript({
          homeDir: home,
          cwd,
          env: { CODEX_SESSION_ID: PARENT },
        }),
      ).toMatchObject({ status: 'unavailable', runtimeId: null });
    }));
  it('merges explicit-self and harness variables fail-closed', async () =>
    fixture(async (home, cwd) => {
      expect(
        await identifyCurrentTranscript({
          homeDir: home,
          cwd,
          env: {
            SESSION_OBSERVER_SELF: `codex:${ID}`,
            CODEX_THREAD_ID: PARENT,
          },
        }),
      ).toMatchObject({ status: 'ambiguous', path: null });
      expect(
        await identifyCurrentTranscript({
          homeDir: home,
          cwd,
          env: {
            SESSION_OBSERVER_SELF: 'codex',
            SESSION_OBSERVER_SESSION_ID: ID,
          },
        }),
      ).toMatchObject({
        runtime: 'codex',
        runtimeId: ID,
        status: 'unavailable',
      });
      expect(
        await identifyCurrentTranscript({
          homeDir: home,
          cwd,
          env: { SESSION_OBSERVER_SELF: 'wrong' },
        }),
      ).toMatchObject({ status: 'invalid', path: null });
    }));
  it('finds native Codex IDs under nonstandard or case-varied filenames and refuses duplicate carriers', async () =>
    fixture(async (home, cwd) => {
      const dir = join(home, '.codex/sessions/2026/10/29');
      await put(join(dir, 'native-carrier.jsonl'), [
        { type: 'session_meta', payload: { id: ID, cwd } },
      ]);
      expect(
        (await readTranscript({ homeDir: home, session: `codex:${ID}` }))
          .metadata?.nativeSessionId,
      ).toBe(ID);
      await put(
        join(dir, `rollout-2026-10-29T10-00-00-${ID.toUpperCase()}.jsonl`),
        [{ type: 'session_meta', payload: { id: ID, cwd } }],
      );
      await expect(
        readTranscript({ homeDir: home, session: `codex:${ID}` }),
      ).rejects.toMatchObject({ code: 'E_AMBIGUOUS' });
    }));
  it('filters unrelated valid Codex sessions but refuses a carrier claiming the selected ID', async () =>
    fixture(async (home, cwd) => {
      const dir = join(home, '.codex/sessions');
      await put(join(dir, 'native-carrier.jsonl'), [
        { type: 'session_meta', payload: { id: ID, cwd } },
        {
          type: 'response_item',
          payload: {
            type: 'message',
            role: 'user',
            content: 'selected conversation',
          },
        },
      ]);
      await put(join(dir, `rollout-${PARENT}.jsonl`), [
        { type: 'session_meta', payload: { id: PARENT, cwd } },
      ]);
      const options = { homeDir: home, session: `codex:${ID}` };
      const listed = await listSessions(options);
      expect(listed.coverage.complete).toBe(true);
      expect(listed.candidates.map((candidate) => candidate.sessionId)).toEqual(
        [ID],
      );
      expect(
        (await readTranscript(options)).messages.map((message) => message.text),
      ).toEqual(['selected conversation']);
      await put(join(dir, `rollout-${ID}.jsonl`), [
        { type: 'session_meta', payload: { id: PARENT, cwd } },
      ]);
      await expect(readTranscript(options)).rejects.toMatchObject({
        code: 'E_UNAVAILABLE',
      });
    }));
  it('reads listed generic Cursor carriers and refuses duplicates', async () =>
    fixture(async (home, cwd) => {
      const dir = join(
        home,
        '.cursor/projects',
        cwd.split(/[/.]/u).filter(Boolean).join('-'),
        'agent-transcripts',
        ID,
      );
      await put(join(dir, 'transcript.jsonl'), [
        {
          role: 'user',
          message: { content: [{ type: 'text', text: 'generic carrier' }] },
        },
      ]);
      const listed = await listSessions({
        homeDir: home,
        cwd,
        runtime: 'cursor',
      });
      expect(listed.candidates.map((candidate) => candidate.sessionId)).toEqual(
        [ID],
      );
      const options = { homeDir: home, session: `cursor:${ID}` };
      expect((await readTranscript(options)).records[0].record).toEqual({
        role: 'user',
        message: { content: [{ type: 'text', text: 'generic carrier' }] },
      });
      await put(join(dir, 'conversation.jsonl'), [
        {
          role: 'user',
          message: { content: [{ type: 'text', text: 'duplicate carrier' }] },
        },
      ]);
      await expect(readTranscript(options)).rejects.toMatchObject({
        code: 'E_AMBIGUOUS',
      });
    }));
  it('reports budgets, result omissions, time filters and exact duplicate refusal', async () =>
    fixture(async (home, cwd) => {
      for (const n of ['one', 'two'])
        await put(
          join(
            home,
            '.codex/sessions/2026/10',
            n,
            `rollout-2026-10-29T10-00-00-${ID}.jsonl`,
          ),
          [{ type: 'session_meta', payload: { id: ID, cwd } }],
        );
      const limited = await listSessions({
        homeDir: home,
        runtime: 'codex',
        limit: 1,
      });
      expect(limited.coverage).toMatchObject({
        complete: false,
        omittedCandidates: 1,
      });
      const budget = await listSessions({
        homeDir: home,
        runtime: 'codex',
        budget: { maxEntries: 1 },
      });
      expect(budget.coverage.reasons).toContain('codex:entry-budget');
      await expect(
        readTranscript({ homeDir: home, session: `codex:${ID}` }),
      ).rejects.toMatchObject({ code: 'E_AMBIGUOUS' });
      expect(
        (await listSessions({ homeDir: home, until: '2001-01-01' })).candidates,
      ).toEqual([]);
      await expect(
        listSessions({
          homeDir: home,
          since: '2026-10-29',
          until: '2020-01-01',
        }),
      ).rejects.toMatchObject({ code: 'E_USAGE' });
    }));
  it('spends its byte budget on what it reads, not on file sizes', async () =>
    fixture(async (home, cwd) => {
      const ids = ['a', 'b', 'c'].map((n) => n.repeat(8) + ID.slice(8));
      for (const id of ids)
        await put(join(home, `.codex/sessions/rollout-${id}.jsonl`), [
          { type: 'session_meta', payload: { id, cwd } },
          { type: 'filler', text: 'x'.repeat(200_000) },
        ]);
      const listed = await listSessions({
        homeDir: home,
        runtime: 'codex',
        budget: { maxAggregateBytes: 100_000, maxMetadataBytesPerEntry: 4096 },
      });
      expect(listed.candidates).toHaveLength(3);
      expect(listed.coverage.reasons).not.toContain('codex:source-byte-budget');
    }));
  it('finds archived Codex sessions and sessions whose folder is gone', async () =>
    fixture(async (home) => {
      const file = `rollout-2026-10-29T10-00-00-${ID}.jsonl`;
      const records = [
        {
          type: 'session_meta',
          payload: { id: ID, cwd: join(home, 'deleted-worktree') },
        },
        {
          type: 'response_item',
          payload: { type: 'message', role: 'user', content: 'still here' },
        },
      ];
      await put(join(home, '.codex/archived_sessions', file), records);
      const options = { homeDir: home, session: `codex:${ID}` };
      expect((await readTranscript(options)).messages[0].text).toBe(
        'still here',
      );
      const { candidates, coverage } = await listSessions(options);
      expect(candidates[0]).toMatchObject({ archived: true });
      expect(coverage).toMatchObject({ complete: true, reasons: [] });
      // The same session in both places is ambiguous, not a silent choice.
      await put(join(home, '.codex/sessions/2026/10/29', file), records);
      await expect(readTranscript(options)).rejects.toMatchObject({
        code: 'E_AMBIGUOUS',
      });
    }));
  it('refuses a Codex file whose own ID it could not read', async () =>
    fixture(async (home, cwd) => {
      await put(join(home, `.codex/archived_sessions/${ID}.jsonl`), [
        {
          type: 'session_meta',
          payload: { id: PARENT, cwd, filler: 'x'.repeat(270_000) },
        },
      ]);
      const options = { homeDir: home, session: `codex:${ID}` };
      await expect(readTranscript(options)).rejects.toMatchObject({
        code: 'E_UNAVAILABLE',
      });
      expect(
        (await listSessions({ homeDir: home })).coverage.reasons,
      ).toContain('codex:identity-unresolved');
    }));
  it('keeps listing sessions when a file disappears before stat', async () =>
    fixture(async (home, cwd) => {
      // Either file can come first in directory order.
      for (const name of ['one', 'two'])
        await put(join(home, `.codex/sessions/${name}.jsonl`), [
          { type: 'session_meta', payload: { id: ID, cwd } },
        ]);
      vi.mocked(stat).mockRejectedValueOnce(
        Object.assign(new Error('File disappeared'), { code: 'ENOENT' }),
      );
      const listed = await listSessions({ homeDir: home, runtime: 'codex' });
      expect(listed.candidates.map(({ sessionId }) => sessionId)).toEqual([ID]);
      expect(listed.coverage).toMatchObject({ complete: true, reasons: [] });
    }));
  it('ignores an empty Codex file instead of listing it by name', async () =>
    fixture(async (home, cwd) => {
      const dir = join(home, '.codex/sessions');
      await put(join(dir, `rollout-${ID}.jsonl`), [
        { type: 'session_meta', payload: { id: ID, cwd } },
      ]);
      await writeFile(join(dir, `rollout-${PARENT}.jsonl`), '');
      const listed = await listSessions({ homeDir: home, runtime: 'codex' });
      expect(listed.candidates.map(({ sessionId }) => sessionId)).toEqual([ID]);
      expect(listed.coverage.complete).toBe(true);
    }));
  it('never exports one of two sessions sharing an ID because of a filter', async () =>
    fixture(async (home, cwd) => {
      const gone = join(home, 'deleted-worktree');
      const carrier = (n: string, folder: string) =>
        put(join(home, `.codex/sessions/${n}/rollout-${ID}.jsonl`), [
          { type: 'session_meta', payload: { id: ID, cwd: folder } },
          {
            type: 'response_item',
            payload: { type: 'message', role: 'user', content: n },
          },
        ]);
      await carrier('one', cwd);
      const session = `codex:${ID}`;
      const save = (name: string, filter: object) =>
        exportMarkdown({
          homeDir: home,
          session,
          out: join(home, name),
          ...filter,
        });
      expect((await save('ok.md', { cwd })).written).toHaveLength(1);
      await expect(
        save('late.md', { until: '2001-01-01' }),
      ).rejects.toMatchObject({ code: 'E_UNAVAILABLE' });
      for (const [filter, code] of [
        [{ until: '' }, 'E_USAGE'],
        [{ session: 'codex:missing', until: '' }, 'E_USAGE'],
        [{ session: 'codex:missing', runtime: 'cursor' }, 'E_USAGE'],
        [{ budget: { maxEntries: 1 } }, 'E_UNAVAILABLE'],
      ] as const)
        await expect(save('bad.md', filter)).rejects.toMatchObject({ code });
      await carrier('two', gone);
      await expect(save('no.md', { cwd })).rejects.toMatchObject({
        code: 'E_AMBIGUOUS',
      });
    }));
  it('stays within its byte budget and an explicit store', async () =>
    fixture(async (home, cwd) => {
      await put(join(home, `.codex/sessions/rollout-${ID}.jsonl`), [
        { type: 'session_meta', payload: { id: ID, cwd } },
      ]);
      const tiny = await listSessions({
        homeDir: home,
        runtime: 'codex',
        budget: { maxAggregateBytes: 1 },
      });
      expect(tiny).toMatchObject({
        candidates: [],
        coverage: {
          metadataBytesRead: 0,
          reasons: ['codex:source-byte-budget'],
        },
      });
      const empty = join(home, 'other-store');
      await mkdir(empty);
      const previous = process.cwd();
      process.chdir(empty);
      try {
        const listed = await listSessions({
          homeDir: home,
          runtime: 'codex',
          storeRoots: { codex: '' },
        });
        expect(listed.candidates).toEqual([]);
      } finally {
        process.chdir(previous);
      }
    }));
});
