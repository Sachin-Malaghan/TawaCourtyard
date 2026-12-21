const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('node:path');
const { pathToFileURL } = require('node:url');
const { key, sample } = require('./state.cjs');
(async () => {
  const b = await chromium.launch({ headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 820 }, hasTouch: true, isMobile: true });
    const faults = [];
    p.on('pageerror', (e) => {
      faults.push(e.message);
      console.log(e.message);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') faults.push(m.text());
    });
    p.on('request', (r) => {
      if (!r.url().startsWith('file:')) faults.push(r.url());
    });
    const seed = sample(6);
    seed.shops.length = 1;
    seed.playTime = 100;
    seed.shops[0].untilVip = 0;
    await p.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key,
      seed,
    });
    await p.goto(pathToFileURL(path.resolve(__dirname, '../web/index.html')).href);
    const tap = (id) => p.locator('#' + id).tap();
    const btn = (name) => p.getByRole('button', { name, exact: true }).tap();
    const shot = async (name, clean = false) => {
      await p.waitForTimeout(2600);
      if (process.env.SHOTS)
        await p.screenshot({
          path: path.join(__dirname, '..', name + '.png'),
          style: clean ? '#hud,#notice,#markers{opacity:0!important}' : '',
        });
      console.log(name);
    };
    const save = () =>
      p.evaluate((key) => {
        window.dispatchEvent(new Event('blur'));
        return JSON.parse(localStorage.getItem(key));
      }, key);
    await p.waitForTimeout(1300);
    const a = await save();
    await p.waitForTimeout(1200);
    const again = await save();
    assert.equal(a.playTime, again.playTime);
    await p.evaluate(() => window.dispatchEvent(new Event('focus')));
    await p.waitForTimeout(850);
    const resumed = await save();
    assert.ok(resumed.playTime > a.playTime && resumed.playTime - a.playTime < 1.75);
    await p.evaluate(() => window.dispatchEvent(new Event('focus')));
    await tap('pause');
    await tap('masterKey');
    await btn('Start test mode');
    await tap('unlockCoast');
    await shot('Beach-mobile');
    await p.setViewportSize({ width: 1190, height: 680 });
    await tap('pause');
    await btn('Beach & lodging');
    await btn('View the pool deck');
    await shot('Poolside', true);
    await tap('pause');
    await btn('Beach & lodging');
    await btn('View the beach');
    await shot('Beach-day', true);
    await tap('pause');
    await tap('nightMode');
    await p.waitForTimeout(6000);
    await shot('Beach-night', true);
    await tap('build');
    await p.getByLabel('Restaurant', { exact: true }).selectOption('1');
    await btn('Inspect restaurant');
    await shot('Marigold-night', true);
    await p.keyboard.press('e');
    await p.keyboard.press('e');
    await p.keyboard.press('e');
    await shot('Dining-angle', true);
    await tap('expand');
    await tap('cityPreview');
    await p.keyboard.press('r');
    await shot('City-sites');
    await tap('test');
    await btn('Return to normal save');
    assert.equal((await save()).shops.length, 1);
    assert.deepEqual(faults, []);
    console.log('Focus pause, night lighting, coastal previews and tester isolation passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
