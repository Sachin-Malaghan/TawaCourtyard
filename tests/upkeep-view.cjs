const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { key, sample } = require('./state.cjs');
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 800 },
      hasTouch: true,
      isMobile: true,
    });
    const faults = [];
    p.on('pageerror', (e) => faults.push(e.message));
    const seed = sample(8);
    seed.shops.length = 1;
    seed.cash = 30000;
    Object.assign(seed.shops[0], { manager: true, hr: true, orders: 60, upkeep: false });
    await p.addInitScript(
      ({ key, seed }) => localStorage.getItem(key) || localStorage.setItem(key, JSON.stringify(seed)),
      { key, seed },
    );
    await p.goto(pathToFileURL(path.join(__dirname, '../web/index.html')).href);
    const saved = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)).shops[0], key);
    const table = async (n) => {
      await p.locator('#build').tap();
      await p.getByRole('button', { name: 'Dining', exact: true }).tap();
      await p.getByRole('button', { name: 'Table ' + n, exact: true }).tap();
      await p.locator('#confirmJob').tap();
    };
    // Start two upgrades. Both clocks run at once.
    await table(1);
    await p.locator('[data-marker="work-0"]').waitFor({ timeout: 20000 });
    await table(4);
    await p.locator('[data-marker="work-0-1"]').waitFor({ timeout: 20000 });
    assert.equal((await saved()).more.length, 1);
    if (process.env.SHOTS) await p.screenshot({ path: 'Side-by-side.png' });
    // Hand small upgrades to the manager.
    await p.locator('#team').tap();
    const toggle = p.locator('#upkeep');
    assert.match(await toggle.innerText(), /Off/);
    await toggle.tap();
    assert.match(await toggle.innerText(), /On/);
    if (process.env.SHOTS) await p.screenshot({ path: 'Store-manager.png' });
    const wide = await p.evaluate(() => {
      const e = document.querySelector('.panel');
      return e.scrollWidth - e.clientWidth;
    });
    assert.ok(wide <= 1);
    await p.locator('#dismiss').tap();
    await p.waitForFunction(
      (key) => JSON.parse(localStorage.getItem(key)).shops[0].keeperSpend > 0,
      key,
      { timeout: 60000 },
    );
    assert.deepEqual(faults, []);
    console.log('Two upgrades run together and the manager starts the next one');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
