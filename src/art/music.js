import { interfaceState as ui, runtime } from '../core/session.js';

// An original score, performed live by Web Audio: soft strings, a plucked lead,
// a wooden flute and hand drums, over waves, birds and city air. No recordings.
const root = 146.83; // D3
const hz = (semi) => root * 2 ** (semi / 12);
const moods = {
  court: {
    beat: 0.6,
    chords: [
      [0, 7, 16],
      [9, 16, 24],
      [5, 12, 21],
      [7, 14, 23],
    ],
    lead: [
      [24, 0, 28, 31, 0, 28, 26, 0],
      [33, 0, 31, 28, 0, 24, 26, 28],
      [29, 0, 33, 31, 0, 29, 28, 0],
      [26, 0, 31, 0, 35, 33, 31, 0],
    ],
    flute: 0.5,
    drum: 0.8,
    pluck: 1,
  },
  shore: {
    beat: 0.78,
    chords: [
      [0, 12, 19],
      [5, 12, 21],
      [9, 16, 24],
      [5, 12, 19],
    ],
    lead: [
      [31, 0, 0, 28, 0, 0, 24, 0],
      [33, 0, 0, 31, 0, 29, 0, 0],
      [28, 0, 0, 31, 0, 0, 33, 0],
      [31, 0, 29, 0, 28, 0, 0, 0],
    ],
    flute: 0.75,
    drum: 0,
    pluck: 0.7,
  },
  city: {
    beat: 0.5,
    chords: [
      [0, 7, 16],
      [7, 14, 23],
      [9, 16, 24],
      [5, 12, 21],
    ],
    lead: [
      [28, 31, 0, 36, 0, 35, 31, 0],
      [26, 31, 0, 35, 0, 33, 31, 0],
      [28, 33, 0, 36, 0, 35, 33, 31],
      [29, 0, 33, 0, 36, 33, 31, 29],
    ],
    flute: 0.6,
    drum: 1,
    pluck: 0.9,
  },
  night: {
    beat: 0.85,
    chords: [
      [9, 16, 24],
      [5, 12, 21],
      [0, 7, 16],
      [7, 14, 21],
    ],
    lead: [
      [24, 0, 0, 0, 28, 0, 0, 0],
      [21, 0, 0, 24, 0, 0, 0, 0],
      [28, 0, 0, 0, 26, 0, 24, 0],
      [23, 0, 0, 0, 26, 0, 0, 0],
    ],
    flute: 0.45,
    drum: 0,
    pluck: 0.6,
  },
};
export const volumes = ['Off', 'Soft', 'Full'];
export const musicLevel = (p) => p.music ?? 2;
let rig = null,
  step = 0,
  bar = 0,
  nextAt = 0,
  current = 'court',
  timer = 0;

function build(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0;
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -16;
  master.connect(limit).connect(ctx.destination);
  // A short generated impulse gives the plucks a courtyard to ring in.
  const n = Math.floor(ctx.sampleRate * 1.9),
    impulse = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = impulse.getChannelData(k);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2;
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  const music = ctx.createGain();
  music.connect(master);
  music.connect(reverb).connect(wet).connect(master);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
    data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const bed = (type, freq, q) => {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    src.buffer = noise;
    src.loop = true;
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    return gain;
  };
  return { ctx, master, music, waves: bed('lowpass', 620, 0.4), air: bed('bandpass', 190, 0.6) };
}
function note(freq, at, length, peak, type, attack = 0.006, cutoff = 0) {
  const { ctx, music } = rig,
    o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  if (cutoff) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    o.connect(f).connect(g).connect(music);
  } else o.connect(g).connect(music);
  o.start(at);
  o.stop(at + length + 0.03);
  return o;
}
function pluck(semi, at, power) {
  const f = hz(semi);
  note(f, at, 1.5, 0.075 * power, 'triangle', 0.004);
  note(f * 2.003, at, 0.62, 0.026 * power, 'sine', 0.003);
  note(f * 3.01, at, 0.2, 0.012 * power, 'sine', 0.002);
}
function flute(semi, at, length, power) {
  const { ctx } = rig,
    o = note(hz(semi), at, length, 0.05 * power, 'sine', 0.09);
  const v = ctx.createOscillator(),
    g = ctx.createGain();
  v.frequency.value = 4.9;
  g.gain.value = 5;
  v.connect(g).connect(o.detune);
  v.start(at + 0.16);
  v.stop(at + length);
}
function pad(chord, at, length) {
  for (const semi of chord)
    for (const cents of [-5, 5])
      note(hz(semi), at, length, 0.03, 'sawtooth', length * 0.34, 740).detune.value = cents;
  note(hz(chord[0] - 12), at, length, 0.06, 'sine', 0.08);
}
function drum(at, low, power) {
  const o = note(low ? 128 : 236, at, low ? 0.32 : 0.13, (low ? 0.16 : 0.055) * power, 'sine', 0.002);
  o.frequency.exponentialRampToValueAtTime(low ? 66 : 190, at + 0.1);
}
function bird(at) {
  const f = 2300 + Math.random() * 1300;
  for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
    const t = at + i * 0.13;
    note(f, t, 0.1, 0.009, 'sine', 0.02).frequency.linearRampToValueAtTime(
      f * (1.12 + Math.random() * 0.2),
      t + 0.09,
    );
  }
}
function mood() {
  if (runtime.progress.night) return 'night';
  if (['shore', 'resort'].includes(ui.mode)) return 'shore';
  if (ui.mode === 'city') return ui.tracked?.site === 2 ? 'shore' : 'city';
  return ui.mode === 'walk' ? 'city' : 'court';
}
function schedule() {
  const { ctx } = rig;
  // After a suspended tab, continue from now and drop the missed beats.
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.08;
  while (nextAt < ctx.currentTime + 0.5) {
    // Change place on a bar line, so the harmony always resolves.
    if (step === 0) current = mood();
    const m = moods[current],
      chord = m.chords[bar % 4],
      phrase = Math.floor(bar / 4) % 4;
    if (step === 0) pad(chord, nextAt, m.beat * 4.5);
    // Four phrases: build up, plucked tune, flute tune, then room to breathe.
    const lead = m.lead[bar % 4][step];
    if (phrase !== 3) pluck(chord[step % 3] + 12, nextAt, 0.42 * m.pluck);
    else if (step % 4 === 0) pluck(chord[step / 4] + 12, nextAt, 0.5 * m.pluck);
    if (lead && phrase === 1) pluck(lead, nextAt, m.pluck);
    if (lead && phrase === 2) flute(lead, nextAt, m.beat * 1.25, m.flute);
    if (m.drum && phrase !== 3) {
      if (step === 0 || step === 5) drum(nextAt, true, m.drum);
      if ([2, 3, 6].includes(step)) drum(nextAt, false, m.drum);
    }
    if (current !== 'night' && step === 3 && Math.random() < 0.3) bird(nextAt);
    nextAt += m.beat / 2;
    if (++step === 8) {
      step = 0;
      bar++;
    }
  }
}
function balance() {
  const { ctx, master, waves, air } = rig,
    t = ctx.currentTime,
    p = runtime.progress;
  const gain = p.sound ? [0, 0.85, 1.9][musicLevel(p)] : 0;
  master.gain.setTargetAtTime(gain, t, 0.4);
  const place = mood();
  const sea = place === 'shore' || ['shore', 'resort'].includes(ui.mode) ? 0.06 : 0.01;
  // A slow swell stands in for waves breaking on the beach.
  waves.gain.setTargetAtTime(sea * (0.62 + 0.38 * Math.sin(t * 0.74)), t, 0.5);
  air.gain.setTargetAtTime(place === 'city' ? 0.045 : 0.012, t, 0.8);
  return gain;
}
export function startMusic() {
  const ctx = ui.audioContext;
  if (!ctx || timer) return;
  rig ??= build(ctx);
  const tick = () => {
    if (ctx.state === 'running' && balance() > 0) schedule();
  };
  tick();
  timer = setInterval(tick, 160);
}
export function stopMusic() {
  clearInterval(timer);
  timer = 0;
}
