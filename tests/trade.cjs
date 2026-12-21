const assert = require('node:assert/strict');
const {
  sample,
  normalize,
  initialize,
  cityIncome,
  credit,
  appoint,
  develop,
  buildLock,
  tradeLock,
  dispatch,
  cityTick,
  tradePayout,
} = require('./state.cjs');
const p = sample(30, true);
delete p.city;
normalize(p);
assert.equal(p.city.built, 0);
for (const s of p.shops) s.orders = 150;
const roundtrip = (x) => normalize(JSON.parse(JSON.stringify(x)));
assert(!develop(p, 0, true));
assert(!dispatch(p, 'import', true));
assert(!appoint(p, 6, 1));
const a = p.shops[0];
a.cooks = 1;
assert(!appoint(p, 0, 1));
a.cooks = 2;
assert(appoint(p, 0, 1));
assert(!appoint(p, 0, 2));
const cash = p.cash;
credit(p, a, 100);
assert.equal(p.cash, cash + 115);
assert.equal(p.till, 0);
p.cash = 259;
assert(!develop(p, 0));
assert.equal(p.cash, 259);
assert.match(buildLock(p), /Fountain/);
p.city.places = { fountain: 1, corner: 1 };
p.cash = 50000;
for (let i = 0; i < 3; i++) {
  if (i) assert(appoint(p, i, 2));
  assert.equal(buildLock(p), '');
  assert(develop(p, i));
  assert(!develop(p, i));
  assert(!develop(p, i + 1, true));
  assert(!appoint(p, 6 + i, 0));
  assert(appoint(p, 6 + i, 1));
  assert(!appoint(p, 6 + i, 1));
}
assert.equal(p.cash, 50000 - 260 - 850 - 2400);
assert(appoint(p, 3, 2));
assert.match(buildLock(p), /Exports/);
assert(!dispatch(p, 'export'));
assert(!dispatch(p, 'typo'));
const before = p.cash;
assert(dispatch(p, 'import'));
assert(!dispatch(p, 'import'));
assert.equal(p.cash, before - 180);
cityTick(p, 20);
const resumed = initialize(roundtrip(p)).p;
assert.equal(resumed.city.voyage.left, 15);
cityTick(resumed, 15);
assert.equal(resumed.city.imports, 1);
assert.equal(resumed.till, cityIncome(resumed.city));
assert.equal(resumed.city.spices, 6);
assert(!dispatch(resumed, 'export'));
for (let j = 0; j < 10; j++) credit(resumed, resumed.shops[1], 20);
assert.equal(resumed.city.crates, 4);
assert(dispatch(resumed, 'export'));
assert.equal(resumed.city.crates, 0);
assert.equal(resumed.city.spices, 4);
const saved = roundtrip(resumed);
cityTick(saved, 35);
assert.equal(saved.city.exports, 1);
assert.equal(saved.till, 2 * cityIncome(saved.city) + 820);
const paid = saved.till;
cityTick(saved, 1);
assert.equal(saved.till, paid);
assert(develop(saved, 3));
assert(appoint(saved, 9, 1));
assert.equal(tradePayout(saved.city), 1120);
for (let i = 4; i <= 5; i++) {
  assert(appoint(saved, i, 1));
  assert(!develop(saved, i, true));
  while (saved.city.exports < (i === 4 ? 3 : 6)) {
    if (!saved.city.spices) {
      assert(dispatch(saved, 'import'));
      cityTick(saved, 35);
    }
    for (let n = 0; n < 20; n++) credit(saved, saved.shops[0], 10);
    assert(dispatch(saved, 'export'));
    assert.equal(saved.city.voyage.left, i === 4 ? 35 : 22);
    cityTick(saved, 35);
  }
  assert(develop(saved, i));
  assert(appoint(saved, i + 6, 2));
}
assert.equal(saved.city.leads.length, 6);
assert(!develop(saved, 6));
assert.equal(tradePayout(saved.city), 1670);
cityTick(saved, 600);
assert.equal(saved.city.crates, 24);
for (let j = 0; j < 2; j++) {
  assert(dispatch(saved, 'import'));
  cityTick(saved, 22);
}
assert(!dispatch(saved, 'import'));
assert.equal(saved.city.spices, 12);
console.log('All six projects, director bonuses, warehouse limits and saved voyages passed');
