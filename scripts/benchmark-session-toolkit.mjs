// Offline developer benchmark. See the usage note in scripts/AGENTS.md.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  closeSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  realpathSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { loadavg, tmpdir, userInfo } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const MiB = 2 ** 20;
const headBytes = MiB / 4;
const presets = { tiny: [24, 8], many: [5000, 1600], bytes: [400, 1536] };
const {
  values: flags,
  positionals: [preset, ...bins],
} = parseArgs({
  allowPositionals: true,
  options: {
    files: { type: 'string' },
    mib: { type: 'string' },
    samples: { type: 'string' },
    check: { type: 'boolean' },
    keep: { type: 'boolean' },
  },
});
assert(
  Object.hasOwn(presets, preset) && bins.length <= 2,
  'Expected tiny|many|bytes [bin.js [other/bin.js]]',
);
const count = Number(flags.files ?? presets[preset][0]);
const bytes = Number(flags.mib ?? presets[preset][1]) * MiB;
const samples = Number(flags.samples ?? 6);
assert(
  Number.isSafeInteger(count) && count >= 6 && count <= 5000,
  'Use 6 to 5000 files',
);
assert(
  Number.isSafeInteger(samples) && samples > 0 && samples % 2 === 0,
  'Use an even number of samples',
);
if (existsSync(join(userInfo().homedir, '.sqliterc')))
  throw new Error(
    'Refusing to run: sqlite3 can read the account .sqliterc despite HOME isolation.',
  );

let interrupted;
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => {
    interrupted = signal;
  });
async function checkpoint() {
  await setImmediate();
  if (interrupted) throw new Error('Stopped by ' + interrupted);
}

if (!bins.length) bins.push('packages/session-toolkit/dist/bin.js');
const builds = bins.map((bin, i) => ({
  name: i ? 'B' : 'A',
  bin: resolve(bin),
  sha256: createHash('sha256').update(readFileSync(bin)).digest('hex'),
}));

const rare = 'scarlet-quartz-913',
  broad = 'compile',
  tool = 'indigo-pebble-582';
const uuid = (i) => '019a0000-0000-7000-8000-' + String(i).padStart(12, '0');
function inventory(home) {
  // Workload assumptions. A third of Claude files are short, including
  // both main and sidechain sessions. Divide surplus bytes among long files.
  const short = (i) => [5, 11, 15].includes(i % 18);
  const weights = Array.from({ length: count }, (_, i) =>
    short(i)
      ? 0
      : preset !== 'bytes'
        ? 1
        : i < 2
          ? 140
          : i < count / 10
            ? 8
            : 1,
  );
  const base = weights.map((w) => (w ? headBytes : 64 * 1024));
  const sum = (values) => values.reduce((a, b) => a + b);
  const extra = bytes - sum(base);
  assert(
    Number.isSafeInteger(bytes) && extra >= 0,
    `Need at least ${sum(base) / MiB} MiB for this file mix`,
  );
  const total = sum(weights);
  let weight = 0,
    allocated = 0;
  return weights.map((w, i) => {
    weight += w;
    const next = Math.floor(extra * (weight / total));
    const size = base[i] + next - allocated;
    allocated = next;
    // Cursor's discovery allowance is 64 MiB of heads. Keep at most 250.
    // Assume one Claude sidechain per two main sessions, and one titled main.
    const child = i % 6 === 5;
    const runtime = i % 20 === 2 ? 'cursor' : i % 2 ? 'claude-code' : 'codex';
    const parent = child ? uuid(i - 2) : null;
    const id = child ? 'agent-' + i : uuid(i);
    // A tenth of Claude parents share a few projects. Others have their own.
    const main = child ? i - 2 : i;
    const projectId =
      runtime !== 'claude-code'
        ? i % 7
        : main % 60 < 6
          ? Math.floor(main / 60) % 3
          : main;
    const cwd = join(home, 'work', 'project' + projectId);
    const time = new Date(Date.UTC(2024, 0, 1) + i * 3600000);
    const stamp = time.toISOString().slice(0, 19).replaceAll(':', '-');
    const project = cwd.replace(/[/.]/gu, '-');
    const archived = runtime === 'codex' && i % 10 === 4;
    let path;
    if (runtime === 'codex') {
      const date = stamp.slice(0, 10).replaceAll('-', '/');
      const dir = archived ? 'archived_sessions' : `sessions/${date}`;
      path = join(home, '.codex', dir, `rollout-${stamp}-${id}.jsonl`);
    } else if (runtime === 'cursor') {
      const slug = cwd.split(/[/.]/u).filter(Boolean).join('-');
      path = join(
        home,
        '.cursor/projects',
        slug,
        'agent-transcripts',
        id,
        `${id}.jsonl`,
      );
    } else {
      const dir = parent ? `${parent}/subagents` : '';
      path = join(home, '.claude/projects', project, dir, `${id}.jsonl`);
    }
    return {
      i,
      id,
      runtime,
      parent,
      path,
      cwd,
      time,
      size,
      archived,
      session: runtime + ':' + id,
    };
  });
}

// Vary call IDs and record times. Fill the last tool result to hit the exact budget.
function generate(row) {
  const { i, id, runtime, parent, path, cwd, time, size } = row;
  let turns = 0;
  mkdirSync(dirname(path), { recursive: true });
  mkdirSync(cwd, { recursive: true });
  const fd = openSync(path, 'wx');
  let chunk = '',
    left = size,
    ordinal = 0;
  const append = (text) => {
    left -= Buffer.byteLength(text);
    chunk += text;
    if (chunk.length >= headBytes) {
      writeFileSync(fd, chunk);
      chunk = '';
    }
  };
  const jsonl = (record) => JSON.stringify(record) + '\n';
  const timestamp = time.toISOString();
  if (runtime === 'codex')
    append(
      jsonl({
        timestamp,
        ordinal: ordinal++,
        type: 'session_meta',
        payload: {
          id,
          cwd,
          timestamp,
          source: 'cli',
          originator: 'codex_cli_rs',
          // Assume roughly 19 KiB headers, with one in ten near 28 KiB.
          base_instructions: {
            text: 'Check the example project and explain each change. '.repeat(
              i % 20 === 6 ? 560 : 380,
            ),
          },
        },
      }),
    );
  for (;;) {
    turns++;
    const last = left < 24000;
    const call = 'call_' + ordinal;
    const question =
      'Please compile the example and check the report for step ' +
      ordinal +
      '.';
    const answer =
      'The generated report is ready. ' +
      (last
        ? 'end-' + id + (i === 0 ? ' ' + rare : '')
        : 'All entries passed. '.repeat(16));
    const input = { command: `cat build/report-${ordinal}.txt` };
    if (last && i === 2) input.command += ' ' + tool;
    const output =
      `Step ${ordinal}: ` +
      (last
        ? '@PAD@' + (i < 2 ? ' ' + tool : '')
        : 'example.ts  compiled successfully  tests passed\n'.repeat(84));
    const record = (role, block, payload) => {
      const n = ordinal++;
      const at = new Date(time.getTime() + n).toISOString();
      if (runtime === 'codex')
        return jsonl({
          timestamp: at,
          ordinal: n,
          type: 'response_item',
          payload,
        });
      if (runtime === 'cursor')
        return jsonl({ role, message: { content: [block] } });
      return jsonl({
        timestamp: at,
        sessionId: parent ?? id,
        cwd,
        type: role,
        isSidechain: !!parent,
        message: { role, content: [block] },
      });
    };
    const message = (role, text) =>
      record(
        role,
        { type: 'text', text },
        {
          type: 'message',
          role,
          content: [
            { type: role === 'user' ? 'input_text' : 'output_text', text },
          ],
        },
      );
    let turn =
      message(
        'user',
        runtime === 'cursor'
          ? `<user_query>\n${question}\n</user_query>`
          : question,
      ) +
      record(
        'assistant',
        {
          type: 'tool_use',
          name: 'Shell',
          id: runtime === 'cursor' ? undefined : call,
          input,
        },
        {
          type: 'function_call',
          name: 'exec_command',
          call_id: call,
          arguments: JSON.stringify(input),
        },
      ) +
      (runtime === 'cursor'
        ? message('assistant', answer + (last ? ' @PAD@' : '')) +
          jsonl({ type: 'turn_ended', status: 'success' })
        : record(
            'user',
            { type: 'tool_result', tool_use_id: call, content: output },
            { type: 'function_call_output', call_id: call, output },
          ) + message('assistant', answer));
    if (last && runtime === 'claude-code' && i % 6 === 1)
      turn += jsonl({
        type: 'ai-title',
        aiTitle: 'Example report ' + i + (i === 1 ? ' ' + rare : ''),
        sessionId: id,
      });
    if (last)
      turn = turn.replace(
        '@PAD@',
        'report line '
          .repeat(2000)
          .slice(0, left - Buffer.byteLength(turn) + 5),
      );
    append(turn);
    assert(left >= 0 && (!last || left === 0));
    if (last) break;
  }
  writeFileSync(fd, chunk);
  closeSync(fd);
  utimesSync(path, time, time);
  row.turns = turns;
}

async function fixture(home, env) {
  const rows = inventory(home);
  for (const row of rows) {
    generate(row);
    await checkpoint();
  }
  for (const runtime of ['codex', 'claude-code']) {
    const codex = runtime === 'codex';
    const history = rows
      .filter((r) => r.runtime === runtime && !r.parent && !r.archived)
      .map(({ i, id, cwd, time }) =>
        JSON.stringify(
          codex
            ? {
                session_id: id,
                ts: time.getTime() / 1000,
                text: 'Please compile the example.',
              }
            : {
                sessionId: id,
                project: cwd,
                timestamp: time.getTime(),
                display:
                  'Please compile the example.' + (i === 3 ? ' ' + rare : ''),
              },
        ),
      );
    writeFileSync(
      join(codex ? env.CODEX_HOME : env.CLAUDE_CONFIG_DIR, 'history.jsonl'),
      history.join('\n') + '\n',
    );
  }
  // Include ordinary live thread rows. Archives still need a header read.
  const quote = (value) => "'" + value.replaceAll("'", "''") + "'";
  const sql = rows
    .filter((r) => r.runtime === 'codex' && !r.archived)
    .map(({ id, path, cwd, time, i }, n) => {
      // Assume nine in ten live threads already have the first prompt.
      const prompt =
        n % 10 === 3
          ? 'NULL'
          : quote(
              'Please compile the example and check the report for step 1.',
            );
      const ts = time.getTime() / 1000;
      return `INSERT INTO threads VALUES (${quote(id)},${quote(path)},'Example ${i}',${prompt},${quote(cwd)},${ts},${ts},0,NULL,'cli');`;
    });
  const db = spawnSync(
    'sqlite3',
    ['-init', '/dev/null', join(env.CODEX_HOME, 'state_5.sqlite')],
    {
      cwd: home,
      env,
      input:
        'CREATE TABLE threads(id,rollout_path,title,first_user_message,cwd,created_at,updated_at,archived,git_origin_url,source); BEGIN;\n' +
        sql.join('\n') +
        '\nCOMMIT;',
    },
  );
  if (db.error?.code !== 'ENOENT')
    assert.equal(db.status, 0, 'Could not create synthetic sqlite database');
  return rows;
}

function operations(rows) {
  const jobs = [];
  function add(name, args, check) {
    jobs.push({ name, args: [...args, '--json'], check });
  }
  add('version', ['--version'], (d) =>
    assert.match(d.version, /^\d+\.\d+\.\d+/u),
  );
  // list defaults to the child process cwd.
  const selected = rows
    .filter((r) => r.cwd === rows[0].cwd)
    .toSorted(
      (a, b) =>
        Number(a.runtime === 'cursor') - Number(b.runtime === 'cursor') ||
        b.i - a.i,
    );
  add('list', ['list'], (d) => {
    const c = d.coverage;
    assert.equal(c.complete, false);
    const reasons = [
      ...new Set(
        selected
          .filter((r) => r.size > headBytes || r.turns * 4 > 128)
          .map((r) => r.runtime + ':metadata-prefix-incomplete'),
      ),
    ];
    if (selected.length > 100) reasons.push('result-limit');
    assert.deepEqual(c.reasons.toSorted(), reasons.toSorted());
    assert.equal(c.sourceBytes, bytes);
    assert.equal(
      c.metadataBytesRead,
      rows.reduce((sum, r) => sum + Math.min(headBytes, r.size), 0),
    );
    assert.equal(c.omittedCandidates, Math.max(0, selected.length - 100));
    assert.deepEqual(
      d.candidates.map((r) => [r.session, r.archived]),
      selected
        .slice(0, 100)
        .map((r) => [r.runtime + ':' + (r.parent ?? r.id), r.archived]),
    );
  });
  for (const r of rows.slice(0, 2)) {
    add(
      'read-' + r.runtime,
      ['read', '--session', r.session, '--from-end', '--max-records', '50'],
      (d) => {
        assert.equal(d.path, r.path);
        assert.equal(d.runtime, r.runtime);
        assert.equal(d.records.length, 50);
        assert(d.messages.at(-1).text.includes('end-' + r.id));
        assert.deepEqual(d.diagnostics, []);
        assert.equal(d.coverage.complete, false);
        assert.deepEqual(d.coverage.reasons, ['record-limit']);
        assert.equal(d.coverage.omittedStart, true);
        assert.equal(d.coverage.omittedEnd, false);
        assert.equal(d.coverage.throughByte, r.size);
      },
    );
  }
  function sources(actual, files, key) {
    assert.equal(actual.length, 3);
    for (const runtime of ['codex', 'claude-code', 'cursor']) {
      const source = actual.find((s) => s.runtime === runtime);
      assert.equal(source.status, 'ok');
      assert.equal(
        source[key],
        files.filter((r) => r.runtime === runtime).length,
      );
    }
  }
  for (const [name, pattern] of [
    ['rare', rare],
    ['miss', 'absent-fossil-732'],
    ['broad', broad],
    ['recent', broad],
    ['tools', tool],
  ]) {
    // Keep parents and their sidechains together at the time boundary.
    const cutoff = Math.floor(count * 0.8);
    const recent = cutoff % 6 === 4 || cutoff % 6 === 5 ? cutoff - 2 : cutoff;
    const scope = name === 'recent' ? rows.slice(recent) : rows;
    const parents = scope.filter((r) => !r.parent);
    const hits =
      pattern === rare
        ? [rows[3], rows[1], rows[0]]
        : pattern === tool
          ? [rows[2], rows[1], rows[0]]
          : pattern === broad
            ? parents.toReversed().slice(0, 15)
            : [];
    const args = ['search', '--literal', '-p', pattern, '--allow-large-scan'];
    if (name !== 'rare') args.push('--tiers', 'content', '--no-deep');
    if (name === 'recent') args.push('--since', scope[0].time.toISOString());
    if (name === 'tools') args.push('--include-tools');
    add('search-' + name + (pattern === broad ? '-capped' : ''), args, (d) => {
      assert.equal(d.incomplete, false);
      assert.equal(d.widened, false);
      assert.equal(d.needsConfirmation, null);
      assert.deepEqual(
        d.tiersRun,
        pattern === rare
          ? ['history', 'meta', 'content']
          : [pattern === tool ? 'deep' : 'content'],
      );
      sources(d.sources, parents, 'sessions');
      assert.deepEqual(
        d.results.map((r) => r.runtime + ':' + r.sessionId),
        hits.map((r) => r.session),
      );
      if (pattern === rare)
        assert.deepEqual(
          d.results.map((r) => r.matchedTiers),
          [['history'], ['meta'], ['content']],
        );
      if (pattern === tool)
        for (const r of d.results)
          assert(r.snippets.some((s) => s.text.includes(tool)));
      const stats = d.diagnostics;
      assert.equal(stats.parseErrors, 0);
      assert.equal(stats.linesSkippedOversize, 0);
      // The title is in a transcript, the history hit is only in history.jsonl.
      const scanned =
        d.tools.rg && pattern !== tool && pattern !== broad
          ? hits.slice(1)
          : scope;
      assert.equal(stats.filesScanned, scanned.length);
      if (pattern !== broad)
        assert.equal(
          stats.bytesScanned,
          scanned.reduce((sum, r) => sum + r.size, 0),
        );
    });
  }
  add(
    'index',
    ['index', '--since', '2023-01-01', '--allow-large-scan'],
    (d) => {
      assert.equal(d.coverage.complete, true);
      assert.deepEqual(d.coverage.reasons, []);
      sources(d.coverage.sources, rows, 'files');
      assert.equal(d.totals.bytes, bytes);
      const zero = {
        person: 0,
        agent: 0,
        automatic: 0,
        answer: 0,
        unmarked: 0,
      };
      const authors = { ...zero };
      for (const row of rows) {
        const kind = row.parent ? 'agent' : 'unmarked';
        authors[kind] += row.turns;
        if (![0, 1, 2, 5].includes(row.i)) continue;
        const expected = { ...zero, [kind]: row.turns };
        assert.deepEqual(
          d.sessions.find((r) => r.session === row.session).authors,
          expected,
        );
      }
      assert.deepEqual(d.totals.authors, authors);
      assert.equal(d.totals.subagents, rows.filter((r) => r.parent).length);
      assert.deepEqual(
        d.sessions.map((r) => r.session).toSorted(),
        rows.map((r) => r.session).toSorted(),
      );
    },
  );
  return jobs;
}

// Preserve raw bytes including whitespace, key order, numeric spelling and final LF.
function checkedOutput(result, job, report) {
  if (result.error) throw result.error;
  assert.equal(result.status, 0, 'CLI exit ' + result.status);
  assert.equal(result.stderr.length, 0, 'Unexpected stderr');
  const raw = result.stdout.toString('utf8');
  assert(Buffer.from(raw).equals(result.stdout));
  const { ok, schema_version, data } = JSON.parse(raw);
  assert.equal(ok, true);
  assert.equal(schema_version, 1);
  job.check(data);
  if (job.args[0] === 'search') {
    report.tools ??= { rg: !!data.tools.rg, sqlite3: !!data.tools.sqlite3 };
    assert(Number.isSafeInteger(data.diagnostics.elapsedMs));
    return raw.replace(/("elapsedMs"\s*:\s*)\d+/u, '$1#');
  }
  if (['index', 'read'].includes(job.args[0])) {
    assert.equal(new Date(data.capturedAt).toISOString(), data.capturedAt);
    return raw.replace(/("capturedAt"\s*:\s*)"[^"]+"/u, '$1#');
  }
  return raw;
}

function summarize(times) {
  const sorted = times.toSorted((a, b) => a - b);
  const mid = Math.floor(times.length / 2);
  return {
    n: times.length,
    first: times[0],
    median: (sorted[mid] + sorted[Math.floor((times.length - 1) / 2)]) / 2,
    min: sorted[0],
    max: sorted.at(-1),
  };
}

async function run(home) {
  const env = {
    HOME: home,
    CODEX_HOME: join(home, '.codex'),
    CLAUDE_CONFIG_DIR: join(home, '.claude'),
    XDG_CACHE_HOME: join(home, 'cache'),
    TMPDIR: join(home, 'tmp'),
    SESHTK_NO_UPDATE_CHECK: '1',
    PATH: '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin',
    TZ: 'UTC',
    NO_COLOR: '1',
  };
  mkdirSync(env.TMPDIR);
  const rows = await fixture(home, env);
  const report = {
    preset,
    mode: flags.check ? 'check' : 'milliseconds',
    count,
    bytes,
    node: process.version,
    loadBefore: loadavg(),
    sha256: Object.fromEntries(builds.map((b) => [b.name, b.sha256])),
    issues: {},
    operations: {},
  };
  const rounds = flags.check
    ? ['check']
    : ['warmup', ...Array.from({ length: samples }, (_, i) => i)];
  for (const job of operations(rows)) {
    const pairs = [],
      issues = new Set();
    let reference;
    for (const round of rounds) {
      const pair = {};
      const timed = typeof round === 'number';
      for (const { name, bin } of timed && round % 2
        ? builds.toReversed()
        : builds) {
        await checkpoint();
        const start = timed ? performance.now() : null;
        const result = spawnSync(process.execPath, [bin, ...job.args], {
          env,
          cwd: rows[0].cwd,
          maxBuffer: 64 * MiB,
        });
        if (timed) pair[name] = performance.now() - start;
        await checkpoint();
        try {
          const output = checkedOutput(result, job, report);
          reference ??= output;
          if (output !== reference) {
            if (flags.check)
              throw new Error('Output differs outside clock fields');
            issues.add(name + ' output differs');
          }
        } catch (error) {
          if (flags.check)
            throw new Error(job.name + ' ' + name + ' check failed', {
              cause: error,
            });
          issues.add(name + ' check failed');
        }
      }
      if (timed) pairs.push(pair);
    }
    if (issues.size) report.issues[job.name] = [...issues];
    const stats = { pairs };
    if (!flags.check)
      for (const { name } of builds)
        stats[name] = summarize(pairs.map((pair) => pair[name]));
    report.operations[job.name] = flags.check ? 'ok' : stats;
  }
  report.loadAfter = loadavg();
  console.log(JSON.stringify(report, null, 2));
}

const home = realpathSync(mkdtempSync(join(tmpdir(), 'seshtk-bench-')));
if (flags.keep) console.error('Retained fixture:', home);
try {
  await run(home);
} finally {
  if (!flags.keep) rmSync(home, { recursive: true, force: true });
}
