import { ownsCard } from '../core/rewards.js';
import { usePortion, cookPace } from '../core/pantry.js';
export const batchSize = (s) => s.cooks * Math.min(4, 2 + s.kitchen);
export const servingsLeft = (s) => Math.max(0, batchSize(s) - (s.batchUsed || 0));
export const canCook = (s) => !s.refill && s.cooks > 0 && s.ready < batchSize(s) && servingsLeft(s) > 0;
export function cookBatch(p, sh, dt) {
  const s = sh.s;
  if (!s.cooks) return;
  if (s.refill > 0) {
    s.refill = Math.max(0, s.refill - dt);
    if (!s.refill) s.batchUsed = 0;
    return;
  }
  if (!canCook(s)) return;
  sh.production += (dt * cookPace(p, s) * s.cooks * (1 + 0.06 * p.skill)) / 2.9;
  if (sh.production >= 1) {
    s.ready++;
    sh.production--;
    usePortion(p, s);
    s.batchUsed = (s.batchUsed || 0) + 1;
    if (!servingsLeft(s)) s.refill = (ownsCard(p, 'chef') ? 0.75 : 1) * (10 - 2 * s.kitchen);
  }
}
