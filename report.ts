// report.ts — gathers every dossier refusal for a directory, not only the first.
// buildDossier stops at its first problem, so this walks the same rules directly and
// then asks buildDossier once more for anything the direct pass does not cover.

import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  DOSSIER_MAX_BYTES,
  DossierError,
  INDEX_HTML,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  readGameTree,
} from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

export interface Refusal {
  /** The cap that refused, or 'game'/'screenshots' when the input itself is at fault. */
  limit: string;
  message: string;
}

const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

function opensWith(bytes: Uint8Array, magic: readonly number[]): boolean {
  if (bytes.length < magic.length) return false;
  return magic.every((value, index) => bytes[index] === value);
}

function push(list: Refusal[], limit: string, message: string): void {
  if (!list.some((entry) => entry.message === message)) list.push({ limit, message });
}

function checkGame(dir: string, caps: DossierCaps, refusals: Refusal[]): void {
  const gameDir = join(dir, 'game');
  let tree;
  try {
    tree = readGameTree(gameDir);
  } catch (err) {
    const limit = err instanceof DossierError && err.limit ? err.limit : 'game';
    push(refusals, limit, (err as Error).message);
    return;
  }

  if (caps.game_max_files !== undefined && tree.count > caps.game_max_files) {
    push(
      refusals,
      'game_max_files',
      `game/: holds ${tree.count} files and directories, over the ${caps.game_max_files} allowed`,
    );
  }
  if (caps.game_max_bytes !== undefined && tree.totalBytes > caps.game_max_bytes) {
    push(
      refusals,
      'game_max_bytes',
      `game/: its files come to ${tree.totalBytes} bytes, over the ${caps.game_max_bytes} allowed`,
    );
  }
  if (caps.game_path_max_bytes !== undefined) {
    for (const file of tree.files) {
      const bytes = Buffer.byteLength(file.path, 'utf8');
      if (bytes > caps.game_path_max_bytes) {
        push(
          refusals,
          'game_path_max_bytes',
          `game/${file.path}: a path of ${bytes} bytes, over the ${caps.game_path_max_bytes} allowed`,
        );
      }
    }
  }

  const index = tree.files.find((file) => file.path === INDEX_HTML);
  if (!index) {
    if (tree.directories.includes(INDEX_HTML)) {
      push(refusals, 'game', 'game/index.html: a directory, not the page');
    } else {
      push(refusals, 'game', 'game/index.html: no such file — a game is a directory of static files, its index.html at its root');
    }
  } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
    push(
      refusals,
      'game',
      `game/index.html: ${index.bytes} bytes, over the ${INDEX_HTML_MAX_BYTES} a page may be`,
    );
  }
}

function checkScreenshots(dir: string, caps: DossierCaps, refusals: Refusal[]): void {
  const shotsDir = join(dir, 'screenshots');
  let stat;
  try {
    stat = lstatSync(shotsDir);
  } catch {
    push(refusals, 'screenshots', 'screenshots/: no such directory — an entry hands in 4 renders of its game');
    return;
  }
  if (!stat.isDirectory()) {
    push(refusals, 'screenshots', 'screenshots: not a directory — an entry hands in 4 renders of its game');
    return;
  }

  let names: string[];
  try {
    names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
  } catch (err) {
    push(refusals, 'screenshots', `screenshots/: cannot be read (${(err as Error).message})`);
    return;
  }
  if (names.length === 0) {
    push(refusals, 'screenshots', 'screenshots/: holds no image — the first by name is the cover');
    return;
  }
  const maxCount = caps.screenshots?.max;
  if (maxCount !== undefined && names.length > maxCount) {
    push(refusals, 'screenshots.max', `screenshots/: holds ${names.length} files, over the ${maxCount} allowed`);
  }
  const maxBytes = caps.screenshots?.max_bytes;
  for (const name of names) {
    if (!IMAGE_NAME.test(name)) {
      push(
        refusals,
        'screenshots',
        `screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`,
      );
      continue;
    }
    const path = join(shotsDir, name);
    const size = lstatSync(path).size;
    if (maxBytes !== undefined && size > maxBytes) {
      push(refusals, 'screenshots.max_bytes', `screenshots/${name} is ${size} bytes, over the ${maxBytes} allowed`);
    }
    const bytes = new Uint8Array(readFileSync(path));
    if (!opensWith(bytes, PNG_MAGIC) && !opensWith(bytes, JPEG_MAGIC)) {
      push(refusals, 'screenshots', `screenshots/${name}: neither a PNG nor a JPEG`);
    }
  }
}

/**
 * Every dossier refusal for `dir` under `caps`, deduplicated. An empty array means the
 * entry should build; a non-empty one is printed as the report and the program exits 1.
 */
export function collectRefusals(dir: string, caps: DossierCaps): Refusal[] {
  const refusals: Refusal[] = [];
  checkGame(dir, caps, refusals);
  checkScreenshots(dir, caps, refusals);

  // Let buildDossier speak for the remaining limits (text cap, dossier size, anything missed).
  try {
    buildDossier(dir, caps);
  } catch (err) {
    const limit = err instanceof DossierError && err.limit ? err.limit : 'dossier';
    push(refusals, limit, (err as Error).message);
  }
  return refusals;
}

export function formatReport(refusals: readonly Refusal[], caps: DossierCaps): string {
  const lines = [
    'Dossier refusals — the entry was not written.',
    `  text_max_bytes ${caps.text_max_bytes} · screenshots ${caps.screenshots?.max ?? '?'} x ${caps.screenshots?.max_bytes ?? '?'} bytes · game_max_files ${caps.game_max_files ?? '?'}`,
    `  dossier max ${DOSSIER_MAX_BYTES} bytes`,
  ];
  for (const refusal of refusals) {
    lines.push(`  [${refusal.limit}] ${refusal.message}`);
  }
  lines.push(`  ${refusals.length} refusal${refusals.length === 1 ? '' : 's'} in total.`);
  return lines.join('\n');
}
