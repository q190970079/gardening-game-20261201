// Bloomkeeper hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (open game/index.html in a
// desktop browser and it plays offline). This program is what the grader
// runs: it copies game/ and screenshots/ beside this file into the output
// directory and writes dossier.json there with the vendored make.fun
// library, so the judge receives the exact game, its four screenshots and
// the source outline in one deterministic package. Running it twice writes
// the same bytes: nothing here reads the clock, the network or randomness.
//
// Locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Authored pre-flight: fail loudly here, with the fix named, rather than
// hand the grader a package its gate would refuse silently.
function preflight(): string[] {
  const problems: string[] = [];
  const indexHtml = join(here, 'game', 'index.html');
  if (!existsSync(indexHtml)) problems.push('game/index.html is missing: the game page must sit at game/index.html');
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing: Bloomkeeper ships four screenshots');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort();
    if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images: the bounty takes 3 or 4`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes: each screenshot may be at most 262144`);
    }
  }
  if (!existsSync(join(here, 'vendor', 'makefun-game.ts'))) problems.push('vendor/makefun-game.ts is missing: copy it from the kit unchanged');
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts pre-flight: ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

  // The scorer's caps for this bounty: four screenshots of at most 256 KiB,
  // game/ within 993 entries and 48 MiB, paths within 1000 bytes.
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    const shotCount = readdirSync(join(out, 'screenshots')).length;
    console.log(`Bloomkeeper handed in: game/, ${shotCount} screenshots and dossier.json written to ${out}`);
  } catch (err) {
    console.error(`main.ts: no dossier.json written: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}
