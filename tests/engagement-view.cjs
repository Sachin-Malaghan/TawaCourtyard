const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('node:path');
const { pathToFileURL } = require('node:url');
const { key, sample } = require('./state.cjs');
(async () => {
  const b = await chromium.launch({
    headless: true,
    ...(process.env.GPU
      ? { channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] }
      : {}),
  });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 820 }, hasTouch: true, isMobile: true });
    p.setDefaultTimeout(30000);
    const faults = [];
    p.on('pageerror', (e) => faults.push(e.message));
    p.on('console', (m) => m.type() === 'error' && faults.push(m.text()));
    p.on('request', (r) => r.url().startsWith('file:') || faults.push(r.url()));
    await p.addInitScript(
      ({ key, seed }) => localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify(seed)),
      { key, seed: sample(9) },
    );
    await p.goto(pathToFileURL(path.resolve(__dirname, '../web/index.html')).href);
    const tap = (id) => p.locator('#' + id).tap();
    const shot = async (name) => {
      await p.waitForTimeout(1800);
      if (process.env.SHOTS) await p.screenshot({ path: path.join(__dirname, '..', name + '.png') });
      console.log(name);
    };
    const data = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
    // No two controls may cover each other on any supported screen.
    const clear = async (w, h) => {
      await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(350);
      const hits = await p.evaluate(() => {
        const ids = [
          'minimap',
          'goals',
          'walk',
          'land',
          'progress',
          'collect',
          'pause',
          'goal',
          'build',
          'return',
          'compass',
          'pad',
          'run',
          'leave',
        ];
        const all = [
          ...ids.map((id) => document.getElementById(id)),
          ...document.querySelectorAll('#zoom button'),
        ]
          .filter((e) => e.offsetParent !== null || e.getClientRects().length)
          .map((e) => [e.id, e.getBoundingClientRect()])
          .filter(([, r]) => r.width);
        const bad = [];
        all.forEach(([a, r], i) => {
          if (r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
            bad.push(a + ' off screen');
          for (const [c, q] of all.slice(i + 1))
            if (
              r.left < q.right - 1 &&
              q.left < r.right - 1 &&
              r.top < q.bottom - 1 &&
              q.top < r.bottom - 1
            )
              bad.push(a + ' / ' + c);
        });
        return bad;
      });
      assert.deepEqual(hits, [], w + 'x' + h);
    };
    const sizes = [
      [390, 820],
      [360, 640],
      [320, 568],
      [844, 390],
      [667, 375],
      [1140, 810],
    ];
    await p.locator('#minimap').waitFor();
    await p.locator('#goals').waitFor();
    for (const [w, h] of sizes) await clear(w, h);
    await p.setViewportSize({ width: 390, height: 820 });
    await shot('Courtyard-map');
    // The medal for meals already served is waiting on this older save.
    assert.ok(Number(await p.locator('#goalCount').innerText()) > 0);
    await tap('goals');
    await shot('Goals');
    const before = (await data()).cash;
    await tap('medal-orders');
    assert.ok((await data()).cash > before);
    assert.equal((await data()).club.medals.orders, 1);
    await tap('dismiss');
    // The map is a shortcut. The second café sits right of centre.
    const box = await p.locator('#minimap').boundingBox();
    await p.touchscreen.tap(box.x + box.width * 0.8, box.y + box.height * 0.33);
    await p.waitForFunction(() => document.querySelector('#location').textContent === 'Marigold');

    await tap('pause');
    assert.match(await p.locator('#soundLevel').innerText(), /Full/);
    await tap('soundLevel');
    assert.match(await p.locator('#soundLevel').innerText(), /Soft/);
    await tap('masterKey');
    await p.getByRole('button', { name: 'Start test mode', exact: true }).tap();
    await tap('unlockCity');
    for (const [w, h] of sizes) await clear(w, h);
    await p.setViewportSize({ width: 390, height: 820 });
    await shot('City-map');
    // The gold button always leads back to the player, with a tap or a drag.
    const away = async () => {
      const b = await p.locator('#minimap').boundingBox();
      await p.touchscreen.tap(b.x + b.width * 0.5, b.y + b.height * 0.93);
      await p.locator('#return').waitFor();
    };
    await tap('return');
    await p.locator('#return').waitFor({ state: 'hidden' });
    await p.waitForFunction(() => document.querySelector('#land').innerText === 'Land');
    await away();
    const back = await p.locator('#return').boundingBox();
    const thumb = await p.context().newCDPSession(p);
    const press = (type, points) =>
      thumb.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const at = { x: back.x + 30, y: back.y + 28 };
    await press('touchStart', [at]);
    await press('touchMove', [{ x: at.x + 20, y: at.y }]);
    await press('touchMove', [{ x: at.x + 60, y: at.y }]);
    await p.locator('#joystick').waitFor();
    await p.waitForFunction(() => document.querySelector('#land').innerText === 'Land');
    await shot('Return-walk');
    await press('touchEnd', []);
    await p.locator('#joystick').waitFor({ state: 'hidden' });
    await away();
    await tap('walk');
    await p.waitForFunction(() => document.querySelector('#stage').textContent === 'STREET VIEW');
    await shot('Street-view');
    assert.ok(await p.locator('#guide').isHidden());
    // Left thumb walks while the right thumb turns the camera.
    const map = () => p.evaluate(() => document.querySelector('#mapView').toDataURL().length);
    const session = await p.context().newCDPSession(p);
    const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    const left = { id: 1, x: 90, y: 620 },
      right = { id: 2, x: 320, y: 500 };
    await send('touchStart', [left]);
    await send('touchMove', [{ ...left, y: 560 }]);
    await p.waitForTimeout(900);
    assert.ok(await p.locator('#pad.held').count());
    await send('touchStart', [{ ...left, y: 560 }, right]);
    for (let i = 1; i <= 8; i++)
      await send('touchMove', [
        { ...left, y: 560 },
        { ...right, x: right.x - i * 14 },
      ]);
    assert.ok((await map()) > 0);
    await shot('Street-walk');
    await send('touchEnd', []);
    assert.equal(await p.locator('#pad.held').count(), 0);
    await tap('run');
    assert.equal(await p.locator('#run').getAttribute('aria-pressed'), 'true');
    await tap('minimap');
    await p.locator('.city-map').waitFor();
    await shot('City-plan');
    await tap('dismiss');
    for (const [w, h] of sizes) await clear(w, h);
    await p.setViewportSize({ width: 844, height: 390 });
    await shot('Street-wide');
    await tap('leave');
    await p.waitForFunction(() => document.querySelector('#stage').textContent !== 'STREET VIEW');
    assert.ok(await p.locator('#guide').isVisible());
    // Nothing earned in the tester sandbox reaches the normal save.
    assert.equal((await data()).club.rounds, 0);
    assert.deepEqual(faults, []);
    console.log('Minimap, goals, sound setting, street view and control layout passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
