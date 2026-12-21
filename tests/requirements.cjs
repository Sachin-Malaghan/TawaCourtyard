const assert = require('node:assert/strict');
const {
  sample,
  fresh,
  newShop,
  beginSite,
  quote,
  gate,
  landNeeds,
  upgradeNeeds,
  districtNeeds,
  buildLock,
  missing,
  venues,
  districts,
  levelOrders,
  fixtureInfo,
  isOpen,
} = require('./state.cjs');
// The checklist a player reads must agree with the rule that sells the item,
// for thousands of different properties.
let seed = 5;
const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const pick = (n) => Math.floor(random() * n);
const keys = [...Object.keys(fixtureInfo), 'skill'];
let locked = 0,
  open = 0,
  full = 0;
const check = (p, what, lock, needs) => {
  const left = missing(needs);
  assert.equal(
    !!lock,
    left > 0,
    JSON.stringify([what, lock, needs.map((r) => [r.title, r.n, r.need]), p.shops.length]),
  );
  if (lock) locked++;
  else open++;
  for (const r of needs)
    assert.ok(r.title && r.how && r.go && Number.isFinite(r.n) && Number.isFinite(r.need));
};
for (let round = 0; round < 2500; round++) {
  const p = sample(1 + pick(30));
  p.orders = pick(4) ? p.orders : pick(1300);
  p.skill = pick(7);
  p.sales = pick(2) ? pick(400000) : pick(9000);
  p.cards = ['manager'].slice(pick(2));
  const count = 1 + pick(6);
  p.shops = Array.from({ length: count }, (_, id) => {
    const s = newShop(id);
    Object.assign(s, {
      orders: pick(160),
      kitchen: 1 + pick(3),
      counter: 1 + pick(3),
      wash: 1 + pick(3),
      style: 1 + pick(3),
      training: pick(5),
      hires: pick(5),
      delivery: pick(4),
      tables: Array.from({ length: 6 }, () => pick(5)),
      manager: !!pick(4),
      hr: !!pick(4),
      server: !!pick(6),
      selfServed: pick(4),
      ceo: pick(3) || undefined,
    });
    s.cooks = Math.max(1, s.kitchen - pick(2));
    if (!pick(5)) s.finish = { style: pick(3), kitchen: pick(3) };
    if (!pick(8)) s.work = { job: { key: 'table', index: 0 }, until: 1e9 };
    return s;
  });
  for (const k of ['beach', 'terrace', 'poolPlot', 'pool', 'lodge']) if (pick(2)) p.shops[0][k] = 1;
  if (!pick(6) && count > 1) p.shops[count - 1] = beginSite(count - 1);
  const s = p.shops[pick(count)];
  for (const key of keys)
    for (const index of key === 'table' ? [0, 1, 2, 3, 4, 5] : [undefined]) {
      const q = quote(p, s, key, index),
        needs = upgradeNeeds(p, s, key, index);
      if (!needs) {
        full++;
        assert.ok(
          ['In service', 'Master rank', 'Unavailable'].includes(q.lock) || s.work,
          key + ' ' + q.lock,
        );
        continue;
      }
      check(p, key + index, q.lock, needs);
      if (isOpen(s) && q.lock) assert.ok(q.cost > 0, 'A locked item still has a price: ' + key);
    }
  if (count < 6) check(p, 'land', gate(p, count), landNeeds(p, count));
  p.city.built = pick(7);
  p.city.leads = Array(Math.max(0, p.city.built - pick(2))).fill(1);
  p.city.exports = pick(8);
  if (p.city.built < 6) check(p, 'district', buildLock(p), districtNeeds(p, p.city.built));
}
// Plots further ahead explain that others come first.
{
  const p = sample(3);
  p.shops.length = 1;
  for (let id = 2; id < 6; id++) {
    const rows = landNeeds(p, id);
    assert.equal(rows[0].go.id, 1);
    assert.ok(!rows[0].done);
  }
  assert.ok(districtNeeds(p, 5).some((r) => !r.done));
  assert.deepEqual(landNeeds(fresh(), 0), []);
}
assert.ok(locked > 5000 && open > 2000 && full > 1000, [locked, open, full].join());
console.log(
  'Checklists agree with ' + (locked + open) + ' purchase rules, ' + locked + ' of them locked',
);
