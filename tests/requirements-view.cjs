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
    const seed = sample(8);
    seed.shops.length = 2;
    seed.cash = 60;
    seed.till = 0;
    for (const s of seed.shops) Object.assign(s, { manager: true, hr: false, food: 60, orders: 30 });
    await p.addInitScript(
      ({ key, seed }) => localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify(seed)),
      { key, seed },
    );
    await p.goto(pathToFileURL(path.join(__dirname, '../web/index.html')).href);
    await p.waitForTimeout(700);
    const tap = (id) => p.locator('#' + id).tap();
    const needs = () => p.locator('.needs').innerText();
    const shot = async (name) => process.env.SHOTS && p.screenshot({ path: name + '.png' });
    const fits = async () => {
      const wide = await p.evaluate(() => {
        const e = document.querySelector('.panel');
        return e.scrollWidth - e.clientWidth;
      });
      assert.ok(wide <= 1, 'Panel fits the screen');
    };
    // Next land: every goal is listed and each open one leads somewhere.
    await tap('expand');
    assert.match(await needs(), /To unlock/);
    assert.match(await needs(), /HR officer at Marigold/);
    assert.ok(await p.getByRole('button', { name: /Land locked/ }).isDisabled());
    for (const width of [320, 360, 390]) {
      await p.setViewportSize({ width, height: 820 });
      await fits();
    }
    await shot('Unlock-land');
    await p.locator('.need', { hasText: 'HR officer' }).tap();
    assert.equal(await p.locator('#heading').innerText(), 'People & skills');
    // A locked upgrade card opens its own page instead of doing nothing.
    await p.locator('.card.locked').first().tap();
    assert.match(await needs(), /To unlock/);
    await tap('dismiss');
    // Locked and open spots on the floor can be tapped.
    await p.waitForTimeout(900);
    const spot = p.locator('[data-marker="next-kitchen0"]');
    await spot.waitFor();
    await shot('Unlock-spots');
    await spot.dispatchEvent('click');
    assert.match(await p.locator('#content').innerText(), /Next ·|Cooking|stove/i);
    await p.locator('.needs').waitFor({ timeout: 5000 });
    await shot('Unlock-stove');
    await tap('dismiss');
    // Tap every plot in the property view. Each one opens its own page.
    await tap('land');
    await p.waitForTimeout(1800);
    await shot('Unlock-property');
    for (const i of [2, 3, 4, 5]) {
      const sign = p.locator('[data-marker="plot-' + i + '"]');
      assert.match(await sign.innerText(), i > 2 ? /After/ : /to do/);
      await sign.dispatchEvent('click');
      const page = await p.locator('#content').innerText();
      assert.match(page, new RegExp('Plot 0' + (i + 1) + ' · Locked', 'i'));
      // Names and menus of land that is not bought yet stay a surprise.
      assert.doesNotMatch(page, /Palm & Rice|Butterfold|Copper Pot|Honey Spiral|dosa/i);
      assert.match(await needs(), i > 2 ? /Restaurants before this one/ : /at Marigold/);
      await fits();
      await tap('dismiss');
    }
    // The ground itself works like its sign, and so do a café and the beach.
    for (const [x, y, expected] of [
      [150, 250, /Locked/i],
      [150, 420, /Locked/i],
      [270, 415, /./],
      [372, 420, /Beach/],
    ]) {
      await p.touchscreen.tap(x, y);
      await p.locator('#veil').waitFor({ timeout: 4000 });
      assert.match(await p.locator('#content').innerText(), expected);
      await tap('dismiss');
    }
    // Districts list what they need too.
    await tap('expand');
    await tap('cityDesk');
    await p.locator('.card', { hasText: 'West Port' }).last().tap();
    assert.match(await needs(), /Cafés with a CEO/);
    await shot('Unlock-district');
    await fits();
    await p.getByRole('button', { name: 'View the site' }).tap();
    await p.locator('[data-marker="site-2"]').waitFor({ timeout: 5000 });
    await p.locator('[data-marker="site-2"]').dispatchEvent('click');
    assert.equal(await p.locator('#heading').innerText(), 'West Port');
    assert.deepEqual(faults, []);
    console.log('Unlock checklists open from cards, floor spots, plots, beach and districts');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
