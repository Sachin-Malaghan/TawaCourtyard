const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { sample, key } = require('./state.cjs');

(async () => {
  const b = await chromium.launch({ headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 820 }, isMobile: true, hasTouch: true });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const data = sample(6);
    data.shops.length = 1;
    data.cash = 2000;
    data.shops[0].untilVip = 0;
    await p.addInitScript(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), {
      key,
      data,
    });
    await p.goto(pathToFileURL(path.resolve(__dirname, '../web/index.html')).href);
    const tap = (id) => p.locator('#' + id).tap();
    const btn = (name) => p.getByRole('button', { name, exact: true }).tap();
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: path.resolve(__dirname, '../' + name + '.png') });
    };
    await tap('build');
    await btn('Inspect restaurant');
    await p.locator('.vip-pin').first().waitFor();
    // Wait until the VIP has passed the controls at the edge of the screen.
    await p.waitForFunction(() => {
      const tag = document.querySelector('.vip-pin')?.getBoundingClientRect();
      return tag && tag.left < 225 && tag.top > 355;
    });
    await p.waitForTimeout(650);
    await shot('VIP');
    assert.match(await p.locator('.vip-pin').first().textContent(), /VIP ×[2-4]/);
    await p.locator('.vip-pin').first().tap({ force: true });
    await p.waitForFunction(() => document.querySelector('.vip-pin.priority'));
    await tap('build');
    await btn('View tables on the floor');
    await p.waitForTimeout(3200);
    // In the starter restaurant, table 1 sits between positions 2 and 3.
    // Tap the actual tabletop in the WebGL scene, above the floor plane.
    const [x, y] = await p.evaluate(() => {
      const pos = (i) =>
        document.querySelector('[data-marker="add-0-' + i + '"]').getBoundingClientRect();
      const a = pos(1),
        b = pos(2);
      return [(a.x + b.x + a.width) / 2, (a.y + b.y + a.height) / 2 - 11];
    });
    await p.touchscreen.tap(x, y);
    await p.locator('#confirmJob').waitFor();
    const details = await p.locator('#content').innerText();
    assert.match(details, /Table 1/);
    assert.match(details, /Level 1 of 4/i);
    assert.match(details, /Upgrade table · ✦121/);
    assert.match(details, /0:35/);
    await shot('Tap-table');
    await tap('confirmJob');
    await p.locator('[data-marker=work-0]').waitFor({ timeout: 45000 });
    const saved = await p.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
    assert.equal(saved.shops[0].work.job.key, 'table');
    assert.equal(saved.shops[0].work.job.index, 0);
    assert.equal(saved.cash, 1879);
    await shot('Upgrading');
    await p.setViewportSize({ width: 1140, height: 810 });
    await tap('land');
    await p.waitForTimeout(3200);
    await p.touchscreen.tap(570, 315);
    await p.locator('#content').waitFor();
    const lot = await p.locator('#content').innerText();
    assert.match(lot, /Restaurant reputation/);
    assert.match(lot, /Level 1 of 3/i);
    assert.match(lot, /Finish the current work here first/);
    await tap('dismiss');
    await p.setViewportSize({ width: 390, height: 820 });
    await tap('land');
    assert.equal(await p.locator('#boost').count(), 0);
    await tap('progress');
    assert.doesNotMatch(await p.locator('#content').innerText(), /Double profit|2×/i);
    assert.deepEqual(errors, []);
    console.log(
      'VIP, direct table tap, paid upgrade, local timer, plot inspection and no profit offer passed',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
