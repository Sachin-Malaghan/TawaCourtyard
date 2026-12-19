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
    data.orders = 28;
    Object.assign(data.shops[0], { manager: false, hr: false, hires: 0 });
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

    await p.locator('#goal.nudge').waitFor({ timeout: 90000 });
    assert.match(await p.locator('#label').innerText(), /next step/i);
    await tap('hr');
    await p.locator('#gift-manager').waitFor();
    await shot('Crew-gifts');
    for (const name of ['manager', 'chef', 'host']) await tap('gift-' + name);
    await tap('dismiss');
    await p.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).cards?.length === 3, key);
    const session = await p.context().newCDPSession(p);
    const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
    const point = (id, x, y) => ({ id, x, y });
    await send('touchStart', [point(1, 135, 400), point(2, 255, 400)]);
    for (let i = 1; i <= 6; i++)
      await send('touchMove', [
        point(1, 135 - i * 3, 400 - i * 10),
        point(2, 255 + i * 3, 400 + i * 10),
      ]);
    await send('touchEnd', []);
    await p.waitForTimeout(1800);
    assert.ok(await p.locator('#veil').isHidden());
    await shot('Touch-orbit');
    assert.deepEqual(errors, []);
    console.log('Idle help, three crew gifts, saved cards and two-finger touch passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
