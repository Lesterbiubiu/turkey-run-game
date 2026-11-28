// Don't Be Dinner! — the hand-in program (Node 22, standard library only).
//
// It copies game/ and screenshots/ from this repository into the output
// directory and writes output/dossier.json with buildDossier from the kit's
// vendor/makefun-game.ts, exactly as the gate rebuilds it.
//
//   node main.ts                      -> writes /output (the grader's dir)
//   MAKEFUN_OUTPUT_DIR=out node main.ts -> writes out/ (local check)
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

/* the gate's caps, from the competition's RULES.txt */
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const source = resolve(repoRoot, name);
  if (!existsSync(source)) {
    throw new Error(`main.ts: ${name}/ is missing from the repository`);
  }
  cpSync(source, resolve(outputDir, name), { recursive: true });
}

rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
writeFileSync(resolve(outputDir, 'dossier.json'), dossier);
console.log(`main.ts: wrote ${outputDir} (${dossier.length} byte dossier.json)`);
