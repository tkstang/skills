import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));

const toolkitVersion: string = JSON.parse(
  readFileSync(join(repoRoot, 'packages/session-toolkit/package.json'), 'utf8'),
).version;

// Authored Markdown that tells a reader which Session Toolkit version to
// install. Changelogs and project records name past versions on purpose, and
// the build freshness check already covers generated skill payloads.
const AUTHORED_ROOTS = [
  'README.md',
  'packages/session-toolkit/README.md',
  'documentation/docs',
  'src/skills',
];
const SESHTK_CLI_SKILL = 'src/skills/seshtk-cli/SKILL.md';

const SEMVER = String.raw`\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*)?`;
// Bold or code formatting around the version.
const MARKUP = '[*`]*';
const STATEMENTS = [
  {
    kind: 'install pin',
    pattern: new RegExp(`@tkstang/session-toolkit@(${SEMVER})`, 'g'),
  },
  {
    kind: 'verified baseline',
    pattern: new RegExp(
      String.raw`verified\s+baseline(?:\s+is)?\s+${MARKUP}(${SEMVER})`,
      'gi',
    ),
  },
  {
    kind: 'verified baseline',
    pattern: new RegExp(
      String.raw`version\s+${MARKUP}(${SEMVER})${MARKUP}\s+is\s+the\s+verified\s+baseline`,
      'gi',
    ),
  },
];

interface Statement {
  file: string;
  line: number;
  kind: string;
  version: string;
}

function markdownFiles(relativePath: string): string[] {
  if (statSync(join(repoRoot, relativePath)).isFile()) return [relativePath];
  return readdirSync(join(repoRoot, relativePath), { recursive: true })
    .filter(
      (entry): entry is string =>
        typeof entry === 'string' && /\.mdx?$/.test(entry),
    )
    .map((entry) => `${relativePath}/${entry.split('\\').join('/')}`);
}

function versionStatements(): Statement[] {
  const found: Statement[] = [];
  for (const file of AUTHORED_ROOTS.flatMap(markdownFiles)) {
    const text = readFileSync(join(repoRoot, file), 'utf8');
    for (const { kind, pattern } of STATEMENTS) {
      for (const match of text.matchAll(pattern)) {
        found.push({
          file,
          line: text.slice(0, match.index).split('\n').length,
          kind,
          version: match[1],
        });
      }
    }
  }
  return found;
}

describe('session-toolkit-version-pins', () => {
  it('install examples and verified baselines name the package version', () => {
    // When this fails after a Session Toolkit version change, update each
    // listed line, check the seshtk-cli skill against the new CLI, and bump
    // that skill's version.
    const stale = versionStatements()
      .filter(({ version }) => version !== toolkitVersion)
      .map(
        ({ file, line, kind, version }) =>
          `${file}:${line} ${kind} names ${version}; packages/session-toolkit/package.json is ${toolkitVersion}`,
      );

    expect(stale).toEqual([]);
  });

  it('still reads the version statements in the seshtk-cli skill', () => {
    const kinds = versionStatements()
      .filter(({ file }) => file === SESHTK_CLI_SKILL)
      .map(({ kind }) => kind);

    expect(kinds).toContain('install pin');
    expect(kinds).toContain('verified baseline');
  });
});
