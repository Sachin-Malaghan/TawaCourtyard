const assert = require('node:assert/strict');
const {
  sample,
  initialize,
  enqueueCompletion,
  completionFrame,
  dismissCompletion,
  subject,
  cookPosition,
  officePosition,
  venues,
  seatAt,
} = require('./state.cjs');

const sim = initialize(sample(30, true));
const job = (id, key, index = 0) => ({ id, key, index, name: key });
const target = (id, key, index = 0) => subject(sim, { job: job(id, key, index) });
for (const v of venues) {
  const sh = sim.shifts[v.id];
  assert.equal(target(v.id, 'server').point, sh.workers[0]);
  for (let i = 0; i < 4; i++) assert.equal(target(v.id, 'hire', i).point, sh.workers[i + 1]);
  for (let i = 0; i < 3; i++) assert.deepEqual(target(v.id, 'cook', i).point, cookPosition(v, i));
  for (const [i, key] of ['manager', 'hr'].entries())
    assert.deepEqual(target(v.id, key).point, officePosition(v, i));
  for (let i = 0; i < 6; i++) {
    const [x, z] = seatAt(v, i);
    assert.deepEqual(target(v.id, 'table', i).point, { x: v.x + x, z: v.z + z });
  }
  assert.deepEqual(target(v.id, 'land').point, { x: v.x, z: v.z });
}
const normal = { radius: 34, angle: -0.142, pitch: 0.75, x: -2, z: 3 };
const player = { ...sim.player };
let pose = normal;
const frame = (age, allowed = true) => {
  sim.time += age;
  pose = completionFrame(sim, normal, pose, 0.5, 45, allowed) || normal;
  return pose;
};
enqueueCompletion(sim, job(4, 'land'));
enqueueCompletion(sim, job(1, 'hire', 0));
assert.equal(frame(3, false), normal);
assert.equal(sim.completions.length, 2);
assert.deepEqual(frame(0), normal);
const first = sim.highlight;
assert.ok(frame(first.duration / 2).x > normal.x);
frame(first.duration / 2 + 0.01);
assert.equal(pose.x, venues[4].x);
assert.equal(first.shown, true);
frame(1.76);
assert.equal(sim.highlight, null);
const start = { ...pose };
assert.deepEqual(frame(0.01), start);
assert.equal(sim.highlight.key, 'hire');
const worker = sim.shifts[1].workers[1];
frame(sim.highlight.duration + 0.03);
assert.equal(pose.x, worker.x);
worker.x += 0.31;
assert.equal(frame(0.1).x, worker.x);
normal.z += 0.8;
assert.deepEqual(frame(4), normal);
assert.equal(sim.highlight, null);
assert.deepEqual(sim.player, player);
enqueueCompletion(sim, job(2, 'table', 5));
frame(0.12);
assert.ok(sim.highlight);
dismissCompletion(sim);
assert.equal(frame(0.3), normal);
assert.equal(sim.highlight, null);
assert.equal(sim.completions.length, 0);
assert.deepEqual(sim.player, player);
console.log('Completion targets, queued reveals, tracking, interruption and camera return passed');
