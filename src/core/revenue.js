import { ownsCard } from './rewards.js';
import { venues, levelOrders } from '../content/venues.js';

export const level = (p) => levelOrders.filter((n) => n <= p.orders).length;
export const ordersLeft = (p, required) => Math.max(0, (levelOrders[required - 1] || 0) - p.orders);
export const tables = (s) => s.tables.filter(Boolean).length;
export const maturity = (s) => Math.min(1, s.orders / (24 + 8 * s.id));
export const reputation = (s) => 1 + Math.floor(maturity(s) * 4);
export function orderValue(p, s) {
  const base = venues[s.id].price;
  const growth = 0.56 + 0.24 * maturity(s);
  return Math.round(
    base *
      growth *
      (1 + 0.03 * (s.refits || 0) + 0.15 * (s.style - 1) + 0.06 * p.skill + 0.012 * (level(p) - 1)),
  );
}
export const vipRate = (p, s) =>
  Math.round(
    (2 + 0.1 * Math.floor(level(p) / 5) + 0.1 * s.id + 0.1 * (reputation(s) - 1)) *
      (ownsCard(p, 'host') ? 1.1 : 1) *
      100,
  ) / 100;
export function bill(p, s, g, personal = false) {
  const regular = orderValue(p, s) * (1 + (s.tables[g.seat] - 1) * 0.18);
  return Math.round(regular * (g.vip ? (g.rate ?? vipRate(p, s)) : 1) * (personal ? 1.12 : 1));
}
