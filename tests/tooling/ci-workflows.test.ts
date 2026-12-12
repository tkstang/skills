import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { gitEnv } from '../helpers/git-env.mjs';
import { repoRoot } from '../helpers/process.mjs';

let root: string;
let repo: string;
let base: string;
let list: string;

function git(...args: string[]) {
  return execFileSync('git', args, {
    cwd: repo,
    env: gitEnv(),
    encoding: 'utf8',
  }).trim();
}

function write(file: string, content = 'fixture\n') {
  mkdirSync(dirname(join(repo, file)), { recursive: true });
  writeFileSync(join(repo, file), content);
}

function commit() {
  git('add', '-A');
  git('commit', '-qm', 'fixture', '--allow-empty');
  return git('rev-parse', 'HEAD');
}

function run(script: string, env: NodeJS.ProcessEnv, ...args: string[]) {
  return spawnSync(
    process.execPath,
    [join(repoRoot, 'scripts/ci', script), ...args],
    {
      cwd: repo,
      env: gitEnv(env),
      encoding: 'utf8',
    },
  );
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ci-workflow-'));
  repo = join(root, 'repo');
  mkdirSync(repo);
  git('init', '-qb', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  write('deleted.ts');
  write('generated/plugin.js');
  base = commit();
  list = join(root, 'outputs');
  writeFileSync(list, 'generated\nbuilt.js\n');
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('PR policy commands', () => {
  it('appends only the merge base of the exact checked-out PR and base commits', () => {
    const advanced = commit();
    git('checkout', '-qb', 'feature', base);
    write('branch.js');
    const head = commit();
    const output = join(root, 'env');
    writeFileSync(output, 'existing=kept\n');
    const env = { BASE_SHA: advanced, HEAD_SHA: head, GITHUB_ENV: output };
    for (const bad of [
      { HEAD_SHA: advanced },
      { BASE_SHA: 'main' },
      { BASE_SHA: git('rev-parse', 'HEAD:branch.js') },
    ]) {
      expect(run('pr-range.ts', { ...env, ...bad }).status).toBe(1);
      expect(readFileSync(output, 'utf8')).toBe('existing=kept\n');
    }
    const result = run('pr-range.ts', env);
    expect(result.status, result.stderr).toBe(0);
    expect(readFileSync(output, 'utf8')).toBe(
      `existing=kept\nMERGE_BASE=${base}\n`,
    );
  });

  it('passes literal changed paths and separate lint and format arguments, propagating tool failures', () => {
    git('rm', '-q', 'deleted.ts');
    const source = [
      '-name.ts',
      'generated-sibling/file.mts',
      'odd [*]\nfile.js',
      'renamed.mjs',
    ];
    git('mv', 'generated/plugin.js', 'renamed.mjs');
    for (const file of [
      ...source,
      'guide.md',
      'data.json',
      'generated/new.ts',
      'built.js',
      'sub/AGENTS.md',
      '.agents/s.ts',
      '.claude/rules/a.md',
      '.cursor/skills/b.js',
      '.oat/note.md',
      'node_modules/x.js',
      'skip.yml',
    ])
      write(file);
    const env = {
      MERGE_BASE: base,
      HEAD_SHA: commit(),
      PATH: `${root}:${process.env.PATH}`,
    };
    writeFileSync(
      join(root, 'pnpm'),
      '#!/usr/bin/env node\nconsole.log(JSON.stringify(process.argv.slice(2))); process.exitCode = 9;\n',
      { mode: 0o755 },
    );
    for (const mode of ['lint', 'format']) {
      const result = run('changed-files.ts', env, mode, list);
      expect(result.status).toBe(1);
      const expected =
        mode === 'lint'
          ? ['exec', 'oxlint', '--', ...source]
          : [
              'exec',
              'oxfmt',
              '--check',
              '--',
              ...[...source, 'guide.md', 'data.json'].toSorted(),
            ];
      expect(result.stdout).toContain(JSON.stringify(expected));
    }
    const empty = run(
      'changed-files.ts',
      { ...env, HEAD_SHA: base },
      'lint',
      list,
    );
    expect(empty.status, empty.stderr).toBe(0);
    const missing = run(
      'changed-files.ts',
      { ...env, HEAD_SHA: '1'.repeat(40) },
      'lint',
      list,
    );
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain('git diff');
  });

  it('rejects tracked generated drift while ignoring unrelated tracked changes', () => {
    write('deleted.ts', 'unrelated');
    const clean = run('plugin-release.ts', {}, 'drift', list);
    expect(clean.status, clean.stderr).toBe(0);
    write('generated/plugin.js', 'drift');
    const dirty = run('plugin-release.ts', {}, 'drift', list);
    expect(dirty.status).toBe(1);
    expect(dirty.stdout).toContain('generated/plugin.js');
    writeFileSync(list, '');
    expect(run('plugin-release.ts', {}, 'drift', list).stderr).toContain(
      'Empty or malformed',
    );
  });
});

describe('Tag Main against a local bare remote', () => {
  beforeEach(() => {
    const remote = join(root, 'origin.git');
    git('init', '--bare', '-q', remote);
    git('remote', 'add', 'origin', remote);
    git('push', '-q', 'origin', 'main');
  });

  it('pushes one annotated patch at the validated SHA and skips retries, older and off-main runs', () => {
    for (const tag of [
      'v0.2.9',
      'v0.2.10',
      'v0.3.0-rc.1',
      'v01.0.0',
      'session-v9.0.0',
    ])
      git('tag', tag, base);
    const older = commit();
    const validated = commit();
    commit();
    git('push', '-q', '--tags', 'origin', 'main');
    git('checkout', '-qb', 'feature', base);
    write('off-main.ts');
    const offMain = commit();
    for (const sha of [validated, validated, older, offMain]) {
      const result = run('tag-main.ts', { SHA: sha });
      expect(result.status, result.stderr).toBe(0);
    }
    const tags = git('ls-remote', '--tags', 'origin').split('\n');
    expect(tags).toHaveLength(7); // Five original tags plus one new tag and its peeled target.
    expect(tags).toContain(`${validated}\trefs/tags/v0.2.11^{}`);
    expect(git('cat-file', '-t', 'v0.2.11')).toBe('tag');
  });

  it('fails when the push destination already has the next tag and leaves it intact', () => {
    git('tag', 'v1.0.0', base);
    const validated = commit();
    git('push', '-q', 'origin', 'main');
    // Model a tag arriving between fetch and push without timing a concurrent writer.
    const destination = join(root, 'push.git');
    git('init', '--bare', '-q', destination);
    git('push', '-q', destination, `${base}:refs/tags/v1.0.1`);
    git('remote', 'set-url', '--push', 'origin', destination);
    const result = run('tag-main.ts', { SHA: validated });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('git push origin refs/tags/v1.0.1');
    expect(git('ls-remote', '--tags', destination)).toBe(
      `${base}\trefs/tags/v1.0.1`,
    );
  });

  it('reports an ancestry error instead of treating it as an uncovered commit', () => {
    git('tag', 'v1.0.0', 'HEAD:deleted.ts');
    const result = run('tag-main.ts', { SHA: base });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'Ancestry check failed for refs/tags/v1.0.0',
    );
    expect(git('ls-remote', '--tags', 'origin')).toBe('');
  });

  it('fails closed without a baseline release, a valid SHA or a working remote', () => {
    expect(run('tag-main.ts', { SHA: base }).stderr).toContain(
      'No existing vX.Y.Z',
    );
    expect(run('tag-main.ts', { SHA: 'main' }).stderr).toContain(
      'Expected a full commit SHA',
    );
    const missing = run('tag-main.ts', { SHA: '1'.repeat(40) });
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain('git cat-file');
    git('remote', 'remove', 'origin');
    expect(run('tag-main.ts', { SHA: base }).stderr).toContain('git fetch');
  });
});
