const assert = require('node:assert/strict');
const {
  actor,
  startMotion,
  endMotion,
  batchSize,
  cookBatch,
  openGift,
  ownsCard,
  canCook,
} = require('./state.cjs');
const player = actor({ x: 0, z: 0 }, 'owner', 1);
startMotion(player);
endMotion(player, 0);
startMotion(player);
player.x = 0.1;
endMotion(player, 0.04);
assert.ok(player.gait > 0 && player.phase > 0);
const p = { orders: 4, skill: 0, shops: [] };
for (const [key, n] of [
  ['manager', 5],
  ['chef', 14],
  ['host', 28],
]) {
  p.orders = n - 1;
  assert.equal(openGift(p, key), false);
  p.orders++;
  assert.ok(openGift(p, key));
  assert.ok(ownsCard(JSON.parse(JSON.stringify(p)), key));
  assert.equal(openGift(p, key), false);
}
for (const kitchen of [1, 2, 3]) {
  const s = { kitchen, cooks: kitchen, ready: 0 },
    sh = { s, production: 0 };
  assert.equal(batchSize(s), [0, 3, 8, 12][kitchen]);
  for (let i = 0; i < 500 && !s.refill; i++) cookBatch(p, sh, 0.05);
  assert.equal(s.ready, batchSize(s));
  assert.equal(s.refill, 0.75 * (10 - kitchen * 2));
  s.ready = 0;
  assert.ok(!canCook(s));
  const restored = JSON.parse(JSON.stringify(sh));
  cookBatch(p, restored, s.refill - 0.1);
  assert.equal(restored.s.ready, 0);
  assert.ok(!canCook(restored.s));
  cookBatch(p, restored, 0.15);
  assert.ok(canCook(restored.s));
}
console.log('Gait, crew gifts, kitchen limits and saved restock timers passed');
