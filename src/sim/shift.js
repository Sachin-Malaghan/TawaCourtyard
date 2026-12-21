import { skyTick } from '../core/clock.js';
import { cityTick, finishPlace } from './city.js';
import { upkeep } from './upkeep.js';
import { cookBatch } from './batches.js';
import { resortTick } from './resort.js';
import { clearing, cleanupJob } from '../content/projects.js';

import { clock } from '../content/projects.js';
import { siteFor, isOpen } from '../content/opening.js';
import { finishDue, currentJob, onSite, workAtSite } from './construction.js';
import { fixturesAt, seatAt } from '../content/layouts.js';
import { venues, spot } from '../content/venues.js';
import { actor, follow, move, startMotion, endMotion, settle } from './navigation.js';
import { resetGrid, distance } from './grid.js';
import {
  level,
  hasLead,
  hasHR,
  passCap,
  bagCap,
  dispatchOpen,
  orderValue,
  credit,
} from '../core/economy.js';
import { restoring, refitting } from '../content/expansion.js';
import { diners, serve, waitingGuests } from './guests.js';
import { runTeam, staff, nearSeat } from './team.js';

export function initialize(p, effect = () => {}) {
  const sim = {
    time: 0,
    now: p.playTime ?? clock(),
    p,
    player: actor({ x: -2.5, z: -0.8 }, 'owner', 0),
    shifts: [],
    seq: 1,
    goal: null,
    stick: [0, 0],
    effect,
    nextAction: 0,
  };
  refresh(sim);
  return sim;
}
export function refresh(sim) {
  const p = sim.p;
  for (const s of p.shops) {
    const sh = (sim.shifts[s.id] ??= {
      v: venues[s.id],
      s,
      workers: [],
      guests: [],
      cursor: 0,
      spawn: 0.35,
      departures: 0,
      lost: 0,
      longest: 0,
      replans: 0,
      decisions: 0,
      lastOrder: 'Preparing the shift',
      production: 0,
      courier: { phase: 'away', time: 6, x: 50, packed: 0 },
    });
    staff(sim, sh);
  }
  if (!p.shops.length) {
    sim.lv = 1;
    return;
  }
  if (clearing(p.shops[0])) {
    Object.assign(sim.player, spot(venues[0], 0, 10.75));
    sim.goal = null;
  }
  if (p.plated !== undefined && p.shops[p.plated]?.server !== false) delete p.plated;
  resetGrid(sim);
  settle(sim);
  sim.lv = level(p);
}
export function routeTo(sim, to) {
  if (clearing(sim.p.shops[0])) return;
  sim.goal = sim.grid.closest(to);
  sim.manualUntil = sim.time + 12;
  sim.player.path = null;
  sim.player.until = sim.time + 38;
}
export function walkToGrid(sim, job) {
  if (job.key === 'clean') {
    if (cleanupJob(sim.p.shops[job.id])?.token === job.token && !sim.cleaning) {
      sim.selected = null;
      sim.cleaning = { job, elapsed: 0 };
    }
    return;
  }
  {
    const s = sim.p.shops[job.id];
    s.prices ??= {};
    s.prices[job.token] = job.cost;
    sim.selected = job;
  }
  routeTo(sim, siteFor(job).pad);
  sim.manualUntil = 0;
}
export function collect(sim) {
  const p = sim.p;
  if (!p.till) return;
  const amount = p.till;
  p.cash += amount;
  p.till = 0;
  sim.effect('collect', sim.player, amount);
}
// People never block the owner. Only walls, fixtures and building work do.
function owner(sim, dt) {
  const { player: o, stick, p } = sim,
    speed = 5.4 + p.skill * 0.3;
  if (clearing(p.shops[0])) return;
  if (stick[0] || stick[1]) {
    sim.manualUntil = sim.time + 1;
    sim.goal = null;
    move(sim, o, stick[0] * dt * speed, stick[1] * dt * speed, []);
  } else if (sim.goal && (follow(sim, o, sim.goal, sim.grid, [], speed, dt, 0.45) || sim.time > o.until))
    sim.goal = null;
  const job = currentJob(sim);
  if (job && job.key !== 'clean' && onSite(sim, job)) {
    // Stop at the edge if something fixed covers the centre of a grid.
    if (sim.goal && distance(sim.goal, siteFor(job).pad) < 0.5 && o.stall > 0.17) sim.goal = null;
    return;
  }
  if (sim.time < sim.nextAction) return;
  for (const sh of sim.shifts) {
    const { v, s } = sh;
    if (!isOpen(s) || restoring(s, 'style')) continue;
    if (Math.abs(v.x - o.x) > 11.8 || Math.abs(v.z - o.z) > 10) continue;
    const close = (x, z, d = 1.9) => distance(o, spot(v, x, z)) < d;
    const kitchen = fixturesAt(s, 'kitchen')
      .slice(0, s.cooks)
      .some(([x, z]) => close(x, z, 1.85));
    const counter = fixturesAt(s, 'counter').some(([x, z]) => close(x, z, 1.85));
    const solo = s.server === false;
    const plated = p.plated === s.id;
    // Do not grab dishes or meals en route to a build, or while parked by staff.
    if (
      (sim.selected && (sim.goal || sim.manualUntil <= sim.time)) ||
      (!solo && sim.goal) ||
      (hasLead(p, s) && !(sim.manualUntil > sim.time))
    )
      continue;
    if (s.spill && close(s.spill.x, s.spill.z, 0.95) && !sim.goal) {
      s.spill = null;
      sim.effect('cleanfloor', o);
    }
    const waiting = waitingGuests(sh).find((g) => distance(g, o) < 2.55);
    if ((counter && refitting(s, 'counter')) || (kitchen && refitting(s, 'kitchen'))) continue;
    const dirty = s.dirty.findIndex((d, i) => d && distance(o, spot(v, ...seatAt(v, i))) < 2.55);
    const index = p.bag.indexOf(s.id);
    const trigger = () => {
      sim.nextAction = sim.time + 0.24;
      o.reach = sim.time;
    };
    if (close(8, -2.85) || counter) collect(sim);
    if (!restoring(s, 'wash') && close(-8, -2.85) && p.bag.includes(-1)) {
      p.bag.splice(p.bag.indexOf(-1), 1);
      trigger();
    } else if (index >= 0 && waiting && (!solo || plated)) {
      if (plated) delete p.plated;
      p.bag.splice(index, 1);
      serve(sim, sh, waiting, o);
      trigger();
    } else if (
      !solo &&
      !plated &&
      index >= 0 &&
      close(8, -6.8, 2.24) &&
      sh.courier.phase === 'waiting'
    ) {
      sh.courier.packed++;
      p.bag.splice(index, 1);
      trigger();
    } else if (index >= 0 && !plated && counter && s.stock < passCap(s)) {
      p.bag.splice(index, 1);
      s.stock++;
      trigger();
      if (solo) sim.nextAction = sim.time + 0.7;
    } else if (
      solo &&
      counter &&
      s.stock &&
      !p.bag.length &&
      sh.guests.some((g) => g.stage === 'wait')
    ) {
      // A meal must go through the billing counter before solo table service.
      s.stock--;
      p.bag.push(s.id);
      p.plated = s.id;
      trigger();
    } else if (!restoring(s, 'wash') && dirty >= 0 && p.bag.length < bagCap(p)) {
      p.bag.push(-1);
      s.dirty[dirty] = false;
      trigger();
    } else if (
      kitchen &&
      (!solo || (!p.bag.length && !s.stock && !s.dirty.some(Boolean))) &&
      s.ready > 0 &&
      p.bag.length < bagCap(p) &&
      !p.bag.includes(-1) &&
      s.stock + p.bag.filter((x) => x === s.id).length < passCap(s)
    ) {
      s.ready--;
      p.bag.push(s.id);
      trigger();
    }
  }
}
function delivery(sim, sh, dt) {
  const c = sh.courier,
    s = sh.s;
  if (!dispatchOpen(sim.p, s)) return;
  if (c.phase === 'away') {
    c.time -= dt;
    if (c.time <= 0) {
      c.phase = 'arrive';
      c.x = 37;
    }
  } else if (c.phase === 'arrive') {
    c.x = Math.max(8, c.x - 6.25 * dt);
    if (c.x === 8) c.phase = 'waiting';
  } else if (c.phase === 'waiting' && c.packed >= 3) {
    c.packed = 0;
    c.phase = 'load';
    c.time = 1.15;
    const value = Math.round(orderValue(sim.p, s) * (3.5 + s.delivery * 0.75));
    const paid = credit(sim.p, s, value, true);
    sim.effect('delivery', sh.v, paid);
  } else if (c.phase === 'load') {
    c.time -= dt;
    if (c.time <= 0) c.phase = 'leave';
  } else if (c.phase === 'leave') {
    c.x -= 6.25 * dt;
    if (c.x < -39) {
      c.phase = 'away';
      c.time = 31 - s.delivery * 5;
    }
  }
}
export function tick(sim, dt) {
  sim.time += dt;
  sim.now += dt;
  if (finishDue(sim)) refresh(sim);
  resortTick(sim.p, dt);
  const voyage = sim.p.city.voyage;
  cityTick(sim.p, dt);
  const opened = finishPlace(sim.p, sim.now);
  if (opened) sim.effect('place', opened);
  if (voyage && !sim.p.city.voyage) sim.effect('cargo', voyage, voyage.value);
  if (!sim.p.shops.length) return;
  if (skyTick(sim.p, dt)) sim.effect(sim.p.night ? 'night' : 'day', sim.player);
  const all = [sim.player, ...sim.shifts.flatMap((sh) => [...sh.workers, ...sh.guests])];
  for (const actor of all) startMotion(actor);
  owner(sim, dt);
  if (workAtSite(sim, dt)) refresh(sim);
  for (const sh of sim.shifts) {
    const { s, v } = sh;
    const people = [...sh.guests, ...sh.workers];
    if (upkeep(sim, sh, dt)) refresh(sim);
    if (s.campaign > 0) s.campaign = Math.max(0, s.campaign - dt);
    if (!restoring(s, 'style') && !refitting(s, 'kitchen')) cookBatch(sim.p, sh, dt);
    if (!isOpen(s)) continue;
    diners(sim, sh, people, dt);
    runTeam(sim, sh, people, dt);
    if (!restoring(s, 'style') && !restoring(s, 'delivery')) delivery(sim, sh, dt);
  }
  for (const o of all) endMotion(o, dt);
  if (level(sim.p) !== sim.lv) {
    const lv = level(sim.p);
    refresh(sim);
    sim.effect('level', sim.player, lv);
  }
}
