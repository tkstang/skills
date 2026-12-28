import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const repoRoot = new URL('../..', import.meta.url);

const plugins = [
  {
    name: 'consensus',
    version: '0.2.15',
    description:
      'Consensus create, decide, plan, refine, evaluate, review, panel, phone-a-friend, delegate, observer, and observer-collab skills for deliberation, bounded review, consultation, task delegation, and observation.',
    skills: [
      'create',
      'decide',
      'delegate',
      'evaluate',
      'observer',
      'observer-collab',
      'panel',
      'phone-a-friend',
      'plan',
      'refine',
      'review',
    ],
    permissionDeclaration: 'verified',
    permissionEvidence: /verified .*2026-06-20/i,
  },
  {
    name: 'session',
    version: '0.9.10',
    description:
      'Session alignment, status, debriefs, option explanations, necessity checks, next steps, catch-up briefings, keep-it-moving continuation, reorientation, handoffs, messaging, transcript workflows, evidence searches across sessions, retrospective review, and Session Toolkit CLI guidance.',
    skills: [
      'align',
      'catch-up',
      'debrief',
      'evidence-search',
      'explain-options',
      'export-transcript',
      'fork-to-destination',
      'handoff',
      'kim',
      'messaging',
      'must-we',
      'next-steps',
      'reorient',
      'retro',
      'search',
      'seshtk-cli',
      'sitrep',
    ],
    permissionDeclaration: 'unverified',
    permissionEvidence: /isolated export execution.*live provider.*unverified/i,
  },
] as const;

const providers = ['claude', 'cursor', 'codex'] as const;

async function readJson(relativePath: string) {
  return JSON.parse(await readFile(new URL(relativePath, repoRoot), 'utf8'));
}

describe('plugin-manifests', () => {
  it('declares both complete plugins across every provider surface', async () => {
    for (const plugin of plugins) {
      const pluginRoot = new URL(
        `../../plugins/${plugin.name}/`,
        import.meta.url,
      );
      expect(
        (
          await readdir(new URL('skills/', pluginRoot), {
            withFileTypes: true,
          })
        )
          .filter((entry) => entry.isDirectory())
          .map((entry) => entry.name)
          .toSorted(),
      ).toEqual([...plugin.skills]);

      for (const provider of providers) {
        const manifestPath = `plugins/${plugin.name}/.${provider}-plugin/plugin.json`;
        const manifest = await readJson(manifestPath);
        expect(manifest.name, `${plugin.name}/${provider} name`).toBe(
          plugin.name,
        );
        expect(manifest.version, `${plugin.name}/${provider} version`).toBe(
          plugin.version,
        );
        expect(manifest.author, `${plugin.name}/${provider} author`).toEqual({
          name: 'Thomas Stang',
        });
        expect(manifest.description).toBe(plugin.description);

        if (provider === 'codex') {
          expect(manifest.skills).toBe('./skills/');
        } else {
          expect('skills' in manifest).toBe(false);
        }

        for (const skill of plugin.skills) {
          const relativeSkillPath = `./skills/${skill}`;
          expect(relativeSkillPath.includes('..')).toBe(false);
          const resolvedSkillPath = path.resolve(
            (pluginRoot as URL).pathname,
            relativeSkillPath,
          );
          expect(
            resolvedSkillPath.startsWith(
              path.resolve((pluginRoot as URL).pathname),
            ),
          ).toBe(true);
          expect((await stat(resolvedSkillPath)).isDirectory()).toBe(true);
        }

        expect(manifest.metadata?.permission_declaration).toBe(
          plugin.permissionDeclaration,
        );
        expect(
          manifest.metadata?.permission_verification?.join('\n') ?? '',
        ).toMatch(plugin.permissionEvidence);
        expect(JSON.stringify(manifest.metadata)).not.toMatch(
          /provisional|before v0\.1 tagging|release_checklist/i,
        );
      }
    }
  });

  // Codex ignores a default prompt longer than 128 characters and accepts at
  // most three (root AGENTS.md).
  it('keeps every Codex default prompt within the Codex limits', async () => {
    for (const plugin of plugins) {
      const manifest = await readJson(
        `plugins/${plugin.name}/.codex-plugin/plugin.json`,
      );
      const prompts = (manifest.interface?.defaultPrompt ?? [])
        .map((prompt: string) => prompt.replace(/\s+/g, ' ').trim())
        .filter(Boolean);

      expect(prompts.length, plugin.name).toBeLessThanOrEqual(3);
      for (const prompt of prompts) {
        expect(prompt.length, `${plugin.name}: ${prompt}`).toBeLessThanOrEqual(
          128,
        );
      }
    }
  });

  it('codex manifests include plugin-specific runtime interface metadata', async () => {
    const consensus = await readJson(
      'plugins/consensus/.codex-plugin/plugin.json',
    );
    expect(consensus.interface?.displayName).toBe('Consensus');
    expect(JSON.stringify(consensus.interface)).toMatch(/decide/i);
    expect(JSON.stringify(consensus.interface)).toMatch(/phone-a-friend/i);
    expect(JSON.stringify(consensus.interface)).toMatch(/review/i);
    expect(JSON.stringify(consensus.interface)).toMatch(/observer-collab/i);

    const session = await readJson('plugins/session/.codex-plugin/plugin.json');
    expect(session.interface?.displayName).toBe('Session');
    expect(session.interface?.developerName).toBe('Thomas Stang');
    expect(session.interface?.category).toBe('Coding');
    expect(session.interface?.capabilities).toEqual([
      'Interactive',
      'Read',
      'Write',
    ]);
    expect(JSON.stringify(session.interface)).toMatch(/export/i);
    expect(JSON.stringify(session.interface)).toMatch(/fork/i);
  });
});
