import { orderValue } from './revenue.js';
import { isOpen } from '../content/opening.js';

// Each café keeps its own ingredients. One cooked meal uses one portion.
export const stockFrom = 9;
export const packs = [20, 50];
export const lowAt = 15;
const share = 0.12;
export const larder = (s) => 40 + 30 * Math.max(1, s.kitchen);
// A new café, or one from an older save, opens with a full pantry.
export const food = (s) => Math.min(larder(s), s.food ?? larder(s));
export const stocking = (p, s) => p.orders >= stockFrom && isOpen(s);
export const lowStock = (p, s) => stocking(p, s) && food(s) <= lowAt;
// Large packs cost a tenth less per portion.
export const packPrice = (p, s, n) =>
  Math.max(1, Math.round(orderValue(p, s) * share * n * (n >= 50 ? 0.9 : 1)));
export function buyStock(p, s, n, free = false) {
  const amount = Math.min(n, larder(s) - food(s));
  if (!stocking(p, s) || amount < 1) return 0;
  const price = free ? 0 : packPrice(p, s, amount);
  if (p.cash < price) return 0;
  p.cash -= price;
  s.food = food(s) + amount;
  s.stockSpend = (s.stockSpend || 0) + price;
  return amount;
}
// A manager can reorder. A café with a CEO does so unless the player says no.
export const canReorder = (s) => !!(s.manager || s.ceo);
export const reorders = (s) => canReorder(s) && (s.reorder ?? !!s.ceo);
export function usePortion(p, s) {
  if (!stocking(p, s)) return;
  s.food = Math.max(0, food(s) - 1);
  if (s.food <= lowAt && reorders(s)) buyStock(p, s, packs[1]);
}
// With an empty pantry cooks buy at the market, which takes twice as long.
export const cookPace = (p, s) => (stocking(p, s) && !food(s) ? 0.5 : 1);
export const topUpCost = (p) =>
  p.shops.reduce(
    (n, s) => n + (stocking(p, s) && food(s) < larder(s) ? packPrice(p, s, larder(s) - food(s)) : 0),
    0,
  );
export function topUp(p, free = false) {
  if (!free && p.cash < topUpCost(p)) return 0;
  return p.shops.reduce((n, s) => n + buyStock(p, s, larder(s), free), 0);
}
