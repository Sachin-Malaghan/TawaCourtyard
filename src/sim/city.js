import {
  districts,
  cityPeriod,
  cityIncome,
  buildLock,
  tradeTerms,
  tradePayout,
  portOpen,
} from '../content/districts.js';
import { places, placeLock } from '../content/town.js';
import { goals } from '../core/economy.js';
import { isOpen } from '../content/opening.js';
export function handoffLock(p, s) {
  if (!isOpen(s)) return 'Finish construction';
  const missing = goals(p, s.id + 1).find(([, n, need]) => n < need);
  return missing ? missing[0] + ' · ' + missing[1] + ' / ' + missing[2] : '';
}
export function appoint(p, index, profile) {
  if (![1, 2].includes(profile)) return false;
  if (index < 6) {
    const s = p.shops[index];
    if (!s || s.ceo || handoffLock(p, s)) return false;
    s.ceo = profile;
  } else {
    const c = p.city;
    if (index !== 6 + c.leads.length || c.built <= c.leads.length) return false;
    c.leads.push(profile);
  }
  return true;
}
export function develop(p, index, free = false) {
  const c = p.city,
    site = districts[index];
  if (!site || index !== c.built || buildLock(p) || (!free && p.cash < site.cost)) return false;
  if (!free) p.cash -= site.cost;
  c.built++;
  return true;
}
// Work on a town place runs on the game clock, one site at a time.
export function buildPlace(p, key, now, free = false) {
  const d = places[key];
  if (!d || placeLock(p, key) || (!free && p.cash < d.cost)) return false;
  if (!free) p.cash -= d.cost;
  if (free) (p.city.places ??= {})[key] = 1;
  else p.city.site = { key, seconds: d.seconds, until: now + d.seconds };
  return true;
}
// Returns the key of a place that has just been finished.
export function finishPlace(p, now) {
  const c = p.city;
  if (!c.site || now < c.site.until) return '';
  const { key } = c.site;
  (c.places ??= {})[key] = 1;
  delete c.site;
  return key;
}
export function tradeLock(p, type, free = false) {
  const c = p.city,
    t = tradeTerms;
  if (!portOpen(c)) return 'Appoint the port CEO';
  if (c.voyage) return 'Ship at sea';
  if (type === 'import') {
    if (c.spices + t.sacks > 12) return 'Export to clear storage';
    if (!free && p.cash < t.importCost) return 'Collect more money';
  } else if (type === 'export') {
    if (c.spices < t.spices) return 'Import spices first';
    if (c.crates < t.crates) return 'Crates · ' + c.crates + ' / ' + t.crates;
  } else return 'Unknown cargo';
  return '';
}
export function dispatch(p, type, free = false) {
  if (tradeLock(p, type, free)) return false;
  const c = p.city,
    t = tradeTerms;
  if (type === 'import') {
    if (!free) p.cash -= t.importCost;
  } else {
    c.spices -= t.spices;
    c.crates -= t.crates;
  }
  const duration = c.leads.length >= 5 ? 22 : 35;
  c.voyage = { type, duration, left: duration, value: type === 'import' ? t.sacks : tradePayout(c) };
  return true;
}
function receive(p, n) {
  p.till += n;
  p.sales += n;
  p.city.income += n;
}
export function cityTick(p, dt) {
  const c = p.city;
  if (!cityIncome(c)) return;
  c.clock += dt;
  while (c.clock >= cityPeriod) {
    c.clock -= cityPeriod;
    receive(p, cityIncome(c));
    // Logistics directors pool their capacity once the market is staffed.
    if (c.leads.length >= 2) c.crates = Math.min(24, c.crates + c.leads.filter((v) => v === 2).length);
  }
  const trip = c.voyage;
  if (!trip) return;
  trip.left -= dt;
  if (trip.left > 0) return;
  if (trip.type === 'import') {
    c.imports++;
    c.spices += trip.value;
  } else {
    c.exports++;
    receive(p, trip.value);
  }
  c.voyage = null;
}
