import { execFileSync } from 'node:child_process';

export function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8' });
}

export function requireSha(
  value: string | undefined,
  message = 'Expected a full commit SHA',
): string {
  if (!value || !/^[0-9a-f]{40}$/.test(value)) {
    throw new Error(message);
  }
  return value;
}

export function mergeBase(base: string, head: string): string {
  for (const revision of [base, head]) {
    requireSha(revision, 'E_INVALID_PR_REVISION: Invalid PR revision');
    if (git('cat-file', '-t', revision).trim() !== 'commit') {
      throw new Error('Expected a commit object');
    }
  }
  return requireSha(git('merge-base', base, head).trim());
}
