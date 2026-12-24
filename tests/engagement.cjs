const assert = require('node:assert/strict');
const g = require('./state.cjs');

// Goals are measured from the day they are dealt, and pay once.
const p = g.sample(6);
assert.ok(g.refreshGoals(p, '2026-12-21'));
assert.equal(p.club.tasks.length, 3);
assert.equal(new Set(p.club.tasks.map((t) => t.key)).size, 3);
assert.ok(!g.refreshGoals(p, '2026-12-21'));
assert.ok(!g.refreshGoals(p, '2026-12-20'), 'an earlier clock deals nothing');
assert.equal(g.claimTask(p, 0), null);
const cash = p.cash;
p.orders += p.club.tasks[0].need;
assert.equal(g.claimTask(p, 0).paid, p.club.tasks[0].reward);
assert.equal(g.claimTask(p, 0), null);
assert.equal(p.cash, cash + p.club.tasks[0].reward);

// Stamps survive missed days and a save round trip. The seventh pays the card.
const finish = (q) => {
  for (const t of q.club.tasks) if (!t.claimed) t.from = g.stats[t.key](q) - t.need;
  return q.club.tasks.map((t, i) => g.claimTask(q, i)).at(-1);
};
finish(p);
assert.equal(p.club.stamps, 1);
let q = JSON.parse(JSON.stringify(p));
for (let i = 1; i < 7; i++) {
  assert.ok(g.refreshGoals(q, '2027-0' + i + '-15'), 'a month away keeps every stamp');
  assert.equal(q.club.stamps, i);
  const last = finish(q);
  assert.equal(last.card, i === 6);
}
assert.equal(q.club.stamps, 0);
assert.equal(q.club.cards, 1);

// The first set is short, comes after three orders and can be finished at once.
{
  const n = g.sample(2);
  n.orders = g.goalsFrom - 1;
  assert.ok(!g.refreshGoals(n, '2026-12-21'));
  n.orders = g.goalsFrom;
  assert.ok(g.refreshGoals(n, '2026-12-21'));
  assert.deepEqual(
    n.club.tasks.map((t) => t.key),
    ['orders', 'sales', 'build'],
  );
  assert.equal(n.club.tasks[0].need, 5);
  // Coming back later at a low level never asks for guests who cannot arrive.
  for (let day = 10; day < 28; day++) {
    assert.ok(g.refreshGoals(n, '2027-01-' + day));
    assert.equal(new Set(n.club.tasks.map((t) => t.key)).size, 3);
    assert.ok(!n.club.tasks.some((t) => t.key === 'vip'));
  }
  n.orders = g.levelOrders[g.vipFrom - 1];
  const keys = [];
  for (let day = 1; day < 28; day++) {
    g.refreshGoals(n, '2027-02-' + String(day).padStart(2, '0'));
    keys.push(...n.club.tasks.map((t) => t.key));
  }
  assert.ok(keys.includes('vip'));
}

// New players see no goals before their first plot and orders.
const early = g.fresh();
assert.ok(!g.refreshGoals(early, '2026-12-21'));
assert.equal(g.waiting(early), 0);
assert.equal(early.club, undefined);

// Medal tiers follow real counters and cannot be claimed twice.
const m = g.sample(9);
assert.ok(g.claimMedal(m, 'orders') > 0);
const row = g.medals.find((r) => r[0] === 'orders');
while (g.medalState(m, row).ready) g.claimMedal(m, 'orders');
assert.equal(g.claimMedal(m, 'orders'), 0);
assert.equal(g.claimMedal(m, 'unknown'), 0);

// The street view opens with the city rank.
const c = g.sample(30, true);
{
  const first = g.sample(6);
  first.shops.length = 1;
  assert.equal(g.streetOpen(first), false, 'one café is not a town yet');
}
assert.equal(g.streetOpen(c), true);
c.shops.forEach((s) => (s.ceo = 1));
Object.assign(c.city, { built: 1, leads: [1] });
assert.equal(g.streetOpen(c), g.cityRank(c) >= g.streetRank);
Object.assign(c.city, { built: 6, leads: [1, 2, 1, 2, 1, 2] });
assert.equal(g.cityRank(c), g.ranks.length);
assert.equal(g.nextRank(c), null);
// Today's districts alone reach the top, so an older save is never demoted.
assert.ok(g.greet(c, 0) > 0);
assert.equal(g.greet(c, 0), 0, 'one greeting per district and day');

// Every staffed doorstep can be reached on foot from the starting corner.
const sim = g.initialize(c);
for (let built = 0; built <= 6; built++) {
  Object.assign(c.city, { built, leads: [1, 2, 1, 2, 1, 2].slice(0, built) });
  const blocks = g.obstacles(c),
    w = g.beginStroll(sim),
    size = 0.5;
  const id = (x, z) => Math.round(x / size) + ':' + Math.round(z / size);
  const seen = new Set([id(w.x, w.z)]),
    queue = [[w.x, w.z]];
  while (queue.length) {
    const [x, z] = queue.pop();
    for (const [a, b] of [
      [size, 0],
      [-size, 0],
      [0, size],
      [0, -size],
    ]) {
      const u = x + a,
        v = z + b;
      if (v < -24 || seen.has(id(u, v)) || !g.strollable(sim, blocks, u, v)) continue;
      seen.add(id(u, v));
      queue.push([u, v]);
    }
  }
  for (let i = 0; i < built; i++) {
    const d = g.doorstep(i);
    assert.ok(seen.has(id(d.x, d.z)), 'doorstep ' + i + ' with ' + built + ' districts');
  }
}
// Walls stop the owner, and the simulation player never moves with them.
const w = g.beginStroll(sim),
  { x, z } = sim.player;
for (let i = 0; i < 600; i++) g.strollStep(sim, w, [-0.7, -0.7], 0.033);
assert.ok(g.strollable(sim, w.blocks, w.x, w.z));
assert.deepEqual([sim.player.x, sim.player.z], [x, z]);
assert.equal(g.clearDistance([], 0, 0, 0, 7), 7);
assert.ok(g.clearDistance([[-1, 3, 1, 5]], 0, 0, 0, 7) < 3);
// Cars stop short of a person on foot, queue up, then drive on.
const queue = [0, 9].map((n) => ({ dir: 1, speed: 7, delay: 0, half: 2.2, x: -12 - n, z: 44, n }));
const foot = { x: 0, z: 44 };
const drive = (walker, seconds) => {
  for (let i = 0; i < seconds * 30; i++) {
    for (const o of queue) o.x = -12 - o.n + (o.t = (o.t || 0) + 1 / 30) * o.speed - o.delay;
    g.yieldTraffic(queue, walker, 1 / 30);
  }
};
drive(foot, 8);
assert.ok(queue[0].x < -2.5 && queue[0].x > -6);
assert.ok(queue[0].x - queue[1].x > 4.4);
drive({ x: 0, z: 60 }, 2);
assert.ok(queue[0].x > 5);
console.log('Goals, stamps, medals, city ranks and street routes passed');
