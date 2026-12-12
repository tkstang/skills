import { readFileSync } from 'node:fs';

export function generatedRoots(path: string | undefined): string[] {
  if (!path) throw new Error('Expected the generated output list');
  const roots = readFileSync(path, 'utf8').split('\n');
  if (roots.at(-1) === '') roots.pop();
  if (!roots.length || roots.some((root) => !root || root.includes('\r'))) {
    throw new Error('Empty or malformed generated output list');
  }
  return roots;
}
