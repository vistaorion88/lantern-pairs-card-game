// Lantern Pairs — all artwork is drawn with canvas paths (no image files).
// drawGame(ctx, state, t) renders the whole 1280x800 logical stage; the
// browser scales it to fit, and the screenshot tool renders the same code.

import { SUITS, isWild, isPlayable, comboMultiplier, ROUNDS } from './logic.js';

export const W = 1280;
export const H = 800;

const INK = '#1d1430';
const PAPER = '#fff6e3';
const GOLD = '#f6c453';

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Deterministic pseudo-random from an integer, for stars and bokeh.
function prand(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawBackground(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#171233');
  sky.addColorStop(0.55, '#2b1b4d');
  sky.addColorStop(1, '#3d1f4e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 130; i++) {
    const x = prand(i * 3 + 1) * W;
    const y = prand(i * 3 + 2) * 430;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.globalAlpha = 0.25 + 0.55 * tw;
    ctx.fillStyle = '#ffeec2';
    ctx.beginPath();
    ctx.arc(x, y, prand(i * 3 + 3) * 1.7 + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo.
  const halo = ctx.createRadialGradient(1120, 96, 10, 1120, 96, 130);
  halo.addColorStop(0, 'rgba(255,238,190,0.55)');
  halo.addColorStop(1, 'rgba(255,238,190,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(970, -60, 310, 320);
  ctx.fillStyle = '#ffedb8';
  ctx.beginPath();
  ctx.arc(1120, 96, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1b4d';
  ctx.beginPath();
  ctx.arc(1142, 84, 34, 0, Math.PI * 2);
  ctx.fill();

  // Distant rooftops and hills.
  ctx.fillStyle = '#221544';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 520 + prand(x) * 60);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#180f36';
  for (let i = 0; i < 9; i++) {
    const x = i * 150 + prand(i * 7) * 40 - 30;
    const w = 120 + prand(i * 7 + 1) * 60;
    const top = 585 + prand(i * 7 + 2) * 40;
    ctx.fillRect(x, top, w, H - top);
    ctx.beginPath();
    ctx.moveTo(x - 12, top);
    ctx.lineTo(x + w / 2, top - 34);
    ctx.lineTo(x + w + 12, top);
    ctx.closePath();
    ctx.fill();
    for (let win = 0; win < 4; win++) {
      if (prand(i * 31 + win) > 0.45) {
        ctx.fillStyle = 'rgba(255,196,92,0.85)';
        ctx.fillRect(x + 14 + win * (w / 4), top + 22 + (win % 2) * 30, 13, 17);
        ctx.fillStyle = '#180f36';
      }
    }
  }

  drawStringLights(ctx, t, -20, 26, W + 40, 86, 26);
  drawStringLights(ctx, t, -30, 96, W + 60, 150, 20);

  // Drifting sky lanterns at the edges.
  for (let i = 0; i < 7; i++) {
    const side = i % 2 === 0 ? 0 : 1;
    const x = side ? W - 46 - prand(i * 5) * 90 : 46 + prand(i * 5) * 90;
    const y = 190 + ((prand(i * 5 + 1) * 420 + t * (7 + i)) % 470);
    drawLantern(ctx, x, y, 15 + prand(i * 5 + 2) * 12, SUITS[i % 4], 0.8);
  }
}

function drawStringLights(ctx, t, x0, y0, x1, sag, count) {
  ctx.strokeStyle = 'rgba(20,12,40,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    const x = x0 + (x1 - x0) * p;
    const y = y0 + Math.sin(p * Math.PI) * sag;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const p = (i + 0.5) / count;
    const x = x0 + (x1 - x0) * p;
    const y = y0 + Math.sin(p * Math.PI) * sag;
    const suit = SUITS[i % 4];
    const flicker = 0.85 + 0.15 * Math.sin(t * 3 + i * 1.7);
    ctx.strokeStyle = 'rgba(20,12,40,0.8)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + 9);
    ctx.stroke();
    drawLantern(ctx, x, y + 24, 11 * flicker, suit, 0.95);
  }
}

// One paper lantern in a suit's colour and silhouette.
export function drawLantern(ctx, x, y, r, suit, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
  glow.addColorStop(0, suit.glow + 'aa');
  glow.addColorStop(1, suit.glow + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  const body = ctx.createLinearGradient(0, -r, 0, r);
  body.addColorStop(0, suit.glow);
  body.addColorStop(0.5, suit.color);
  body.addColorStop(1, suit.deep);
  ctx.fillStyle = body;
  ctx.beginPath();
  if (suit.shape === 'diamond') {
    ctx.moveTo(0, -r * 1.15);
    ctx.quadraticCurveTo(r * 1.05, 0, 0, r * 1.15);
    ctx.quadraticCurveTo(-r * 1.05, 0, 0, -r * 1.15);
  } else if (suit.shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 1.12 : r * 0.78;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    const ry = suit.shape === 'oval' ? r * 1.18 : r * 0.92;
    ctx.ellipse(0, 0, r * 0.86, ry, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.strokeStyle = suit.deep;
  ctx.lineWidth = Math.max(1, r * 0.07);
  ctx.stroke();

  // Ribs and caps.
  ctx.strokeStyle = 'rgba(60,20,40,0.35)';
  ctx.lineWidth = Math.max(1, r * 0.05);
  for (const f of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.abs(f) * r * 0.86 + r * 0.12, r * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(-r * 0.34, -r * 1.22, r * 0.68, r * 0.18);
  ctx.fillRect(-r * 0.34, r * 1.04, r * 0.68, r * 0.18);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, r * 1.22);
  ctx.lineTo(0, r * 1.55);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(0, r * 1.62, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A face-up card centred at (x, y), w wide. opts: {lift, glow, dim, angle}
export function drawCard(ctx, card, x, y, w, opts = {}) {
  const h = w * 1.42;
  ctx.save();
  ctx.translate(x, y - (opts.lift || 0));
  ctx.rotate(opts.angle || 0);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  if (opts.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = 26;
  }
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  if (isWild(card)) {
    grad.addColorStop(0, '#3a2a6e');
    grad.addColorStop(1, '#191038');
  } else {
    grad.addColorStop(0, '#fffaf0');
    grad.addColorStop(1, '#f3e2c2');
  }
  rr(ctx, -w / 2, -h / 2, w, h, w * 0.09);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.glow ? 4 : 2;
  ctx.strokeStyle = opts.glow || (isWild(card) ? GOLD : '#c9a86a');
  ctx.stroke();
  rr(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, w * 0.07);
  ctx.strokeStyle = isWild(card) ? 'rgba(246,196,83,0.5)' : 'rgba(160,120,60,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (isWild(card)) {
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(255,238,190,0.8)';
      ctx.beginPath();
      ctx.arc((prand(i * 3) - 0.5) * w * 0.8, (prand(i * 3 + 1) - 0.5) * h * 0.85, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLantern(ctx, 0, -h * 0.1, w * 0.28, SUITS[1], 1);
    text(ctx, 'SKY', 0, -h / 2 + w * 0.2, w * 0.17, GOLD);
    text(ctx, 'LANTERN', 0, h / 2 - w * 0.34, w * 0.15, GOLD);
    text(ctx, 'wild · 12', 0, h / 2 - w * 0.16, w * 0.13, '#e8dcff', 'center', 'bold', 'Verdana, sans-serif');
  } else {
    const suit = SUITS[card.suit];
    // Rank corners, big and readable.
    text(ctx, String(card.rank), -w / 2 + w * 0.17, -h / 2 + w * 0.21, w * 0.3, suit.deep);
    text(ctx, String(card.rank), w / 2 - w * 0.17, h / 2 - w * 0.21, w * 0.3, suit.deep);
    drawLantern(ctx, -w / 2 + w * 0.17, -h / 2 + w * 0.52, w * 0.09, suit, 1);
    drawLantern(ctx, w / 2 - w * 0.17, h / 2 - w * 0.52, w * 0.09, suit, 1);
    // Central lantern; rank 10 gets a festival pair.
    if (card.rank === 10) {
      drawLantern(ctx, -w * 0.19, -h * 0.05, w * 0.2, suit, 1);
      drawLantern(ctx, w * 0.19, -h * 0.05, w * 0.2, suit, 1);
      text(ctx, 'FESTIVAL +10', 0, h * 0.3, w * 0.13, suit.deep, 'center', 'bold', 'Verdana, sans-serif');
    } else {
      drawLantern(ctx, 0, -h * 0.04, w * 0.27, suit, 1);
    }
    // Pip row: one dot per rank, capped for legibility.
    const pips = Math.min(card.rank, 10);
    ctx.fillStyle = suit.color;
    for (let i = 0; i < pips; i++) {
      const px = (i - (pips - 1) / 2) * w * 0.085;
      ctx.beginPath();
      ctx.arc(px, h * 0.4, w * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, suit.name.toUpperCase(), 0, -h / 2 + w * 0.19, w * 0.115, suit.deep, 'center', 'bold', 'Verdana, sans-serif');
  }
  if (opts.dim) {
    rr(ctx, -w / 2, -h / 2, w, h, w * 0.09);
    ctx.fillStyle = 'rgba(24,16,48,0.42)';
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, angle = 0) {
  const h = w * 1.42;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, '#4a2f7d');
  grad.addColorStop(1, '#241448');
  rr(ctx, -w / 2, -h / 2, w, h, w * 0.09);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, w * 0.07);
  ctx.strokeStyle = 'rgba(246,196,83,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  drawLantern(ctx, 0, 0, w * 0.26, SUITS[0], 0.95);
  ctx.restore();
}

// ---- layout: single source of truth for drawing and hit-testing ----

export function handRects(count, who) {
  const w = who === 'you' ? 118 : 92;
  const gap = who === 'you' ? Math.min(104, 760 / Math.max(count, 1)) : Math.min(76, 560 / Math.max(count, 1));
  const cx = W / 2;
  const y = who === 'you' ? 652 : 196;
  const rects = [];
  for (let i = 0; i < count; i++) {
    const off = i - (count - 1) / 2;
    rects.push({
      x: cx + off * gap,
      y: y + Math.abs(off) * (who === 'you' ? 7 : 5),
      w,
      h: w * 1.42,
      angle: off * 0.045,
    });
  }
  return rects;
}

export const DRAW_PILE = { x: 468, y: 402, w: 104, h: 148 };
export const CENTRE_CARD = { x: 640, y: 402, w: 132, h: 187 };

export function buttonsFor(state) {
  const btns = [];
  if (state.screen === 'title') {
    btns.push({ id: 'start', x: W / 2 - 150, y: 632, w: 300, h: 60, label: 'Light the Lanterns' });
    ['gentle', 'classic', 'fierce'].forEach((d, i) => {
      btns.push({ id: `diff:${d}`, x: W / 2 - 270 + i * 186, y: 566, w: 168, h: 46, label: d[0].toUpperCase() + d.slice(1) });
    });
  } else if (state.screen === 'roundEnd') {
    btns.push({ id: 'next', x: W / 2 - 140, y: 520, w: 280, h: 58, label: `Round ${state.round + 1} →` });
  } else if (state.screen === 'gameOver') {
    btns.push({ id: 'again', x: W / 2 - 150, y: 600, w: 300, h: 60, label: 'Play Again' });
    btns.push({ id: 'title', x: W / 2 - 110, y: 676, w: 220, h: 44, label: 'Title Screen' });
  } else if (state.screen === 'wild') {
    for (let s = 0; s < 4; s++) {
      btns.push({ id: `suit:${s}`, x: W / 2 - 330 + s * 172, y: 400, w: 156, h: 150, label: SUITS[s].name });
    }
  }
  if (state.screen === 'play' || state.screen === 'wild') {
    btns.push({ id: 'draw', x: 1036, y: 548, w: 208, h: 52, label: 'Draw a Card  (D)' });
    btns.push({ id: 'hint', x: 1036, y: 612, w: 208, h: 44, label: state.hintOn ? 'Hints: On  (H)' : 'Hints: Off  (H)' });
    btns.push({ id: 'sound', x: 1052, y: 24, w: 96, h: 40, label: state.muted ? 'Sound Off' : 'Sound On' });
    btns.push({ id: 'restart', x: 1160, y: 24, w: 96, h: 40, label: 'Restart' });
  }
  return btns;
}

function drawButton(ctx, b, active = false, primary = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  const grad = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  if (primary || active) {
    grad.addColorStop(0, '#ffd97a');
    grad.addColorStop(1, '#e89b2e');
  } else {
    grad.addColorStop(0, 'rgba(58,42,110,0.92)');
    grad.addColorStop(1, 'rgba(34,22,72,0.92)');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = primary || active ? '#fff0c0' : 'rgba(246,196,83,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.h > 54 ? 25 : 19, primary || active ? '#4a2a08' : PAPER, 'center', 'bold', 'Verdana, sans-serif');
  ctx.restore();
}

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rr(ctx, x, y, w, h, 22);
  ctx.fillStyle = `rgba(26,17,54,${alpha})`;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(246,196,83,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function scoreBadge(ctx, x, y, name, score, streak, active) {
  panel(ctx, x, y, 232, 84, 0.82);
  if (active) {
    rr(ctx, x, y, 232, 84, 22);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  text(ctx, name, x + 116, y + 24, 19, '#cdbcf5', 'center', 'bold', 'Verdana, sans-serif');
  text(ctx, String(score), x + 116, y + 56, 36, PAPER);
  if (streak > 0) {
    text(ctx, `combo x${comboMultiplier(streak)}`, x + 116, y + 102, 17, GOLD, 'center', 'bold', 'Verdana, sans-serif');
  }
}

function drawTable(ctx, state, t) {
  // Felt table.
  ctx.save();
  const felt = ctx.createRadialGradient(640, 420, 80, 640, 420, 560);
  felt.addColorStop(0, '#2e6b5e');
  felt.addColorStop(0.75, '#1f4d44');
  felt.addColorStop(1, '#14332e');
  ctx.fillStyle = felt;
  ctx.beginPath();
  ctx.ellipse(640, 428, 520, 252, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(246,196,83,0.5)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(640, 428, 498, 232, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Round pips + header.
  text(ctx, 'LANTERN PAIRS', 640, 40, 30, PAPER);
  for (let r = 1; r <= ROUNDS; r++) {
    const x = 640 + (r - 2) * 44;
    drawLantern(ctx, x, 82, 13, SUITS[r - 1], r <= state.round ? 1 : 0.35);
  }
  text(ctx, `Round ${state.round} of ${ROUNDS} · ${state.difficulty} · seed ${state.seed}`, 640, 116, 16, '#cdbcf5', 'center', 'normal', 'Verdana, sans-serif');

  scoreBadge(ctx, 36, 150, 'THE KEEPER', state.scores.ai, state.streaks.ai, state.turn === 'ai' && state.screen === 'play');
  scoreBadge(ctx, 36, 596, 'YOU', state.scores.you, state.streaks.you, state.turn === 'you' && state.screen === 'play');
  text(ctx, `rounds won  you ${state.roundWins.you} · keeper ${state.roundWins.ai}`, 152, 730, 15, '#cdbcf5', 'center', 'normal', 'Verdana, sans-serif');

  // Opponent hand (backs).
  const aiRects = handRects(state.hands.ai.length, 'ai');
  aiRects.forEach((r, i) => {
    const bob = Math.sin(t * 1.6 + i) * 3;
    drawCardBack(ctx, r.x, r.y + bob, r.w, r.angle);
  });
  text(ctx, `Keeper · ${state.hands.ai.length} cards`, 640, 118 + 168, 16, '#e8dcff', 'center', 'bold', 'Verdana, sans-serif');

  // Draw pile.
  const pile = DRAW_PILE;
  for (let i = 2; i >= 0; i--) drawCardBack(ctx, pile.x + i * 3, pile.y - i * 3, pile.w, -0.03);
  text(ctx, `${state.drawPile.length} left`, pile.x, pile.y + pile.h / 2 + 24, 16, PAPER, 'center', 'bold', 'Verdana, sans-serif');
  text(ctx, 'DRAW', pile.x, pile.y - pile.h / 2 - 20, 15, '#cdbcf5', 'center', 'bold', 'Verdana, sans-serif');

  // Centre card + active suit banner.
  const suit = SUITS[state.activeSuit];
  ctx.save();
  ctx.shadowColor = suit.color;
  ctx.shadowBlur = 34;
  rr(ctx, CENTRE_CARD.x - CENTRE_CARD.w / 2 - 8, CENTRE_CARD.y - CENTRE_CARD.h / 2 - 8, CENTRE_CARD.w + 16, CENTRE_CARD.h + 16, 18);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fill();
  ctx.restore();
  const fly = state.fx && state.fx.flying;
  if (fly) {
    const p = Math.min(1, fly.p);
    const ease = 1 - Math.pow(1 - p, 3);
    const x = fly.fromX + (CENTRE_CARD.x - fly.fromX) * ease;
    const y = fly.fromY + (CENTRE_CARD.y - fly.fromY) * ease - Math.sin(p * Math.PI) * 60;
    drawCard(ctx, state.centre, x, y, CENTRE_CARD.w * (0.8 + 0.2 * ease), { angle: (1 - ease) * fly.spin });
  } else {
    drawCard(ctx, state.centre, CENTRE_CARD.x, CENTRE_CARD.y, CENTRE_CARD.w, { glow: suit.color });
  }
  panel(ctx, 742, 318, 218, 92, 0.85);
  drawLantern(ctx, 782, 364, 24, suit, 1);
  text(ctx, 'match suit', 872, 344, 15, '#cdbcf5', 'center', 'normal', 'Verdana, sans-serif');
  text(ctx, suit.name.toUpperCase(), 872, 374, 27, suit.glow);
  if (!isWild(state.centre)) {
    text(ctx, `or pair the ${state.centre.rank}  (+15)`, 851, 436, 17, PAPER, 'center', 'bold', 'Verdana, sans-serif');
  } else {
    text(ctx, 'Sky Lantern called the suit', 851, 436, 16, PAPER, 'center', 'bold', 'Verdana, sans-serif');
  }

  // Message ribbon.
  panel(ctx, 300, 512, 680, 46, 0.8);
  text(ctx, state.message || '', 640, 536, 20, '#ffeec2', 'center', 'bold', 'Verdana, sans-serif');

  // Player hand.
  const rects = handRects(state.hands.you.length, 'you');
  const yourTurn = state.turn === 'you' && state.screen === 'play';
  state.hands.you.forEach((card, i) => {
    const r = rects[i];
    const playable = isPlayable(card, state.centre, state.activeSuit);
    const lift = (yourTurn && playable && state.hintOn ? 16 : 0) + (i === state.selected && yourTurn ? 22 : 0);
    const glow = yourTurn && playable && state.hintOn ? GOLD : i === state.selected && yourTurn ? '#ffffff' : null;
    drawCard(ctx, card, r.x, r.y, r.w, {
      lift,
      glow,
      angle: r.angle,
      dim: yourTurn && !playable && state.hintOn,
    });
    if (yourTurn) {
      text(ctx, String(i + 1), r.x, r.y + r.h / 2 + 18, 15, playable ? GOLD : '#8f84b8', 'center', 'bold', 'Verdana, sans-serif');
    }
  });
  text(
    ctx,
    yourTurn ? 'Your turn — click a glowing card, or draw' : state.screen === 'play' ? 'The Keeper is thinking…' : '',
    640,
    782,
    17,
    '#e8dcff',
    'center',
    'bold',
    'Verdana, sans-serif',
  );

  for (const b of buttonsFor(state)) {
    if (b.id.startsWith('suit:')) continue;
    drawButton(ctx, b, false, b.id === 'draw' && yourTurn && !state.hands.you.some((c) => isPlayable(c, state.centre, state.activeSuit)));
  }
}

function drawFx(ctx, state) {
  const fx = state.fx;
  if (!fx) return;
  for (const p of fx.particles || []) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of fx.floaters || []) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    text(ctx, f.str, f.x, f.y - f.age * 46, f.size || 34, f.color);
    ctx.restore();
  }
}

function drawTitle(ctx, state, t) {
  drawTableDim(ctx);
  text(ctx, 'LANTERN', 640, 142, 92, PAPER);
  text(ctx, 'PAIRS', 640, 232, 92, GOLD);
  text(ctx, 'a card game of matching lanterns', 640, 292, 24, '#e8dcff', 'center', 'italic');

  // Fan of sample cards, one per suit plus the wild.
  const samples = [
    { id: 's1', suit: 0, rank: 7 },
    { id: 's2', suit: 1, rank: 10 },
    { id: 'sky-x', suit: -1, rank: 0 },
    { id: 's3', suit: 2, rank: 4 },
    { id: 's4', suit: 3, rank: 9 },
  ];
  samples.forEach((card, i) => {
    const off = i - 2;
    const bob = Math.sin(t * 1.8 + i * 0.9) * 6;
    drawCard(ctx, card, 640 + off * 128, 388 + Math.abs(off) * 12 + bob, 104, { angle: off * 0.09, glow: i === 2 ? GOLD : null });
  });

  text(ctx, 'Match the suit or PAIR the rank (+15).  10s are Festival (+10).  Sky Lanterns are wild.', 640, 508, 19, PAPER, 'center', 'bold', 'Verdana, sans-serif');
  text(ctx, 'Score on consecutive turns to build a x2 / x3 combo.  Three rounds against the Lantern Keeper.', 640, 536, 17, '#cdbcf5', 'center', 'normal', 'Verdana, sans-serif');

  for (const b of buttonsFor(state)) {
    const active = b.id === `diff:${state.difficulty}`;
    drawButton(ctx, b, active, b.id === 'start');
  }
  text(ctx, 'mouse · touch · keys 1-8 + Enter · D draw · H hints · M sound', 640, 724, 15, '#a99ad6', 'center', 'normal', 'Verdana, sans-serif');
}

function drawTableDim(ctx) {
  ctx.fillStyle = 'rgba(16,10,38,0.45)';
  ctx.fillRect(0, 0, W, H);
}

function drawWildPicker(ctx, state) {
  drawTableDim(ctx);
  panel(ctx, 290, 268, 700, 330);
  text(ctx, 'SKY LANTERN', 640, 322, 40, GOLD);
  text(ctx, 'Choose the suit the Keeper must match:', 640, 362, 20, PAPER, 'center', 'normal', 'Verdana, sans-serif');
  for (const b of buttonsFor(state)) {
    if (!b.id.startsWith('suit:')) continue;
    const s = Number(b.id.slice(5));
    rr(ctx, b.x, b.y, b.w, b.h, 16);
    ctx.fillStyle = 'rgba(255,246,227,0.08)';
    ctx.fill();
    ctx.strokeStyle = SUITS[s].color;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawLantern(ctx, b.x + b.w / 2, b.y + 58, 34, SUITS[s], 1);
    text(ctx, SUITS[s].name.toUpperCase(), b.x + b.w / 2, b.y + 122, 21, SUITS[s].glow, 'center', 'bold', 'Verdana, sans-serif');
  }
}

function drawRoundEnd(ctx, state) {
  drawTableDim(ctx);
  const s = state.roundSummary || { round: state.round, you: 0, ai: 0, reason: '' };
  panel(ctx, 340, 230, 600, 380);
  text(ctx, `ROUND ${s.round} LIT`, 640, 300, 44, PAPER);
  text(ctx, s.reason, 640, 342, 18, '#cdbcf5', 'center', 'italic');
  drawLantern(ctx, 500, 420, 30, SUITS[1], 1);
  drawLantern(ctx, 780, 420, 30, SUITS[0], 1);
  text(ctx, 'YOU', 500, 478, 18, '#cdbcf5', 'center', 'bold', 'Verdana, sans-serif');
  text(ctx, 'KEEPER', 780, 478, 18, '#cdbcf5', 'center', 'bold', 'Verdana, sans-serif');
  text(ctx, String(s.you), 500, 424, 52, GOLD);
  text(ctx, String(s.ai), 780, 424, 52, PAPER);
  text(ctx, `match total   you ${state.scores.you}  ·  keeper ${state.scores.ai}`, 640, 492, 19, PAPER, 'center', 'bold', 'Verdana, sans-serif');
  for (const b of buttonsFor(state)) drawButton(ctx, b, false, true);
}

function drawGameOver(ctx, state, t) {
  drawTableDim(ctx);
  const won = state.winner === 'you';
  const draw = state.winner === 'draw';
  panel(ctx, 300, 150, 680, 570);
  if (won) {
    for (let i = 0; i < 5; i++) {
      drawLantern(ctx, 420 + i * 110, 222 + Math.sin(t * 2 + i) * 8, 26, SUITS[i % 4], 1);
    }
  } else {
    drawLantern(ctx, 640, 222, 30, SUITS[3], 0.55);
  }
  text(ctx, won ? 'YOU WIN!' : draw ? 'A PERFECT TIE' : 'THE KEEPER WINS', 640, 308, 58, won ? GOLD : PAPER);
  text(ctx, state.message, 640, 356, 20, '#e8dcff', 'center', 'italic');

  if (won) {
    for (let i = 0; i < 3; i++) {
      const x = 640 + (i - 1) * 84;
      ctx.save();
      ctx.translate(x, 424);
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const rad = k % 2 === 0 ? 34 : 15;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = i < state.stars ? GOLD : 'rgba(255,246,227,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(246,196,83,0.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  text(ctx, 'FINAL SCORE', 640, 486, 17, '#cdbcf5', 'center', 'bold', 'Verdana, sans-serif');
  text(ctx, `You ${state.scores.you}  —  ${state.scores.ai} Keeper`, 640, 528, 44, PAPER);
  text(
    ctx,
    `rounds won  you ${state.roundWins.you} · keeper ${state.roundWins.ai}   ·   ${state.difficulty}   ·   seed ${state.seed}`,
    640,
    572,
    17,
    '#cdbcf5',
    'center',
    'normal',
    'Verdana, sans-serif',
  );
  for (const b of buttonsFor(state)) drawButton(ctx, b, false, b.id === 'again');
}

export function drawGame(ctx, state, t = 0) {
  drawBackground(ctx, t);
  if (state.screen === 'title') {
    drawTitle(ctx, state, t);
  } else {
    drawTable(ctx, state, t);
    if (state.screen === 'wild') drawWildPicker(ctx, state);
    if (state.screen === 'roundEnd') drawRoundEnd(ctx, state);
    if (state.screen === 'gameOver') drawGameOver(ctx, state, t);
  }
  drawFx(ctx, state);
}
