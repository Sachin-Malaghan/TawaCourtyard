import { runtime } from './session.js';
import {
  ranks,
  streetRank,
  goalsFrom,
  vipFrom,
  stampCard,
  stats,
  medals,
} from '../content/engagement.js';
import { level, orderValue } from './revenue.js';
import { portOpen, districts } from '../content/districts.js';
import { places, placeKeys, placeBuilt } from '../content/town.js';

// Calendar days only pick the next set of goals. Closed time never pays, and a
// missed day never removes a stamp.
export const today = (d = new Date()) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
export function club(p) {
  return (p.club ??= { day: '', tasks: [], stamps: 0, cards: 0, medals: {}, rounds: 0, seen: [] });
}
export const cityPoints = (p) =>
  stats.cafes(p) + stats.ceos(p) + 2 * stats.districts(p) + stats.places(p);
export const cityRank = (p) => ranks.filter(([, need]) => cityPoints(p) >= need).length;
export function nextRank(p) {
  const next = ranks[cityRank(p)];
  return next ? { name: next[0], points: cityPoints(p), need: next[1] } : null;
}
export const streetOpen = (p) => cityRank(p) >= streetRank;
// The master key opens the streets as well.
export const strollOpen = (p) => runtime.sandbox || streetOpen(p);
const unit = (p) => Math.max(20, ...p.shops.map((s) => orderValue(p, s)));
const tidy = (n) => (n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 50) * 50);

function choices(p) {
  const lv = level(p),
    open = p.shops.filter((s) => s.server !== false && s.cooks);
  const list = [['sales', tidy(unit(p) * (8 + lv * 0.8))]];
  if (lv >= vipFrom) list.push(['vip', 2 + Math.floor(lv / 8)]);
  if (open.some((s) => s.tables.some((r) => r < 4))) list.push(['build', 2]);
  if (lv >= 10) list.push(['parcels', 1]);
  if (portOpen(p.city)) list.push(['cargo', 2]);
  if (streetOpen(p) && sights(p).length) list.push(['rounds', Math.min(3, sights(p).length)]);
  return list;
}
export const goalsOpen = (p) => p.orders >= goalsFrom && !!p.shops.length;
export function refreshGoals(p, day = today()) {
  if (!goalsOpen(p)) return false;
  const c = club(p);
  // Moving the device clock backwards must not deal another set.
  if (day <= c.day) return false;
  const first = !c.day && level(p) < vipFrom;
  c.day = day;
  c.seen = [];
  const list = choices(p),
    start = [...day].reduce((n, ch) => n * 7 + ch.charCodeAt(0), 0) % list.length;
  const picks = first
    ? [
        ['orders', 5],
        ['sales', tidy(unit(p) * 4)],
        ['build', 1],
      ]
    : [['orders', 8 + 2 * level(p)], list[start], list[(start + 1) % list.length]];
  c.tasks = picks.map(([key, need]) => ({ key, need, from: stats[key](p), reward: tidy(unit(p) * 3) }));
  return true;
}
export const taskCount = (p, t) => Math.max(0, Math.min(t.need, stats[t.key](p) - t.from));
export const taskReady = (p, t) => !t.claimed && taskCount(p, t) >= t.need;
export const cardReward = (p) => tidy(unit(p) * 20);
export function claimTask(p, i) {
  const c = club(p),
    t = c.tasks[i];
  if (!t || !taskReady(p, t)) return null;
  t.claimed = true;
  let paid = t.reward,
    card = false;
  if (c.tasks.every((x) => x.claimed)) {
    c.stamps++;
    if (c.stamps >= stampCard) {
      c.stamps = 0;
      c.cards++;
      card = true;
      paid += cardReward(p);
    }
  }
  p.cash += paid;
  return { paid, card, stamped: c.tasks.every((x) => x.claimed) };
}
export function medalState(p, [key, , , tiers]) {
  const tier = club(p).medals[key] || 0,
    n = stats[key](p),
    need = tiers[tier];
  return { tier, n, need, max: tiers.length, ready: need !== undefined && n >= need };
}
export const medalReward = (p, tier) => tidy(unit(p) * 5 * (tier + 1));
export function claimMedal(p, key) {
  const row = medals.find((m) => m[0] === key);
  if (!row) return 0;
  const { tier, ready } = medalState(p, row);
  if (!ready) return 0;
  const paid = medalReward(p, tier);
  club(p).medals[key] = tier + 1;
  p.cash += paid;
  return paid;
}
export function waiting(p) {
  if (!goalsOpen(p)) return 0;
  return (
    club(p).tasks.filter((t) => taskReady(p, t)).length +
    medals.filter((m) => medalState(p, m).ready).length
  );
}
// Staffed districts and open town places can each be visited once a day.
export const sights = (p) => [
  ...p.city.leads.map((_, i) => i),
  ...placeKeys.filter((key) => placeBuilt(p.city, key)),
];
export const toVisit = (p) => sights(p).filter((id) => !club(p).seen.includes(id));
export const sightName = (id) => (typeof id === 'number' ? districts[id] : places[id]).title;
export function greet(p, id) {
  const c = club(p);
  if (!streetOpen(p) || !toVisit(p).includes(id)) return 0;
  c.seen.push(id);
  c.rounds++;
  const paid = tidy(unit(p) * 1.5);
  p.cash += paid;
  return paid;
}
