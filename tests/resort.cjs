const assert = require('node:assert/strict');
const {
  sample,
  initialize,
  tick,
  walkToGrid,
  siteFor,
  quote,
  project,
  advertise,
  demandFactor,
  contribute,
  waitingGuests,
  fee,
  capacity,
  remaining,
  finishWork,

  coastKeys,
} = require('./state.cjs');
function run(sim, seconds) {
  for (let i = 0; i < Math.ceil(seconds * 40); i++) tick(sim, 0.025);
}
const p = sample(30, true),
  s = p.shops[0],
  sim = initialize(p);
assert.match(quote(p, s, 'pool').lock, /lot/);
const last = p.shops.pop();
assert.match(quote(p, s, 'floating').lock, /6/);
assert.equal(quote(p, s, 'beach').lock, '', 'one good café opens the beach');
p.shops.push(last);
sim.unlimited = true;
for (const k of ['marketing', 'restroom', ...coastKeys]) {
  const job = project(p, s, k);
  assert.ok(job, k);
  walkToGrid(sim, job);
  for (let i = 0; i < 1300 && !s[k]; i++) tick(sim, 0.025);
  const pad = siteFor(job).pad;
  assert.ok(
    s[k] && Math.hypot(sim.player.x - pad.x, sim.player.z - pad.z) < 1.06,
    JSON.stringify([k, pad, sim.player.x, sim.player.z]),
  );
}
assert.ok(s.campaign > 0);
run(sim, s.campaign + 0.01);
const regular = demandFactor(p, s);
assert.ok(advertise(p, s));
assert.ok(!advertise(p, s));
assert.ok(demandFactor(p, s) < regular);
s.vipFirst = true;
const line = {
  s,
  guests: [
    { vip: false, since: 1, stage: 'wait' },
    { vip: true, since: 2, stage: 'wait' },
  ],
};
assert.equal(waitingGuests(line)[0].vip, true);
s.vipFirst = false;
assert.equal(waitingGuests(line)[0].vip, false);
run(sim, 92);
assert.equal(s.campaign, 0);
assert.ok(s.wcVisits > 0 && fee(s) > 0);
for (const k of ['terrace', 'pool', 'lodge']) assert.ok(s.bookings[k].total > 0);
const a = sample(30, true);
a.shops.length = 1;
a.cash = 100000;
const shop = a.shops[0];
Object.assign(shop, { tables: [4, 0, 0, 0, 0, 0], hires: 0, server: false, manager: false, hr: false });
const b = initialize(a);
run(b, 28);
const seats = b.shifts[0].guests.filter((g) => g.sitting);
assert.equal(seats.length, 4);
assert.deepEqual(seats.map((g) => g.side).sort(), [-1, -1, 1, 1]);
assert.equal(new Set(seats.map((g) => g.z)).size, 2);
assert.equal(new Set(seats.map((g) => g.x)).size, 2);
assert.equal(new Set(seats.map((g) => g.chair)).size, 4);
shop.hr = true;
shop.manager = true;
shop.server = true;
const refit = project(a, shop, 'table', 0);
assert.ok(refit.refit);
contribute(a, refit, refit.cost, false, b.now);
run(b, 1);
assert.ok(!b.shifts[0].guests.some((g) => g.sitting));
assert.ok(shop.work);
a.playTime = b.now;
const copy = initialize(JSON.parse(JSON.stringify(a)));
assert.equal(remaining(shop.work, b.now), remaining(copy.p.shops[0].work, copy.now));
finishWork(shop);
assert.equal(capacity(shop.tables[0]), 4);
assert.equal(shop.refits, 1);
run(b, 17);
assert.ok(b.shifts[0].guests.some((g) => g.sitting));
// Exercise the outward washroom turn at every site under peak demand.
for (const dt of [0.025, 0.04, 0.05]) {
  const busy = sample(30, true);
  for (const site of busy.shops) {
    site.tables.fill(4);
    Object.assign(site, { marketing: 1, restroom: 1, vipFirst: true, campaign: 90 });
  }
  const rush = initialize(busy);
  let wait = 0;
  for (let n = 0; n * dt < 250; n++) {
    tick(rush, dt);
    for (const sh of rush.shifts) for (const g of sh.guests) wait = Math.max(wait, g.blocked || 0);
  }
  for (const sh of rush.shifts) {
    assert.ok(
      sh.s.wcVisits > 0 && sh.departures >= 55 && sh.longest < 20,
      JSON.stringify([dt, sh.s.id, sh.s.wcVisits, sh.departures, sh.longest]),
    );
  }
  assert.ok(wait < 5, 'Guest blocked for ' + wait + 's');
}
console.log('Coastal access, four diners, repeat refits, crew, WC, marketing, VIP and bookings passed');
