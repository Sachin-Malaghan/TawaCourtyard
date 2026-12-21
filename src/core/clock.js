// Day and night take turns while the game is open. Lengths are in seconds of
// play, so time stands still while the game is paused or closed.
export const dayLength = 240,
  nightLength = 120;
// The opening lessons stay in daylight. The first evening comes after them.
export const nightsFrom = 9;
// Guests arrive this much sooner at night.
export const nightRush = 0.6;
export const cycling = (p) => !!p.night || p.orders >= nightsFrom;
export const phaseLength = (p) => (p.night ? nightLength : dayLength);
export const phaseLeft = (p) => Math.max(0, phaseLength(p) - (p.skyTime || 0));
export function turnSky(p) {
  p.night = !p.night;
  p.skyTime = 0;
}
// Returns true on the tick where day becomes night or night becomes day.
export function skyTick(p, dt) {
  if (!cycling(p)) return false;
  p.skyTime = (p.skyTime || 0) + dt;
  if (p.skyTime < phaseLength(p)) return false;
  turnSky(p);
  return true;
}
