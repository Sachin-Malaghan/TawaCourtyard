const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { key, sample } = require('./state.cjs');
// Small screens, an old web view and a slow processor.
(async () => {
  const browser = await chromium.launch();
  const open = async (size, seed, old) => {
    const page = await browser.newPage({
      viewport: size,
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    page.faults = [];
    page.on('pageerror', (e) => page.faults.push(e.message));
    await page.addInitScript(
      ({ key, seed, old }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed));
        if (old) delete CanvasRenderingContext2D.prototype.roundRect;
      },
      { key, seed, old },
    );
    await page.goto(pathToFileURL(path.join(__dirname, '../web/index.html')).href);
    await page.waitForTimeout(900);
    return page;
  };
  const inside = (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('#hud button, #hud header, #hud nav, .panel')]
        .filter((e) => e.offsetParent || e.classList.contains('panel'))
        .map((e) => [e.id || e.className, e.getBoundingClientRect()])
        .filter(
          ([, r]) =>
            r.width &&
            (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1),
        )
        .map(([id]) => id),
    );
  try {
    for (const [width, height] of [
      [320, 480],
      [320, 568],
      [360, 592],
      [360, 640],
    ]) {
      const seed = sample(12);
      seed.cash = 123456;
      seed.till = 9876;
      const p = await open({ width, height }, seed, true);
      assert.deepEqual(await inside(p), [], width + 'x' + height);
      assert.match(await p.locator('#balance').innerText(), /^₹123\.5k$/);
      for (const id of ['build', 'team', 'expand', 'pause']) {
        await p.locator('#' + id).tap();
        assert.deepEqual(await inside(p), [], id + ' at ' + width);
        const wide = await p.evaluate(() => {
          const e = document.querySelector('.panel');
          return e.scrollWidth - e.clientWidth;
        });
        assert.ok(wide <= 1, id + ' fits ' + width);
        if (id !== 'pause') await p.locator('#dismiss').tap();
      }
      assert.deepEqual(p.faults, []);
      // The graphics choice is kept.
      await p.locator('#graphics').tap();
      assert.match(await p.locator('#graphics').innerText(), /Low/);
      await p.locator('#dismiss').tap();
      await p.waitForTimeout(200);
      assert.equal(await p.evaluate((key) => JSON.parse(localStorage.getItem(key)).graphics, key), 1);
      await p.close();
    }
    // A slow processor steps down by itself, and a finished upgrade never
    // freezes the game.
    {
      const seed = sample(20, true);
      seed.cash = 50000;
      const p = await open({ width: 360, height: 640 }, seed);
      const cdp = await p.context().newCDPSession(p);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 14 });
      await p.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).slow === true, key, {
        timeout: 45000,
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      assert.deepEqual(p.faults, []);
    }
    console.log('Small screens, old web views and slow phones work');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
