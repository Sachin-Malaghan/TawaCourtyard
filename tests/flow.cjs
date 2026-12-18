const assert = require('node:assert/strict');
const { sample, initialize, tick, spot, walkable, distance, gap } = require('./state.cjs');
for (const dt of [0.025, 0.016, 0.033, 0.04, 0.05]) {
  for (const full of [true, false]) {
    const p = sample(30, full),
      sim = initialize(p);
    if (!full)
      for (const s of p.shops) {
        s.tables.fill(1);
      }
    const { refresh } = require('./state.cjs');
    refresh(sim);
    let worst = 0,
      issue,
      stall = 0;
    for (let j = 0; j * dt < 480; j++) {
      if (j % 509 === 0) {
        const pt = spot(
          sim.shifts[0].v,
          ...[
            [-9.9, 1.3],
            [-9.9, -3.5],
            [-3, 1.3],
            [2.5, 5.8],
            [9.95, -1],
            [2.5, -5],
            [0, -4.3],
            [-9.9, 5.8],
            [7.5, 1.3],
            [1.5, 2.88],
          ][(j / 509) % 10],
        );
        if (!sim.shifts[0].guests.concat(sim.shifts[0].workers).some((o) => distance(o, pt) < gap))
          Object.assign(sim.player, pt);
      }
      tick(sim, dt);
      for (const sh of sim.shifts)
        for (const g of sh.guests) {
          if (g.blocked > worst) {
            worst = g.blocked;
            issue = [j, sh.s.id, g.stage, g.x, g.z, g.path[0]];
          }
          if (g.stage === 'leave') stall = Math.max(stall, sim.time - g.left);
        }
    }
    console.log(
      dt,
      full,
      worst,
      stall,
      sim.shifts.map((sh) => sh.departures),
    );
    assert.ok(
      worst < 5 && stall < 18 && sim.shifts.every((s) => s.departures > 35),
      JSON.stringify(issue),
    );
    if (worst > 4) {
      const sh = sim.shifts[issue[1]];
      console.log(
        issue,
        [...sh.guests, ...sh.workers, sim.player].map((g) => [
          g.stage || g.task,
          g.x,
          g.z,
          g.blocked,
          g.path?.[0],
        ]),
      );
    }
  }
}
