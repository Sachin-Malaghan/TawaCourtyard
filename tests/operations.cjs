const assert = require('node:assert/strict');
const {
  fresh,
  appoint,
  sample,
  initialize,
  tick,
  walkable,
  currentJob,
  walkToGrid,
  routeTo,
  openingStep,
  project,
  contribute,
  buy,
  level,
  bill,
  demand,
  orderValue,
  normalize,
  gate,
  quote,
  finishWork,
  beginSite,
  siteFor,
  fixtures,
  clearFloor,
  venues,
} = require('./state.cjs');
const p = fresh();
buy(p, null, 'land', 0, false, 1000);
const sim = initialize(p);
sim.now = 1000;
const outside = { x: sim.player.x, z: sim.player.z };
assert.ok(outside.z >= 13);
assert.equal(walkable(sim, 0, 3), false);
routeTo(sim, { x: 0, z: 3 });
sim.stick = [0, -1];
for (let i = 0; i < 500; i++) tick(sim, 0.03);
assert.deepEqual({ x: sim.player.x, z: sim.player.z }, outside);
assert.equal(sim.shifts[0].guests.length, 0);
sim.now = 1121;
tick(sim, 0.03);
assert.equal(walkable(sim, 0, 3), true);
const s = p.shops[0];
for (const k of ['counter']) {
  const j = openingStep(s);
  assert.equal(j.key, k);
  contribute(p, j, j.cost, true);
}
const j = project(p, s, 'table', 5);
assert.equal(j.index, 5);
contribute(p, j, 3);
assert.equal(project(p, s, 'table', 2), null);
assert.equal(openingStep(normalize(JSON.parse(JSON.stringify(p))).shops[0]).index, 5);
contribute(p, j, 12, true);
assert.equal(s.tables[5], 1);
assert.equal(project(p, s, 'table', 5), null);
assert.equal(project(p, s, 'table', 1), null);
assert.equal(openingStep(s).key, 'cook');
// Check the deposit and all 180 pairs including the first earned expansion.
for (const v of venues) {
  for (let first = 0; first < 6; first++)
    for (let second = 0; second < 6; second++) {
      if (first === second) continue;
      const run = sample(30);
      const plot = beginSite(v.id);
      run.shops[v.id] = plot;
      for (const key of ['counter']) {
        const job = project(run, plot, key);
        contribute(run, job, job.cost, true);
      }
      for (const seat of [first, second]) {
        const job = project(run, plot, 'table', seat);
        const { pad } = siteFor(job);
        contribute(run, job, job.cost, true);
        assert.equal(plot.tables[seat], 1);
        if (seat === first) {
          const cook = openingStep(plot);
          assert.equal(cook.key, 'cook');
          contribute(run, cook, cook.cost, true);
          assert.equal(project(run, plot, 'server'), null);
          assert.equal(project(run, plot, 'manager'), null);
        }
        assert.ok(clearFloor({ blocks: fixtures(run, plot) }, pad.x - v.x, pad.z - v.z));
      }
      assert.equal(plot.tables.filter(Boolean).length, 2);
      assert.ok(plot.cooks === 1 && plot.wash === 1 && plot.server === false);
    }
}
const a = sample(3),
  b = sample(4),
  c = sample(30);
assert.equal(demand(a, a.shops[0]).vipEvery, 0);
assert.ok(demand(b, b.shops[0]).vipEvery > 0);
const newShop = c.shops[1];
newShop.orders = 0;
const initial = orderValue(c, newShop);
newShop.orders = 100;
assert.ok(orderValue(c, newShop) > initial);
const normal = bill(c, newShop, { seat: 0 }),
  vip = bill(c, newShop, { seat: 0, vip: true });
assert.ok(vip >= normal * 2);
assert.ok(bill(c, newShop, { seat: 0 }, true) > normal);
const legacy = sample(6);
const old = legacy.shops[0];
delete old.soloOpening;
delete old.server;
old.step = 7;
legacy.boostUntil = 9999999999;
normalize(legacy);
assert.equal(old.server, true);
assert.ok(!('boostUntil' in legacy));
const incomplete = sample(30, true);
incomplete.shops.length = 1;
incomplete.cash = 1e7;
const prev = incomplete.shops[0];
assert.match(gate(incomplete, 1), /CEO/);
assert(appoint(incomplete, 0, 2));
assert.equal(gate(incomplete, 1), '');
for (const field of ['counter', 'cooks', 'manager', 'hr', 'server']) {
  const original = prev[field];
  prev[field] = typeof original === 'boolean' ? false : 1;
  assert.ok(!buy(incomplete, prev, 'land', 1), field);
  prev[field] = original;
}
prev.tables.fill(0, 2);
assert.ok(!buy(incomplete, prev, 'land', 1));
prev.tables.fill(0);
prev.tables[0] = 1;
let lastPrice = 50;
for (let i = 1; i < 6; i++) {
  const j = project(incomplete, prev, 'table', i);
  assert.ok(j.cost > lastPrice);
  lastPrice = j.cost;
  contribute(incomplete, j, j.cost, true);
}
assert.ok(buy(incomplete, prev, 'land', 1));
// The free first cleanup must never shorten later plots.
const clearing = initialize(incomplete);
const work = incomplete.shops[1].work;
const originalDeadline = work.until;
for (let i = 0; i < 4; i++) {
  const task = currentJob(clearing);
  assert.equal(task.index, i);
  assert.equal(task.starter, false);
  walkToGrid(clearing, task);
  for (let t = 0; t < 70; t++) tick(clearing, 0.025);
  assert.equal(work.until, originalDeadline - 25 * (i + 1));
}
assert.equal(currentJob(clearing), null);
assert.ok(incomplete.shops[1].work);
const test = initialize(b),
  sh = test.shifts[0];
let queued = 0;
for (let i = 0; i < 9000; i++) {
  tick(test, 0.025);
  queued = Math.max(queued, sh.guests.filter((g) => g.stage === 'queue' && g.path.length === 0).length);
  const seats = sh.guests
    .filter((g) => g.seat !== undefined)
    .map((g) => {
      assert.ok(g.chair >= 0 && g.chair < sh.s.tables[g.seat]);
      return g.seat + '-' + g.chair;
    });
  assert.equal(seats.length, new Set(seats).size);
}
assert.ok(queued >= 2);
assert.ok(sh.departures > 5 && sh.s.vipOrders > 0);
const initialDemand = demand(b, sh.s);
sh.s.tables.fill(1);
assert.ok(demand(b, sh.s).interval < initialDemand.interval);
console.log(
  'Perimeter, table choices, queue, VIP bills, restaurant growth and complete-plot locks passed',
);
