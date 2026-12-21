import { cityState } from '../content/districts.js';
import { beginSite, isOpen, openingPlan } from '../content/opening.js';
import { fresh, newShop, hasLead, orderValue, level } from './economy.js';
export const key = 'tawa.property.3';
const legacy = ['tawa.estate.2', 'tawa.local.1'];
export function migrate(old) {
  const p = fresh(),
    s = newShop(0);
  p.cash = 0;
  p.shops.push(s);
  p.sound = old.sound ?? true;
  const oldRooms = [...(old.places ?? []), ...(old.upper ?? []).flat()].filter(Boolean);
  for (const room of oldRooms) {
    p.cash += room.cash || 0;
    p.till += room.bank || 0;
    p.orders += room.served || 0;
    // Convert movable furniture into a refit allowance. Old coordinates are invalid on this property.
    for (const f of room.fixtures || []) p.cash += f.rank * 100;
    s.kitchen = Math.max(s.kitchen, room.k >= 11 ? 3 : room.k >= 6 ? 2 : 1);
    s.counter = Math.max(s.counter, room.k >= 12 ? 2 : 1);
    s.style = Math.max(s.style, 1 + Math.min(2, Math.floor((room.k || 1) / 10)));
    s.training = Math.max(s.training, Math.min(4, Math.max(0, ...(room.training || []))));
    s.hires = Math.max(s.hires, Math.min(2, (room.staff || []).filter(Boolean).length));
    p.skill = Math.max(p.skill, Math.min(6, Math.floor((room.k || 1) / 4)));
  }
  s.sales = p.sales = Math.max(p.cash + p.till, p.orders * 24);
  s.cooks = s.kitchen;
  s.orders = p.orders;
  s.manager = level(p) >= 3;
  s.hr = level(p) >= 4;
  s.hires += Number(s.manager) + Number(level(p) >= 8);
  p.imported = true;
  return p;
}
export function normalize(saved) {
  saved.city ??= cityState();
  // Cities from before the town plan already have what their districts need.
  saved.city.places ??= {
    ...(saved.city.built > 0 && { fountain: 1 }),
    ...(saved.city.built > 1 && { corner: 1 }),
  };
  const lv = level(saved);
  for (const s of saved.shops) {
    if (s.step === undefined) {
      s.step = openingPlan(s).length;
      s.manager = lv >= 3;
      s.hr = lv >= 4;
      s.cooks = s.kitchen;
      s.hires += Number(s.manager) + Number(lv >= 8);
    }
    if (s.server === undefined) s.server = isOpen(s);
    s.payments ??= {};
  }
  if (saved.owned) saved.shops.push({ ...beginSite(saved.shops.length), soloOpening: false });
  delete saved.owned;
  delete saved.boostUntil;
  return saved;
}
export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved?.shops)) {
      if (saved.playTime === undefined && saved.stamp)
        saved.playTime = saved.stamp > 1e11 ? saved.stamp / 1000 : saved.stamp;
      return normalize(saved);
    }
    for (const k of legacy) {
      const old = JSON.parse(localStorage.getItem(k));
      if (old?.places?.length) return migrate(old);
    }
  } catch {}
  return fresh();
}
export function store(state) {
  if (state.sandbox) return;
  state.progress.stamp = Date.now();
  state.progress.playTime = state.sim.now;
  try {
    localStorage.setItem(key, JSON.stringify(state.progress));
  } catch {
    state.persistent = false;
  }
}
export function resetSave() {
  for (const k of [key, ...legacy]) localStorage.removeItem(k);
  return fresh();
}
