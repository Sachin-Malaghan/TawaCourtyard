const {
  sample,
  beginSite,
  contribute,
  project,
  initialize,
  firstAt,
  tick,
  routeTo,
  nearSeat,
  spot,
  venues,
  seatAt,
  collect,
} = require('./state.cjs');
for (const v of venues)
  for (let seat = 0; seat < 6; seat++) {
    const p = sample(30),
      s = beginSite(v.id);
    p.shops = [...p.shops.slice(0, v.id), s];
    for (const k of ['counter', 'table', 'cook']) {
      const job = project(p, s, k, k === 'table' ? seat : 0);
      contribute(p, job, job.cost, true);
    }
    const sim = initialize(p),
      sh = sim.shifts[v.id];
    Object.assign(sim.player, spot(v, 0, -0.45));
    const until = (condition, seconds = 20) => {
      for (let i = 0; i < seconds * 40 && !condition(); i++) tick(sim, 0.025);
      if (!condition())
        throw Error(
          JSON.stringify([
            v.name,
            seat,
            String(condition),
            sim.player.x,
            sim.player.z,
            p.bag,
            p.plated,
            s.stock,
            s.ready,
            s.orders,
            sh.guests.map((g) => [g.stage, g.seat]),
          ]),
        );
    };
    for (let i = 0; i < 3; i++) {
      routeTo(sim, firstAt(v, 'kitchen', 1.26));
      until(() => p.bag.includes(s.id));
      routeTo(sim, firstAt(v, 'counter', -1.26));
      until(() => p.plated === s.id);
      routeTo(sim, nearSeat(v, seat));
      until(() => s.orders > i);
      collect(sim);
      until(() => s.dirty[seat] || p.bag.includes(-1));
      if (!p.bag.includes(-1)) routeTo(sim, nearSeat(v, seat));
      until(() => p.bag.includes(-1));
      routeTo(sim, spot(v, -8, -1.36));
      until(() => !p.bag.length);
    }
    if (s.selfServed !== 3) throw Error('Missed a guest');
  }
console.log('Three solo meals at all 36 opening positions passed');
