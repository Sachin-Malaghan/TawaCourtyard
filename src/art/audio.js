import { interfaceState, runtime } from '../core/session.js';

export function sound(f) {
  if (!runtime.progress.sound || !interfaceState.audioContext) return;
  let a = interfaceState.audioContext.createOscillator(),
    g = interfaceState.audioContext.createGain();
  a.frequency.value = f;
  g.gain.setValueAtTime(0.045, interfaceState.audioContext.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, interfaceState.audioContext.currentTime + 0.17);
  a.connect(g).connect(interfaceState.audioContext.destination);
  a.start();
  a.stop(interfaceState.audioContext.currentTime + 0.18);
}

export function audioOn() {
  if (runtime.progress.sound) {
    try {
      interfaceState.audioContext ??= new AudioContext();
      if (interfaceState.audioContext.state === 'suspended') interfaceState.audioContext.resume();
    } catch {}
  }
}
