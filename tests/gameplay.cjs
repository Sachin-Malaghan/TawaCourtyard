const assert = require('node:assert/strict');
const {
  sample,
  firstAt,
  nearSeat,
  workerCount,
  normalize,
  project,
  siteFor,
  balanceDue,
  walkToGrid,
  currentJob,
  isOpen,
  openingStep,
  goals,
  landPrice,
  quote,
  secondsFor,
  cleanupJob,
  contribute,
  plan,
  seatAt,
  aisle,
  clearFloor,
  fixturesAt,
  initialize,
  tick,
  spot,
  venues,
  gate,
  level,
  routeTo,
  fresh,
  appoint,
  hasLead,
  hasHR,
  buy,
  collect,
  refresh,
  migrate,
} = require('./state.cjs');
let p = fresh(),
  sim = initialize(p);
function advance(seconds) {
  for (let i = 0; i < Math.round(seconds / 0.025); i++) tick(sim, 0.025);
}
function until(fn, seconds, message) {
  for (let i = 0; i < seconds * 40 && !fn(); i++) tick(sim, 0.025);
  assert.ok(
    fn(),
    message +
      ' ' +
      JSON.stringify([
        sim.player.x,
        sim.player.z,
        sim.goal,
        p.cash,
        sim.selected?.token,
        p.bag,
        sim.p.shops.at(-1).stock,
        sim.p.shops.at(-1).ready,
        p.plated,
      ]),
  );
}
function walk(x, z) {
  routeTo(sim, spot(venues[0], x, z));
  until(() => !sim.goal, 20, 'Walk to station');
  advance(0.8);
}
// Walking past a working register can transfer earnings during a build.
// Cafés with a CEO also reorder ingredients, which is money well accounted for.
const netFunds = () =>
  p.cash +
  p.till -
  p.sales +
  p.shops.reduce((n, s) => n + (s.stockSpend || 0) + (s.keeperSpend || 0), 0);
function install(job) {
  assert.ok(job);
  const s = p.shops[job.id];

  const due = balanceDue(s, job);
  const before = netFunds();
  walkToGrid(sim, job);
  until(
    () => currentJob(sim)?.token !== job.token,
    35,
    venues[job.id].name + ' ' + job.token + ' ' + JSON.stringify(siteFor(job).pad),
  );

  if (s.work) {
    const end = s.work.until;
    assert.ok(end > sim.now);
    assert.equal(project(p, s, job.key, job.index), null);
    assert.equal(contribute(p, job, 1), null);
    until(() => !s.work, 420, 'Timed construction');
    assert.ok(sim.now >= end);
  }
  assert.equal(netFunds(), before - (sim.unlimited ? 0 : due));
  assert.equal(s.payments[job.token], undefined);
  assert.equal(contribute(p, job, 1), null);
}
assert.equal(p.shops.length, 0);
assert(!buy(p, null, 'open', 0));
assert(buy(p, null, 'land', 0));
refresh(sim);
assert(!buy(p, null, 'land', 0));
assert(!buy(p, null, 'open', 0));
assert(!buy(p, p.shops[0], 'table', 0));
assert.equal(p.cash, 150);
advance(5);
assert.equal(sim.shifts[0].blocks.length, 0);
assert.equal(sim.shifts[0].guests.length, 0);
assert.equal(sim.shifts[0].workers.length, 0);
assert.equal(p.shops[0].kitchen, 0);

assert.equal(p.shops[0].work.seconds, 45);
assert.equal(project(p, p.shops[0], 'kitchen'), null);
const cleanup = currentJob(sim);
assert.equal(cleanup.name, 'Finish free');
walkToGrid(sim, cleanup);
until(() => !p.shops[0].work, 2, 'First cleanup shortcut');
assert.equal(currentJob(sim), null);
assert.equal(p.cash, 150);
let job = openingStep(p.shops[0]);
assert.equal(job.key, 'counter');
walkToGrid(sim, job);
until(() => p.cash < 150, 6, 'First instalment');
assert.equal(p.shops[0].kitchen, 0);
sim.stick = [-1, 0];
advance(0.5);
sim.stick = [0, 0];
const remaining = p.cash;
advance(1);
assert.equal(p.cash, remaining);
p = normalize(JSON.parse(JSON.stringify(p)));
sim = initialize(p);
assert.equal(balanceDue(p.shops[0], openingStep(p.shops[0])), remaining - 95);
const first = p.shops[0];
for (const [n, cash] of [95, 45, 0].entries()) {
  assert.equal(first.step, n);
  assert.equal(first.cooks, 0);
  assert.equal(first.tables.filter(Boolean).length, Number(n >= 2));
  assert.equal(sim.shifts[0].workers.length, 0);
  assert.equal(sim.shifts[0].guests.length, 0);
  install(openingStep(first));
  assert.equal(p.cash, cash);
  advance(3.5);
}
assert.equal(first.cooks, 1);
assert.equal(first.wash, 1);
assert.equal(workerCount(p, first), 0);
assert.equal(first.tables.filter(Boolean).length, 1);
assert.ok(!project(p, first, 'server'));
assert.ok(!project(p, first, 'manager'));
advance(65);
assert.equal(sim.shifts[0].lost, 0);
assert.ok(sim.shifts[0].guests.some((g) => g.stage === 'wait'));
assert.equal(first.orders, 0);
assert.equal(first.sales, 0);
function selfServe(s) {
  const sh = sim.shifts[s.id],
    v = sh.v;
  const go = (pt, fn, msg) => {
    routeTo(sim, pt);
    until(fn, 30, v.name + ' ' + msg);
    advance(0.3);
  };
  for (let n = 1; n <= 3; n++) {
    if (n > 1) {
      until(() => s.dirty.some(Boolean) || p.bag.includes(-1), 12, 'Guest leaves a plate');
      if (!p.bag.includes(-1))
        go(nearSeat(v, s.dirty.findIndex(Boolean)), () => p.bag.includes(-1), 'clear');
      go(spot(v, -8, -1.36), () => !p.bag.length, 'wash');
    }
    go(firstAt(v, 'kitchen', 1.26), () => p.bag.includes(v.id), 'cook');
    assert.equal(p.plated, undefined);
    go(firstAt(v, 'counter', -1.26), () => s.stock === 1, 'stock');
    until(() => p.plated === v.id, 24, 'Pick up at counter');
    const g = sh.guests.find((g) => g.stage === 'wait');
    go(nearSeat(v, g.seat), () => s.selfServed === n, 'serve');
    assert.equal(s.orders, n);
    assert.ok(p.till > 0);
    collect(sim);
    assert.equal(!!project(p, s, 'server'), n === 3);
  }
  console.log('First three meals', v.name, s.sales, 'server', project(p, s, 'server').cost);
  install(project(p, s, 'server'));
  assert.equal(workerCount(p, s), 1);
}
selfServe(first);
assert.equal(first.lesson, 'stock');
delete first.lesson;
for (let i = 0; i < 14; i++) {
  collect(sim);
  require('./state.cjs').openGift(p, 'manager');
  const lead = project(p, first, 'manager');
  if (lead && p.cash >= lead.cost) break;
  walk(0, -5.4);
  assert.ok(p.bag.length > 0 || first.stock > 0);
  walk(0, -4.18);
  advance(24);
}
collect(sim);
console.log('First shift', p.orders, p.cash, level(p));
assert(!hasLead(p));
install(project(p, first, 'manager'));
assert(hasLead(p));
advance(165);
collect(sim);
assert(!hasHR(p));
install(project(p, first, 'hr'));
assert(hasHR(p));
assert.ok(sim.shifts[0].decisions > 0);
console.log('Manager and HR', p.orders, sim.shifts[0].decisions);
for (let id = 1; id < venues.length; id++) {
  const v = venues[id],
    prev = p.shops[id - 1];
  assert.ok(gate(p, id));
  function build(key, i) {
    collect(sim);
    let job = project(p, prev, key, i);
    assert.ok(job, JSON.stringify(quote(p, prev, key, i)));
    for (let wait = 0; p.cash < job.cost && wait < 140; wait++) {
      advance(8);
      collect(sim);
      job = project(p, prev, key, i);
    }
    assert.ok(p.cash >= job.cost, 'Insufficient sales for ' + key);
    install(job);
  }
  for (const [name, n, target] of goals(p, id)) {
    for (let i = n; i < target; i++) {
      if (name === 'HR officer') build('hr');
      if (name === 'Tables') build('table', prev.tables.indexOf(0));
      if (name === 'Counters') build('counter');
      if (name === 'Staffed stoves') {
        build('kitchen');
        build('cook');
      }
      if (name === 'Interior rank') build('style');
    }
  }
  for (let j = 0; j < 520; j++) {
    advance(10);
    collect(sim);
    if (!prev.ceo) appoint(p, prev.id, 1);
    if (p.skill < v.skill) buy(p, first, 'skill');
    const price = landPrice(p, v);
    if (
      !gate(p, id) &&
      p.cash >= price.land + price.open + 4000 &&
      buy(p, first, 'land', id, false, sim.now)
    )
      break;
  }
  assert.equal(p.shops.length, id + 1);
  const s = p.shops[id],
    before = netFunds();
  refresh(sim);
  assert(!isOpen(s));
  assert(!buy(p, first, 'land', id + 1, true));
  assert.ok(s.work.seconds >= 130);
  const sales = p.sales;
  until(() => !s.work, 590, 'Clear ' + id);
  assert.ok(p.sales > sales);
  for (let step = 0; step < 3; step++) {
    assert.equal(s.step, step);
    const job = openingStep(s);
    if (step === 2) assert.ok(job.cost > 45);
    install(job);
  }
  assert.equal(before - netFunds(), s.fitOut);
  assert(isOpen(s));
  assert(!hasLead(p, s));
  selfServe(s);
  install(project(p, s, 'manager'));
  console.log('Expansion', v.name, level(p), p.skill, p.sales, p.shops.length);
}
sim.unlimited = true;
for (const shop of p.shops) {
  for (const k of [
    'hr',
    'kitchen',
    'cook',
    'kitchen',
    'cook',
    'counter',
    'counter',
    'wash',
    'wash',
    'style',
    'style',
    'hire',
    'hire',
    'hire',
    'hire',
  ]) {
    const job = project(p, shop, k);
    if (job) install(job);
  }
  while (buy(p, shop, 'training', 0, true)) {}
  for (let i = 0; i < 6; i++) {
    while (shop.tables[i] < 3) install(project(p, shop, 'table', i));
  }
  assert.equal(shop.kitchen, 3);
  assert.equal(shop.cooks, 3);
  assert.equal(shop.counter, 3);
  assert.equal(workerCount(p, shop), 5);
  assert.ok(shop.tables.every((t) => t >= 3));
}
refresh(sim);
const unique = new Set();
for (const sh of sim.shifts) {
  const v = sh.v;
  unique.add(JSON.stringify(plan(v).tables));
  for (let i = 0; i < 6; i++) {
    const y = aisle(v, i);
    for (let x = -9.91; x < 9.97; x += 0.09)
      assert.ok(clearFloor(sh, x, y), v.name + ' guest aisle ' + i);
  }
  for (const key of ['kitchen', 'counter'])
    for (const [x, z] of fixturesAt(sh.s, key)) {
      assert.ok(clearFloor(sh, x, z + 1.26), v.name + ' access to ' + key);
      if (key === 'counter') assert.ok(clearFloor(sh, x, z - 1.26));
    }
}
assert.equal(unique.size, 6);
advance(100);
for (const id of [1, 4, 3, 5, 2, 0]) {
  const v = venues[id];
  const pt = spot(v, -2.5, -0.45);
  routeTo(sim, pt);
  for (let i = 0; i < 1600 && sim.goal; i++) tick(sim, 0.025);
  const distance = Math.hypot(sim.player.x - pt.x, sim.player.z - pt.z);
  console.log('Visited', id, distance.toFixed(2));
  assert.ok(distance < 1.2);
}
assert.ok(p.shops.every((s) => s.orders > 0));
assert.ok(p.shops[0].deliveries > 0);
const old = sample(12);
for (const s of old.shops) {
  delete s.step;
  delete s.manager;
  delete s.hr;
  delete s.cooks;
  delete s.payments;
  s.hires = 1;
}
old.owned = true;
normalize(old);
assert.equal(workerCount(old, old.shops[0]), 4);
assert.equal(old.shops.at(-1).step, 0);
assert.equal(old.shops[0].cooks, 1);
const recovered = migrate({
  places: [
    { served: 20, cash: 121, bank: 4, fixtures: [{ rank: 2 }] },
    { cash: 35, bank: 6 },
  ],
});
assert.equal(recovered.cash, 356);
assert.equal(recovered.till, 10);
console.log('Progression, staffing, upgrades, travel, commerce and legacy conversion passed');
