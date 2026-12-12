import {
  mkdtemp,
  readdir,
  readFile,
  writeFile,
  mkdir,
  rm,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it, onTestFinished } from 'vitest';

import * as validation from '../../scripts/validate.js';
const {
  parseFrontmatter,
  parseJsonFile,
  validateMarketplaceSource,
  validateReadmeInstallMatrix,
  validateRepository,
  validateSkillReference,
  validateVersionConsistency,
} = validation;
import { repoRoot } from '../helpers/process.mjs';
const validateWorkflowPath = path.join(
  repoRoot,
  '.github/workflows/validate.yml',
);
const workflowsDir = path.join(repoRoot, '.github/workflows');

// Discovered dynamically (not hardcoded) so every current and future workflow
// file is covered by the SHA-pin regression guard below — a hardcoded list
// silently stops covering new workflows the moment one is added.
async function discoverWorkflowPaths(): Promise<string[]> {
  const entries = await readdir(workflowsDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && /\.ya?ml$/.test(entry.name))
    .map((entry) => path.join(workflowsDir, entry.name))
    .toSorted();
}

async function writeJson(filePath: string, value: unknown) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

async function createValidTempRepository() {
  const tempRoot = await mkdtemp(
    path.join(os.tmpdir(), 'consensus-validator-'),
  );
  onTestFinished(() => rm(tempRoot, { recursive: true, force: true }));

  await mkdir(path.join(tempRoot, 'skills'), { recursive: true });
  await mkdir(path.join(tempRoot, 'src/skills/session-fork-to-destination'), {
    recursive: true,
  });
  await mkdir(path.join(tempRoot, 'src/skills/consensus-refine'), {
    recursive: true,
  });
  await mkdir(
    path.join(tempRoot, 'skills/session-fork-to-destination/references'),
    {
      recursive: true,
    },
  );
  await mkdir(
    path.join(tempRoot, 'skills/session-fork-to-destination/scripts'),
    {
      recursive: true,
    },
  );
  await mkdir(path.join(tempRoot, 'plugins/consensus/skills/refine'), {
    recursive: true,
  });
  await mkdir(path.join(tempRoot, 'plugins/consensus/agents'), {
    recursive: true,
  });
  await mkdir(path.join(tempRoot, 'plugins/consensus/.claude-plugin'), {
    recursive: true,
  });
  await mkdir(path.join(tempRoot, 'plugins/consensus/.cursor-plugin'), {
    recursive: true,
  });
  await mkdir(path.join(tempRoot, 'plugins/consensus/.codex-plugin'), {
    recursive: true,
  });
  await mkdir(path.join(tempRoot, 'plugins/session/skills/export-transcript'), {
    recursive: true,
  });
  await mkdir(
    path.join(tempRoot, 'plugins/session/skills/fork-to-destination'),
    {
      recursive: true,
    },
  );
  await mkdir(path.join(tempRoot, 'plugins/session/.claude-plugin'), {
    recursive: true,
  });
  await mkdir(path.join(tempRoot, 'plugins/session/.cursor-plugin'), {
    recursive: true,
  });
  await mkdir(path.join(tempRoot, 'plugins/session/.codex-plugin'), {
    recursive: true,
  });
  await mkdir(path.join(tempRoot, '.claude-plugin'), { recursive: true });
  await mkdir(path.join(tempRoot, '.cursor-plugin'), { recursive: true });
  await mkdir(path.join(tempRoot, '.agents/plugins'), { recursive: true });
  await mkdir(path.join(tempRoot, 'documentation/docs/user-guide'), {
    recursive: true,
  });

  await writeFile(
    path.join(tempRoot, 'README.md'),
    '# Test\n\nhttps://tkstang.github.io/skills/user-guide/installation/\n',
  );
  await writeFile(
    path.join(tempRoot, 'documentation/docs/user-guide/installation.md'),
    [
      '# Installation',
      '',
      '## Install matrix',
      '',
      '```bash',
      'claude plugin marketplace add "$PWD" --scope user',
      'claude plugin install consensus@skills --scope user',
      'codex plugin marketplace add "$PWD"',
      'codex plugin add consensus --marketplace skills',
      'cursor agent --plugin-dir "$PWD/plugins/consensus"',
      '```',
      '',
      'https://tkstang.github.io/skills/user-guide/installation/',
      '',
    ].join('\n'),
  );
  await writeFile(path.join(tempRoot, 'LICENSE'), 'MIT\n');
  await writeFile(path.join(tempRoot, 'CHANGELOG.md'), '# Changelog\n');
  await writeFile(path.join(tempRoot, 'CONTRIBUTING.md'), '# Contributing\n');
  await writeFile(path.join(tempRoot, 'RELEASING.md'), '# Releasing\n');
  await writeFile(path.join(tempRoot, 'AGENTS.md'), '# Agents\n');
  await writeFile(
    path.join(tempRoot, 'src/skills/session-fork-to-destination/SKILL.md'),
    `---
name: session-fork-to-destination
description: Test handoff skill
license: MIT
compatibility: codex
metadata:
  version: '0.1.0'
---
# Coding Session Handoff
`,
  );
  await writeFile(
    path.join(tempRoot, 'skills/session-fork-to-destination/SKILL.md'),
    `---
name: session-fork-to-destination
description: Test handoff skill
license: MIT
compatibility: codex
metadata:
  version: '0.1.0'
---
# Coding Session Handoff
`,
  );
  await writeFile(
    path.join(
      tempRoot,
      'skills/session-fork-to-destination/references/provider-guidance.md',
    ),
    '# Provider guidance\n',
  );
  await writeFile(
    path.join(
      tempRoot,
      'skills/session-fork-to-destination/scripts/session-fork-to-destination.mjs',
    ),
    '#!/usr/bin/env node\n',
  );

  const skillFrontmatter = `---
name: consensus-refine
description: Test skill
license: MIT
compatibility: codex
metadata:
  version: "0.1.0"
---
# Consensus Refine
`;
  await writeFile(
    path.join(tempRoot, 'src/skills/consensus-refine/SKILL.md'),
    skillFrontmatter,
  );

  const providerManifest = {
    name: 'consensus',
    version: '0.1.0',
    author: { name: 'Thomas Stang' },
  };
  await writeJson(
    path.join(tempRoot, 'plugins/consensus/.claude-plugin/plugin.json'),
    providerManifest,
  );
  await writeJson(
    path.join(tempRoot, 'plugins/consensus/.cursor-plugin/plugin.json'),
    providerManifest,
  );
  await writeJson(
    path.join(tempRoot, 'plugins/consensus/.codex-plugin/plugin.json'),
    {
      ...providerManifest,
      skills: './skills/',
    },
  );
  const sessionProviderManifest = {
    name: 'session',
    version: '0.1.0',
    author: { name: 'Thomas Stang' },
  };
  await writeJson(
    path.join(tempRoot, 'plugins/session/.claude-plugin/plugin.json'),
    sessionProviderManifest,
  );
  await writeJson(
    path.join(tempRoot, 'plugins/session/.cursor-plugin/plugin.json'),
    sessionProviderManifest,
  );
  await writeJson(
    path.join(tempRoot, 'plugins/session/.codex-plugin/plugin.json'),
    { ...sessionProviderManifest, skills: './skills/' },
  );

  const claudeMarketplace = {
    name: 'skills',
    owner: { name: 'Thomas Stang' },
    plugins: [
      { name: 'consensus', source: './plugins/consensus' },
      { name: 'session', source: './plugins/session' },
    ],
  };
  const codexMarketplace = {
    name: 'skills',
    plugins: [
      {
        name: 'consensus',
        source: { source: 'local', path: './plugins/consensus' },
      },
      {
        name: 'session',
        source: { source: 'local', path: './plugins/session' },
      },
    ],
  };
  await writeJson(
    path.join(tempRoot, '.claude-plugin/marketplace.json'),
    claudeMarketplace,
  );
  await writeJson(
    path.join(tempRoot, '.cursor-plugin/marketplace.json'),
    claudeMarketplace,
  );
  await writeJson(
    path.join(tempRoot, '.agents/plugins/marketplace.json'),
    codexMarketplace,
  );

  return tempRoot;
}

function assertOrdered(content: string, expected: string[]) {
  let cursor = -1;

  for (const text of expected) {
    const index = content.indexOf(text, cursor + 1);
    expect(index, `missing expected validation step: ${text}`).not.toBe(-1);
    expect(
      index > cursor,
      `validation step appears out of order: ${text}`,
    ).toBeTruthy();
    cursor = index;
  }
}

describe('validate-script', () => {
  it('parseFrontmatter reads skill metadata', () => {
    const parsed = parseFrontmatter(
      `---\nname: refine\nmetadata:\n  version: "0.1.0"\n---\n# Body\n`,
    ) as any;

    expect(parsed.name).toBe('refine');
    expect(parsed.metadata).toEqual({ version: '0.1.0' });
  });

  // Note: the equivalent ordering assertion for scripts/worktree/validate.sh
  // was retired in favor of tests/tooling/worktree-scripts.test.ts, which
  // executes the script for real (via a stubbed pnpm) and asserts the
  // recorded invocation order — a stronger check than reading source text.
  // No behavioral test exercises the CI workflow file, so its string-ordering
  // assertion is kept.
  it('CI runs generated-output verification in order', async () => {
    const workflow = await readFile(validateWorkflowPath, 'utf8');

    assertOrdered(workflow, [
      'pnpm install --frozen-lockfile',
      'pnpm run build:check',
      'pnpm run type-check',
      'pnpm run test',
      'pnpm run validate',
      'pnpm run smoke',
    ]);
    expect(workflow).not.toContain('pnpm run build\n');
    expect(workflow).not.toContain('git diff --exit-code');
  });

  it('keeps plugin drift and manifest checks on opposite sides of the verification suite', async () => {
    const workflow = await readFile(
      new URL('../../.github/workflows/release.yml', import.meta.url),
      'utf8',
    );
    assertOrdered(workflow, [
      'pnpm tsx scripts/build-generated.ts --list-outputs',
      'pnpm run build\n',
      'node scripts/ci/plugin-release.ts drift',
      'pnpm run type-check',
      'pnpm run build:check',
      'pnpm run test',
      'pnpm run validate',
      'pnpm run smoke',
      'node scripts/ci/plugin-release.ts tag',
    ]);
  });

  it('every workflow action is SHA-pinned with a version comment', async () => {
    // Supply-chain hardening: `uses:` must reference a full 40-hex commit SHA
    // (never a mutable tag), with a `# vX.Y.Z` comment recording the resolved
    // version. Cheap drift guard against a future `uses: owner/action@vN` edit
    // slipping back in.
    const usesLinePattern = /^\s*(?:-\s*)?uses:\s*(\S+)\s*(#.*)?$/;
    const shaPinPattern = /^[^@]+@[0-9a-f]{40}$/;
    const versionCommentPattern = /^#\s*v\d+\.\d+\.\d+\s*$/;

    const workflowPaths = await discoverWorkflowPaths();
    expect(
      workflowPaths.length,
      'expected to discover at least one workflow file',
    ).toBeGreaterThan(0);

    for (const workflowPath of workflowPaths) {
      const workflow = await readFile(workflowPath, 'utf8');
      const lines = workflow.split('\n');
      const usesLines = lines.filter((line) => usesLinePattern.test(line));

      expect(
        usesLines.length,
        `expected at least one 'uses:' line in ${workflowPath}`,
      ).toBeGreaterThan(0);

      for (const line of usesLines) {
        const match = line.match(usesLinePattern);
        expect(
          match,
          `unparseable uses line in ${workflowPath}: ${line}`,
        ).not.toBeNull();
        const [, usesValue, comment] = match!;

        expect(
          usesValue,
          `${workflowPath}: '${line.trim()}' must pin a full 40-hex commit SHA`,
        ).toMatch(shaPinPattern);
        expect(
          comment,
          `${workflowPath}: '${line.trim()}' must carry a '# vX.Y.Z' version comment`,
        ).toMatch(versionCommentPattern);
      }
    }
  });

  it('parseJsonFile reports valid JSON path context', async () => {
    const manifest = await parseJsonFile(
      path.join(repoRoot, 'plugins/consensus/.codex-plugin/plugin.json'),
    );

    expect(manifest.name).toBe('consensus');
    expect(manifest.version).toBe('0.2.14');
  });

  it('individual validators reject escaping paths and missing install docs', async () => {
    const tempRoot = await mkdtemp(
      path.join(os.tmpdir(), 'consensus-validator-'),
    );
    await mkdir(path.join(tempRoot, 'plugins'), { recursive: true });
    await writeFile(path.join(tempRoot, 'README.md'), '# Missing\n');

    const marketplaceIssues = await validateMarketplaceSource(tempRoot, {
      name: 'bad',
      source: { path: '../outside' },
    });
    expect(marketplaceIssues.length).toBe(1);
    expect(marketplaceIssues[0]).toMatch(/escape/i);

    const skillIssues = await validateSkillReference(tempRoot, {
      name: 'bad',
      path: '../outside',
    });
    expect(skillIssues.length).toBe(1);
    expect(skillIssues[0]).toMatch(/escape/i);

    // The README is bare and the installation page is missing: the matrix
    // heading, all five commands, and the entry-point link checks fire.
    const readmeIssues = await validateReadmeInstallMatrix(tempRoot);
    expect(readmeIssues.length).toBe(7);
    expect(readmeIssues[0]).toMatch(/Install matrix section/);
    expect(readmeIssues).toContainEqual(
      expect.stringMatching(/Codex marketplace command/),
    );
    expect(readmeIssues).toContainEqual(
      expect.stringMatching(/Cursor plugin-dir command/),
    );
    expect(readmeIssues.at(-1)).toMatch(/Installation docs page/);
  });

  it('keeps provider commands on the installation page, with a README entry link', async () => {
    const tempRoot = await mkdtemp(
      path.join(os.tmpdir(), 'docs-install-matrix-'),
    );
    const docsDir = path.join(tempRoot, 'documentation/docs/user-guide');
    await mkdir(docsDir, { recursive: true });
    const installation = await readFile(
      path.join(repoRoot, 'documentation/docs/user-guide/installation.md'),
      'utf8',
    );
    await writeFile(path.join(docsDir, 'installation.md'), installation);
    await writeFile(
      path.join(tempRoot, 'README.md'),
      '# Skills\n\n[Install](https://tkstang.github.io/skills/user-guide/installation/)\n',
    );
    expect(await validateReadmeInstallMatrix(tempRoot)).toEqual([]);

    await writeFile(
      path.join(docsDir, 'installation.md'),
      installation.replace('codex plugin marketplace add "$PWD"', 'omitted'),
    );
    expect(await validateReadmeInstallMatrix(tempRoot)).toEqual([
      'Installation docs missing Codex marketplace command',
    ]);
  });

  it('version consistency and full repository validation pass', async () => {
    const versionIssues = await validateVersionConsistency(repoRoot);
    expect(versionIssues).toEqual([]);

    const result = await validateRepository({ root: repoRoot });
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('repository validation accepts bumped semver versions and rejects malformed versions', async () => {
    const tempRoot = await createValidTempRepository();
    for (const provider of [
      '.claude-plugin',
      '.cursor-plugin',
      '.codex-plugin',
    ]) {
      const manifest: any = {
        name: 'consensus',
        version: '0.1.1',
      };
      if (provider === '.codex-plugin') {
        manifest.skills = './skills/';
      }
      await writeJson(
        path.join(tempRoot, `plugins/consensus/${provider}/plugin.json`),
        manifest,
      );
    }

    const bumped = await validateRepository({ root: tempRoot });
    expect(bumped.ok, bumped.errors.join('\n')).toBe(true);

    await writeJson(
      path.join(tempRoot, 'plugins/consensus/.codex-plugin/plugin.json'),
      {
        name: 'consensus',
        version: 'next',
        skills: './skills/',
      },
    );

    const malformed = await validateRepository({ root: tempRoot });
    expect(malformed.ok).toBe(false);
    expect(malformed.errors.join('\n')).toMatch(/valid semver/);
  });

  it('version consistency rejects a stale marketplace entry version', async () => {
    const tempRoot = await createValidTempRepository();
    const marketplacePath = path.join(
      tempRoot,
      '.claude-plugin/marketplace.json',
    );
    const marketplace = JSON.parse(await readFile(marketplacePath, 'utf8'));
    const entry = marketplace.plugins.find(
      (plugin: { name: string }) => plugin.name === 'consensus',
    );
    const current = (await validateVersionConsistency(tempRoot)).filter(
      (issue) => issue.startsWith('consensus '),
    );
    expect(current).toEqual([]);
    entry.version = '0.0.1';
    await writeJson(marketplacePath, marketplace);

    expect(await validateVersionConsistency(tempRoot)).toEqual([
      expect.stringMatching(
        /^consensus plugin manifest versions differ: .*\.claude-plugin\/marketplace\.json:consensus\.version=0\.0\.1/,
      ),
    ]);
  });

  it('full repository validation rejects invalid standalone skill directories', async () => {
    const tempRoot = await createValidTempRepository();
    await mkdir(path.join(tempRoot, 'src/skills/bad-skill'), {
      recursive: true,
    });
    await writeFile(
      path.join(tempRoot, 'src/skills/bad-skill/SKILL.md'),
      `---
name: bad-skill
---
# Bad Skill
`,
    );

    const result = await validateRepository({ root: tempRoot });

    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(
      /skills\/bad-skill\/SKILL\.md missing frontmatter field: description/,
    );
  });

  it('validation rejects a top-level version even when metadata matches', async () => {
    const tempRoot = await createValidTempRepository();
    await writeFile(
      path.join(tempRoot, 'src/skills/consensus-refine/SKILL.md'),
      `---
name: consensus-refine
description: Test skill
license: MIT
compatibility: codex
version: '0.1.0'
metadata:
  version: '0.1.0'
---
# Consensus Refine
`,
    );

    const result = await validateRepository({ root: tempRoot });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(
      /top-level version is not allowed/i,
    );
  });

  it('validation accepts quoted stable metadata.version as sole authority', async () => {
    const tempRoot = await createValidTempRepository();
    await writeFile(
      path.join(tempRoot, 'src/skills/consensus-refine/SKILL.md'),
      `---
name: consensus-refine
description: Test skill
license: MIT
compatibility: codex
metadata:
  version: '0.1.0'
---
# Consensus Refine
`,
    );

    const result = await validateRepository({ root: tempRoot });
    expect(result.ok, result.errors.join('\n')).toBe(true);
  });

  it('validation rejects conflicting historical-style version fields', async () => {
    const tempRoot = await createValidTempRepository();
    await writeFile(
      path.join(tempRoot, 'src/skills/consensus-refine/SKILL.md'),
      `---
name: consensus-refine
description: Test skill
license: MIT
compatibility: codex
version: '0.2.0'
metadata:
  version: '0.1.0'
---
# Consensus Refine
`,
    );

    const result = await validateRepository({ root: tempRoot });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(
      /top-level version is not allowed/i,
    );
  });

  it('validation rejects malformed or nonstable metadata.version with a clear message', async () => {
    const tempRoot = await createValidTempRepository();
    await writeFile(
      path.join(tempRoot, 'src/skills/consensus-refine/SKILL.md'),
      `---
name: consensus-refine
description: Test skill
license: MIT
compatibility: codex
metadata:
  version: '1.0.0-alpha.1'
---
# Consensus Refine
`,
    );

    const result = await validateRepository({ root: tempRoot });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/quoted stable semver/i);
  });

  it('validation rejects an unquoted metadata.version', async () => {
    const tempRoot = await createValidTempRepository();
    await writeFile(
      path.join(tempRoot, 'src/skills/consensus-refine/SKILL.md'),
      `---
name: consensus-refine
description: Test skill
license: MIT
compatibility: codex
metadata:
  version: 0.1.0
---
# Consensus Refine
`,
    );

    const result = await validateRepository({ root: tempRoot });
    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(
      /metadata\.version must be quoted/i,
    );
  });
});
