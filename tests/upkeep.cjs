const assert = require('node:assert/strict');
const S = require('./state.cjs');
const { sample, initialize, tick, project, contribute, works, busy, quote, keeps, upkeepOn, cafeLevel } =
  S;
const clone = (x) => JSON.parse(JSON.stringify(x));
const property = (cash) => {
  const p = sample(12);
  p.shops.length = 1;
  Object.assign(p.shops[0], { manager: true, hr: true, orders: 60, upkeep: false, reorder: false });
  p.cash = cash;
  return p;
};
// Work on one item leaves every other item open.
{
  const p = property(90000),
    s = p.shops[0],
    now = 100;
  const start = (key, index) => {
    const job = project(p, s, key, index);
    assert.ok(job, key + ' is free to start: ' + quote(p, s, key, index).lock);
    assert.ok(contribute(p, job, job.cost, false, now).done);
  };
  start('table', 0);
  start('table', 3);
  start('table', 1);
  start('kitchen');
  start('counter');
  start('wash');
  start('style');
  assert.equal(works(s).length, 7);
  // The same item cannot be started twice.
  for (const [key, i] of [['table', 0], ['table', 1], ['kitchen'], ['counter'], ['wash'], ['style']]) {
    assert.ok(busy(s, key, i));
    assert.equal(project(p, s, key, i), null);
  }
  // All of it survives a save, and every job finishes exactly once.
  p.playTime = now;
  const saved = S.normalize(clone(p)),
    sim = initialize(saved),
    done = [];
  sim.effect = (key, job) => key === 'built' && done.push(job.key + job.index);
  for (let i = 0; i < 40 * 420; i++) tick(sim, 0.025);
  const t = saved.shops[0];
  assert.equal(done.length, 7);
  assert.equal(new Set(done).size, 7);
  assert.equal(works(t).length, 0);
  assert.deepEqual([t.tables[0], t.tables[1], t.tables[3]], [2, 1, 2]);
  assert.deepEqual([t.kitchen, t.counter, t.wash, t.style], [2, 2, 2, 2]);
}
// The manager improves the café alone, within the limits.
{
  const run = (p, seconds) => {
    const sim = initialize(p),
      log = [];
    sim.effect = (key, job, paid) => {
      if (key === 'upkeep') log.push({ job, paid, left: p.cash });
      if (key === 'keeper') log.keeper = (log.keeper || 0) + 1;
    };
    for (let i = 0; i < seconds * 40; i++) {
      tick(sim, 0.025);
      assert.ok(works(p.shops[0]).length <= 1, 'One job at a time');
    }
    return log;
  };
  const p = property(20000);
  delete p.shops[0].upkeep;
  const log = run(p, 900);
  assert.equal(log.keeper, 1, 'Announced once');
  assert.ok(log.length >= 5, 'Several upgrades: ' + log.length);
  for (const { job, paid, left } of log) {
    assert.ok(['table', 'kitchen', 'counter', 'wash', 'cook'].includes(job.key), job.key);
    assert.ok(!job.refit);
    assert.ok(paid <= (left + paid) * 0.25 + 1, 'Never more than a quarter');
  }
  assert.equal(p.shops[0].style, 1, 'Interiors stay with the player');
  assert.equal(
    p.shops[0].keeperSpend,
    log.reduce((n, x) => n + x.paid, 0),
  );
  // Off means off, a poor wallet is left alone, and so is a small café.
  assert.equal(run(property(20000), 120).length, 0);
  const poor = property(60);
  delete poor.shops[0].upkeep;
  poor.shops[0].orders = 60;
  const before = poor.cash;
  const sim = initialize(poor);
  for (let i = 0; i < 40 * 11; i++) tick(sim, 0.025);
  assert.ok(poor.cash >= before && !poor.shops[0].keeperSpend);
  const small = property(20000);
  Object.assign(small.shops[0], { orders: 5, upkeep: undefined });
  assert.ok(cafeLevel(small.shops[0]) < 4 && !keeps(small.shops[0]));
  const lonely = property(20000);
  Object.assign(lonely.shops[0], { manager: false, upkeep: undefined });
  assert.ok(!upkeepOn(lonely.shops[0]));
  assert.equal(run(lonely, 60).length, 0);
}
console.log('Upgrades run side by side, and managers improve cafés within limits');
