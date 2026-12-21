import { interfaceState, runtime } from '../core/session.js';
import { startMusic, stopMusic } from './music.js';

function bell(f, delay, peak, length) {
  const ctx = interfaceState.audioContext;
  if (!runtime.progress.sound || !ctx || ctx.state !== 'running') return;
  const at = ctx.currentTime + delay;
  for (const [ratio, amount, decay] of [
    [1, 1, 1],
    [2.01, 0.34, 0.6],
  ]) {
    const a = ctx.createOscillator(),
      g = ctx.createGain();
    a.frequency.value = f * ratio;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak * amount, at + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length * decay);
    a.connect(g).connect(ctx.destination);
    a.start(at);
    a.stop(at + length + 0.02);
  }
}
export const sound = (f) => bell(f, 0, 0.045, 0.24);
// Short motifs in the key of the score.
const cues = {
  coins: [880, 1174.7, 1479.98],
  reward: [587.3, 740, 880, 1174.7],
  fanfare: [587.3, 587.3, 880, 740, 880, 1174.7, 1480],
};
export function cue(name) {
  const gap = name === 'coins' ? 0.055 : name === 'reward' ? 0.085 : 0.12;
  cues[name].forEach((f, i) => bell(f, i * gap, 0.05, name === 'coins' ? 0.26 : 0.6));
}
export function audioOn() {
  if (!runtime.progress.sound) return;
  try {
    interfaceState.audioContext ??= new AudioContext();
    if (interfaceState.audioContext.state === 'suspended') interfaceState.audioContext.resume();
    startMusic();
  } catch {}
}
// Silence everything while the app is in the background.
export function audioOff() {
  stopMusic();
  interfaceState.audioContext?.suspend();
}
