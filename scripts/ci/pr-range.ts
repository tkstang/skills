import { appendFileSync } from 'node:fs';

import { git, mergeBase } from './git.ts';

const {
  BASE_SHA: base = '',
  HEAD_SHA: head = '',
  GITHUB_ENV: output,
} = process.env;
if (!output) throw new Error('Missing GITHUB_ENV');
const comparison = mergeBase(base, head);
if (git('rev-parse', 'HEAD').trim() !== head) {
  throw new Error('Checkout does not match the PR head');
}
for (const revision of [base, head]) {
  git('merge-base', '--is-ancestor', comparison, revision);
}
appendFileSync(output, `MERGE_BASE=${comparison}\n`);
console.log(`PR merge base ${comparison}`);
