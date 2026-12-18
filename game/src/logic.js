// Lantern Pairs — pure game logic. No DOM, no Math.random: every shuffle and
// every AI choice flows from a seeded RNG, so a seed always replays the same
// match in the browser, in main.ts and in the verification harness.

export const SUITS = [
  { id: 'ember', name: 'Ember', color: '#e5484d', deep: '#8f1d2c', glow: '#ffb3a7', shape: 'round' },
  { id: 'gold', name: 'Gold', color: '#f2b234', deep: '#9a6210', glow: '#ffe3a3', shape: 'oval' },
  { id: 'jade', name: 'Jade', color: '#2fbfa5', deep: '#0f6e5c', glow: '#a7f0dd', shape: 'diamond' },
  { id: 'violet', name: 'Violet', color: '#9b6dd6', deep: '#56308f', glow: '#ddc7ff', shape: 'star' },
];

export const WILD_RANK = 0; // a Sky Lantern: playable on anything, picks the suit
export const HAND_SIZE = 5;
export const ROUNDS = 3;
export const MAX_TURNS_PER_ROUND = 44;
export const PAIR_BONUS = 15; // same rank as the centre card: a "pair"
export const FESTIVAL_BONUS = 10; // playing a 10 lights the festival string
export const EMPTY_HAND_BONUS = 20;
export const DIFFICULTIES = ['gentle', 'classic', 'fierce'];

// mulberry32: tiny, fast, good enough for shuffling a 44-card deck.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// 40 suit cards (4 suits x ranks 1..10) plus 4 Sky Lantern wilds.
export function buildDeck() {
  const deck = [];
  for (let suit = 0; suit < 4; suit++) {
    for (let rank = 1; rank <= 10; rank++) {
      deck.push({ id: `${SUITS[suit].id}-${rank}`, suit, rank });
    }
  }
  for (let i = 0; i < 4; i++) deck.push({ id: `sky-${i}`, suit: -1, rank: WILD_RANK });
  return deck;
}

export const isWild = (card) => card.rank === WILD_RANK;
export const cardLabel = (card) =>
  isWild(card) ? 'Sky Lantern' : `${card.rank} of ${SUITS[card.suit].name}`;

// A card may be played on the centre pile when it is wild, matches the active
// suit, or pairs the centre rank.
export function isPlayable(card, centre, activeSuit) {
  if (isWild(card)) return true;
  if (card.suit === activeSuit) return true;
  return !isWild(centre) && card.rank === centre.rank;
}

export function playableIndexes(hand, centre, activeSuit) {
  const out = [];
  hand.forEach((card, i) => {
    if (isPlayable(card, centre, activeSuit)) out.push(i);
  });
  return out;
}

// Points a play earns before the combo multiplier.
export function basePoints(card, centre) {
  if (isWild(card)) return 12;
  let pts = card.rank;
  if (!isWild(centre) && card.rank === centre.rank) pts += PAIR_BONUS;
  if (card.rank === 10) pts += FESTIVAL_BONUS;
  return pts;
}

// Combo: scoring on consecutive own turns multiplies x2, then x3 (capped).
export const comboMultiplier = (streak) => Math.min(3, 1 + streak);

export function createMatch(seed, difficulty = 'classic') {
  const state = {
    seed: seed >>> 0,
    difficulty: DIFFICULTIES.includes(difficulty) ? difficulty : 'classic',
    screen: 'title', // title | play | wild | roundEnd | gameOver
    round: 1,
    scores: { you: 0, ai: 0 },
    roundScores: { you: 0, ai: 0 },
    roundWins: { you: 0, ai: 0 },
    streaks: { you: 0, ai: 0 },
    hands: { you: [], ai: [] },
    drawPile: [],
    centre: null,
    activeSuit: 0,
    turn: 'you',
    turnCount: 0,
    passes: 0,
    lastPlay: null, // {who, card, points, pair, festival, wildSuit}
    message: '',
    log: [],
    winner: null,
    stars: 0,
    selected: 0,
    hintOn: true,
    muted: false,
    pendingWild: null, // hand index awaiting a suit choice
    roundSummary: null,
  };
  startRound(state, 1);
  state.screen = 'title';
  return state;
}

export function startRound(state, round) {
  const rng = makeRng((state.seed ^ Math.imul(round, 0x9e3779b9)) >>> 0);
  let deck = shuffle(buildDeck(), rng);
  state.round = round;
  state.roundScores = { you: 0, ai: 0 };
  state.streaks = { you: 0, ai: 0 };
  state.hands = { you: deck.slice(0, HAND_SIZE), ai: deck.slice(HAND_SIZE, HAND_SIZE * 2) };
  deck = deck.slice(HAND_SIZE * 2);
  // The opening centre card is never a wild, so the first suit is unambiguous.
  const openAt = deck.findIndex((c) => !isWild(c));
  state.centre = deck[openAt];
  deck.splice(openAt, 1);
  state.drawPile = deck;
  state.activeSuit = state.centre.suit;
  state.turn = round % 2 === 1 ? 'you' : 'ai';
  state.turnCount = 0;
  state.passes = 0;
  state.lastPlay = null;
  state.pendingWild = null;
  state.selected = 0;
  state.message =
    state.turn === 'you'
      ? `Round ${round}: match the ${SUITS[state.activeSuit].name} suit or the ${state.centre.rank}.`
      : `Round ${round}: the Lantern Keeper opens.`;
  state.log.push(`round ${round} opens on ${cardLabel(state.centre)}, ${state.turn} to play`);
  return state;
}

function other(who) {
  return who === 'you' ? 'ai' : 'you';
}

function finishRound(state, reason) {
  const you = state.roundScores.you;
  const ai = state.roundScores.ai;
  if (you > ai) state.roundWins.you++;
  else if (ai > you) state.roundWins.ai++;
  state.roundSummary = { round: state.round, you, ai, reason };
  state.log.push(`round ${state.round} ends (${reason}): you ${you}, keeper ${ai}`);
  if (state.round >= ROUNDS) {
    state.screen = 'gameOver';
    state.winner = state.scores.you > state.scores.ai ? 'you' : state.scores.you < state.scores.ai ? 'ai' : 'draw';
    const margin = Math.abs(state.scores.you - state.scores.ai);
    state.stars = state.winner !== 'you' ? 0 : margin >= 150 ? 3 : margin >= 60 ? 2 : 1;
    state.message =
      state.winner === 'you'
        ? 'Your lanterns outshine the Keeper!'
        : state.winner === 'ai'
          ? 'The Keeper keeps the brightest lanterns tonight.'
          : 'Two strings of lanterns, equally bright.';
  } else {
    state.screen = 'roundEnd';
    state.message = `Round ${state.round} lit: you ${you} — Keeper ${ai}.`;
  }
}

function maybeFinishRound(state) {
  if (state.hands.you.length === 0 || state.hands.ai.length === 0) {
    const who = state.hands.you.length === 0 ? 'you' : 'ai';
    state.scores[who] += EMPTY_HAND_BONUS;
    state.roundScores[who] += EMPTY_HAND_BONUS;
    state.log.push(`${who} empties the hand: +${EMPTY_HAND_BONUS}`);
    finishRound(state, 'hand emptied');
    return true;
  }
  if (state.turnCount >= MAX_TURNS_PER_ROUND) {
    finishRound(state, 'the festival bell rings');
    return true;
  }
  if (state.drawPile.length === 0 && state.passes >= 2) {
    finishRound(state, 'the deck is spent');
    return true;
  }
  return false;
}

// Play hand[index] for `who`. Wilds need chosenSuit (0..3). Returns an event
// describing what happened, or null when the play is illegal.
export function playCard(state, who, index, chosenSuit = null) {
  if (state.screen !== 'play' && state.screen !== 'wild') return null;
  if (state.turn !== who) return null;
  const hand = state.hands[who];
  const card = hand[index];
  if (!card || !isPlayable(card, state.centre, state.activeSuit)) return null;
  if (isWild(card) && (chosenSuit === null || chosenSuit < 0 || chosenSuit > 3)) return null;

  const pair = !isWild(card) && !isWild(state.centre) && card.rank === state.centre.rank;
  const festival = card.rank === 10;
  const mult = comboMultiplier(state.streaks[who]);
  const points = basePoints(card, state.centre) * mult;

  hand.splice(index, 1);
  state.centre = card;
  state.activeSuit = isWild(card) ? chosenSuit : card.suit;
  state.scores[who] += points;
  state.roundScores[who] += points;
  state.streaks[who] += 1;
  state.passes = 0;
  state.turnCount += 1;
  state.pendingWild = null;
  state.screen = 'play';
  state.lastPlay = { who, card, points, pair, festival, mult, wildSuit: isWild(card) ? chosenSuit : null };
  state.message = pair
    ? `PAIR! ${cardLabel(card)} pairs the centre — +${points}.`
    : festival
      ? `Festival 10! ${cardLabel(card)} — +${points}.`
      : isWild(card)
        ? `Sky Lantern! The suit becomes ${SUITS[chosenSuit].name} — +${points}.`
        : `${who === 'you' ? 'You play' : 'Keeper plays'} ${cardLabel(card)} — +${points}.`;
  state.log.push(
    `${who} plays ${cardLabel(card)}${isWild(card) ? ` -> ${SUITS[chosenSuit].name}` : ''} +${points} (x${mult})`,
  );
  if (!maybeFinishRound(state)) state.turn = other(who);
  return state.lastPlay;
}

// Draw one card (or pass when the pile is empty). Ends the turn, breaks the
// combo streak. Returns the drawn card or null for a pass.
export function drawCard(state, who) {
  if (state.screen !== 'play' || state.turn !== who) return undefined;
  state.streaks[who] = 0;
  state.turnCount += 1;
  let drawn = null;
  if (state.drawPile.length > 0) {
    drawn = state.drawPile.pop();
    state.hands[who].push(drawn);
    state.passes = 0;
    state.message = who === 'you' ? `You draw a card. ${state.hands.you.length} in hand.` : 'The Keeper draws a card.';
    state.log.push(`${who} draws (${state.drawPile.length} left in the pile)`);
  } else {
    state.passes += 1;
    state.message = who === 'you' ? 'The pile is empty — you pass.' : 'The pile is empty — the Keeper passes.';
    state.log.push(`${who} passes, pile empty`);
  }
  if (!maybeFinishRound(state)) state.turn = other(who);
  return drawn;
}

// Which suit a wild should call: the suit held most in hand (ties: lowest).
export function bestWildSuit(hand) {
  const counts = [0, 0, 0, 0];
  for (const c of hand) if (!isWild(c)) counts[c.suit]++;
  let best = 0;
  for (let s = 1; s < 4; s++) if (counts[s] > counts[best]) best = s;
  return best;
}

// Heuristic move picker shared by the AI opponent and the simulation.
// Returns {type:'play', index, suit} or {type:'draw'}.
export function chooseMove(state, who, rng) {
  const hand = state.hands[who];
  const options = playableIndexes(hand, state.centre, state.activeSuit);
  if (options.length === 0) return { type: 'draw' };
  const level = who === 'ai' ? state.difficulty : 'classic';

  if (level === 'gentle') {
    // The gentle Keeper sometimes draws anyway, and otherwise plays loosely.
    if (rng() < 0.22 && state.drawPile.length > 0) return { type: 'draw' };
    const index = options[Math.floor(rng() * options.length)];
    return { type: 'play', index, suit: isWild(hand[index]) ? bestWildSuit(hand) : null };
  }

  let best = null;
  for (const index of options) {
    const card = hand[index];
    let value = basePoints(card, state.centre) * comboMultiplier(state.streaks[who]);
    if (level === 'fierce') {
      // Save wilds for a dry hand, deny easy pairs, keep suit depth.
      if (isWild(card)) value -= hand.length > 2 ? 9 : 0;
      if (!isWild(card) && card.rank === state.centre.rank) value += 6;
      const suitDepth = hand.filter((c) => c.suit === card.suit).length;
      value += suitDepth * 1.5;
      if (hand.length === 1) value += EMPTY_HAND_BONUS;
    }
    if (!best || value > best.value) best = { index, value };
  }
  const card = hand[best.index];
  return { type: 'play', index: best.index, suit: isWild(card) ? bestWildSuit(hand) : null };
}

export function applyMove(state, who, move) {
  if (move.type === 'draw') return drawCard(state, who);
  return playCard(state, who, move.index, move.suit);
}

// Play a whole match AI-vs-heuristic for verification. Deterministic in seed.
export function simulateMatch(seed, difficulty = 'classic') {
  const state = createMatch(seed, difficulty);
  state.screen = 'play';
  const rng = makeRng((seed ^ 0x51ab) >>> 0);
  let guard = 0;
  while (state.screen !== 'gameOver' && guard++ < 1000) {
    if (state.screen === 'roundEnd') {
      startRound(state, state.round + 1);
      state.screen = 'play';
      continue;
    }
    const who = state.turn;
    applyMove(state, who, chooseMove(state, who, rng));
  }
  return state;
}
