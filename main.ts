// NOVA HARVEST — hand-in program (Node 22+, standard library only).
//
// The game is plain static files under game/ (game/index.html plus its ES
// modules, no build step, no network request). This program copies game/ and
// screenshots/ from beside this file into the output directory and writes
// dossier.json there, using the kit's vendored buildDossier helper.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it as `node /bot/main.ts` with /output already writable,
// twice, and both runs must write the same bytes (this program is fully
// deterministic: it copies files and hashes them, nothing time-based).

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all; a path under game/ over 1000 bytes). game/ counts beside /output's
// own 1000-entry cap together with screenshots/ and dossier.json, so the
// caps below leave that room.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

// A short, human-readable list of what is wrong with the entry directory,
// so a local run shows every problem at once instead of only the first one
// buildDossier stops at. It reads directory listings and each screenshot's
// first bytes only.
function listProblems(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    problems.push('game/ is missing or not a directory (it holds the static game files, index.html at its root)');
    return problems;
  }
  let entries = 0;
  let bytes = 0;
  const walk = (rel: string): void => {
    for (const entry of readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > 1000) problems.push(`game/${path} has a path over 1000 bytes`);
      const full = join(gameDir, path);
      const stat = lstatSync(full);
      if (stat.isDirectory()) walk(path);
      else if (stat.isFile()) bytes += stat.size;
      else problems.push(`game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  };
  walk('');
  if (entries > 993) problems.push(`game/ holds ${entries} files and directories (max 993)`);
  if (bytes > 50331648) problems.push(`game/ files come to ${bytes} bytes (max 50331648)`);
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) problems.push('game/index.html is missing (the page a browser opens)');
  else if (lstatSync(indexPath).size > 1048576) problems.push('game/index.html is over 1 MiB');

  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) {
    problems.push('screenshots/ is missing or not a directory (it holds 3 or 4 PNG or JPEG screenshots; the first by name is the cover)');
    return problems;
  }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length < 3) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
  if (shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (max 4)`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name} has a name outside letters, digits and . _ -`);
      continue;
    }
    const full = join(shotsDir, name);
    if (lstatSync(full).size > 262144) problems.push(`screenshots/${name} is over 256 KiB`);
    const head = readFileSync(full).subarray(0, 8);
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = listProblems(outDir);
  const lines = [
    'no dossier.json written: buildDossier refuses this entry',
    ...problems.map((p) => `  - ${p}`),
    `  (buildDossier stopped at the first it met: ${err.message})`,
  ];
  fail(lines.join('\n'));
}

console.log(`main.ts: wrote ${outDir}/dossier.json (+ game/ and screenshots/)`);
