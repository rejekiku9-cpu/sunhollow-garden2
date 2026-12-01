// caps.ts — the bounty's dossier caps, gathered in one place.
// These are exactly the values the scorer's gate.json hands buildDossier:
// the text budget, four screenshots under 256 KiB each, and the game tree limits.

import type { DossierCaps } from './vendor/makefun-game.ts';

export const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
