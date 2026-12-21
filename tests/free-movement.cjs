const assert = require('node:assert/strict');
const { sample, initialize, tick, spot, walkable, distance, routeTo } = require('./state.cjs');
const dt = 0.025;
const ready = () => {
  const sim = initialize(sample(30, true));
  for (let i = 0; i < 2400; i++) tick(sim, dt);
  sim.selected = sim.goal = null;
  return sim;
};
// A wall of people stands across the open floor. The stick keeps its full speed.
{
  const sim = ready(),
    { v, workers } = sim.shifts[0],
    o = sim.player;
  Object.assign(o, spot(v, -5, 1.3));
  assert.ok(walkable(sim, o.x, o.z) && walkable(sim, o.x + 3, o.z));
  const speed = 5.4 + sim.p.skill * 0.3,
    { x, z } = o;
  sim.stick = [1, 0];
  let touched = 0;
  for (let i = 0; i < 20; i++) {
    Object.assign(workers[0], { x: o.x + 0.3, z: o.z });
    Object.assign(workers[1], { x: o.x, z: o.z });
    tick(sim, dt);
    if (workers.some((w) => distance(w, o) < 0.5)) touched++;
  }
  assert.ok(touched > 10, 'The player really met people');
  assert.ok(Math.abs(o.x - x - speed * dt * 20) < 0.001, 'Full speed ' + (o.x - x));
  assert.equal(o.z, z);
  // Tables and walls still stop the player.
  for (let i = 0; i < 1200; i++) {
    tick(sim, dt);
    assert.ok(walkable(sim, o.x, o.z));
  }
}
// Nobody pushes or freezes an idle player, wherever they stand.
{
  const sim = ready();
  let met = 0;
  for (const at of [
    [-9.9, 1.3],
    [-9.9, -3.5],
    [2.5, 5.8],
    [9.95, -1],
    [-3, 1.3],
  ]) {
    Object.assign(sim.player, spot(sim.shifts[0].v, ...at));
    const { x, z } = sim.player;
    for (let i = 0; i < 1600; i++) {
      tick(sim, dt);
      assert.deepEqual([sim.player.x, sim.player.z], [x, z]);
      assert.ok(!(sim.player.yieldUntil > 0));
      met += sim.shifts[0].guests.some((g) => distance(g, sim.player) < 0.5);
    }
  }
  assert.ok(met > 0, 'Guests walked through the player');
}
// A tapped route is walked in the time its length needs, even at full house.
{
  const sim = ready();
  for (const id of [1, 4, 3, 5, 2, 0]) {
    const to = spot(sim.shifts[id].v, -2.5, -0.45);
    routeTo(sim, to);
    let slow = 0;
    for (let i = 0; i < 2400 && sim.goal; i++) {
      const { x, z } = sim.player;
      tick(sim, dt);
      if (sim.goal && Math.hypot(sim.player.x - x, sim.player.z - z) < 0.03) slow++;
    }
    assert.ok(distance(sim.player, to) < 1.2, 'Reached café ' + id);
    assert.ok(slow < 12, 'Stopped on the way to café ' + id + ' for ' + slow + ' steps');
  }
}
console.log('Player walks freely through staff and guests, furniture still blocks');
