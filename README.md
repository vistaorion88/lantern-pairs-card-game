# lantern-pairs-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/vistaorion88/lantern-pairs-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/vistaorion88/lantern-pairs-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Lantern Pairs** — an original card game against the Lantern Keeper, drawn
entirely with canvas code (no image files, no libraries, fully offline).
The deck holds 44 cards: four lantern suits — Ember, Gold, Jade and Violet,
each with its own lantern silhouette — ranked 1–10, plus four Sky Lantern
wilds. On your turn, play a card that **matches the active suit** or **pairs
the centre card's rank** (+15), light a **Festival 10** (+10), or play a Sky
Lantern to call the suit yourself. Scoring on consecutive turns builds a
x2 / x3 combo; drawing breaks it. Empty your hand for a +20 bonus. Three
rounds decide the match, with a star rating for a win.

Three Keeper personalities: Gentle plays loosely and sometimes draws,
Classic always takes its best immediate play, Fierce saves wilds, denies
pairs and guards its suit depth. Playable cards glow (hints can be turned
off), cards fly to the centre with particle bursts and floating scores, and
every sound is synthesized with WebAudio — plucked-string plays, pair
chimes, a festival arpeggio. Mouse, touch and keyboard (1–8 or arrows +
Enter to play, D draw, H hints, M sound, R restart). Every shuffle comes
from a seeded RNG shown on screen, so any match replays exactly.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# or just open game/index.html in a desktop browser
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # seeded verification + dossier
```

`main.ts` simulates 180 seeded matches (60 per difficulty) through the same
pure logic module the browser game uses, prints a showcase match log, then
copies `game/` and `screenshots/` to the output directory and writes
`dossier.json`. It is deterministic: two runs produce identical output.

---

<sub>Entered on [make.fun](https://make.fun/?ref=mellow-heron-98-6895&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
