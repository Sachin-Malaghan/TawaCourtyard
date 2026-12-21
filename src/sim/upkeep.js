import { cafeLevel, works } from '../content/expansion.js';
import { isOpen, balanceDue } from '../content/opening.js';
import { rank, maxRank } from '../content/venues.js';
import { project, contribute } from '../core/economy.js';

// From this café level the manager also runs the store and improves it alone.
export const keeperLevel = 4;
// One upgrade may use at most this share of the wallet, so the player can
// always save for land. Interiors, refits and land stay the player's choice.
export const keeperShare = 0.25;
const pause = 40;
export const keeps = (s) => isOpen(s) && !!s.manager && cafeLevel(s) >= keeperLevel;
export const upkeepOn = (s) => keeps(s) && s.upkeep !== false;
export function nextUpkeep(p, s, selected = null) {
  if (!upkeepOn(s) || works(s).length) return null;
  const wanted = [...s.tables.map((_, i) => ['table', i]), ['cook'], ['kitchen'], ['counter'], ['wash']];
  const jobs = wanted
    .filter(([key, i]) => rank(s, key, i) < maxRank(key))
    .map(([key, i]) => project(p, s, key, i))
    // Leave alone what the player has chosen or started to pay for.
    .filter((job) => job && !s.payments[job.token] && selected?.token !== job.token);
  // A stove without a cook earns nothing, so its cook comes first.
  return (
    jobs.find((job) => job.key === 'cook') || jobs.sort((a, b) => balanceDue(s, a) - balanceDue(s, b))[0]
  );
}
export function upkeep(sim, sh, dt) {
  const { p } = sim,
    { s } = sh;
  if (sim.unlimited || !upkeepOn(s)) return false;
  if (!s.keeper) {
    s.keeper = true;
    sim.effect('keeper', sh.v, s);
  }
  // Each café keeps its own rhythm, so six managers never start together.
  sh.upkeep = (sh.upkeep ?? 10 + 6 * s.id) - dt;
  if (sh.upkeep > 0) return false;
  sh.upkeep = 5;
  const job = nextUpkeep(p, s, sim.selected?.id === s.id ? sim.selected : null);
  if (!job || job.cost > p.cash * keeperShare) return false;
  job.auto = true;
  const result = contribute(p, job, job.cost, false, sim.now);
  if (!result?.done) return false;
  sh.upkeep = pause;
  s.keeperSpend = (s.keeperSpend || 0) + result.paid;
  sim.effect('upkeep', job, result.paid);
  return true;
}
