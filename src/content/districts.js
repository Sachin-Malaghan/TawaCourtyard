import { airport, centre, grounds, places, placeBuilt, placeIncome } from './town.js';
// Project order is also the stable index used by the operations ledger.
export const office = { title: 'Founder’s office', x: grounds.office.x, z: grounds.office.z };
export const districts = [
  {
    title: 'Harbour Homes',
    ground: 'homes',
    x: grounds.homes.x,
    z: grounds.homes.z,
    cost: 260,
    cafes: 1,
    trades: 0,
    yield: 25,
    detail: 'Lease the first apartments. Rent goes to your till.',
  },
  {
    title: 'Market Row',
    ground: 'market',
    x: grounds.market.x,
    z: grounds.market.z,
    cost: 850,
    cafes: 2,
    trades: 0,
    yield: 60,
    detail: 'Pack a crate of preserves for every 5 café orders. Store up to 24 crates.',
  },
  {
    title: 'West Port',
    x: -55,
    z: -21,
    cost: 2400,
    cafes: 3,
    trades: 0,
    yield: 85,
    detail: 'Import spice sacks and export your preserves by sea.',
  },
  {
    title: 'City Bank',
    ground: 'bank',
    x: grounds.bank.x,
    z: grounds.bank.z,
    cost: 4900,
    cafes: 4,
    trades: 1,
    yield: 140,
    detail: 'Finance the business district. Earn an extra ₹300 on every export.',
  },
  {
    title: 'Skyline Rail',
    ground: 'rail',
    x: grounds.rail.x,
    z: grounds.rail.z,
    cost: 9200,
    cafes: 5,
    trades: 3,
    yield: 220,
    detail: 'Connect the towers by elevated train. Cut new voyages from 35 to 22 seconds.',
  },
  {
    title: 'Bay Airport',
    x: airport.x,
    z: airport.z,
    cost: 16500,
    cafes: 6,
    trades: 6,
    yield: 380,
    detail: 'Open the international terminal. Earn another ₹550 on every export.',
  },
];
// These two districts also wait for the place beside them.
export const districtAfter = { 0: 'fountain', 1: 'corner' };
export const executives = [
  ['Neha', 'Arun'],
  ['Meera', 'Yash'],
  ['Anika', 'Vihaan'],
  ['Ravi', 'Tara'],
  ['Kiran', 'Sara'],
  ['Naina', 'Om'],
  ['Zoya', 'Ved'],
  ['Aria', 'Rishi'],
  ['Nikhil', 'Rhea'],
  ['Surya', 'Isha'],
  ['Leela', 'Mohan'],
  ['Kavya', 'Ali'],
];
export const tradeTerms = { importCost: 180, sacks: 6, crates: 4, spices: 2, payout: 820 };
export const cafeCount = (p) => p.shops.filter((s) => s.ceo).length;
export function cityState() {
  return {
    built: 0,
    places: {},
    leads: [],
    crates: 0,
    packed: 0,
    spices: 0,
    exports: 0,
    imports: 0,
    clock: 0,
    income: 0,
    voyage: null,
  };
}
export const cityIncome = (city) =>
  placeIncome(city) +
  city.leads.reduce((n, lead, i) => n + Math.round(districts[i].yield * (lead === 1 ? 1.25 : 1)), 0);
export const cityPeriod = 30;
export const portOpen = (city) => city.leads.length >= 3;
export const tradePayout = (city) =>
  tradeTerms.payout + (city.leads.length >= 4 ? 300 : 0) + (city.leads.length >= 6 ? 550 : 0);
export function buildLock(p) {
  const c = p.city,
    d = districts[c.built];
  if (c.leads.length < c.built) return 'Appoint a CEO for ' + districts[c.built - 1].title;
  if (!d) return 'All districts built';
  const near = districtAfter[c.built];
  if (near && !placeBuilt(c, near)) return 'Build ' + places[near].title + ' first';
  if (cafeCount(p) < d.cafes) return 'Café CEOs · ' + cafeCount(p) + ' / ' + d.cafes;
  if (c.exports < d.trades) return 'Exports · ' + c.exports + ' / ' + d.trades;
  return '';
}
export const activeSite = (c) => (c.built > c.leads.length ? c.built - 1 : c.built);
// A district by number, a town place by key, or the whole town for -1.
export function cityCentre(id) {
  if (typeof id === 'string') return id === 'fountain' ? centre : grounds[id];
  return districts[id] || (id === -1 ? { x: 0, z: 160 } : office);
}
