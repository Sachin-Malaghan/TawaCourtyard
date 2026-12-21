import { interfaceState as ui, runtime } from '../core/session.js';
import { rate, chatter, waves, traffic, crickets, bird, cheer } from './foley.js';

// Environment sound for each place, plus a crowd that cheers real achievements.
export const volumes = ['Off', 'Soft', 'Full'];
export const soundLevel = (p) => p.music ?? 2;
const places = {
  court: { chatter: 0.42, waves: 0.2, traffic: 0.08, crickets: 0 },
  shore: { chatter: 0.1, waves: 0.62, traffic: 0, crickets: 0 },
  city: { chatter: 0.22, waves: 0.04, traffic: 0.42, crickets: 0 },
  night: { chatter: 0.52, waves: 0.18, traffic: 0.14, crickets: 0.12 },
};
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
  wanted = '',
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
  return { ctx, out, scene, beds: {}, clips: {}, queue: Object.keys(makers) };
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
  if (!(name in places.court)) return;
  const gain = play(name, 0, rig.scene, true);
  rig.beds[name] = gain;
  wanted = '';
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
function place() {
  if (['shore', 'resort'].includes(ui.mode) || (ui.mode === 'city' && ui.tracked?.site === 2))
    return 'shore';
  if (runtime.progress.night) return 'night';
  return ['city', 'walk'].includes(ui.mode) ? 'city' : 'court';
}
function balance() {
  const { ctx, scene, beds } = rig,
    p = runtime.progress,
    here = place(),
    volume = p.sound ? [0, 0.4, 0.85][soundLevel(p)] : 0;
  if (volume && here !== 'night' && ctx.currentTime > birdAt) {
    if (birdAt) play('bird' + Math.floor(Math.random() * 4), 0.25 + Math.random() * 0.3, scene);
    birdAt = ctx.currentTime + 5 + Math.random() * 9;
  }
  // Only touch the mix when the place or the setting changes.
  if (wanted === here + volume) return;
  wanted = here + volume;
  const glide = (param, value) => {
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(value, ctx.currentTime, 0.7);
  };
  glide(scene.gain, volume);
  for (const [name, gain] of Object.entries(beds)) glide(gain.gain, places[here][name]);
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
  play(big ? 'ovation' : 'cheer', 0.8, rig.out);
}
// Silence everything while the app is in the background.
export function audioOff() {
  clearInterval(timer);
  timer = 0;
  ui.audioContext?.suspend();
}
