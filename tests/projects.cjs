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
restored.now = start + 96;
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
assert.equal(secondsFor({ key: 'table' }, 2), 30);
assert.equal(secondsFor({ key: 'table' }, 30), 60);
assert.equal(secondsFor({ key: 'land' }, 1), 120);
assert.equal(secondsFor({ key: 'land' }, 30), 555);
const s0 = a.shops[0],
  s1 = a.shops[1];
a.cash = 0;
credit(a, s0, 5000);
collect(initialize(a));
const j0 = project(a, s0, 'table', 1),
  j1 = project(a, s1, 'counter');
assert.ok(contribute(a, j0, 10, false, start));
const firstCost = j0.cost;
a.orders = b.orders;
assert.equal(project(a, s0, 'table', 1).cost, firstCost);
const updated = project(a, s1, 'counter');
assert.ok(contribute(a, j0, firstCost, false, start).started);
assert.ok(contribute(a, updated, updated.cost, false, start).started);
assert.equal(a.cash, 5000 - firstCost - updated.cost);
assert.equal(s0.tables[1], 0);
assert.equal(s1.counter, 1);
assert.equal(contribute(a, updated, updated.cost, false, start), null);
const sim = initialize(normalize(JSON.parse(JSON.stringify(a))));
sim.now = start + 61;
tick(sim, 0.01);
assert.equal(sim.p.shops[0].tables[1], 1);
assert.equal(sim.p.shops[1].counter, 1);
sim.now = start + 71;
tick(sim, 0.01);
assert.equal(sim.p.shops[1].counter, 2);
sim.now = start + 440;
tick(sim, 0.01);
assert.equal(sim.p.shops[1].counter, 2);
assert.equal(sim.p.cash, a.cash);
console.log('Clock recovery, price protection, shared earnings and simultaneous works passed');
