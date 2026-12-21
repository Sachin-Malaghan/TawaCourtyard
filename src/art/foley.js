// Environment sounds, computed once as plain sample arrays. Playback then only
// loops a few buffers, which leaves the phone free to draw without audio gaps.
// Each maker is a generator that pauses often, so the work fits between frames.
export const rate = 24000;
const tau = Math.PI * 2;
function dice(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
// Two-pole resonator, scaled to roughly equal loudness at any frequency.
function resonator(freq, width) {
  const r = Math.exp((-Math.PI * width) / rate),
    a = 2 * r * Math.cos((tau * freq) / rate),
    b = -r * r,
    g = (1 - r * r) * Math.sin((tau * freq) / rate);
  let y1 = 0,
    y2 = 0;
  return (x) => {
    const y = g * x + a * y1 + b * y2;
    y2 = y1;
    y1 = y;
    return y;
  };
}
function lowpass(freq) {
  const k = 1 - Math.exp((-tau * freq) / rate);
  let y = 0;
  return (x) => (y += k * (x - y));
}
// Remove any offset and scale to a known loudness with safe peaks.
function* level(out, rms) {
  let mean = 0,
    power = 0;
  for (const v of out) mean += v / out.length;
  for (const v of out) power += (v - mean) ** 2 / out.length;
  const g = rms / Math.sqrt(power || 1);
  for (let i = 0; i < out.length; i++) {
    if (!(i & 4095)) yield;
    out[i] = 0.8 * Math.tanh(((out[i] - mean) * g) / 0.8);
  }
  return out;
}
// Fold the tail over the start, so the end runs straight into the beginning.
function loop(raw, fade) {
  const n = raw.length - fade,
    out = raw.slice(0, n);
  for (let i = 0; i < fade; i++) {
    const t = (i / fade) * (Math.PI / 2);
    out[i] = raw[i] * Math.sin(t) + raw[n + i] * Math.cos(t);
  }
  return out;
}
const vowels = [
  [730, 1090, 2440],
  [570, 840, 2410],
  [440, 1020, 2240],
  [530, 1840, 2480],
  [300, 870, 2240],
];
// One voice in a crowd. A rounded pulse drives three mouth resonances.
function* voice(out, random, { pitch, gain, shout }) {
  let phase = random(),
    next = 0,
    start = 0,
    end = 0,
    loud = 0,
    glide = 1,
    mouth = null;
  const soften = lowpass(2600);
  for (let i = 0; i < out.length; i++) {
    if (!(i & 2047)) yield;
    if (i >= next) {
      const pause = random() < 0.16 ? 0.35 + random() * 0.9 : 0.02 + random() * 0.05;
      const length = 0.11 + random() * 0.15;
      start = i;
      end = i + length * rate;
      next = end + pause * rate;
      loud = 0.45 + random() * 0.55;
      glide = 0.9 + random() * 0.22;
      const v = vowels[Math.floor(random() * vowels.length)];
      mouth = v.map((f, k) => resonator(f * (0.94 + random() * 0.14), 90 + k * 50));
    }
    const u = (i - start) / (end - start);
    phase += (pitch * glide * (1 + 0.05 * Math.sin(u * 3))) / rate;
    const saw = 2 * (phase % 1) - 1;
    const env = u < 1 ? Math.sin(Math.PI * u) * loud : 0;
    const breath = (random() - 0.5) * (shout ? 0.5 : 0.35);
    const x = soften(saw + breath) * env;
    out[i] += gain * (mouth[0](x) + 0.6 * mouth[1](x) + 0.22 * mouth[2](x));
  }
}
export function* chatter() {
  const random = dice(41),
    raw = new Float32Array(rate * 10);
  for (let i = 0; i < 11; i++)
    yield* voice(raw, random, {
      pitch: i % 2 ? 175 + random() * 55 : 105 + random() * 40,
      gain: 0.5 + random() * 0.5,
    });
  // Cups and plates, far enough away to stay soft.
  for (let i = 0; i < 9; i++) {
    const at = Math.floor(random() * (raw.length - rate)),
      f = 2300 + random() * 1700,
      g = 0.02 + random() * 0.03;
    for (let j = 0; j < rate * 0.16; j++) {
      const t = j / rate;
      raw[at + j] += g * Math.min(1, t * 700) * Math.exp(-t * 38) * Math.sin(tau * f * t);
    }
  }
  return yield* level(loop(raw, rate), 0.11);
}
export function* waves() {
  const random = dice(7),
    raw = new Float32Array(rate * 14),
    body = lowpass(900),
    spray = lowpass(3200);
  for (let i = 0; i < raw.length; i++) {
    if (!(i & 2047)) yield;
    const t = i / rate,
      n = random() * 2 - 1;
    // Two breakers of different length keep the shore from sounding regular.
    const a = Math.max(0, Math.sin((tau * t) / 6.5)) ** 2,
      b = Math.max(0, Math.sin((tau * t) / 4.33 + 2)) ** 3;
    raw[i] = body(n) * (0.5 + a + 0.6 * b) + spray(n) * 0.16 * (a * a + b);
  }
  return yield* level(loop(raw, rate), 0.11);
}
export function* traffic() {
  const random = dice(19),
    raw = new Float32Array(rate * 12),
    hum = lowpass(420),
    tyres = lowpass(1300);
  const cars = [1.5, 4.6, 7.4, 10.2];
  for (let i = 0; i < raw.length; i++) {
    if (!(i & 2047)) yield;
    const t = i / rate,
      n = random() * 2 - 1;
    let near = 0;
    for (const at of cars) near += Math.exp(-(((t - at) / 0.75) ** 2));
    raw[i] = hum(n) * 0.8 + tyres(n) * 0.5 * near;
  }
  return yield* level(loop(raw, rate), 0.1);
}
export function* crickets() {
  const out = new Float32Array(rate * 6);
  for (const [f, every, shift, g] of [
    [4100, 1.0, 0, 1],
    [4500, 1.5, 0.4, 0.6],
  ])
    for (let i = 0; i < out.length; i++) {
      if (!(i & 2047)) yield;
      const t = (i / rate + shift) % every;
      if (t < 0.42)
        out[i] +=
          g * Math.sin(Math.PI * (t / 0.42)) * Math.sin(tau * 14 * t) ** 2 * Math.sin(tau * f * t);
    }
  return yield* level(out, 0.05);
}
export function* bird(kind) {
  const random = dice(90 + kind * 13),
    out = new Float32Array(rate),
    notes = 2 + (kind % 3);
  for (let k = 0; k < notes; k++) {
    const at = Math.floor((0.03 + k * 0.17) * rate),
      length = Math.floor((0.08 + random() * 0.05) * rate),
      from = 2500 + random() * 900,
      to = from * (0.86 + random() * 0.4);
    let phase = 0;
    for (let j = 0; j < length; j++) {
      const u = j / length;
      phase += (from + (to - from) * u) / rate;
      out[at + j] += Math.sin(Math.PI * u) ** 2 * Math.sin(tau * phase);
    }
  }
  return yield* level(out, 0.05);
}
// A short burst of happy people: rising shouts over clapping hands.
export function* cheer(big) {
  const random = dice(big ? 77 : 53),
    seconds = big ? 3 : 1.9,
    out = new Float32Array(Math.floor(rate * seconds));
  const people = big ? 18 : 9;
  for (let i = 0; i < people; i++) {
    const at = random() * 0.22,
      length = (big ? 1.5 : 0.9) + random() * (big ? 0.9 : 0.45),
      low = (i % 2 ? 250 : 165) * (0.9 + random() * 0.3),
      gain = 0.5 + random() * 0.5,
      wide = random();
    const mouth = [
      resonator(560 + wide * 260, 110),
      resonator(1250 + wide * 550, 150),
      resonator(2550, 220),
    ];
    const soften = lowpass(3000);
    let phase = random();
    const from = Math.floor(at * rate),
      n = Math.min(out.length - from, Math.floor(length * rate));
    for (let j = 0; j < n; j++) {
      if (!(j & 2047)) yield;
      const u = j / n,
        t = j / rate;
      // Up quickly, hold, then fall away.
      const lift = 1 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.25) ** 0.7);
      phase += (low * lift * (1 + 0.012 * Math.sin(tau * 6 * t + i))) / rate;
      const env = Math.min(1, t / 0.09) * (1 - u) ** 0.8;
      const x = soften(2 * (phase % 1) - 1 + (random() - 0.5) * 0.9) * env * gain;
      out[from + j] += mouth[0](x) + 0.75 * mouth[1](x) + 0.3 * mouth[2](x);
    }
  }
  const claps = big ? 95 : 42;
  for (let i = 0; i < claps; i++) {
    const at = Math.floor((0.15 + random() ** 1.3 * (seconds - 0.5)) * rate),
      tone = resonator(1000 + random() * 1100, 700),
      g = (0.5 + random() * 0.8) * (1 - at / out.length);
    yield;
    for (let j = 0; j < 0.05 * rate && at + j < out.length; j++) {
      const t = j / rate;
      out[at + j] += g * tone((random() * 2 - 1) * Math.min(1, t * 1500) * Math.exp(-t * 95));
    }
  }
  yield* level(out, big ? 0.13 : 0.1);
  const tail = Math.floor(rate * 0.35);
  for (let j = 0; j < tail; j++) out[out.length - 1 - j] *= j / tail;
  return out;
}
