import { fixturesAt, seatAt, tableWidth } from '../content/layouts.js';
import { actor, follow, face } from './navigation.js';
import { workerCount, hasLead, passCap, dispatchOpen } from '../core/economy.js';
import { spot, crew } from '../content/venues.js';
import { distance } from './grid.js';
import { restoring } from '../content/expansion.js';
import { serve, waitingGuests } from './guests.js';

export function staff(sim, sh) {
  while (sh.workers.length < workerCount(sim.p, sh.s)) {
    const id = sh.workers.length,
      home = spot(sh.v, [-2.5, 2.5, -7.5, 7.5, 0][id], sh.v.id >= 3 ? -1.08 : -0.25);
    const o = actor(home, 'staff', id);
    Object.assign(o, { home, name: crew[sh.s.id * 5 + id], job: null, available: 0, completed: 0 });
    sh.workers.push(o);
  }
}
export const nearSeat = (v, i, rank = 1) => {
  const [x, z] = seatAt(v, i);
  return spot(v, x + Math.max(1.54, tableWidth(v, rank) / 2 + 0.61), z - 0.53);
};
// An owner who just paid for a table often stands on the usual serving side.
function serviceSide(sim, v, i) {
  const right = nearSeat(v, i, sim.shifts[v.id].s.tables[i]);
  if (distance(sim.player, right) > 1.1) return right;
  const [x] = seatAt(v, i);
  return { x: 2 * (v.x + x) - right.x, z: right.z };
}
const jobNames = {
  supply: 'Stocking the pass',
  serve: 'Serving table ',
  clean: 'Clearing table ',
  pack: 'Packing courier order',
  mop: 'Mopping the floor',
  wash: 'Returning plates',
  put: 'Placing meals',
};
function assign(sim, sh, w) {
  const { s, v, workers } = sh;
  const auto = hasLead(sim.p, s);
  const count = (kind) => workers.filter((a) => a.job?.kind === kind).length;
  const reserved = (kind, i) => workers.some((a) => a.job?.kind === kind && a.job.i === i);
  const can = (role) => auto || s.role === role || s.role === 'Service';
  const waiting = waitingGuests(sh);
  const pending = waiting.find((g) => !reserved('serve', g.seat));
  const needStock = s.stock < Math.max(2, waiting.length + 1);
  const canStock = auto || s.role === 'Stock';
  const deliverable =
    !restoring(s, 'delivery') &&
    !(s.work?.job.refit && restoring(s, 'kitchen')) &&
    dispatchOpen(sim.p, s) &&
    sh.courier.phase === 'waiting' &&
    s.ready > 0 &&
    !count('pack');
  function job(kind, to, i, extra) {
    w.job = { kind, to, i, ...extra };
    w.task = jobNames[kind] + (kind === 'serve' || kind === 'clean' ? i + 1 : '');
    w.idle = false;
    w.path = null;
    w.stall = 0;
    w.since = sim.time;
    if (auto) {
      sh.decisions++;
      sh.lastOrder = w.name + ' · ' + w.task;
    }
  }
  function station(n) {
    const slots = fixturesAt(s, n)
      .slice(0, n === 'kitchen' ? s.cooks : s.counter)
      .map(([x, z]) => spot(v, x, z + 1.26));
    const score = (a) =>
      distance(w, a) + 10 * workers.filter((b) => b.job && distance(b.job.to, a) < 0.9).length;
    return slots.sort((a, b) => score(a) - score(b))[0];
  }
  const supply = () => {
    if (s.work?.job.refit && ['kitchen', 'counter'].includes(s.work.job.key)) return false;
    if (!canStock || !s.ready || s.stock >= passCap(s) || count('supply') + count('put') >= s.counter)
      return false;
    job('supply', station('kitchen'));
    return true;
  };
  if (
    !(s.work?.job.refit && restoring(s, 'counter')) &&
    pending &&
    s.stock > count('serve') &&
    can('Wait tables')
  ) {
    job('serve', station('counter'), pending.seat, { guest: pending });
    return;
  }
  if (needStock && supply()) return;
  if (deliverable && (!pending || s.stock > 0)) {
    job('pack', station('kitchen'));
    return;
  }
  if (s.spill && can('Clean') && !count('mop')) {
    job('mop', spot(v, s.spill.x, s.spill.z));
    return;
  }
  const dirty = restoring(s, 'wash') ? -1 : s.dirty.findIndex((d, i) => d && !reserved('clean', i));
  if (dirty !== -1 && can('Clean')) {
    job('clean', serviceSide(sim, v, dirty), dirty);
    return;
  }
  if (supply()) return;
  w.idle = true;
  w.task =
    s.role === 'Break' && !auto
      ? 'On break'
      : waiting.length && !s.stock
        ? 'Waiting for food'
        : 'Available';
}
function finish(sim, sh, w) {
  const j = w.job,
    s = sh.s,
    v = sh.v;
  function onward(kind, to) {
    w.job = { ...j, kind, to, carrying: true };
    w.path = null;
    w.since = sim.time;
    w.available = sim.time + 0.18;
    w.task = jobNames[kind] + (kind === 'serve' ? j.i + 1 : '');
  }
  w.reach = sim.time;
  if (j.kind === 'mop') {
    if (!j.until) j.until = sim.time + 2.4;
    if (sim.time < j.until) return;
    s.spill = null;
  }
  if (j.kind === 'supply' && s.ready) {
    w.load = Math.min(s.ready, passCap(s) - s.stock, 2 + Math.floor(s.training / 2));
    if (w.load > 0) {
      s.ready -= w.load;
      const options = fixturesAt(s, 'counter').map(([x, z]) => spot(v, x, z - 1.26));
      return onward('put', options.sort((a, b) => distance(w, a) - distance(w, b))[0]);
    }
  }
  if (j.kind === 'put') s.stock += w.load;
  if (j.kind === 'serve') {
    if (j.carrying) {
      if (!serve(sim, sh, j.guest, w)) s.stock++;
    } else if (s.stock && j.guest.stage === 'wait') {
      w.load = 1;
      s.stock--;
      return onward('serve', serviceSide(sim, v, j.i));
    }
  }
  if (j.kind === 'clean' && s.dirty[j.i]) {
    s.dirty[j.i] = false;
    w.load = -1;
    return onward('wash', spot(v, -7.96, -1.49));
  }
  if (j.kind === 'pack') {
    if (j.carrying) {
      if (sh.courier.phase === 'waiting') sh.courier.packed += w.load;
      else s.ready += w.load;
    } else if (s.ready && sh.courier.phase === 'waiting') {
      w.load = Math.min(3 - sh.courier.packed, s.ready);
      if (w.load > 0) {
        s.ready -= w.load;
        return onward('pack', spot(v, 8, -5));
      }
    }
  }
  w.job = null;
  w.completed++;
  w.load = 0;
  w.available = sim.time + (j.kind === 'wash' ? 1.22 / s.wash : 0.3);
}
export function runTeam(sim, sh, people, dt) {
  for (const w of sh.workers) {
    const work = sh.s.work?.job;
    if (
      work &&
      w.job &&
      (work.key === 'style' ||
        (work.key === 'table' && w.job.i === work.index) ||
        (work.key === 'wash' && ['wash', 'clean'].includes(w.job.kind)) ||
        (work.key === 'delivery' && w.job.kind === 'pack') ||
        (work.refit &&
          ((work.key === 'counter' && ['supply', 'serve', 'put'].includes(w.job.kind)) ||
            (work.key === 'kitchen' && ['supply', 'pack', 'put'].includes(w.job.kind)))))
    ) {
      if (w.load > 0) {
        if (w.job.kind === 'serve') sh.s.stock += w.load;
        else sh.s.ready += w.load;
      }
      w.load = 0;
      w.job = null;
      w.path = null;
      w.task = 'Moving clear';
    }
    if (restoring(sh.s, 'style')) {
      w.task = 'Waiting outside renovation';
      w.idle = true;
      follow(sim, w, spot(sh.v, [-5, 5, -2.5, 2.5, 0][w.id], -4.51), sh.grid, people, 3, dt, 0.5);
      continue;
    }
    if (sim.time < w.available) continue;
    if (!w.job && (!w.retryJob || sim.time > w.retryJob)) {
      assign(sim, sh, w);
      w.retryJob = sim.time + 0.28;
    }
    const j = w.job;
    if (j && sim.time - w.since > 10) {
      // Return reserved inventory before trying another available task.
      if (w.load > 0) {
        if (j.kind === 'serve') sh.s.stock += w.load;
        else sh.s.ready += w.load;
      }
      w.job = null;
      w.load = 0;
      w.path = null;
      w.task = 'Rerouting';
      sh.replans++;
      continue;
    }
    const speed = 3.25 + 0.24 * sh.s.training + 0.11 * sim.p.skill;
    if (follow(sim, w, j?.to ?? w.home, sh.grid, people, speed, dt, j?.carrying ? 0.57 : 0.47)) {
      if (j) {
        if (j.kind === 'clean' || (j.kind === 'serve' && j.carrying))
          w.angle = ((j.to.x > sh.v.x + seatAt(sh.v, j.i)[0] ? -1 : 1) * Math.PI) / 2;
        else w.angle = j.kind === 'put' ? 0 : Math.PI;
        finish(sim, sh, w);
      } else face(w, 0, dt);
    }
  }
}
