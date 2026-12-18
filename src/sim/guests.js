import { learningService } from '../content/opening.js';
import { aisle, seatAt } from '../content/layouts.js';
import { spot } from '../content/venues.js';
import { actor, lane, face, obstacle } from './navigation.js';
import { credit } from '../core/economy.js';
import { level, tables, bill } from '../core/revenue.js';

// Guests form a short line along the right side of the road. Only the
// front guest may reserve a clean table. Exits stay on the opposite side.
export function demand(p, s) {
  const count = tables(s),
    lv = level(p);
  return {
    line: Math.min(3, 1 + Math.floor(count / 3) + Number(lv >= 4)),
    interval: Math.max(1.85, 4.55 - 0.31 * count - 0.052 * lv),
    vipEvery: lv < 4 ? 0 : Math.max(5, 10 - Math.floor(lv / 5)),
  };
}
function arrivals(sim, sh, people, dt) {
  const { v, s, guests } = sh,
    side = v.z < 10 ? -1 : 1,
    edge = 11.55 * side;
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
        angle: -Math.PI / 2,
        path: [spot(v, 9.95, edge)],
        joined: sim.time,
      });
      line.push(g);
      guests.push(g);
      people.push(g);
      sh.spawn = settings.interval;
    }
  }
  for (const [n, g] of line.entries()) {
    const goal = spot(v, 9.95, side * (8.08 + n * 1.09));
    if (g.path.length && g.path[0].x === goal.x && g.path[0].z !== v.z + edge) g.path[0] = goal;
    if (!g.path.length && Math.abs(g.z - goal.z) > 0.01) g.path.push(goal);
    if (g.path.length) {
      lane(sim, g, people, dt);
      continue;
    }
    face(g, side === 1 ? Math.PI : 0, dt);
    if (n !== 0 || sim.time < (sh.admitAt || 0)) continue;
    for (let k = 0; k < 6; k++) {
      const i = (sh.cursor + k) % 6;
      if (!s.tables[i] || s.dirty[i] || guests.some((o) => o.seat === i)) continue;
      const [x, z] = seatAt(v, i);
      g.stage = 'arrive';
      g.seat = i;
      g.path = [spot(v, 9.95, aisle(v, i)), spot(v, x, aisle(v, i)), spot(v, x, z - 0.96)];
      sh.cursor = (i + 1) % 6;
      sh.admitAt = sim.time + 3.8 - 0.37 * s.counter;
      break;
    }
  }
}
function depart(sim, sh, g) {
  const { v, s } = sh,
    i = g.seat;
  const [x] = seatAt(v, i);
  if (g.stage === 'eat') s.dirty[i] = true;
  g.stage = 'leave';
  g.left = sim.time;
  g.sitting = false;
  g.blocked = 0;
  const edge = (v.z < 10 ? -1 : 1) * 11.4;
  // Two successive merges, never a shared point with arrivals.
  g.path = [
    spot(v, x, aisle(v, i)),
    spot(v, -9.9, aisle(v, i)),
    spot(v, -9.9, edge),
    spot(v, -12.55, edge),
  ];
}
export function serve(sim, sh, g, o) {
  if (g.stage !== 'wait') return false;
  g.stage = 'eat';
  g.finish = sim.time + 5.8;
  g.received = sim.time;
  o.reach = sim.time;
  const personal = o === sim.player;
  const amount = bill(sim.p, sh.s, g, personal);
  if (personal) sh.s.selfServed = (sh.s.selfServed || 0) + 1;
  credit(sim.p, sh.s, amount);
  if (g.vip) sh.s.vipOrders = (sh.s.vipOrders || 0) + 1;
  g.paid = amount;
  sim.effect('sale', g, amount);
  return true;
}
export function diners(sim, sh, people, dt) {
  arrivals(sim, sh, people, dt);
  for (const g of sh.guests) {
    if (g.stage === 'queue') continue;
    if (g.stage === 'arrive') {
      if (lane(sim, g, people, dt)) {
        g.sitting = true;
        g.stage = 'wait';
        g.since = sim.time;
      }
    } else if (g.stage === 'leave') {
      // In solo service, release the only seat as soon as the guest clears
      // the chair. A fresh guest can approach while the owner washes up.
      if (sh.s.server === false && g.path.length < 4) delete g.seat;
      if (lane(sim, g, people, dt)) {
        g.stage = 'gone';
        sh.departures++;
        sh.longest = Math.max(sh.longest, sim.time - g.left);
      }
    } else {
      face(g, 0, dt);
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
