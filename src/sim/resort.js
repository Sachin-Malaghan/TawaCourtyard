import { cafeLevel, restoring } from '../content/expansion.js';
export function advertise(p, s, free = false) {
  if (!s.marketing || s.campaign > 0 || restoring(s, 'style')) return false;
  const price = campaignPrice(s);
  if (!free && p.cash < price) return false;
  if (!free) p.cash -= price;
  s.campaign = 90;
  return true;
}
export const campaignPrice = (s) => Math.min(155, 32 + 3 * cafeLevel(s));
export const resortRates = {
  terrace: { time: 16, income: 60, name: 'Beach café' },
  pool: { time: 22, income: 88, name: 'Daybeds' },
  lodge: { time: 58, income: 360, name: 'Cottage stays' },
  kiosk: { time: 12, income: 45, name: 'Fresh juice' },
  pier: { time: 18, income: 75, name: 'Pier tickets' },
  boats: { time: 30, income: 165, name: 'Boat rides' },
  floating: { time: 26, income: 210, name: 'Bay dinners' },
  lighthouse: { time: 40, income: 270, name: 'Lighthouse tours' },
};
// The beach fills up as more cafés bring people to town.
export const resortIncome = (p, key) =>
  Math.round((resortRates[key].income * Math.min(6, p.shops.length)) / 6);
export function resortTick(p, dt) {
  const s = p.shops[0];
  if (!s?.beach) return;
  s.bookings ??= {};
  for (const [key, rate] of Object.entries(resortRates)) {
    if (!s[key]) continue;
    const booking = (s.bookings[key] ??= { elapsed: 0, visits: 0, total: 0 });
    booking.elapsed += dt;
    if (booking.elapsed < rate.time) continue;
    booking.elapsed -= rate.time;
    booking.visits++;
    const paid = resortIncome(p, key);
    booking.total += paid;
    p.till += paid;
    p.sales += paid;
  }
}
