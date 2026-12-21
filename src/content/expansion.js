export const coast = {
  beach: ['Beach lease', 'Open the sand in front of Tawa House.', 450, 0, -9.8, 0, -7.8],
  terrace: ['Beach café', 'Serve at shaded open-air tables and sun loungers.', 800, 0, -15, 0, -11.9],
  poolPlot: ['Poolside lot', 'Purchase the west lot on the beach.', 1300, -24, -13, -17.8, -12],
  pool: ['Pool garden', 'Build a reflecting pool with a paid sun deck.', 2800, -25, -15, -19.5, -14],
  lodge: [
    'Beach cottages',
    'Build three cottages and take overnight bookings.',
    5600,
    23,
    -15,
    23,
    -11.75,
  ],
  kiosk: [
    'Juice kiosk',
    'Sell fresh juice at the east end of the sand.',
    1500,
    35.5,
    -16.4,
    35.5,
    -12.6,
  ],
  pier: ['Timber pier', 'Build a walkway out over the water.', 3600, 11.8, -23, 11.8, -14.6],
  boats: ['Boat rides', 'Add a jetty and rowing boats around the bay.', 7400, -14.5, -23, -14.5, -14],
  floating: ['Floating restaurant', 'Serve dinner on a deck in the bay.', 14500, -1.4, -28, 11.8, -28],
  lighthouse: [
    'Lighthouse',
    'Raise a lighthouse on its own island. Its beam turns at night.',
    10500,
    24.4,
    -31,
    11.8,
    -31.5,
  ],
};
// Each project opens after another one, and gives [seconds per visit, income].
export const coastAfter = {
  terrace: 'beach',
  poolPlot: 'terrace',
  pool: 'poolPlot',
  lodge: 'terrace',
  kiosk: 'terrace',
  pier: 'terrace',
  boats: 'pier',
  floating: 'boats',
  lighthouse: 'pier',
};
// How many cafés at level 3 each beach place needs. The beach grows with them.
export const coastCafes = {
  beach: 1,
  terrace: 1,
  kiosk: 2,
  poolPlot: 2,
  pool: 3,
  pier: 3,
  lodge: 4,
  boats: 4,
  lighthouse: 5,
  floating: 6,
};
export const readyCafes = (p) => p.shops.filter((x) => x.cooks && x.server && cafeLevel(x) >= 3).length;
export const coastKeys = Object.keys(coast);
export const extras = {
  restroom: [
    'Paid washroom',
    'Build a private washroom near the exit. The fee grows with café level.',
    145,
  ],
  marketing: ['Hire promoters', 'Send a team to the promenade to hand out flyers.', 180],
  ...coast,
};
export const capacity = (r) => Math.min(4, r || 0);
export const chairSide = (r, k) => (r === 4 && k >= 2 ? 1 : -1);
export const chairOffset = (r, k = 0) =>
  r === 4 ? ((k % 2) - 0.5) * 1.03 : (k - (capacity(r) - 1) / 2) * 0.79;
export const wcZ = (s) => (s.id < 3 ? -9.66 : 11.6);
// A café can run several jobs at once. The first is s.work, the rest wait in
// s.more, so older saves load unchanged.
export const works = (s) => (s.work ? [s.work, ...(s.more || [])] : []);
export const restoring = (s, key, i) =>
  works(s).some(({ job }) => job.key === key && (i === undefined || job.index === i));
export const refitting = (s, key) => works(s).some(({ job }) => job.refit && job.key === key);
// Only the item being worked on is busy. Everything else can still be upgraded.
export const busy = (s, key, i) => restoring(s, key, key === 'table' ? i : undefined);
export const cafeLevel = (s) =>
  1 +
  Math.floor((s.orders || 0) / 18) +
  Number(s.tables.filter(Boolean).length >= 3) +
  Number(s.cooks >= 2) +
  Number(s.style >= 2);
export const finishKey = (k, i) => (k === 'table' ? 'table' + i : k);
export const refinable = (k) => ['table', 'style', 'counter', 'wash', 'kitchen', 'delivery'].includes(k);
export const refinements = (s, k, i) => s.finish?.[finishKey(k, i)] || 0;
export const nextRefit = (s, k, i) => 5 + 2 * refinements(s, k, i);
export const wcSide = (s) => (s.id < 3 ? -1 : 1);
export const fee = (s) => 6 + Math.min(12, cafeLevel(s) - 1);
export function expansionLock(p, s, key, r, i, refit) {
  const local = cafeLevel(s);
  if (busy(s, key, i)) return 'Already in progress';
  if (refit) {
    if (local < nextRefit(s, key, i)) return 'Café level ' + nextRefit(s, key, i);
    if (s.style < 3 && key !== 'style') return 'Renovate interior to rank 3';
    if (!s.hr) return 'Hire HR';
  }
  if (key === 'table' && r >= 3 && (s.style < 2 || s.cooks < 2 || s.counter < 2 || local < 4))
    return 'Café 4 · Interior 2 · 2 cooks and counters';
  if (key === 'style' && r >= 2 && (s.tables.filter(Boolean).length < 3 || !s.manager))
    return '3 tables and a manager';
  if (key === 'marketing' && (!s.hr || s.tables.filter((t) => t >= 2).length < 2))
    return 'HR and two upgraded tables';
  if (key === 'restroom' && (!s.manager || s.tables.filter(Boolean).length < 2))
    return 'Manager and two tables';
  if (key in coast) {
    if (s.id !== 0) return 'Visit Tawa House';
    const need = coastCafes[key];
    if (readyCafes(p) < need)
      return need + (need > 1 ? ' cafés' : ' café') + ' at level 3 with a server';
    const requires = coastAfter[key];
    if (requires && !s[requires]) return coast[requires][0] + ' first';
  }
  return '';
}
export function names(k, r, i, refit = false) {
  const noun = {
    table: 'Table ' + (i + 1),
    counter: 'Billing counter',
    kitchen: 'Cooking station',
    wash: 'Dishwashing sink',
    style: 'Café interior',
    delivery: 'Courier desk',
  }[k];
  if (refit) return 'Refit ' + noun.toLowerCase();
  if (k === 'table')
    return r ? 'Table ' + (i + 1) + ' · ' + (r + 1) + ' seats' : 'Build table ' + (i + 1);
  if (k === 'counter' || k === 'kitchen') return noun + ' ' + (r + 1);
  if (noun) return 'Upgrade ' + noun.toLowerCase();
  return extras[k]?.[0];
}
