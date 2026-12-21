const assert = require('node:assert/strict');
const { sample, initialize, tick } = require('./state.cjs');
// Three and four-seat tables side by side bring two exit aisles very close
// together. Leaving guests must take turns there instead of blocking forever.
for (const night of [false, true])
  for (let four = 1; four < 6; four++) {
    const p = sample(30, true);
    for (const s of p.shops) {
      s.upkeep = false;
      s.tables = s.tables.map((_, i) => ((i + s.id) % 6 < four ? 4 : 3));
    }
    const sim = initialize(p);
    let worst = 0;
    for (let i = 0; i < 110 / 0.04; i++) {
      p.night = night;
      p.skyTime = 0;
      tick(sim, 0.04);
      for (const sh of sim.shifts) for (const g of sh.guests) worst = Math.max(worst, g.blocked);
    }
    assert.ok(worst < 6, [night, four, worst].join());
    assert.ok(sim.shifts.every((sh) => sh.departures > 15));
  }
// Work can start under a full table. Everyone there stands up at once.
{
  const { project, contribute, works } = require('./state.cjs');
  const p = sample(30, true);
  for (const s of p.shops) s.upkeep = false;
  const sim = initialize(p);
  let worst = 0,
    started = 0;
  for (let i = 0; i < 240 / 0.04; i++) {
    p.night = true;
    p.skyTime = 0;
    p.cash = 1e7;
    tick(sim, 0.04);
    for (const sh of sim.shifts) {
      for (const g of sh.guests) worst = Math.max(worst, g.blocked);
      if (works(sh.s).length) continue;
      const n = sh.s.tables.findIndex(
        (r, t) =>
          r === 3 &&
          sh.guests.filter((g) => g.seat === t && ['wait', 'eat'].includes(g.stage)).length > 1,
      );
      const job = n >= 0 && project(p, sh.s, 'table', n);
      if (job && contribute(p, job, job.cost, false, sim.now)?.done) {
        started++;
        // Short jobs give more chances to interrupt a meal.
        sh.s.work.until = sim.now + 40;
        require('./state.cjs').refresh(sim);
      }
    }
  }
  assert.ok(started >= 12, 'Upgrades under seated guests: ' + started);
  assert.ok(worst < 6, 'Interrupted guests leave: ' + worst);
}
console.log('Guests leave freely past every mix of three and four-seat tables');
