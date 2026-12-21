import { interfaceState as ui, runtime, visuals } from '../core/session.js';
import { rate, chatter, waves, traffic, crickets, bird, cheer } from './foley.js';

// Environment sound for each place, plus a crowd that cheers real achievements.
export const volumes = ['Off', 'Soft', 'Full'];
export const soundLevel = (p) => p.music ?? 2;
// Each sound has its own level in Pause → Sound levels.
export const sounds = {
  people: ['People', 'Café chatter and crowds'],
  sea: ['Sea', 'Waves on the beach'],
  traffic: ['Traffic', 'Cars on the streets'],
  nature: ['Birds and crickets', 'Birds by day, crickets by night'],
  cheers: ['Cheers', 'Applause for achievements'],
};
export const soundMix = (p, key) => p.mix?.[key] ?? 0.6;
const beds = { chatter: 'people', waves: 'sea', traffic: 'traffic', crickets: 'nature' };
// Loudness falls to nothing over the given distance.
const near = (d, reach) => Math.max(0, 1 - Math.max(0, d) / reach) ** 2;
// How loud each sound is where the player is looking.
export function hear(p, shifts, x, z, height) {
  const lift = 1 / (1 + Math.max(0, height - 18) / 45);
  let people = p.city?.built && z > 53 ? 0.05 : 0;
  for (const sh of shifts || [])
    people = Math.max(
      people,
      0.24 * Math.min(1, sh.guests.length / 9) * near(Math.hypot(sh.v.x - x, sh.v.z - z) - 5, 24),
    );
  const road = Math.min(Math.abs(z - 45.5), p.city?.built ? Math.abs(z - 93.5) : 999);
  return {
    chatter: people * lift * (p.night ? 1.2 : 1),
    waves: 0.42 * near(z + 19, 27) * lift,
    traffic: 0.24 * near(road - 3, 20) * lift,
    crickets: p.night ? 0.09 * lift : 0,
  };
}
// Cheers come first, so an early achievement already has its crowd.
const makers = {
  cheer: () => cheer(false),
  ovation: () => cheer(true),
  waves,
  chatter,
  traffic,
  crickets,
  bird0: () => bird(0),
  bird1: () => bird(1),
  bird2: () => bird(2),
  bird3: () => bird(3),
};
let rig = null,
  timer = 0,
  birdAt = 0,
  balanceAt = 0,
  quietUntil = 0;

function build(ctx) {
  // Small speakers rattle on deep bass, so nothing below 160 Hz is sent to them.
  const out = ctx.createBiquadFilter();
  out.type = 'highpass';
  out.frequency.value = 160;
  out.connect(ctx.destination);
  const scene = ctx.createGain();
  scene.gain.value = 0;
  scene.connect(out);
  return { ctx, out, scene, beds: {}, now: {}, clips: {}, queue: Object.keys(makers) };
}
// Spend a few milliseconds at a time, so making sound never stalls the game.
function prepare() {
  if (!rig.queue.length) return;
  const name = rig.queue[0],
    until = performance.now() + 4;
  rig.work ??= makers[name]();
  let step;
  do step = rig.work.next();
  while (!step.done && performance.now() < until);
  if (!step.done) return;
  rig.queue.shift();
  rig.work = null;
  const { ctx, clips } = rig,
    buffer = ctx.createBuffer(1, step.value.length, rate);
  buffer.copyToChannel(step.value, 0);
  clips[name] = buffer;
  if (!(name in beds)) return;
  const gain = play(name, 0, rig.scene, true);
  rig.beds[name] = gain;
  rig.now[name] = 0;
}
function play(name, volume, into, repeat = false) {
  const { ctx, clips } = rig;
  if (!clips[name]) return null;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  source.buffer = clips[name];
  source.loop = repeat;
  gain.gain.value = volume;
  source.connect(gain).connect(into);
  source.start();
  return gain;
}
function balance() {
  const { ctx, scene, now } = rig,
    p = runtime.progress,
    volume = p.sound ? [0, 0.4, 0.85][soundLevel(p)] : 0,
    { x, y: z } = visuals.cameraTarget;
  if (volume && !p.night && ctx.currentTime > birdAt) {
    const loud = (0.2 + Math.random() * 0.25) * soundMix(p, 'nature');
    if (birdAt && loud) play('bird' + Math.floor(Math.random() * 4), loud, scene);
    birdAt = ctx.currentTime + 7 + Math.random() * 11;
  }
  // Changes glide, and tiny ones are skipped.
  const glide = (name, param, value) => {
    if (Math.abs((now[name] ?? 0) - value) < 0.004 && (value || !now[name])) return;
    now[name] = value;
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(value, ctx.currentTime, 0.6);
  };
  glide('scene', scene.gain, volume);
  const levels = hear(p, runtime.sim?.shifts, x, z, visuals.radius);
  for (const [name, gain] of Object.entries(rig.beds))
    glide(name, gain.gain, levels[name] * soundMix(p, beds[name]) * 1.5);
}
export function audioOn() {
  if (!runtime.progress.sound && !rig) return;
  try {
    // A relaxed buffer rides out slow frames. The environment has no timing to miss.
    ui.audioContext ??= new AudioContext({ latencyHint: 'playback' });
    const ctx = ui.audioContext;
    if (ctx.state === 'suspended') ctx.resume();
    rig ??= build(ctx);
    if (timer) return;
    timer = setInterval(() => {
      if (ctx.state !== 'running') return;
      prepare();
      if (performance.now() < balanceAt) return;
      balanceAt = performance.now() + 400;
      balance();
    }, 30);
  } catch {}
}
// Achievements only. Cheers never overlap, however many arrive together.
export function applaud(big = false) {
  const ctx = ui.audioContext;
  if (!runtime.progress.sound || !rig || ctx.state !== 'running' || ctx.currentTime < quietUntil) return;
  quietUntil = ctx.currentTime + (big ? 3.4 : 2.4);
  const loud =
    0.75 * soundMix(runtime.progress, 'cheers') * (soundLevel(runtime.progress) === 1 ? 0.6 : 1);
  if (loud) play(big ? 'ovation' : 'cheer', loud, rig.out);
}
// Silence everything while the app is in the background.
export function audioOff() {
  clearInterval(timer);
  timer = 0;
  ui.audioContext?.suspend();
}
