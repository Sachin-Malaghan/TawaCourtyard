const assert = require('node:assert/strict');
const {
  sample,
  initialize,
  tick,
  dayLength,
  nightLength,
  skyTick,
  turnSky,
  phaseLeft,
  demand,
  fresh,
} = require('./state.cjs');
const dt = 0.04;
// The sky turns by itself, for a fixed time each way, again and again.
{
  const p = sample(30),
    turns = [];
  let t = 0;
  for (; t < 2 * (dayLength + nightLength) + 1; t += 0.5)
    if (skyTick(p, 0.5)) turns.push([t + 0.5, p.night]);
  assert.deepEqual(turns, [
    [dayLength, true],
    [dayLength + nightLength, false],
    [2 * dayLength + nightLength, true],
    [2 * (dayLength + nightLength), false],
  ]);
}
// Opening lessons stay in daylight. A manual night still ends by itself.
{
  const p = fresh();
  for (let i = 0; i < 1000; i++) assert.equal(skyTick(p, 1), false);
  turnSky(p);
  assert.equal(phaseLeft(p), nightLength);
  for (let i = 0; i < nightLength; i++) skyTick(p, 1);
  assert.equal(p.night, false);
  // Older saves left on night join the cycle too.
  const old = { ...sample(30), night: true };
  assert.equal(phaseLeft(old), nightLength);
}
// Guests come faster at night and the cafés keep flowing.
const run = (night, full) => {
  const sim = initialize(sample(30, full)),
    p = sim.p,
    before = p.shops.reduce((n, s) => n + s.orders, 0);
  let worst = 0,
    stuck = 0,
    crowd = 0,
    steps = 0;
  for (let round = 0; round < 3; round++) {
    p.night = night;
    p.skyTime = 0;
    for (let i = 0; i < 110 / dt; i++, steps++) {
      tick(sim, dt);
      for (const sh of sim.shifts)
        for (const g of sh.guests) {
          crowd++;
          worst = Math.max(worst, g.blocked);
          if (g.stage === 'leave') stuck = Math.max(stuck, sim.time - g.left);
        }
    }
    assert.equal(!!p.night, night);
  }
  return {
    arrivals: sim.shifts.reduce((n, sh) => n + sh.arrivals, 0),
    orders: p.shops.reduce((n, s) => n + s.orders, 0) - before,
    crowd: crowd / steps,
    worst,
    stuck,
  };
};
for (const full of [false, true]) {
  const day = run(false, full),
    night = run(true, full);
  console.log(full ? 'Full tables' : 'Sample tables', JSON.stringify({ day, night }));
  assert.ok(night.arrivals > day.arrivals * 1.1 && night.crowd > day.crowd * 1.1, 'A bigger crowd');
  assert.ok(night.orders > day.orders, 'The crowd is served');
  assert.ok(night.worst < 8 && night.stuck < 22, 'Nobody gets stuck');
}
{
  const p = sample(30),
    s = p.shops[0],
    day = demand(p, s).interval;
  assert.ok(demand({ ...p, night: true }, s).interval < day * 0.7);
}
console.log('Day and night take turns and nights bring bigger crowds');
