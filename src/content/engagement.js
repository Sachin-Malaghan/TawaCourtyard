import { placeKeys, placeBuilt } from './town.js';
// Goals, medals and city ranks. Every figure reads a counter the save already
// keeps, so older saves join in with their real history.
export const ranks = [
  ['Street Corner', 0],
  ['Café Lane', 2],
  ['Courtyard Quarter', 5],
  ['Market Town', 9],
  ['Harbour City', 14],
  ['Skyline City', 19],
  ['Metropolis', 24],
];
// The street-level third-person view opens at this rank. Change the number to
// move the point where the game switches from tycoon to exploration.
export const streetRank = 2;
// Goals open early, with a short first set, so a new player soon claims something.
export const goalsFrom = 3;
// VIP guests start to arrive at this level. No goal may ask for them before.
export const vipFrom = 4;
export const stampCard = 7;

const sum = (list, fn) => list.reduce((n, x) => n + fn(x), 0);
const upgrades = (s) =>
  sum(s.tables, (n) => n) +
  s.kitchen +
  s.cooks +
  s.counter +
  s.wash +
  s.style +
  s.training +
  s.hires +
  s.delivery +
  (s.refits || 0);
export const stats = {
  orders: (p) => p.orders,
  sales: (p) => p.sales,
  vip: (p) => sum(p.shops, (s) => s.vipOrders || 0),
  build: (p) => sum(p.shops, upgrades),
  parcels: (p) => sum(p.shops, (s) => s.deliveries || 0),
  cargo: (p) => p.city.imports + p.city.exports,
  cafes: (p) => p.shops.filter((s) => s.server !== false && s.cooks).length,
  ceos: (p) => p.shops.filter((s) => s.ceo).length,
  districts: (p) => p.city.leads.length,
  places: (p) => placeKeys.filter((key) => placeBuilt(p.city, key)).length,
  rounds: (p) => p.club?.rounds || 0,
};
// key, icon, short title, tiers
export const medals = [
  ['orders', 'cash', 'Meals served', [25, 100, 300, 700, 1200]],
  ['vip', 'team', 'VIP guests', [5, 25, 75, 200]],
  ['build', 'build', 'Improvements', [15, 45, 90, 160]],
  ['cafes', 'open', 'Cafés open', [2, 4, 6]],
  ['ceos', 'hr', 'CEOs appointed', [1, 3, 6]],
  ['districts', 'plot', 'City districts', [1, 3, 6]],
  ['places', 'open', 'Town places opened', [2, 5, 8]],
  ['cargo', 'chart', 'Voyages completed', [2, 8, 20]],
  ['parcels', 'next', 'Courier parcels', [5, 20, 60]],
  ['rounds', 'walk', 'Street visits', [3, 12, 30]],
];
