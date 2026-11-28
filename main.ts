// The make-minecraft-01 hand-in program (Node 22+, standard library only). The whole game is the
// plain static game/ folder beside this file: index.html plus its ES modules, loaded offline with no
// library and no network call. This program copies game/ and screenshots/ into the output directory
// and writes dossier.json with the vendored make.fun library, which is what the judge reads.
//
// LOCAL DEV: `node serve.ts` serves game/ at http://localhost:8080.
// OUTSIDE THE GRADER: MAKEFUN_OUTPUT_DIR stands in for /output, so run
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });

const shotsSource = join(here, 'screenshots');
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(shotsSource)) cpSync(shotsSource, join(outputDir, 'screenshots'), { recursive: true });

// These caps are the scorer's own limits: one dossier source text of 160 KiB, at most 4 screenshots
// of 256 KiB each, and a game/ of at most 993 files, 48 MiB and 1,000-byte paths. Passing them here
// makes the program refuse an entry the scorer would refuse.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
