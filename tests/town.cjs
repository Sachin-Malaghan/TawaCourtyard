const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { key, sample, ...g } = require('./state.cjs');
const rich = () => {
  const p = sample(24, true);
  p.cash = 5e6;
  p.till = 0;
  p.city.exports = 9;
  for (const s of p.shops) s.ceo = 1;
  return p;
};
// The town opens one place at a time, outwards from the fountain.
{
  const p = rich();
  assert.equal(g.placeLock(p, 'fountain'), '');
  for (const k of g.placeKeys.slice(1)) assert.ok(g.placeLock(p, k), k + ' waits for its neighbour');
  assert.ok(g.buildLock(p), 'homes wait for the fountain');
  const order = [];
  for (let round = 0; round < 30; round++) {
    for (const k of g.placeKeys)
      if (!g.placeLock(p, k)) {
        const cash = p.cash;
        assert.ok(g.buildPlace(p, k, 1000), k);
        assert.equal(cash - p.cash, g.places[k].cost);
        assert.ok(!g.placeBuilt(p.city, k), 'takes time');
        assert.ok(
          g.placeKeys.every((o) => g.placeLock(p, o)),
          'one crew',
        );
        g.finishPlace(p, 1000 + g.places[k].seconds - 1);
        assert.ok(p.city.site, 'still building');
        g.finishPlace(p, 1000 + g.places[k].seconds + 1);
        assert.ok(g.placeBuilt(p.city, k));
        order.push(k);
      }
    if (p.city.built < 6 && !g.buildLock(p)) {
      order.push(p.city.built);
      p.city.built++;
      p.city.leads.push(1);
    }
  }
  assert.equal(order[0], 'fountain');
  assert.equal(order.length, g.placeKeys.length + 6, 'everything opens: ' + order);
  // A saved building site and every place survive a reload.
  const back = g.normalize(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(back.city.places, p.city.places);
}
// Every door can be reached on foot, with the town empty and complete.
for (const full of [false, true]) {
  const p = rich();
  if (full) {
    p.city.built = 6;
    p.city.leads = [1, 1, 1, 1, 1, 1];
    p.city.places = Object.fromEntries(g.placeKeys.map((k) => [k, 1]));
  }
  const sim = g.initialize(p),
    walls = g.obstacles(p),
    seen = new Set(),
    from = g.beginStroll(sim);
  const list = [[Math.round(from.x), Math.round(from.z)]];
  assert.ok(g.strollable(sim, walls, ...list[0]), 'start is open');
  while (list.length) {
    const [x, z] = list.pop();
    for (const [a, b] of [
      [x + 1, z],
      [x - 1, z],
      [x, z + 1],
      [x, z - 1],
    ]) {
      const id = a + ',' + b;
      if (seen.has(id) || !g.strollable(sim, walls, a, b)) continue;
      seen.add(id);
      list.push([a, b]);
    }
  }
  const reach = (x, z) =>
    [-1, 0, 1].some((a) =>
      [-1, 0, 1].some((b) => seen.has(Math.round(x) + a + ',' + (Math.round(z) + b))),
    );
  for (const id of [...g.placeKeys, 0, 1, 3, 4, 5, ...(full ? [2] : [])]) {
    const d = g.doorstep(id);
    assert.ok(reach(d.x, d.z), (full ? 'full ' : 'empty ') + id);
  }
  assert.ok(reach(0, 38) && reach(0, 4), 'back to the courtyard');
  for (const x of [-104, 104]) assert.ok(reach(x, 120), 'ring road');
}
// Rooftop cafés: up, around, and down to the same door.
{
  const p = rich();
  p.city.places = Object.fromEntries(g.placeKeys.map((k) => [k, 1]));
  const sim = g.initialize(p);
  for (const k of ['rooftop', 'hotel']) {
    const w = g.beginStroll(sim, g.doorstep(k));
    g.strollStep(sim, w, [0, 0], 1 / 30);
    assert.equal(w.place, k);
    g.rideLift(w);
    assert.ok(w.y > 10);
    const r = w.roof;
    for (const stick of [
      [1, 0],
      [0, -1],
      [-1, 0],
      [0, 1],
      [0.7, -0.7],
    ])
      for (let i = 0; i < 300; i++) {
        g.strollStep(sim, w, stick, 1 / 30);
        assert.ok(Math.abs(w.x - r.x) < r.w / 2 && Math.abs(w.z - r.z) < r.d / 2, 'behind the rail');
      }
    g.rideLift(w);
    assert.equal(w.y, 0);
    assert.ok(g.strollable(sim, w.blocks, w.x, w.z), 'back on the pavement');
  }
}
// Cars keep to the road, and two routes never meet.
{
  const paths = g.routes.map((r) =>
    Array.from({ length: Math.floor(r.length) }, (_, s) => r.at(s)).filter((a) => Math.abs(a.x) < 104),
  );
  for (const list of paths)
    for (const a of list)
      for (const b of g.blocks) {
        const cut = b.inner && Math.hypot(a.x, a.z - g.centre.z) < g.circus.ring - 1;
        assert.ok(
          cut ||
            Math.abs(a.x - b.x) > g.blockSize.w / 2 + 0.9 ||
            Math.abs(a.z - b.z) > g.blockSize.d / 2 + 0.9,
          'car on a pavement at ' + a.x + ',' + a.z,
        );
      }
  for (let i = 0; i < 3; i++)
    for (let j = i + 1; j < 3; j++)
      for (const a of paths[i])
        for (const b of paths[j])
          assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2.6, `routes ${i} ${j} at ${a.x},${a.z}`);
}
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 780 },
      isMobile: true,
      hasTouch: true,
    });
    const faults = [];
    page.on('pageerror', (e) => faults.push(e.message));
    const d = sample(12);
    d.cash = 9000;
    for (const s of d.shops) {
      s.ceo = 1;
      s.orders = 100;
    }
    await page.addInitScript(
      ({ key, d }) => localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify(d)),
      { key, d },
    );
    await page.goto(pathToFileURL(path.join(__dirname, '../web/index.html')).href);
    await page.waitForTimeout(700);
    page.setDefaultTimeout(6000);
    // The page of a plot explains what it needs. The crew then builds it.
    await page.locator('#expand').tap();
    await page.locator('#cityDesk').tap();
    assert.equal(await page.locator('#place-corner').count(), 0, 'only the next plots are listed');
    await page.locator('#place-fountain').tap();
    await page.locator('#buildPlace').tap();
    await page.waitForTimeout(500);
    const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).city, key);
    assert.equal((await saved()).site.key, 'fountain');
    // Walking up to the site shows it, and opening it can never leave the street stuck.
    await page.locator('#walk').tap();
    await page.waitForTimeout(500);
    assert.ok(await page.locator('#pad').isVisible());
    await page.locator('#leave').tap();
    assert.deepEqual(faults, []);
    console.log('Town order, footpaths, rooftops, traffic routes and plot purchase passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
