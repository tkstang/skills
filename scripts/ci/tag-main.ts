import { spawnSync } from 'node:child_process';

import { git, requireSha } from './git.ts';

const release = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function isAncestor(sha: string, ref: string): boolean {
  const result = spawnSync('git', ['merge-base', '--is-ancestor', sha, ref], {
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status === 1) return false;
  if (result.status !== 0)
    throw new Error(
      `Ancestry check failed for ${ref}: ${result.signal ?? result.status}`,
    );
  return true;
}

function tagMain(sha: string): void {
  git(
    'fetch',
    '--force',
    '--tags',
    'origin',
    'refs/heads/main:refs/remotes/origin/main',
  );
  if (git('cat-file', '-t', sha).trim() !== 'commit')
    throw new Error('Expected a validated commit');
  if (
    git('tag', '--points-at', sha)
      .split('\n')
      .some((tag) => release.test(tag))
  ) {
    console.log(`${sha} already has a release tag`);
    return;
  }
  if (!isAncestor(sha, 'refs/remotes/origin/main')) {
    console.log(`${sha} is not on main`);
    return;
  }
  const latest = git('tag', '--list', 'v*', '--sort=-v:refname')
    .split('\n')
    .find((tag) => release.test(tag));
  if (!latest) throw new Error('No existing vX.Y.Z tag to bump');
  if (isAncestor(sha, `refs/tags/${latest}`)) {
    console.log(`${sha} is already covered by ${latest}`);
    return;
  }

  const [major, minor, patch] = latest.split('.');
  const next = `${major}.${minor}.${BigInt(patch) + 1n}`;
  git(
    '-c',
    'user.name=github-actions[bot]',
    '-c',
    'user.email=41898282+github-actions[bot]@users.noreply.github.com',
    'tag',
    '-a',
    next,
    '-m',
    `release ${next}`,
    sha,
  );
  git('push', 'origin', `refs/tags/${next}`);
  console.log(`Tagged ${sha} as ${next} (previous: ${latest})`);
}

tagMain(requireSha(process.env.SHA));
