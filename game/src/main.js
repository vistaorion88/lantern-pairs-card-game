// Lantern Pairs — browser shell: input, animation, the Keeper's turns.
// All rules live in logic.js; all drawing lives in draw.js.

import {
  createMatch,
  startRound,
  playCard,
  drawCard,
  chooseMove,
  applyMove,
  isWild,
  isPlayable,
  makeRng,
  SUITS,
} from './logic.js';
import { drawGame, buttonsFor, handRects, DRAW_PILE, W, H } from './draw.js';
import { playSound } from './sound.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const startSeed = Number(params.get('seed')) || Math.floor(Math.random() * 900000) + 100000;

let state = createMatch(startSeed, 'classic');
state.fx = { particles: [], floaters: [], flying: null };
let aiTimer = null;
let aiRng = makeRng((startSeed ^ 0xbeef) >>> 0);

function announce() {
  statusEl.textContent = `${state.message} Score you ${state.scores.you}, Keeper ${state.scores.ai}. Round ${state.round}.`;
}

function burst(x, y, color, count = 26) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 170;
    state.fx.particles.push({
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 70,
      r: 2 + Math.random() * 3.5,
      color,
      age: 0,
      life: 0.7 + Math.random() * 0.6,
    });
  }
}

function floater(str, x, y, color, size = 36) {
  state.fx.floaters.push({ str, x, y, color, size, age: 0, life: 1.25 });
}

function afterAction(event, who, fromX, fromY) {
  if (event && event.card) {
    state.fx.flying = { p: 0, fromX, fromY, spin: who === 'you' ? -0.35 : 0.35 };
    const suit = isWild(event.card) ? SUITS[event.wildSuit] : SUITS[event.card.suit];
    burst(640, 402, suit.glow, event.pair || event.festival ? 44 : 22);
    floater(
      event.pair ? `PAIR +${event.points}` : `+${event.points}`,
      851,
      478,
      event.pair ? '#f6c453' : '#fff6e3',
      event.pair ? 46 : 36,
    );
    playSound(event.pair ? 'pair' : event.festival ? 'festival' : isWild(event.card) ? 'wild' : 'play', state);
  }
  if (state.screen === 'roundEnd') playSound('round', state);
  if (state.screen === 'gameOver') playSound(state.winner === 'you' ? 'win' : 'lose', state);
  announce();
  maybeAiTurn();
}

function maybeAiTurn() {
  clearTimeout(aiTimer);
  if (state.screen !== 'play' || state.turn !== 'ai') return;
  aiTimer = setTimeout(() => {
    if (state.screen !== 'play' || state.turn !== 'ai') return;
    const rects = handRects(state.hands.ai.length, 'ai');
    const move = chooseMove(state, 'ai', aiRng);
    const from = move.type === 'play' && rects[move.index] ? rects[move.index] : DRAW_PILE;
    const event = applyMove(state, 'ai', move);
    if (move.type === 'draw') playSound('draw', state);
    afterAction(move.type === 'play' ? event : null, 'ai', from.x, from.y);
  }, 950);
}

function humanPlay(index) {
  if (state.screen !== 'play' || state.turn !== 'you') return;
  const card = state.hands.you[index];
  if (!card) return;
  if (!isPlayable(card, state.centre, state.activeSuit)) {
    playSound('deny', state);
    state.message = `That lantern does not match ${SUITS[state.activeSuit].name} or pair the rank. Draw instead.`;
    announce();
    return;
  }
  if (isWild(card)) {
    state.pendingWild = index;
    state.screen = 'wild';
    playSound('wild', state);
    announce();
    return;
  }
  const rect = handRects(state.hands.you.length, 'you')[index];
  const event = playCard(state, 'you', index);
  state.selected = Math.min(state.selected, Math.max(0, state.hands.you.length - 1));
  afterAction(event, 'you', rect.x, rect.y);
}

function humanDraw() {
  if (state.screen !== 'play' || state.turn !== 'you') return;
  drawCard(state, 'you');
  playSound('draw', state);
  afterAction(null, 'you', DRAW_PILE.x, DRAW_PILE.y);
}

function newMatch(seed, difficulty) {
  clearTimeout(aiTimer);
  const muted = state.muted;
  const hintOn = state.hintOn;
  state = createMatch(seed, difficulty);
  state.muted = muted;
  state.hintOn = hintOn;
  state.fx = { particles: [], floaters: [], flying: null };
  aiRng = makeRng((seed ^ 0xbeef) >>> 0);
  announce();
}

function startPlaying() {
  state.screen = 'play';
  playSound('deal', state);
  announce();
  maybeAiTurn();
}

function handleButton(id) {
  if (id.startsWith('diff:')) {
    newMatch(state.seed, id.slice(5));
    playSound('click', state);
  } else if (id === 'start') {
    startPlaying();
  } else if (id === 'next') {
    startRound(state, state.round + 1);
    state.screen = 'play';
    playSound('deal', state);
    announce();
    maybeAiTurn();
  } else if (id === 'again') {
    const difficulty = state.difficulty;
    newMatch(Math.floor(Math.random() * 900000) + 100000, difficulty);
    startPlaying();
  } else if (id === 'title') {
    newMatch(state.seed, state.difficulty);
  } else if (id.startsWith('suit:')) {
    const suit = Number(id.slice(5));
    const index = state.pendingWild;
    const rect = handRects(state.hands.you.length, 'you')[index] || { x: 640, y: 668 };
    state.screen = 'play';
    const event = playCard(state, 'you', index, suit);
    afterAction(event, 'you', rect.x, rect.y);
  } else if (id === 'draw') {
    humanDraw();
  } else if (id === 'hint') {
    state.hintOn = !state.hintOn;
    playSound('click', state);
  } else if (id === 'sound') {
    state.muted = !state.muted;
    if (!state.muted) playSound('click', state);
  } else if (id === 'restart') {
    const difficulty = state.difficulty;
    newMatch(Math.floor(Math.random() * 900000) + 100000, difficulty);
    startPlaying();
  }
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toLogical(event);
  for (const b of buttonsFor(state)) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (state.screen === 'play' && state.turn === 'you') {
    const rects = handRects(state.hands.you.length, 'you');
    // Topmost (rightmost) card first where the fan overlaps.
    for (let i = rects.length - 1; i >= 0; i--) {
      const r = rects[i];
      if (Math.abs(x - r.x) <= r.w / 2 && Math.abs(y - r.y) <= r.h / 2 + 24) {
        state.selected = i;
        humanPlay(i);
        return;
      }
    }
    if (Math.abs(x - DRAW_PILE.x) <= DRAW_PILE.w / 2 + 8 && Math.abs(y - DRAW_PILE.y) <= DRAW_PILE.h / 2 + 8) {
      humanDraw();
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) {
    event.preventDefault();
    startPlaying();
    return;
  }
  if (state.screen === 'roundEnd' && key === 'enter') return handleButton('next');
  if (state.screen === 'gameOver' && key === 'enter') return handleButton('again');
  if (state.screen === 'wild' && ['1', '2', '3', '4'].includes(key)) {
    return handleButton(`suit:${Number(key) - 1}`);
  }
  if (key === 'm') return handleButton('sound');
  if (key === 'h') return handleButton('hint');
  if (key === 'r' && state.screen !== 'title') return handleButton('restart');
  if (state.screen !== 'play' || state.turn !== 'you') return;
  const n = state.hands.you.length;
  if (key === 'arrowleft') state.selected = (state.selected + n - 1) % n;
  else if (key === 'arrowright') state.selected = (state.selected + 1) % n;
  else if (key >= '1' && key <= '9') {
    const i = Number(key) - 1;
    if (i < n) {
      state.selected = i;
      humanPlay(i);
    }
  } else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    humanPlay(state.selected);
  } else if (key === 'd') humanDraw();
});

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const fx = state.fx;
  if (fx.flying) {
    fx.flying.p += dt / 0.45;
    if (fx.flying.p >= 1) fx.flying = null;
  }
  for (const p of fx.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 130 * dt;
  }
  fx.particles = fx.particles.filter((p) => p.age < p.life);
  for (const f of fx.floaters) f.age += dt;
  fx.floaters = fx.floaters.filter((f) => f.age < f.life);

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#171233';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  drawGame(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
