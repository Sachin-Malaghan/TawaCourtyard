import { extras, coast, wcSide } from './expansion.js';
import { pricedPlot, plan, seatAt } from './layouts.js';
import { venues, crew } from './venues.js';

// Older saves finish their original sequence, including any deposit or active timer.
const originalSteps = [
  ['kitchen', 0, 40, 'Kitchen', 'Build the first cooking station.'],
  ['counter', 0, 25, 'Counter', 'Build a service counter and till for orders.'],
  ['table', 0, 15, 'First table', 'Create a place for the first guest.'],
  ['table', 3, 15, 'Second table', 'Add a second seat so two guests can dine.'],
  ['wash', 0, 10, 'Wash station', 'Give your team a place to return dishes.'],
  ['cook', 0, 20, 'Cook', 'Hire a cook to prepare fresh food.'],
  ['server', 0, 25, 'Server', 'Hire a server to take meals to guests and clear tables.'],
];
export const milestones = [
  ['counter', 0, 55, 'Billing counter', 'Your counter includes a starter stove and a sink.'],
  ['table', 0, 50, 'First table', 'Choose a dotted spot in the dining area.'],
  ['cook', 0, 45, 'Cook', 'Hire a cook. You will stock the counter and serve the first guests.'],
];
export const openingPlan = (s) => (s.soloOpening ? milestones : originalSteps);
export const isOpen = (s) => !!s && (s.step ?? openingPlan(s).length) >= openingPlan(s).length;
export const helperOrders = 3;
export const learningService = (s) =>
  s?.id === 0 && isOpen(s) && s.server === false && s.selfServed < helperOrders;

export const recruiting = (k) => ['cook', 'server', 'hire', 'manager', 'hr', 'marketing'].includes(k);
export const gridKeys = [
  ...Object.keys(extras),
  'kitchen',
  'counter',
  'table',
  'wash',
  'cook',
  'server',
  'manager',
  'hr',
  'hire',
  'style',
  'delivery',
];
export function openingStep(s, n = s.step) {
  const steps = openingPlan(s);
  const [key, slot, amount, name, help] = steps[n];
  const index =
    key === 'table' && n === s.step
      ? (s.tableChoice ?? (s.tables[slot] ? s.tables.indexOf(0) : slot))
      : slot;
  // Already purchased sites retain their original schedule when a player levels up.
  const total = pricedPlot(venues[s.id]).open;
  const spent = steps.slice(0, n).reduce((sum, m) => sum + m[2], 0);
  const proportional = (budget, base) =>
    Math.round((budget * (spent + amount)) / base) - Math.round((budget * spent) / base);
  const cost = s.soloOpening
    ? proportional(s.fitOut ?? 150, 150)
    : s.fitOut === undefined
      ? proportional(total, 150)
      : recruiting(key)
        ? amount
        : proportional(s.fitOut - 45, 105);
  const title =
    key === 'server'
      ? 'Hire ' + crew[5 * s.id] + ' · Server'
      : key === 'cook'
        ? 'Hire a cook'
        : 'Build ' + name.toLowerCase();
  return { id: s.id, key, index, cost, name, title, help, step: n, token: 'opening-' + n };
}
export function beginSite(id) {
  return {
    id,
    step: 0,
    soloOpening: true,
    server: false,
    selfServed: 0,
    kitchen: 0,
    counter: 0,
    wash: 0,
    ready: 0,
    stock: 0,
    tables: [0, 0, 0, 0, 0, 0],
    cooks: 0,
    manager: false,
    hr: false,
    hires: 0,
    role: 'Service',
    training: 0,
    style: 1,
    delivery: 1,
    sales: 0,
    orders: 0,
    deliveries: 0,
    dirty: [],
    payments: {},
  };
}
export function plotInProgress(p) {
  const s = p.shops[p.shops.length - 1];
  return s && !isOpen(s) ? s : null;
}
export const balanceDue = (s, job) => Math.max(0, job.cost - (s.payments?.[job.token] || 0));

// Separate the interaction point from the furniture footprint. Builders are
// still standing on clear floor when a new chair or worktop appears.
export function siteFor(job) {
  const v = venues[job.id],
    layout = plan(v);
  const { key, index } = job;
  let at, walk;
  if (key in coast) {
    const [, , , x, z, u, t] = coast[key];
    return { at: { x, z }, pad: { x: u, z: t } };
  } else if (key === 'restroom') {
    at = [-8.25, wcSide(v) * 9.5];
    walk = [-9.65, wcSide(v) * 9];
  } else if (key === 'land') {
    at = walk = [0, 0];
  } else if (key === 'clean') {
    at = walk = [
      [0.7, -3.3],
      [4.5, 1.55],
      [-2, 5.2],
      [-5.15, 0.45],
    ][index];
  } else if (key === 'kitchen' || key === 'counter') {
    at = layout[key][Math.min(index, 2)];
    walk = [at[0], at[1] + 1.34];
  } else if (key === 'table') {
    at = seatAt(v, index);
    walk = [at[0] + (at[0] > 4 ? -1 : 1) * 1.82, at[1] - 0.32];
  } else if (key === 'wash') {
    at = [-8, -2.85];
    walk = [-8, -1.44];
  } else if (key === 'delivery') {
    at = [8, -6.4];
    walk = [8, -4.87];
  } else if (key === 'style') {
    at = [0.1, -0.56];
    walk = at;
  } else if (key === 'cook') {
    at = layout.kitchen[index];
    walk = [at[0], at[1] + 1.39];
  } else {
    at = [-8, -6.65];
    walk = [-8, -4.17];
  }
  const world = ([x, z]) => ({ x: v.x + x, z: v.z + z });
  return { at: world(at), pad: world(walk) };
}
