// Lantern Pairs — tiny WebAudio synth. No audio files: every sound is a few
// oscillators shaped like a plucked string, a paper-card swish or a chime.

let ctx = null;
let master = null;

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, at, dur, type = 'triangle', vol = 0.22, slideTo = null) {
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function swish(at = 0, vol = 0.12) {
  const t0 = ctx.currentTime + at;
  const len = Math.floor(ctx.sampleRate * 0.16);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, t0);
  filter.frequency.exponentialRampToValueAtTime(2600, t0 + 0.14);
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// Pentatonic ladder so any sequence of plays sounds musical.
const LADDER = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

export function playSound(name, state) {
  if (state && state.muted) return;
  if (!ensure()) return;
  switch (name) {
    case 'deal':
      swish(0, 0.1);
      swish(0.09, 0.08);
      break;
    case 'play':
      swish(0, 0.14);
      tone(LADDER[2], 0.03, 0.28);
      break;
    case 'pair':
      swish(0, 0.14);
      tone(LADDER[4], 0.02, 0.4);
      tone(LADDER[5], 0.1, 0.5);
      tone(LADDER[7], 0.18, 0.65, 'sine', 0.18);
      break;
    case 'festival':
      [0, 2, 4, 5, 7].forEach((n, i) => tone(LADDER[n], i * 0.07, 0.5, 'triangle', 0.2));
      break;
    case 'wild':
      tone(392, 0, 0.7, 'sine', 0.2, 1568);
      tone(784, 0.12, 0.6, 'sine', 0.14, 2093);
      break;
    case 'draw':
      swish(0, 0.09);
      tone(330, 0.02, 0.16, 'sine', 0.1);
      break;
    case 'deny':
      tone(196, 0, 0.18, 'square', 0.06);
      tone(185, 0.09, 0.22, 'square', 0.06);
      break;
    case 'round':
      [0, 2, 4].forEach((n, i) => tone(LADDER[n], i * 0.11, 0.55));
      break;
    case 'win':
      [0, 2, 4, 5, 7, 5, 7].forEach((n, i) => tone(LADDER[n], i * 0.13, 0.7, 'triangle', 0.22));
      break;
    case 'lose':
      [4, 3, 2, 1, 0].forEach((n, i) => tone(LADDER[n] / 2, i * 0.16, 0.6, 'sine', 0.18));
      break;
    case 'click':
      tone(880, 0, 0.08, 'sine', 0.1);
      break;
    default:
      break;
  }
}
