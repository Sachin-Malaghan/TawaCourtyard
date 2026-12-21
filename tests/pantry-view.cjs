const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { key, sample } = require('./state.cjs');
(async () => {
  const browser = await chromium.launch(
    process.env.GPU ? { channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] } : {},
  );
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 820 },
      hasTouch: true,
      isMobile: true,
    });
    const faults = [];
    p.on('pageerror', (e) => faults.push(e.message));
    const seed = sample(9);
    seed.cash = 9000;
    Object.assign(seed.shops[0], { food: 6, manager: true, hr: true, cooks: 1, kitchen: 1 });
    await p.addInitScript(
      ({ key, seed }) => localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify(seed)),
      { key, seed },
    );
    await p.goto(pathToFileURL(path.join(__dirname, '../web/index.html')).href);
    const tap = (id) => p.locator('#' + id).tap();
    // The task card points at the empty shelves and opens the order screen.
    await p.waitForFunction(() =>
      /Stock is low|Pantry empty/i.test(document.querySelector('#label').textContent),
    );
    await tap('goal');
    const cash = () => p.locator('#subtitle').innerText();
    const before = await cash();
    if (process.env.SHOTS) await p.screenshot({ path: 'Stock.png' });
    for (const width of [320, 360, 390]) {
      await p.setViewportSize({ width, height: 640 });
      const wide = await p.evaluate(() => {
        const panel = document.querySelector('.panel');
        return panel.scrollWidth - panel.clientWidth;
      });
      assert.ok(wide <= 1, 'Panel fits ' + width);
    }
    await p.setViewportSize({ width: 390, height: 820 });
    await tap('stockSmall');
    assert.notEqual(await cash(), before);
    await tap('stockBulk');
    await tap('reorder');
    assert.match(await p.locator('#reorder').innerText(), /On/);
    await tap('dismiss');
    await p.waitForFunction(
      () => !/Stock is low|Pantry/i.test(document.querySelector('#label').textContent),
    );
    await p.evaluate(() => window.save());
    const s = (await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)).shops[0];
    assert.ok(s.food > 45 && s.stockSpend > 0 && s.reorder);
    assert.deepEqual(faults, []);
    console.log('Stock prompt, purchases and automatic reorder passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
