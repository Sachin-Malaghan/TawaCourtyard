const { sample, initialize, tick, spot, walkable, distance, gap } = require('./state.cjs');
const p = sample(30, true),
  sim = initialize(p),
  dt = 0.04;
let worst = 0,
  mind = 100,
  issue,
  stall = 0;
for (let j = 0; j < 8000; j++) {
  if (j % 800 === 0)
    Object.assign(
      sim.player,
      spot(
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
        ][j / 800],
      ),
    );
  tick(sim, dt);
  for (const sh of sim.shifts) {
    const group = [...sh.guests, ...sh.workers];
    for (let i = 0; i < group.length; i++) {
      const g = group[i];
      if (g.kind === 'guest' && g.blocked > worst) {
        worst = g.blocked;
        issue = [j, sh.s.id, g.stage, g.x, g.z, g.path[0]];
      }
      if (g.stage === 'leave') stall = Math.max(stall, sim.time - g.left);
      for (let n = 0; n < i; n++) mind = Math.min(mind, distance(g, group[n]));
    }
  }
}
console.log(
  { worst, issue, mind, stall },
  sim.shifts.map((s) => [
    s.s.orders,
    s.departures,
    s.lost,
    s.replans,
    s.longest,
    s.s.deliveries,
    s.decisions,
  ]),
);
for (const sh of sim.shifts)
  if (sh.guests.some((g) => g.blocked > 2))
    console.log(
      sh.v.name,
      [...sh.guests, ...sh.workers].map((g) => [g.stage || g.task, g.x, g.z, g.blocked, g.path?.[0]]),
    );
