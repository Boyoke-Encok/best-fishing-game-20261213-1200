// Emberwater sound: every noise is synthesised with WebAudio — no audio files.
// A soft lake bed (filtered noise), birdsong at dawn, and one-shot cues per action.

let ctx = null;
let master = null;
let muted = false;
let ambienceOn = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startLakeBed();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04; // brown-ish, like water against planks
    data[i] = last * 3.2;
  }
  return buf;
}

function startLakeBed() {
  if (ambienceOn || !ctx) return;
  ambienceOn = true;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const swell = ctx.createOscillator();
  swell.frequency.value = 0.09;
  const swellGain = ctx.createGain();
  swellGain.gain.value = 0.05;
  swell.connect(swellGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  swell.start();
}

function tone(freq, dur, type, gainValue, slideTo, delay) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(gainValue || 0.18, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splashNoise(dur, freq, gainValue, delay) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + (delay || 0);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(Math.max(0.2, dur));
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  filter.frequency.exponentialRampToValueAtTime(freq * 0.45, t0 + dur);
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

export const sfx = {
  cast() { splashNoise(0.35, 1600, 0.10); tone(520, 0.22, 'sine', 0.05, 980); },
  plop() { tone(340, 0.16, 'sine', 0.22, 90); splashNoise(0.22, 900, 0.16); },
  nibble() { tone(880, 0.07, 'triangle', 0.10); tone(1174, 0.07, 'triangle', 0.08, null, 0.09); },
  strike() { tone(1568, 0.28, 'triangle', 0.22, 2093); splashNoise(0.4, 1200, 0.22); },
  reelTick() { tone(1900 + Math.random() * 500, 0.03, 'square', 0.025); },
  surge() { tone(196, 0.35, 'sawtooth', 0.06, 147); },
  snap() { tone(2400, 0.08, 'square', 0.14, 300); splashNoise(0.5, 700, 0.2, 0.03); },
  escape() { tone(659, 0.3, 'triangle', 0.12, 392); splashNoise(0.45, 800, 0.18); },
  coin() { tone(1568, 0.1, 'square', 0.07); tone(2093, 0.22, 'square', 0.07, null, 0.08); },
  buy() { sfx.coin(); tone(1046, 0.25, 'triangle', 0.12, null, 0.16); },
  denied() { tone(220, 0.18, 'triangle', 0.14, 185); },
  quest() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, null, i * 0.11)); },
  catchJingle(rare) {
    const notes = rare ? [659, 880, 1108, 1318, 1760] : [659, 880, 1108, 1318];
    notes.forEach((f, i) => tone(f, 0.42, 'triangle', 0.16, null, i * 0.12));
    splashNoise(0.6, 1000, 0.2);
  },
  bird() {
    const base = 2400 + Math.random() * 900;
    tone(base, 0.09, 'sine', 0.045, base * 1.3);
    tone(base * 1.12, 0.11, 'sine', 0.04, base * 0.85, 0.13);
  },
  frog() { tone(180, 0.16, 'triangle', 0.07, 120); tone(160, 0.14, 'triangle', 0.06, 110, 0.2); },
  rainTick() { splashNoise(0.12, 2600, 0.03); },
};
