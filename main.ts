// main.ts — the hand-in program. Copies game/ and screenshots/ to MAKEFUN_OUTPUT_DIR,
// collects every dossier refusal (all of them, not just the first), and only then writes
// dossier.json with the vendored buildDossier.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import { DOSSIER_CAPS } from './caps.ts';
import { collectRefusals, formatReport } from './report.ts';

const here = import.meta.dirname;
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// Never let the output directory overlap the sources it is copied from.
if (outDir === here) fail('refusing to use the repository root as the output directory');
const relativeToGame = relative(join(here, 'game'), outDir);
if (relativeToGame === '' || (!relativeToGame.startsWith('..') && !relativeToGame.startsWith(sep))) {
  fail('refusing to write the output inside game/');
}

function copyTree(name: string): void {
  const source = join(here, name);
  if (!existsSync(source) || !statSync(source).isDirectory()) {
    fail(`${name}/ is missing from the repository`);
  }
  const destination = join(outDir, name);
  rmSync(destination, { recursive: true, force: true });
  cpSync(source, destination, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

const refusals = collectRefusals(outDir, DOSSIER_CAPS);
if (refusals.length > 0) {
  console.error(formatReport(refusals, DOSSIER_CAPS));
  process.exit(1);
}

let dossier: Uint8Array;
try {
  dossier = buildDossier(outDir, DOSSIER_CAPS);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(formatReport(collectRefusals(outDir, DOSSIER_CAPS), DOSSIER_CAPS));
    process.exit(1);
  }
  throw err;
}

writeFileSync(join(outDir, 'dossier.json'), dossier);
const summary = JSON.parse(new TextDecoder().decode(dossier)) as {
  schema: string;
  images: { name: string; media_type: string }[];
  text: string;
};
const textBytes = Buffer.byteLength(summary.text, 'utf8');
console.log(`wrote ${join(outDir, 'dossier.json')}`);
console.log(`  schema ${summary.schema}`);
console.log(`  images ${summary.images.length}: ${summary.images.map((image) => image.name).join(', ')}`);
console.log(`  dossier text ${textBytes} / ${DOSSIER_CAPS.text_max_bytes} bytes, file ${dossier.length} bytes`);
