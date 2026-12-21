const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { key, sample, ...g } = require('./state.cjs');
// One owner in every view, open streets, and buttons that work beside the stick.
{
  const p = sample(24, true);
  for (const k of g.coastKeys) p.shops[0][k] = 1;
  p.city.built = 6;
  p.city.leads = [1, 1, 1, 1, 1, 1];
  const sim = g.initialize(p);
  const walk = (from, stick, seconds, cars) => {
    const w = g.beginStroll(sim, from);
    w.fast = true;
    for (let i = 0; i < seconds * 30; i++) {
      if (cars) {
        for (const o of cars) o.x = o.dir * ((((o.t += o.speed / 30) - o.delay + 80) % 160) - 80);
        g.yieldTraffic(cars, w, 1 / 30);
      }
      g.strollStep(sim, w, stick, 1 / 30);
    }
    return w;
  };
  // Heavy traffic never stops the owner from crossing, in either direction.
  for (let x = -30; x <= 30; x += 6) {
    const cars = [];
    for (let i = 0; i < 26; i++)
      cars.push({
        dir: i % 2 ? 1 : -1,
        speed: 7,
        delay: 0,
        half: 2.2,
        z: i % 2 ? 44 : 47,
        t: i * 6.1,
        x: 0,
      });
    assert.ok(walk({ x, z: 40.8 }, [0, 1], 14, cars).z > 52, 'out at ' + x);
    for (const o of cars) o.delay = 0;
    assert.ok(walk({ x, z: 52.6 }, [0, -1], 14, cars).z < 41, 'back at ' + x);
  }
  // All the open sand and every finished pier can be walked.
  for (const [x, z] of [
    [-28, -11.9],
    [-6, -14],
    [0, -19],
    [0, -14.6],
    [6, -14],
    [13.5, -19],
    [32.5, -19],
    [11.8, -32.5],
    [-14.5, -26],
    [6, -28],
    [20, -31.5],
  ])
    assert.ok(g.walkable(sim, x, z), 'beach ' + x + ',' + z);
  for (const [x, z] of [
    [0, -24],
    [-6, -30],
    [24, -24],
    [9, -14.5],
  ])
    assert.ok(!g.walkable(sim, x, z), 'water or table ' + x + ',' + z);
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
    await page.addInitScript(({ key, d }) => localStorage.setItem(key, JSON.stringify(d)), {
      key,
      d: sample(6),
    });
    await page.goto(pathToFileURL(path.join(__dirname, '../web/index.html')).href);
    await page.waitForTimeout(700);
    await page.locator('#pause').tap();
    await page.locator('#soundMix').tap();
    for (const id of ['people', 'sea', 'traffic', 'nature', 'cheers'])
      assert.ok(await page.locator('#mix-' + id).isVisible(), id);
    await page.locator('#mix-people').fill('0');
    assert.equal(await page.locator('#mix-people').inputValue(), '0');
    await page.getByRole('button', { name: 'Done', exact: true }).tap();
    await page.locator('#masterKey').tap();
    await page.getByRole('button', { name: 'Start test mode' }).tap();
    await page.locator('#unlockCoast').tap();
    await page.waitForTimeout(500);
    await page.locator('#land').tap();
    await page.waitForTimeout(400);
    // The master key opens the streets, and Run works with a thumb on the stick.
    await page.locator('#walk').tap();
    await page.waitForTimeout(500);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const thumb = { x: 90, y: 600, id: 1 };
    await touch('touchStart', [thumb]);
    await touch('touchMove', [{ ...thumb, y: 560 }]);
    const box = await page.locator('#run').boundingBox();
    const run = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 };
    await touch('touchStart', [{ ...thumb, y: 560 }, run]);
    assert.ok(await page.locator('#pad').evaluate((e) => e.classList.contains('held')));
    await touch('touchEnd', []);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#run').getAttribute('aria-pressed'), 'true');
    await page.locator('#leave').tap();
    await page.waitForTimeout(300);
    assert.ok(await page.locator('#street').isHidden());
    assert.deepEqual(faults, []);
    console.log('Road crossings, open beach, sound levels and two-thumb running passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
