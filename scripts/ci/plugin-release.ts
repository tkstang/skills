import { execFileSync } from 'node:child_process';

import { generatedRoots } from './generated-roots.ts';

const [check, list] = process.argv.slice(2);
if (check === 'drift') {
  execFileSync(
    'git',
    [
      '--literal-pathspecs',
      'diff',
      '--exit-code',
      '--',
      ...generatedRoots(list),
    ],
    { stdio: 'inherit' },
  );
  console.log('Generated outputs match the checkout');
} else if (check === 'tag') {
  const match = /^(consensus|session)-(v[0-9][0-9A-Za-z.-]*)$/.exec(
    process.env.GITHUB_REF_NAME ?? '',
  );
  if (!match) throw new Error('Expected a namespaced plugin version tag');
  const [, plugin, tag] = match;
  // The manifest checker owns SemVer validation and uses tsx-resolved imports.
  execFileSync(
    'pnpm',
    ['tsx', 'scripts/bump-version.ts', '--check-tag', tag, '--plugin', plugin],
    { stdio: 'inherit' },
  );
} else {
  throw new Error('Expected drift or tag');
}
