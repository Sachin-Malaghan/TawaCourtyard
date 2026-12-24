import {
  capacity,
  chairOffset,
  chairSide,
  restoring,
  works,
  fee,
  wcSide,
} from '../content/expansion.js';
import { nightRush } from '../core/clock.js';
import { vipRate } from '../core/revenue.js';
import { vipFrom } from '../content/engagement.js';
export function waitingGuests(sh) {
  return sh.guests
    .filter((g) => g.stage === 'wait')
    .sort((a, b) => (sh.s.vipFirst ? Number(b.vip) - Number(a.vip) : 0) || a.since - b.since);
}
export function demandFactor(p, s) {
  const pressure = Math.min(0.42, Math.max(0, Math.log2(1 + p.cash / 4500) * 0.075));
  // Evenings are busy. Together with a campaign the doors still need a limit.
  return Math.max(0.42, (1 + pressure) * (s.campaign > 0 ? 0.53 : 1) * (p.night ? nightRush : 1));
}
import { learningService } from '../content/opening.js';
import { aisle, seatAt } from '../content/layouts.js';
import { spot } from '../content/venues.js';
import { actor, lane, face, obstacle } from './navigation.js';
import { credit } from '../core/economy.js';
import { level, tables, bill } from '../core/revenue.js';

// Guests form a short line along the promenade. Only the
// front guest may reserve a clean table. Exits stay on the opposite side.
export function demand(p, s) {
  const count = tables(s),
    lv = level(p);
  return {
    line: Math.min(p.night ? 4 : 3, 1 + Math.floor(count / 3) + Number(lv >= 4) + Number(!!p.night)),
    interval: Math.max(1.85, 4.55 - 0.31 * count - 0.052 * lv) * demandFactor(p, s),
    vipEvery: lv < vipFrom ? 0 : Math.max(5, 10 - Math.floor(lv / 5)),
  };
}
function arrivals(sim, sh, people, dt) {
  const { v, s, guests } = sh,
    side = v.z < 10 ? -1 : 1,
    edge = 11.55 * side;
  if (restoring(s, 'style')) return;
  sh.spawn -= dt;
  const line = guests.filter((g) => g.stage === 'queue');
  const settings = demand(sim.p, s);
  if (sh.spawn <= 0 && line.length < settings.line) {
    const start = spot(v, 12.5, edge);
    if (!obstacle(people, null, start.x, start.z, 1.27)) {
      sh.arrivals = (sh.arrivals || 0) + 1;
      const g = actor(start, 'guest', sim.seq++);
      const vip = !!settings.vipEvery && (s.untilVip ?? 0) === 0;
      if (settings.vipEvery) s.untilVip = vip ? settings.vipEvery - 1 : Math.max(0, s.untilVip - 1);
      Object.assign(g, {
        stage: 'queue',
        vip,
        rate: vip ? vipRate(sim.p, s) : 1,
        angle: -Math.PI / 2,
        path: [spot(v, vip && s.vipFirst ? 10.8 : 9.95, edge)],
        joined: sim.time,
      });
      line.push(g);
      guests.push(g);
      people.push(g);
      sh.spawn = settings.interval;
    }
  }

  const priority = line.find((g) => g.vip && s.vipFirst);
  let regular = 0;
  for (const g of line) {
    const fast = g === priority;
    const x = fast ? 10.8 : 9.95;
    const goal = spot(v, x, side * (fast ? 6.92 : 8.08 + regular++ * 1.09));
    if (g.path.length && g.path[0].z === v.z + edge) g.path[0].x = v.x + x;
    else if (!g.path.length || g.path[0].z !== v.z + edge) {
      if (Math.hypot(g.x - goal.x, g.z - goal.z) > 0.01) g.path = [goal];
      else g.path = [];
    }
    if (g.path.length) {
      lane(sim, g, people, dt);
      continue;
    }
    face(g, side === 1 ? Math.PI : 0, dt);
    if (g !== (priority || line[0]) || sim.time < (sh.admitAt || 0)) continue;
    for (let k = 0; k < 6; k++) {
      const i = (sh.cursor + k) % 6;
      if (!s.tables[i] || s.dirty[i] || restoring(s, 'table', i)) continue;
      const slots = capacity(s.tables[i]);
      let chair = 0;
      while (chair < slots && guests.some((o) => o.seat === i && o.chair === chair)) chair++;
      if (chair === slots) continue;
      const [left, z] = seatAt(v, i),
        cx = left + chairOffset(slots, chair);
      g.stage = 'arrive';
      g.seat = i;
      g.chair = chair;
      g.side = chairSide(slots, chair);
      const row = aisle(v, i, g.side);
      g.path = [spot(v, x, row), spot(v, cx, row), spot(v, cx, z + g.side * 0.9)];
      if (side > 0 && row >= 6.8)
        g.path.unshift(spot(v, 8.55, g.z - v.z)), (g.path[1] = spot(v, 8.55, row));
      sh.cursor = (i + 1) % 6;
      sh.admitAt = sim.time + Math.max(1.36, (3.8 - 0.37 * s.counter) * demandFactor(sim.p, s));
      break;
    }
  }
}
function depart(sim, sh, g) {
  const { v, s } = sh,
    i = g.seat;
  const x = g.x - v.x;
  if (g.stage === 'eat' && !restoring(s, 'table', i) && !restoring(s, 'style')) {
    s.dirty[i] = true;
    s.mealsFinished = (s.mealsFinished || 0) + 1;
    if (s.mealsFinished % 6 === 0 && !s.spill) s.spill = { x: 3.8, z: -0.63 };
    if (s.restroom && s.mealsFinished % 3 === 0 && !sh.guests.some((a) => a.wc)) g.wc = true;
  }
  g.stage = 'leave';
  g.left = sim.time;
  g.sitting = false;
  g.blocked = 0;
  // Branch before the public exit. Washroom guests rejoin the promenade
  // beyond the exit lane so neither direction ever crosses the other.
  const edge = wcSide(s) * (s.id < 3 ? (g.wc ? 10.83 : 11.4) : g.wc ? 12.75 : 11.58);
  // Two successive merges, never a shared point with arrivals.
  g.path = [
    spot(v, x, aisle(v, i, g.side)),
    spot(v, -9.9, aisle(v, i, g.side)),
    spot(v, -9.9, edge),
    spot(v, -12.55, edge),
  ];
}
export function serve(sim, sh, g, o) {
  if (g.stage !== 'wait' || restoring(sh.s, 'table', g.seat) || restoring(sh.s, 'style')) return false;
  g.stage = 'eat';
  g.finish = sim.time + (sim.p.night ? 4.4 : 5.8);
  g.received = sim.time;
  o.reach = sim.time;
  const personal = o === sim.player;
  const amount = bill(sim.p, sh.s, g, personal);
  if (personal) sh.s.selfServed = (sh.s.selfServed || 0) + 1;
  const paid = credit(sim.p, sh.s, amount);
  if (g.vip) sh.s.vipOrders = (sh.s.vipOrders || 0) + 1;
  g.paid = paid;
  sim.effect('sale', g, paid);
  return true;
}
export function diners(sim, sh, people, dt) {
  for (const { job: work } of works(sh.s)) {
    if (work.key !== 'style' && work.key !== 'table') continue;
    for (const guest of sh.guests) {
      if (work.key === 'table' && guest.seat !== work.index) continue;
      if (guest.stage === 'arrive' && !guest.divert) {
        guest.divert = true;
        if (guest.path.length > 1) guest.path.splice(guest.path.length - 1, 1);
      } else if (guest.stage === 'eat' || guest.stage === 'wait') depart(sim, sh, guest);
    }
    if (work.key === 'table') sh.s.dirty[work.index] = false;
  }
  arrivals(sim, sh, people, dt);
  for (const g of sh.guests) {
    if (g.stage === 'queue') continue;
    if (g.stage === 'washroom') {
      if (g.path.length) {
        lane(sim, g, people, dt);
        continue;
      }
      if (!g.outAt) {
        const amount = fee(sh.s);
        sh.s.wcVisits = (sh.s.wcVisits || 0) + 1;
        sim.p.sales += amount;
        sh.s.sales += amount;
        sim.p.till += amount;
        g.outAt = sim.time + 2.8;
        g.paid = amount;
        g.received = sim.time;
        continue;
      }
      if (sim.time >= g.outAt) {
        g.wc = false;
        g.stage = 'leave';
        const far = (sh.s.id < 3 ? 12.39 : 13.7) * wcSide(sh.s);
        g.path = [spot(sh.v, -8.25, far), spot(sh.v, -12.55, far)];
      }
      continue;
    }
    if (g.stage === 'arrive') {
      if (lane(sim, g, people, dt)) {
        if (g.divert) {
          depart(sim, sh, g);
          continue;
        }
        g.sitting = true;
        g.stage = 'wait';
        g.since = sim.time;
      }
    } else if (g.stage === 'leave') {
      // In solo service, release the only seat as soon as the guest clears
      // the chair. A fresh guest can approach while the owner washes up.
      if (sh.s.server === false && g.path.length < 4) delete g.seat;
      if (g.wc && g.path.length === 1) {
        delete g.seat;
        g.stage = 'washroom';
        g.path = [spot(sh.v, -8.25, g.z - sh.v.z)];
        continue;
      }
      if (lane(sim, g, people, dt)) {
        g.stage = 'gone';
        sh.departures++;
        sh.longest = Math.max(sh.longest, sim.time - g.left);
      }
    } else {
      face(g, g.side === 1 ? Math.PI : 0, dt);
      if (
        (g.stage === 'eat' && sim.time >= g.finish) ||
        (g.stage === 'wait' && sim.time - g.since > 42 && !learningService(sh.s))
      ) {
        if (g.stage === 'wait') sh.lost++;
        depart(sim, sh, g);
      }
    }
  }
  sh.guests = sh.guests.filter((g) => g.stage !== 'gone');
}
