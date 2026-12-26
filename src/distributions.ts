import type { DistributionDeclaration } from '../scripts/lib/packaging.js';

export interface PluginReleaseTarget {
  name: string;
  providerManifests: readonly string[];
  marketplaceManifests: readonly string[];
}

// Plugin release versions are separate from canonical skill versions. Keep
// the provider and catalog surfaces together so release and validation tooling
// can select one plugin without rewriting another plugin or its member skills.
export const pluginReleaseTargets: readonly PluginReleaseTarget[] = [
  {
    name: 'consensus',
    providerManifests: [
      'plugins/consensus/.claude-plugin/plugin.json',
      'plugins/consensus/.cursor-plugin/plugin.json',
      'plugins/consensus/.codex-plugin/plugin.json',
    ],
    marketplaceManifests: [
      '.claude-plugin/marketplace.json',
      '.cursor-plugin/marketplace.json',
      '.agents/plugins/marketplace.json',
    ],
  },
  {
    name: 'session',
    providerManifests: [
      'plugins/session/.claude-plugin/plugin.json',
      'plugins/session/.cursor-plugin/plugin.json',
      'plugins/session/.codex-plugin/plugin.json',
    ],
    marketplaceManifests: [
      '.claude-plugin/marketplace.json',
      '.cursor-plugin/marketplace.json',
      '.agents/plugins/marketplace.json',
    ],
  },
];

// Authored owners declare their installation targets here as they migrate
// under src/skills. Generated payloads remain derivative build output.
export const distributions: readonly DistributionDeclaration[] = [
  {
    owner: 'babysit-pr',
    source: 'src/skills/babysit-pr',
    targets: [
      { kind: 'standalone', name: 'babysit-pr', output: 'skills/babysit-pr' },
    ],
  },
  {
    owner: 'land-pr',
    source: 'src/skills/land-pr',
    requiredSkills: [
      {
        name: 'babysit-pr',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/babysit-pr',
      },
    ],
    optionalSkills: [
      {
        name: 'consensus-review',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/consensus-review',
      },
    ],
    targets: [
      { kind: 'standalone', name: 'land-pr', output: 'skills/land-pr' },
    ],
  },
  {
    owner: 'align',
    source: 'src/skills/align',
    targets: [
      {
        kind: 'standalone',
        name: 'align',
        output: 'skills/align',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'align',
        output: 'plugins/session/skills/align',
      },
    ],
  },
  {
    owner: 'author-skill',
    source: 'src/skills/author-skill',
    targets: [
      {
        kind: 'standalone',
        name: 'author-skill',
        output: 'skills/author-skill',
      },
    ],
  },
  {
    owner: 'consensus-review',
    source: 'src/skills/consensus-review',
    allowedSourceRoots: [
      'src/plugins/consensus/config',
      'src/plugins/consensus/provider-cli',
      'src/plugins/consensus/shared',
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'consensus-review',
        output: 'skills/consensus-review',
      },
      {
        kind: 'plugin',
        plugin: 'consensus',
        name: 'review',
        output: 'plugins/consensus/skills/review',
      },
    ],
  },
  ...(['create', 'decide', 'evaluate', 'panel', 'plan', 'refine'] as const).map(
    (name) => ({
      owner: `consensus-${name}`,
      source: `src/skills/consensus-${name}`,
      allowedSourceRoots: ['src/plugins/consensus'],
      targets: [
        {
          kind: 'plugin' as const,
          plugin: 'consensus',
          name,
          output: `plugins/consensus/skills/${name}`,
        },
      ],
    }),
  ),
  {
    owner: 'phone-a-friend',
    source: 'src/skills/phone-a-friend',
    allowedSourceRoots: ['src/plugins/consensus'],
    targets: [
      {
        kind: 'standalone',
        name: 'phone-a-friend',
        output: 'skills/phone-a-friend',
      },
      {
        kind: 'plugin',
        plugin: 'consensus',
        name: 'phone-a-friend',
        output: 'plugins/consensus/skills/phone-a-friend',
      },
    ],
  },
  {
    owner: 'consensus-delegate',
    source: 'src/skills/consensus-delegate',
    allowedSourceRoots: ['src/plugins/consensus'],
    targets: [
      {
        kind: 'standalone',
        name: 'delegate',
        output: 'skills/delegate',
      },
      {
        kind: 'plugin',
        plugin: 'consensus',
        name: 'delegate',
        output: 'plugins/consensus/skills/delegate',
      },
    ],
  },
  {
    owner: 'complexity-review',
    source: 'src/skills/complexity-review',
    targets: [
      {
        kind: 'standalone',
        name: 'complexity-review',
        output: 'skills/complexity-review',
      },
    ],
  },
  {
    owner: 'must-we',
    source: 'src/skills/must-we',
    optionalSkills: [
      {
        name: 'complexity-review',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/complexity-review',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'must-we',
        output: 'skills/must-we',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'must-we',
        output: 'plugins/session/skills/must-we',
      },
    ],
  },
  {
    owner: 'debrief',
    source: 'src/skills/debrief',
    optionalSkills: [
      {
        name: 'next-steps',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/next-steps',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'debrief',
        output: 'skills/debrief',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'debrief',
        output: 'plugins/session/skills/debrief',
      },
    ],
  },
  {
    owner: 'next-steps',
    source: 'src/skills/next-steps',
    targets: [
      {
        kind: 'standalone',
        name: 'next-steps',
        output: 'skills/next-steps',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'next-steps',
        output: 'plugins/session/skills/next-steps',
      },
    ],
  },
  {
    owner: 'explain-options',
    source: 'src/skills/explain-options',
    targets: [
      {
        kind: 'standalone',
        name: 'explain-options',
        output: 'skills/explain-options',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'explain-options',
        output: 'plugins/session/skills/explain-options',
      },
    ],
  },
  {
    owner: 'catch-up',
    source: 'src/skills/catch-up',
    targets: [
      {
        kind: 'standalone',
        name: 'catch-up',
        output: 'skills/catch-up',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'catch-up',
        output: 'plugins/session/skills/catch-up',
      },
    ],
  },
  {
    owner: 'kim',
    source: 'src/skills/kim',
    optionalSkills: [
      {
        name: 'sitrep',
        installUrl: 'https://github.com/tkstang/skills/tree/main/skills/sitrep',
      },
      {
        name: 'debrief',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/debrief',
      },
      {
        name: 'next-steps',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/next-steps',
      },
      {
        name: 'explain-options',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/explain-options',
      },
      {
        name: 'must-we',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/must-we',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'kim',
        output: 'skills/kim',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'kim',
        output: 'plugins/session/skills/kim',
      },
    ],
  },
  {
    owner: 'sitrep',
    source: 'src/skills/sitrep',
    optionalSkills: [
      {
        name: 'next-steps',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/next-steps',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'sitrep',
        output: 'skills/sitrep',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'sitrep',
        output: 'plugins/session/skills/sitrep',
      },
    ],
  },
  {
    owner: 'seshtk-cli',
    source: 'src/skills/seshtk-cli',
    targets: [
      {
        kind: 'standalone',
        name: 'seshtk-cli',
        output: 'skills/seshtk-cli',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'seshtk-cli',
        output: 'plugins/session/skills/seshtk-cli',
      },
    ],
  },
  {
    owner: 'session-handoff',
    source: 'src/skills/session-handoff',
    optionalSkills: [
      {
        name: 'session-observer',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-observer',
      },
      {
        name: 'session-export-transcript',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-export-transcript',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'session-handoff',
        output: 'skills/session-handoff',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'handoff',
        output: 'plugins/session/skills/handoff',
      },
    ],
  },
  {
    owner: 'session-observer',
    source: 'src/skills/session-observer',
    allowedSourceRoots: ['src/shared/transcript'],
    targets: [
      {
        kind: 'standalone',
        name: 'session-observer',
        output: 'skills/session-observer',
      },
      {
        kind: 'plugin',
        plugin: 'consensus',
        name: 'observer',
        output: 'plugins/consensus/skills/observer',
      },
    ],
  },
  {
    owner: 'agent-messaging',
    source: 'src/skills/agent-messaging',
    allowedSourceRoots: ['src/shared/collaboration'],
    targets: [
      {
        kind: 'standalone',
        name: 'agent-messaging',
        output: 'skills/agent-messaging',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'messaging',
        output: 'plugins/session/skills/messaging',
      },
    ],
  },
  {
    owner: 'session-retro',
    source: 'src/skills/session-retro',
    requiredSkills: [
      {
        name: 'session-export-transcript',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-export-transcript',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'session-retro',
        output: 'skills/session-retro',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'retro',
        output: 'plugins/session/skills/retro',
      },
    ],
  },
  {
    owner: 'reorient',
    source: 'src/skills/reorient',
    requiredSkills: [
      {
        name: 'session-export-transcript',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-export-transcript',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'reorient',
        output: 'skills/reorient',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'reorient',
        output: 'plugins/session/skills/reorient',
      },
    ],
  },
  {
    owner: 'session-observer-collab',
    source: 'src/skills/session-observer-collab',
    allowedSourceRoots: [
      'src/skills/session-observer',
      'src/shared/collaboration',
      'src/shared/transcript',
    ],
    requiredSkills: [
      {
        name: 'session-observer',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-observer',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'session-observer-collab',
        output: 'skills/session-observer-collab',
      },
      {
        kind: 'plugin',
        plugin: 'consensus',
        name: 'observer-collab',
        output: 'plugins/consensus/skills/observer-collab',
      },
    ],
  },
  {
    owner: 'session-export-transcript',
    source: 'src/skills/session-export-transcript',
    allowedSourceRoots: ['src/shared/transcript'],
    targets: [
      {
        kind: 'standalone',
        name: 'session-export-transcript',
        output: 'skills/session-export-transcript',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'export-transcript',
        output: 'plugins/session/skills/export-transcript',
      },
    ],
  },
  {
    owner: 'session-fork-to-destination',
    source: 'src/skills/session-fork-to-destination',
    allowedSourceRoots: [
      'src/skills/session-export-transcript',
      'src/skills/session-observer',
      'src/shared/transcript',
    ],
    optionalSkills: [
      {
        name: 'session-observer',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-observer',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'session-fork-to-destination',
        output: 'skills/session-fork-to-destination',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'fork-to-destination',
        output: 'plugins/session/skills/fork-to-destination',
      },
    ],
  },
  {
    owner: 'session-evidence-search',
    source: 'src/skills/session-evidence-search',
    optionalSkills: [
      {
        name: 'session-search',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-search',
      },
      {
        name: 'session-retro',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-retro',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'session-evidence-search',
        output: 'skills/session-evidence-search',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'evidence-search',
        output: 'plugins/session/skills/evidence-search',
      },
    ],
  },
  {
    owner: 'session-search',
    source: 'src/skills/session-search',
    allowedSourceRoots: [
      'src/shared/transcript',
      'src/skills/session-export-transcript',
    ],
    optionalSkills: [
      {
        name: 'session-observer',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-observer',
      },
      {
        name: 'session-export-transcript',
        installUrl:
          'https://github.com/tkstang/skills/tree/main/skills/session-export-transcript',
      },
    ],
    targets: [
      {
        kind: 'standalone',
        name: 'session-search',
        output: 'skills/session-search',
      },
      {
        kind: 'plugin',
        plugin: 'session',
        name: 'search',
        output: 'plugins/session/skills/search',
      },
    ],
  },
];

// Clean-break enforcement, not compatibility: these renamed-away output paths
// must never reappear. The build removes them and `--check` fails if they exist.
// No alias, redirect, wrapper, or generated payload is produced for them.
export const obsoleteDistributionOutputs = Object.freeze([
  'skills/export-session-transcript',
  'skills/coding-session-handoff',
]);
