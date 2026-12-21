const assert = require('node:assert/strict');
const {
  fresh,
  sample,
  beginSite,
  buy,
  initialize,
  normalize,
  tick,
  remaining,
  level,
  collect,
  credit,
  openingStep,
  project,
  quote,
  landPrice,
  secondsFor,
  venues,
  contribute,
} = require('./state.cjs');
const p = fresh();
const start = Date.now() / 1000;
assert.ok(buy(p, null, 'land', 0, false, start));
const backup = JSON.stringify(p);
const restored = initialize(normalize(JSON.parse(backup)));
restored.now = start + 21;
tick(restored, 0.02);
assert.equal(Math.ceil(remaining(restored.p.shops[0].work, restored.now)), 24);
restored.now = start + 121;
tick(restored, 0.02);
assert.ok(!restored.p.shops[0].work);
assert.equal(restored.p.cash, 150);
assert.equal(restored.p.shops[0].step, 0);
const a = sample(5),
  b = sample(30);
const q = (state, key) => quote(state, state.shops[0], key, 1).cost;
for (const key of ['hire', 'manager', 'hr', 'cook']) assert.ok(q(a, key) < q(b, key));
for (const key of ['table', 'counter', 'kitchen', 'style', 'wash', 'delivery'])
  assert.ok(q(a, key) < q(b, key));
assert.ok(landPrice(a, venues[1]).land < landPrice(b, venues[1]).land);
assert.equal(secondsFor({ key: 'table' }, 2), 14);
// Time and price climb with level, rank, refits and other jobs in the café.
const wait = (rank, lv, more = {}, s) => secondsFor({ key: 'table', rank, ...more }, lv, s);
assert.ok(wait(3, 10) > wait(1, 10) && wait(1, 10) > wait(0, 10));
assert.ok(wait(1, 20) > 1.8 * wait(1, 10) && wait(1, 30) > 1.8 * wait(1, 20));
assert.ok(wait(3, 10, { refit: true, refits: 2 }) > wait(3, 10, { refit: true, refits: 0 }));
assert.ok(wait(9, 60, { refit: true, refits: 9 }) <= 1200);
assert.ok(secondsFor({ key: 'style', rank: 3 }, 30) <= 180);
{
  const p = sample(16);
  p.cash = 1e6;
  const s = p.shops[0];
  s.tables = [2, 2, 1, 1, 1, 1];
  const alone = quote(p, s, 'table', 1).cost,
    before = secondsFor(project(p, s, 'table', 1), 16, s),
    job = project(p, s, 'table', 0);
  assert.ok(contribute(p, job, job.cost, false, 100).started);
  assert.ok(Math.abs(quote(p, s, 'table', 1).cost / alone - 1.15) < 0.01);
  assert.ok(Math.abs(secondsFor(project(p, s, 'table', 1), 16, s) / before - 1.3) < 0.03);
  // The manager's own job does not make the player's upgrades dearer.
  s.work.job.auto = true;
  assert.equal(quote(p, s, 'table', 1).cost, alone);
}
assert.equal(secondsFor({ key: 'land' }, 1), 45);
assert.equal(secondsFor({ key: 'land' }, 30), 255);
const s0 = a.shops[0],
  s1 = a.shops[1];
a.cash = 0;
credit(a, s0, 50000);
collect(initialize(a));
const j0 = project(a, s0, 'table', 1),
  j1 = project(a, s1, 'counter');
assert.ok(contribute(a, j0, 10, false, start));
const firstCost = j0.cost;
a.orders = b.orders;
assert.equal(project(a, s0, 'table', 1).cost, firstCost);
const updated = project(a, s1, 'counter');
assert.ok(contribute(a, j0, firstCost, false, start).started);
const paid = contribute(a, updated, updated.cost, false, start);
assert.ok(paid.started && paid.paid <= updated.cost);
assert.equal(a.cash, 50000 - firstCost - paid.paid);
assert.equal(s0.tables[1], 0);
assert.equal(s1.counter, 1);
assert.equal(contribute(a, updated, updated.cost, false, start), null);
const sim = initialize(normalize(JSON.parse(JSON.stringify(a))));
sim.now = start + 131;
tick(sim, 0.01);
assert.equal(sim.p.shops[0].tables[1], 1);
assert.equal(sim.p.shops[1].counter, 1);
sim.now = start + 401;
tick(sim, 0.01);
assert.equal(sim.p.shops[1].counter, 2);
sim.now = start + 840;
tick(sim, 0.01);
assert.equal(sim.p.shops[1].counter, 2);
assert.equal(sim.p.cash, a.cash);
console.log('Clock recovery, price protection, shared earnings and simultaneous works passed');
