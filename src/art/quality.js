import { renderer, resize, detail } from './engine.js';
import { runtime, visuals } from '../core/session.js';

// Graphics follow what the phone can do. Automatic mode starts at the middle
// level and steps down when frames stay slow. It never steps back up by
// itself, because switching to and fro would look worse than either level.
export const levels = [
  // Ratio is drawn pixels per screen point. Phones have 2.6 to 3.5; below
  // about 2 the picture is stretched and looks soft at every zoom.
  { name: 'Low', ratio: 1.25, shadows: false, near: 24 },
  { name: 'Medium', ratio: 2, shadows: true, near: 52 },
  { name: 'High', ratio: 3, shadows: true, near: 52 },
];
export const modes = ['Automatic', 'Low', 'Medium', 'High'];
const slow = 1 / 26,
  patience = 3;
let level = -1,
  automatic = 1,
  average = 1 / 60,
  strained = 0,
  settling = 4;
export const currentLevel = () => Math.max(0, level);
export const quality = () => levels[Math.max(0, level)];
export const rate = () => Math.round(1 / average);
// Beyond this distance people are drawn with the simple shared shapes.
export const simple = () => visuals.radius > quality().near;
// The speed test holds one level until it ends.
let forced = null;
export function forceLevel(n) {
  forced = n;
  applyQuality();
}
export function applyQuality() {
  const mode = runtime.progress?.graphics || 0,
    next = forced ?? (mode ? mode - 1 : automatic);
  if (next === level) return;
  level = next;
  renderer.setPixelRatio(Math.min(devicePixelRatio, levels[level].ratio));
  resize();
  settling = 2;
}
// A phone that needed Low before starts there, with lighter models as well.
export function startQuality(p) {
  automatic = p.slow ? 0 : 1;
  if (p.graphics !== 1 && (p.graphics || !p.slow)) return;
  detail.ball = [8, 6];
  detail.round = 10;
}
export function measure(seconds) {
  // Ignore single long frames, such as those after a pause or while loading.
  if (seconds > 0.6) return;
  average += (seconds - average) * 0.05;
  if (settling > 0) {
    settling -= seconds;
    return;
  }
  strained = average > slow ? strained + seconds : 0;
  if (strained < patience || runtime.progress.graphics || !automatic) return;
  automatic--;
  runtime.progress.slow = true;
  strained = 0;
  applyQuality();
}
