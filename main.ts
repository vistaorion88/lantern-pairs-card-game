// Lantern Pairs — entrypoint (Node 22, standard library only).
//
// Two jobs, both deterministic:
//   1. Prove the game logic: simulate seeded matches at every difficulty
//      with the exact pure logic the browser game uses, and fail loudly if
//      a match does not finish or a deck is malformed.
//   2. Hand the game in: copy game/ and screenshots/ beside this file to
//      /output (MAKEFUN_OUTPUT_DIR outside the grader) and write
//      /output/dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Run it:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it: node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';
// @ts-ignore -- plain JS module shared with the browser game
import { buildDeck, simulateMatch, DIFFICULTIES } from './game/src/logic.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---- 1. deterministic self-check -------------------------------------------

const deck = buildDeck();
const unique = new Set(deck.map((c: { id: string }) => c.id));
if (deck.length !== 44 || unique.size !== 44) {
  console.error(`deck check failed: ${deck.length} cards, ${unique.size} unique`);
  process.exit(1);
}
console.log('Lantern Pairs self-check');
console.log(`deck: 44 cards (4 suits x 1-10 + 4 Sky Lantern wilds), all unique`);

for (const difficulty of DIFFICULTIES as string[]) {
  let youWins = 0;
  let keeperWins = 0;
  let draws = 0;
  let youTotal = 0;
  let keeperTotal = 0;
  const seeds = 60;
  for (let i = 0; i < seeds; i++) {
    const seed = 20261218 + i * 7919;
    const match = simulateMatch(seed, difficulty);
    if (match.screen !== 'gameOver' || !match.winner) {
      console.error(`match did not finish: difficulty=${difficulty} seed=${seed}`);
      process.exit(1);
    }
    if (match.winner === 'you') youWins++;
    else if (match.winner === 'ai') keeperWins++;
    else draws++;
    youTotal += match.scores.you;
    keeperTotal += match.scores.ai;
  }
  console.log(
    `${difficulty}: ${seeds} seeded matches finished, ` +
      `heuristic ${youWins}W / keeper ${keeperWins}W / ${draws}D, ` +
      `average score ${Math.round(youTotal / seeds)}-${Math.round(keeperTotal / seeds)}`,
  );
}

// One full match log, so the dossier reader can see a real game unfold.
const showcase = simulateMatch(20261218, 'classic');
console.log(`showcase match seed 20261218 (classic): you ${showcase.scores.you}, keeper ${showcase.scores.ai}, winner ${showcase.winner}`);
for (const line of showcase.log.slice(0, 14) as string[]) console.log(`  ${line}`);
console.log(`  ... ${showcase.log.length} log lines in all`);

// ---- 2. hand the game in -----------------------------------------------------

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(`dossier written to ${join(out, 'dossier.json')}`);
