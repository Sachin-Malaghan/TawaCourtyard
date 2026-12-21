const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { sample, key } = require('./state.cjs');
(async () => {
  const b = await chromium.launch({ headless: true });
  try {
    const p = await b.newPage({
      viewport: { width: 1140, height: 810 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const data = sample(6);
    data.shops.length = 1;
    data.shops[0].tables.fill(1);
    data.shops[0].kitchen = data.shops[0].cooks = data.shops[0].counter = 3;
    data.shops[0].ceo = 1;
    data.cash = 0;
    data.till = 2450;
    await p.addInitScript(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), {
      key,
      data,
    });
    await p.goto(pathToFileURL(path.resolve(__dirname, '../web/index.html')).href);
    const tap = (id) => p.locator('#' + id).tap();
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: path.resolve(__dirname, '../' + name + '.png') });
    };
    await tap('land');
    await p.waitForTimeout(2200);
    await shot('Vacant-plots');
    await tap('collect');
    await tap('expand');
    const details = await p.locator('#content').innerText();
    assert.ok(!details.includes('Marigold') && !details.includes('Masala chai'));
    await p.getByRole('button', { name: /Buy land/ }).tap();
    await p.waitForFunction(() => !!document.querySelector('.work-clock'));
    await p.waitForTimeout(450);
    await tap('land');
    if ((await p.locator('#land').innerText()).includes('Land')) await tap('land');
    await p.waitForTimeout(900);
    await p.keyboard.press('=');
    await p.keyboard.press('=');
    await p.waitForTimeout(3500);
    await shot('Land-view');
    const result = await p.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
    assert.equal(result.shops.length, 2);
    assert.ok(result.shops[1].work.seconds >= 135);
    assert.equal(result.shops[1].kitchen, 0);
    assert.deepEqual(errors, []);
    console.log('Land zoom, hidden details, till transfer and next purchase passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
