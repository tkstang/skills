// Tests for tools/install-hooks.mjs and the four thin hook scripts it turns on
// (commit-msg, pre-commit, pre-push, post-checkout).
//
// install-hooks.mjs configures the repository that contains it, so the test
// runs a copy inside a scratch repo; running the real one would change this
// repo's Git config. Every spawned `git` call also goes through the scrub in
// tests/helpers/git-env.mjs.
import { execFile as execFileCallback, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import { afterEach, describe, expect, it } from 'vitest';

import { gitEnv } from '../helpers/git-env.mjs';
import { fixtureBin, repoRoot } from '../helpers/process.mjs';

const execFile = promisify(execFileCallback);

const realHooksDir = path.join(repoRoot, 'tools/git-hooks');
const installHooksPath = 'tools/install-hooks.mjs';
const installHooksScript = path.join(repoRoot, installHooksPath);
const hookNames = ['commit-msg', 'pre-commit', 'pre-push', 'post-checkout'];

const cleanupDirs: string[] = [];

afterEach(async () => {
  while (cleanupDirs.length > 0) {
    const dir = cleanupDirs.pop();
    if (dir) {
      await rm(dir, { recursive: true, force: true });
    }
  }
});

async function makeScratchArtifactDir(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'git-hooks-out-'));
  cleanupDirs.push(dir);
  return dir;
}

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

function run(
  command: string,
  args: string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
  input?: string,
): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, env });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code: number | null) => {
      resolve({ code: code ?? -1, stdout, stderr });
    });
    if (input !== undefined) {
      child.stdin.end(input);
    } else {
      child.stdin.end();
    }
  });
}

function pnpmStubEnv(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  // Deliberately exclude any ambient `oat` so `command -v oat` guards in
  // pre-commit/pre-push resolve false unless a test opts in.
  const entries = (process.env.PATH ?? '').split(path.delimiter);
  const withoutOat = entries
    .filter((dir) => dir && !existsSync(path.join(dir, 'oat')))
    .join(path.delimiter);
  return gitEnv({
    PATH: `${fixtureBin}${path.delimiter}${withoutOat}`,
    ...overrides,
  });
}

/** PATH with no `pnpm` resolvable at all (not even the fixture stub) — for
 * the DX-05 pnpm-missing guard case. */
function envWithoutPnpm(): NodeJS.ProcessEnv {
  const entries = (process.env.PATH ?? '').split(path.delimiter);
  const withoutPnpm = entries
    .filter((dir) => dir && !existsSync(path.join(dir, 'pnpm')))
    .join(path.delimiter);
  return gitEnv({ PATH: withoutPnpm });
}

async function readCalls<T = { step: string }>(
  callsPath: string,
): Promise<T[]> {
  if (!existsSync(callsPath)) {
    return [];
  }
  const contents = await readFile(callsPath, 'utf8');
  if (!contents.trim()) {
    return [];
  }
  return contents
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as T);
}

describe('tools/install-hooks.mjs', () => {
  it('setup from a linked worktree makes each checkout run its own tracked hook', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'git-hooks-repo-'));
    cleanupDirs.push(root);
    const primary = path.join(root, 'primary');
    const linked = path.join(root, 'linked');
    const git = (cwd: string, args: string[], env: NodeJS.ProcessEnv = {}) =>
      execFile('git', args, { cwd, env: gitEnv(env) });

    await mkdir(path.join(primary, 'tools/git-hooks'), { recursive: true });
    await copyFile(installHooksScript, path.join(primary, installHooksPath));
    await writeFile(path.join(primary, 'tools/git-hooks/README.md'), 'hooks\n');
    await git(primary, ['init', '-q']);
    await git(primary, ['config', 'user.email', 'test@example.com']);
    await git(primary, ['config', 'user.name', 'Test']);
    await git(primary, ['add', '-A']);
    await git(primary, ['commit', '-qm', 'base']);
    await git(primary, ['worktree', 'add', '-qb', 'linked', linked]);

    const setup = await run(
      process.execPath,
      [path.join(linked, installHooksPath)],
      linked,
      gitEnv(),
    );
    expect(setup.code, setup.stderr).toBe(0);

    for (const [name, checkout] of Object.entries({ primary, linked })) {
      await writeFile(
        path.join(checkout, 'tools/git-hooks/commit-msg'),
        `#!/bin/sh\nprintf '${name}' > "$HOOK_MARKER"\n`,
        { mode: 0o755 },
      );
      const marker = path.join(root, `${name}-marker`);
      await git(checkout, ['commit', '--allow-empty', '-qm', 'change'], {
        HOOK_MARKER: marker,
      });
      expect(await readFile(marker, 'utf8')).toBe(name);
    }
  });

  it('scrubs an inherited GIT_CONFIG_* core.hooksPath injection (F1 regression)', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'git-hooks-repo-'));
    cleanupDirs.push(root);
    await execFile('git', ['init', '-q'], { cwd: root, env: gitEnv() });
    // A local value outranks any global core.hooksPath on this machine.
    await execFile('git', ['config', 'core.hooksPath', 'local-hooks'], {
      cwd: root,
      env: gitEnv(),
    });

    // A directory standing in for "somewhere outside the scratch repo" —
    // e.g. the real repo's .git/hooks in the actual prior-incident scenario.
    // Never touched directly by the test; only reachable if the scrub fails.
    const sentinelDir = await mkdtemp(
      path.join(os.tmpdir(), 'git-hooks-sentinel-'),
    );
    cleanupDirs.push(sentinelDir);

    // Simulate the inherited-environment leak: something upstream (e.g. a
    // git hook, or CI) has GIT_CONFIG_COUNT/KEY_0/VALUE_0 set in the
    // *parent* process env, injecting core.hooksPath=<sentinelDir>. A
    // correct gitEnv() must strip this before it ever reaches a spawned `git`.
    const previous = {
      GIT_CONFIG_COUNT: process.env.GIT_CONFIG_COUNT,
      GIT_CONFIG_KEY_0: process.env.GIT_CONFIG_KEY_0,
      GIT_CONFIG_VALUE_0: process.env.GIT_CONFIG_VALUE_0,
    };
    process.env.GIT_CONFIG_COUNT = '1';
    process.env.GIT_CONFIG_KEY_0 = 'core.hooksPath';
    process.env.GIT_CONFIG_VALUE_0 = sentinelDir;

    let scrubbed: NodeJS.ProcessEnv;
    try {
      scrubbed = gitEnv();
    } finally {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = value;
        }
      }
    }

    // The scrub itself must have removed every injected key.
    expect(scrubbed.GIT_CONFIG_COUNT).toBeUndefined();
    expect(scrubbed.GIT_CONFIG_KEY_0).toBeUndefined();
    expect(scrubbed.GIT_CONFIG_VALUE_0).toBeUndefined();

    // Sanity check: an unscrubbed env really would have redirected git-path
    // resolution to the sentinel dir (proves this is a real, not theoretical,
    // vector — and pins the mechanism the scrub defeats).
    const unscrubbedProbe = await execFile(
      'git',
      ['rev-parse', '--git-path', 'hooks'],
      {
        cwd: root,
        env: {
          ...process.env,
          GIT_CONFIG_COUNT: '1',
          GIT_CONFIG_KEY_0: 'core.hooksPath',
          GIT_CONFIG_VALUE_0: sentinelDir,
        },
      },
    );
    expect(unscrubbedProbe.stdout.trim()).toBe(sentinelDir);

    const scrubbedProbe = await execFile(
      'git',
      ['rev-parse', '--git-path', 'hooks'],
      { cwd: root, env: scrubbed },
    );
    expect(scrubbedProbe.stdout.trim()).toBe('local-hooks');
  });
});

describe('git hook scripts (delegation and exit-code propagation)', () => {
  async function makeScratchHookRunRepo(): Promise<string> {
    const root = await mkdtemp(path.join(os.tmpdir(), 'git-hook-run-'));
    cleanupDirs.push(root);
    await execFile('git', ['init', '-q'], { cwd: root, env: gitEnv() });
    await execFile('git', ['config', 'user.email', 'test@example.com'], {
      cwd: root,
      env: gitEnv(),
    });
    await execFile('git', ['config', 'user.name', 'Test'], {
      cwd: root,
      env: gitEnv(),
    });
    return root;
  }

  it('every hook does nothing when GIT_HOOKS=0', async () => {
    const root = await makeScratchHookRunRepo();
    const artifacts = await makeScratchArtifactDir();
    const callsPath = path.join(artifacts, 'calls.jsonl');

    for (const hook of hookNames) {
      const result = await run(
        'sh',
        [path.join(realHooksDir, hook), 'missing-old', 'missing-new', '1'],
        root,
        pnpmStubEnv({ PNPM_STUB_CALLS_JSONL: callsPath, GIT_HOOKS: '0' }),
      );
      expect(result.code, `${hook}: ${result.stderr}`).toBe(0);
    }
    expect(await readCalls(callsPath)).toEqual([]);
  });

  it('commit-msg delegates to `pnpm exec commitlint` and propagates its exit code', async () => {
    const root = await makeScratchHookRunRepo();
    const artifacts = await makeScratchArtifactDir();
    const callsPath = path.join(artifacts, 'calls.jsonl');
    const msgFile = path.join(artifacts, 'COMMIT_EDITMSG');
    await writeFile(msgFile, 'feat(x): message\n');

    const ok = await run(
      'sh',
      [path.join(realHooksDir, 'commit-msg'), msgFile],
      root,
      pnpmStubEnv({ PNPM_STUB_CALLS_JSONL: callsPath }),
    );
    expect(ok.code).toBe(0);
    const calls = await readCalls(callsPath);
    expect(calls).toEqual([
      { step: 'commitlint', args: ['exec', 'commitlint', '--edit', msgFile] },
    ]);

    const failCallsPath = path.join(artifacts, 'fail-calls.jsonl');
    const failed = await run(
      'sh',
      [path.join(realHooksDir, 'commit-msg'), msgFile],
      root,
      pnpmStubEnv({
        PNPM_STUB_CALLS_JSONL: failCallsPath,
        PNPM_STUB_FAIL_STEP: 'commitlint',
      }),
    );
    expect(failed.code).not.toBe(0);
  });

  it('pre-commit delegates to `pnpm exec lint-staged` and propagates its exit code', async () => {
    const root = await makeScratchHookRunRepo();
    const artifacts = await makeScratchArtifactDir();
    const callsPath = path.join(artifacts, 'calls.jsonl');

    const ok = await run(
      'sh',
      [path.join(realHooksDir, 'pre-commit')],
      root,
      pnpmStubEnv({ PNPM_STUB_CALLS_JSONL: callsPath }),
    );
    expect(ok.code, ok.stderr).toBe(0);
    const calls = await readCalls(callsPath);
    expect(calls.map((call) => call.step)).toEqual(['lint-staged']);

    const failCallsPath = path.join(artifacts, 'fail-calls.jsonl');
    const failed = await run(
      'sh',
      [path.join(realHooksDir, 'pre-commit')],
      root,
      pnpmStubEnv({
        PNPM_STUB_CALLS_JSONL: failCallsPath,
        PNPM_STUB_FAIL_STEP: 'lint-staged',
      }),
    );
    expect(failed.code).not.toBe(0);
  });

  it('pre-commit fails closed with an actionable message when pnpm is missing (DX-05)', async () => {
    const root = await makeScratchHookRunRepo();

    const result = await run(
      'sh',
      [path.join(realHooksDir, 'pre-commit')],
      root,
      envWithoutPnpm(),
    );

    expect(result.code).not.toBe(0);
    expect(result.stderr).toMatch(/pnpm not found on PATH/);
  });

  it('pre-push runs its static checks in order, then the skill-version and internal-flag validators', async () => {
    const root = await makeScratchHookRunRepo();
    const artifacts = await makeScratchArtifactDir();
    const callsPath = path.join(artifacts, 'calls.jsonl');

    const result = await run(
      'sh',
      [path.join(realHooksDir, 'pre-push')],
      root,
      pnpmStubEnv({ PNPM_STUB_CALLS_JSONL: callsPath }),
    );

    expect(result.code, result.stderr).toBe(0);
    const calls = await readCalls(callsPath);
    expect(calls.map((call) => call.step)).toEqual([
      'validate',
      'build:check',
      'type-check',
      'validate:skill-versions',
      'validate:internal-flags',
    ]);
  });

  it('pre-push stops before the node validators when a pnpm step fails', async () => {
    const root = await makeScratchHookRunRepo();
    const artifacts = await makeScratchArtifactDir();
    const callsPath = path.join(artifacts, 'calls.jsonl');

    const result = await run(
      'sh',
      [path.join(realHooksDir, 'pre-push')],
      root,
      pnpmStubEnv({
        PNPM_STUB_CALLS_JSONL: callsPath,
        PNPM_STUB_FAIL_STEP: 'build:check',
      }),
    );

    expect(result.code).not.toBe(0);
    const calls = await readCalls(callsPath);
    // `type-check` (after the failing build:check) never runs — `set -e`.
    expect(calls.map((call) => call.step)).toEqual(['validate', 'build:check']);
  });

  it('pre-push propagates a failure from the skill-version validator', async () => {
    const root = await makeScratchHookRunRepo();
    const artifacts = await makeScratchArtifactDir();
    const callsPath = path.join(artifacts, 'calls.jsonl');

    const result = await run(
      'sh',
      [path.join(realHooksDir, 'pre-push')],
      root,
      pnpmStubEnv({
        PNPM_STUB_CALLS_JSONL: callsPath,
        PNPM_STUB_FAIL_STEP: 'validate:skill-versions',
      }),
    );

    expect(result.code).not.toBe(0);
    const calls = await readCalls(callsPath);
    expect(calls.map((call) => call.step)).toEqual([
      'validate',
      'build:check',
      'type-check',
      'validate:skill-versions',
    ]);
  });

  it('pre-push fails closed with an actionable message when pnpm is missing (DX-05)', async () => {
    const root = await makeScratchHookRunRepo();

    const result = await run(
      'sh',
      [path.join(realHooksDir, 'pre-push')],
      root,
      envWithoutPnpm(),
    );

    expect(result.code).not.toBe(0);
    expect(result.stderr).toMatch(/pnpm not found on PATH/);
  });

  it('post-checkout reinstalls only when pnpm-lock.yaml changed and only on branch checkouts', async () => {
    const root = await makeScratchHookRunRepo();
    await writeFile(path.join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 1\n');
    await execFile('git', ['add', '-A'], { cwd: root, env: gitEnv() });
    await execFile('git', ['commit', '-q', '-m', 'base'], {
      cwd: root,
      env: gitEnv(),
    });
    const sha1 = (
      await execFile('git', ['rev-parse', 'HEAD'], { cwd: root, env: gitEnv() })
    ).stdout.trim();

    await writeFile(path.join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 2\n');
    await execFile('git', ['commit', '-aqm', 'bump lockfile'], {
      cwd: root,
      env: gitEnv(),
    });
    const sha2 = (
      await execFile('git', ['rev-parse', 'HEAD'], { cwd: root, env: gitEnv() })
    ).stdout.trim();

    const artifacts = await makeScratchArtifactDir();

    // Lockfile changed + branch checkout ($3=1) -> pnpm invoked.
    const changedCallsPath = path.join(artifacts, 'changed-calls.jsonl');
    const changed = await run(
      'sh',
      [path.join(realHooksDir, 'post-checkout'), sha1, sha2, '1'],
      root,
      pnpmStubEnv({ PNPM_STUB_CALLS_JSONL: changedCallsPath }),
    );
    expect(changed.code, changed.stderr).toBe(0);
    const changedCalls = await readCalls(changedCallsPath);
    expect(changedCalls.map((call) => call.step)).toEqual(['install']);

    // Lockfile unchanged (sha2 -> sha2) -> pnpm never invoked.
    const sameCallsPath = path.join(artifacts, 'same-calls.jsonl');
    const same = await run(
      'sh',
      [path.join(realHooksDir, 'post-checkout'), sha2, sha2, '1'],
      root,
      pnpmStubEnv({ PNPM_STUB_CALLS_JSONL: sameCallsPath }),
    );
    expect(same.code, same.stderr).toBe(0);
    expect(await readCalls(sameCallsPath)).toEqual([]);

    // File checkout ($3=0), even with a lockfile change -> exits immediately,
    // pnpm never invoked.
    const fileCallsPath = path.join(artifacts, 'file-calls.jsonl');
    const fileCheckout = await run(
      'sh',
      [path.join(realHooksDir, 'post-checkout'), sha1, sha2, '0'],
      root,
      pnpmStubEnv({ PNPM_STUB_CALLS_JSONL: fileCallsPath }),
    );
    expect(fileCheckout.code, fileCheckout.stderr).toBe(0);
    expect(await readCalls(fileCallsPath)).toEqual([]);
  });

  it('post-checkout propagates a nonzero exit code when pnpm install fails (F2)', async () => {
    const root = await makeScratchHookRunRepo();
    await writeFile(path.join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 1\n');
    await execFile('git', ['add', '-A'], { cwd: root, env: gitEnv() });
    await execFile('git', ['commit', '-q', '-m', 'base'], {
      cwd: root,
      env: gitEnv(),
    });
    const sha1 = (
      await execFile('git', ['rev-parse', 'HEAD'], { cwd: root, env: gitEnv() })
    ).stdout.trim();

    await writeFile(path.join(root, 'pnpm-lock.yaml'), 'lockfileVersion: 2\n');
    await execFile('git', ['commit', '-aqm', 'bump lockfile'], {
      cwd: root,
      env: gitEnv(),
    });
    const sha2 = (
      await execFile('git', ['rev-parse', 'HEAD'], { cwd: root, env: gitEnv() })
    ).stdout.trim();

    const artifacts = await makeScratchArtifactDir();
    const callsPath = path.join(artifacts, 'calls.jsonl');

    const result = await run(
      'sh',
      [path.join(realHooksDir, 'post-checkout'), sha1, sha2, '1'],
      root,
      pnpmStubEnv({
        PNPM_STUB_CALLS_JSONL: callsPath,
        PNPM_STUB_FAIL_STEP: 'install',
      }),
    );

    expect(result.code).not.toBe(0);
    const calls = await readCalls(callsPath);
    expect(calls.map((call) => call.step)).toEqual(['install']);
  });
});
