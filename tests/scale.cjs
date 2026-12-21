const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { key, sample, ...g } = require('./state.cjs');
// Everything is drawn in real metres: one unit is one metre.
{
  assert.ok(g.shopFloor >= 4 && g.shopFloor <= 4.5, 'shop floor');
  assert.ok(g.upperFloor >= 3 && g.upperFloor <= 3.3, 'upper floor');
  assert.ok(g.pavement >= 3 && g.pavement <= 5);
  assert.ok(2 * g.boulevard >= 16 && 2 * g.street >= 10, 'road widths');
  for (const v of [g.blockSize.w, g.blockSize.d]) assert.ok(v >= 60 && v <= 90, 'block');
  const used = new Set(),
    touch = ([x, z, w, d], [a, b, u, v]) =>
      Math.abs(x - a) < (w + u) / 2 - 0.01 && Math.abs(z - b) < (d + v) / 2 - 0.01;
  const inside = (name, [x, z, w, d]) => {
    assert.ok(Math.abs(x) + w / 2 <= g.blockSize.w / 2 - g.pavement + 0.01, name + ' width');
    assert.ok(Math.abs(z) + d / 2 <= g.blockSize.d / 2 - g.pavement + 0.01, name + ' depth');
  };
  for (const [name, at] of Object.entries(g.grounds)) {
    const halls = (at.buildings || []).map((b) => b.slice(0, 4)),
      lots = (at.lots || []).map((l) => (used.add(l.kind), { ...l, box: g.footprint(l) }));
    for (const b of at.buildings || []) assert.ok(b[2] >= 8 && b[3] >= 8 && b[4] >= 2, name);
    for (const box of [...halls, ...lots.map((l) => l.box)]) inside(name, box);
    for (const [i, a] of lots.entries()) {
      // Towers stand on the wide hall of the bank and the station.
      const tower = ['bank', 'rail'].includes(name) && a.z === 2;
      if (!tower) for (const h of halls) assert.ok(!touch(a.box, h), name + ' hall and ' + a.kind);
      for (const b of lots.slice(i + 1))
        assert.ok(!touch(a.box, b.box), name + ' overlap ' + a.kind + ' ' + b.kind);
    }
    // Corners of the inner blocks stay clear of the circus.
    for (const box of [...halls, ...lots.map((l) => l.box)]) {
      const dx = Math.max(0, Math.abs(at.x + box[0] - g.centre.x) - box[2] / 2),
        dz = Math.max(0, Math.abs(at.z + box[1] - g.centre.z) - box[3] / 2);
      assert.ok(Math.hypot(dx, dz) > g.circus.ring + 3, name + ' at the circus');
    }
  }
  // There are twenty types, and the town uses every one.
  assert.equal(Object.keys(g.kinds).length, 20);
  assert.deepEqual([...used].sort(), Object.keys(g.kinds).sort());
  for (const [name, k] of Object.entries(g.kinds))
    assert.ok(k.w >= 9 && k.d >= 12 && k.floors >= 2, name);
  for (let n = 0; n < 20; n++) {
    const boxes = g.fullBlock(n).map(g.footprint);
    boxes.forEach((a, i) => {
      inside('block ' + n, a);
      for (const b of boxes.slice(i + 1)) assert.ok(!touch(a, b), 'block overlap ' + n);
    });
  }
}
const owner = () => {
  const p = sample(24, true);
  p.city.built = 6;
  p.city.leads = [1, 1, 1, 1, 1, 1];
  p.city.places = Object.fromEntries(g.placeKeys.map((k) => [k, 1]));
  return p;
};
const p = owner(),
  sim = g.initialize(p);
// The owner walks and runs at a real pace.
for (const [fast, pace] of [
  [false, 3],
  [true, 7],
]) {
  const w = g.beginStroll(sim, { x: 0, z: 40.5 });
  w.x = -60;
  w.z = 120;
  w.fast = fast;
  for (let i = 0; i < 30; i++) g.strollStep(sim, w, [1, 0], 1 / 30);
  const from = w.x;
  for (let i = 0; i < 30; i++) g.strollStep(sim, w, [1, 0], 1 / 30);
  assert.ok(Math.abs(w.x - from - pace) < 0.3, 'pace ' + (w.x - from));
}
// A rickshaw runs between every pair of stops. It stays on the roads, keeps
// clear of the fountain and always sets the owner down on open ground.
{
  const stops = ['home', 0, 1, 2, 3, 4, 5, ...g.placeKeys],
    walls = g.obstacles(p);
  let rides = 0;
  for (const from of stops)
    for (const to of stops) {
      const w = g.beginStroll(sim, g.rideStops[from] || g.doorstep(from));
      if (from === to || !g.beginRide(w, to)) continue;
      rides++;
      const { way } = w.ride,
        name = from + ' to ' + to;
      assert.ok(way.length < 900, name + ' length ' + way.length);
      for (let s = 0; s < way.length; s += 1) {
        const a = way.at(s);
        assert.ok(
          Math.hypot(a.x - g.centre.x, a.z - g.centre.z) > g.circus.island + 1,
          name + ' at the fountain',
        );
        for (const b of g.blocks)
          assert.ok(
            Math.abs(a.x - b.x) > g.blockSize.w / 2 ||
              Math.abs(a.z - b.z) > g.blockSize.d / 2 ||
              (b.inner && Math.hypot(a.x - g.centre.x, a.z - g.centre.z) < g.circus.ring),
            name + ' on a pavement at ' + a.x + ',' + a.z,
          );
      }
      let t = 0;
      for (; w.ride && t < 90; t += 1 / 30) {
        // A parked car never holds the ride for ever.
        const a = way.at(Math.min(way.length - 0.01, 40));
        w.traffic = [[a.x, a.z, 3, 3]];
        g.strollStep(sim, w, [0, 0], 1 / 30);
      }
      assert.ok(!w.ride, name + ' arrives');
      assert.ok(g.strollable(sim, walls, w.x, w.z), name + ' sets down on open ground');
    }
  assert.ok(rides > 150, 'rides ' + rides);
}
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 780 },
      isMobile: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(15000);
    const faults = [];
    page.on('pageerror', (e) => faults.push(e.message));
    const d = owner();
    await page.addInitScript(({ key, d }) => localStorage.setItem(key, JSON.stringify(d)), { key, d });
    await page.goto(pathToFileURL(path.join(__dirname, '../web/index.html')).href);
    await page.waitForTimeout(700);
    // Take a rickshaw from the street map, then arrive at once.
    await page.locator('#walk').tap();
    await page.locator('#minimap').tap();
    await page.locator('#ride-cinema').tap();
    await page.locator('#enter').filter({ hasText: 'Arrive now' }).waitFor();
    assert.ok(await page.locator('#pad').isHidden(), 'no stick on a ride');
    await page.locator('#enter').tap();
    await page.locator('#pad').waitFor();
    await page.locator('#leave').tap();
    // The speed test opens, can be stopped, and leaves the save alone.
    const progress = () =>
      page.evaluate((k) => {
        // Write the save now, because it is otherwise a few seconds old.
        window.save();
        window.resumeGame();
        const { cash, city, shops } = JSON.parse(localStorage.getItem(k));
        return JSON.stringify([cash, city.places, shops.map((s) => s.tables)]);
      }, key);
    await page.locator('#pause').tap();
    const before = await progress();
    await page.locator('#masterKey').tap();
    await page.locator('#speedTest').tap();
    await page.locator('#benchText').filter({ hasText: 'Getting ready' }).waitFor();
    assert.ok(await page.locator('#hud').isHidden());
    await page.locator('#benchStop').tap();
    await page.locator('#speedTest').waitFor();
    assert.ok(await page.locator('#bench').isHidden());
    await page.locator('#dismiss').tap();
    assert.equal(await progress(), before);
    assert.ok(await page.locator('#hud').isVisible());
    assert.deepEqual(faults, []);
    console.log('Real sizes, walking pace, rickshaw rides and the speed test passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
