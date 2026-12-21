const assert = require('node:assert/strict');
const {
  sample,
  initialize,
  tick,
  fresh,
  newShop,
  food,
  larder,
  buyStock,
  packPrice,
  usePortion,
  reorders,
  cookPace,
  topUp,
  topUpCost,
  stocking,
  cookBatch,
  collect,
  orderValue,
} = require('./state.cjs');
// Older saves open with a full pantry. Lessons use no stock at all.
{
  const p = fresh(),
    s = newShop(0);
  p.shops.push(s);
  assert.equal(food(s), larder(s));
  usePortion(p, s);
  assert.equal(s.food, undefined);
  assert.equal(buyStock(p, s, 20), 0);
}
// A purchase costs what the button says, never overfills and never overdraws.
{
  const p = sample(9),
    s = p.shops[0];
  s.manager = false;
  s.food = 0;
  p.cash = 5000;
  const price = packPrice(p, s, 20);
  assert.ok(price > 0 && price < orderValue(p, s) * 20 * 0.13);
  assert.equal(buyStock(p, s, 20), 20);
  assert.equal(p.cash, 5000 - price);
  assert.equal(s.stockSpend, price);
  assert.ok(packPrice(p, s, 50) / 50 < price / 20);
  s.food = larder(s) - 3;
  assert.equal(buyStock(p, s, 50), 3);
  assert.equal(buyStock(p, s, 50), 0);
  s.food = 0;
  p.cash = 0;
  assert.equal(buyStock(p, s, 20), 0);
  assert.deepEqual([p.cash, s.food], [0, 0]);
}
// An empty pantry slows the kitchen to half and never stops it.
{
  const made = (stock) => {
    const p = sample(9),
      sh = { s: p.shops[0], production: 0 };
    let n = 0;
    sh.s.manager = false;
    for (let i = 0; i < 4000; i++) {
      sh.s.food = stock;
      sh.s.refill = 0;
      sh.s.batchUsed = 0;
      const before = sh.s.ready;
      cookBatch(p, sh, 0.05);
      n += sh.s.ready - before;
      sh.s.ready = 0;
    }
    return n;
  };
  const full = made(50),
    empty = made(0);
  assert.ok(empty > 0 && Math.abs(empty / full - 0.5) < 0.03, full + ' ' + empty);
}
// Managers reorder when asked, and CEO cafés do it on their own.
{
  const p = sample(12),
    s = p.shops[0];
  assert.ok(s.manager && !reorders(s));
  s.ceo = 1;
  assert.ok(reorders(s));
  s.food = 16;
  p.cash = 1e5;
  usePortion(p, s);
  assert.equal(s.food, 65);
  s.reorder = false;
  s.food = 16;
  usePortion(p, s);
  assert.equal(s.food, 15);
}
{
  const p = sample(30, true);
  for (const s of p.shops) s.food = 10;
  p.cash = topUpCost(p);
  assert.ok(topUp(p) > 0);
  assert.equal(p.cash, 0);
  assert.ok(p.shops.every((s) => food(s) === larder(s)));
}
// A player who starts with nothing can always earn the next order.
{
  const p = sample(9);
  p.cash = 0;
  for (const s of p.shops) s.food = 0;
  const sim = initialize(p);
  for (let i = 0; i < 4000; i++) tick(sim, 0.04);
  collect(sim);
  assert.ok(p.cash >= packPrice(p, p.shops[0], 20), 'Earned ' + p.cash);
  assert.equal(cookPace(p, p.shops[0]), 0.5);
  assert.ok(stocking(p, p.shops[0]));
}
console.log('Ingredient purchases, reordering and the empty pantry passed');
