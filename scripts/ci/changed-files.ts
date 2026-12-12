import { execFileSync } from 'node:child_process';

import { generatedRoots } from './generated-roots.ts';
import { git, requireSha } from './git.ts';

const [mode, list] = process.argv.slice(2);
if (mode !== 'lint' && mode !== 'format')
  throw new Error('Expected lint or format');
const roots = generatedRoots(list);
const patterns = ['*.ts', '*.mts', '*.mjs', '*.js'];
if (mode === 'format') patterns.push('*.json', '*.md');

const changed = git(
  'diff',
  '--name-only',
  '-z',
  '--diff-filter=ACMR',
  requireSha(process.env.MERGE_BASE),
  requireSha(process.env.HEAD_SHA),
  '--',
  ...patterns,
);
const excluded =
  /^(node_modules|\.oat|\.agents|\.(claude|cursor)\/(skills|rules))\//;
const files = changed.split('\0').filter((file) => {
  if (!file || excluded.test(file)) return false;
  if (/(^|\/)AGENTS\.md$/.test(file)) return false;
  return !roots.some((root) => file === root || file.startsWith(root + '/'));
});

if (files.length === 0) {
  console.log(`No changed files for ${mode}`);
} else {
  const command = mode === 'lint' ? ['oxlint'] : ['oxfmt', '--check'];
  console.log(`Running ${mode} on ${files.length} changed files`);
  execFileSync('pnpm', ['exec', ...command, '--', ...files], {
    stdio: 'inherit',
  });
}
