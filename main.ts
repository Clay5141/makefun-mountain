// Hands in the game: copies game/ and screenshots/ from this repository into the
// output directory, then writes dossier.json exactly as the vendored make.fun
// library builds it from the copied trees.

import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const repo = process.cwd();
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/** Copies a directory tree, regular files only, preserving relative paths. */
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) copyTree(src, dst);
    else if (entry.isFile()) copyFileSync(src, dst);
    else fail(`${src}: a symbolic link or special file; only plain files and directories are handed in`);
  }
}

function main(): void {
  if (!isFile(join(repo, 'game', 'index.html'))) {
    fail('game/index.html is missing: a game is a directory of static files, its index.html at its root');
  }
  if (!isDirectory(join(repo, 'screenshots'))) {
    fail('screenshots/ is missing: the entry hands in 3 or 4 renders of the game');
  }

  copyTree(join(repo, 'game'), join(output, 'game'));
  copyTree(join(repo, 'screenshots'), join(output, 'screenshots'));

  const dossier = buildDossier(output, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(output, 'dossier.json'), dossier);
}

try {
  main();
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
