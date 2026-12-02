// Bloomkeeper v2 hand-in program (authored for this entry).
// Copies game/ and screenshots/ to the output directory and writes the
// dossier the judge reads, then verifies its own output before exiting.

import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Copy a tree file by file as fresh writes, returning the file count.
function copyTree(srcDir: string, dstDir: string): number {
  mkdirSync(dstDir, { recursive: true });
  let count = 0;
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const src = join(srcDir, entry.name);
    const dst = join(dstDir, entry.name);
    if (entry.isDirectory()) {
      count += copyTree(src, dst);
    } else if (entry.isFile()) {
      writeFileSync(dst, readFileSync(src));
      count += 1;
    }
  }
  return count;
}

function fail(message: string): never {
  throw new Error(`Bloomkeeper hand-in check failed: ${message}`);
}

function main(): void {
  const gameFiles = copyTree(join(repoDir, 'game'), join(outDir, 'game'));
  const shotFiles = copyTree(join(repoDir, 'screenshots'), join(outDir, 'screenshots'));
  if (gameFiles === 0) fail('game/ copied no files');
  if (!existsSync(join(outDir, 'game', 'index.html'))) fail('game/index.html missing from output');
  if (shotFiles < 3 || shotFiles > 4) fail(`expected 3-4 screenshots, copied ${shotFiles}`);

  const dossier = buildDossier(outDir, CAPS);
  const parsed = JSON.parse(new TextDecoder().decode(dossier)) as {
    images?: unknown[];
    text?: string;
  };
  if (!Array.isArray(parsed.images) || parsed.images.length !== shotFiles) {
    fail('dossier image count does not match the screenshots copied');
  }
  if (typeof parsed.text !== 'string' || !parsed.text.includes('## Game')) {
    fail('dossier text is missing its Game block');
  }
  if (!parsed.text.includes('game/index.html') && !parsed.text.includes('index.html')) {
    fail('dossier text does not name the game page');
  }

  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  // Determinism self-check: rebuilding from the same output must match.
  const rebuilt = buildDossier(outDir, CAPS);
  const written = readFileSync(dossierPath);
  if (written.length !== rebuilt.length || !written.equals(Buffer.from(rebuilt))) {
    fail('dossier rebuild differs from the dossier written');
  }
  console.log(`dossier written: ${dossier.length} bytes, ${shotFiles} screenshots, ${gameFiles} game files`);
}

main();
