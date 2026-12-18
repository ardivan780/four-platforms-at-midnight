// Four Platforms at Midnight — entry point for the make.fun grader.
// Copies the static game and its screenshots to the output directory and
// writes dossier.json with the kit library. Paths resolve relative to this
// file, never the working directory: the grader runs us from elsewhere.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function fail(message: string): never {
  console.error('four-platforms-at-midnight: ' + message);
  process.exit(1);
}

for (const part of ['game', 'screenshots']) {
  if (!existsSync(join(here, part))) fail('missing ' + part + '/ next to main.ts');
}
if (!existsSync(join(here, 'game', 'index.html'))) fail('game/index.html is missing');
const shots = readdirSync(join(here, 'screenshots'))
  .filter(name => /\.(png|jpe?g)$/i.test(name)).sort();
if (shots.length < 3 || shots.length > 4) fail('screenshots/ must hold 3 or 4 images, found ' + shots.length);
for (const shot of shots) {
  const bytes = statSync(join(here, 'screenshots', shot)).size;
  if (bytes > 262144) fail('screenshot ' + shot + ' is ' + bytes + ' bytes, over the 262144 cap');
}

mkdirSync(outputDir, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const target = join(outputDir, part);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(here, part), target, { recursive: true });
}

let dossier: string;
try {
  dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
} catch (err) {
  fail('dossier refused: ' + (err instanceof Error ? err.message : String(err)));
}
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log('four-platforms-at-midnight: wrote game/, ' + shots.length +
  ' screenshots (' + shots.join(', ') + ') and dossier.json (' +
  Buffer.byteLength(dossier) + ' bytes) to ' + outputDir);
