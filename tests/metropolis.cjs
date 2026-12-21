const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('node:path');
const { pathToFileURL } = require('node:url');
const { key, sample } = require('./state.cjs');
(async () => {
  const b = await chromium.launch({ headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 820 }, hasTouch: true, isMobile: true });
    p.setDefaultTimeout(20000);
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
    const seed = sample(9, true);
    seed.shops.length = 1;
    seed.cash = 6500;
    seed.playTime = 100;
    seed.shops[0].untilVip = 0;
    seed.city.places = { fountain: 1 };
    await p.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
      key,
      seed,
    });
    await p.goto(pathToFileURL(path.resolve(__dirname, '../web/index.html')).href);
    const tap = (id) => p.locator('#' + id).tap();
    const btn = (name) => p.getByRole('button', { name, exact: true }).tap();
    const shot = async (name, clean = false) => {
      await p.waitForTimeout(2900);
      if (process.env.SHOTS)
        await p.screenshot({
          path: path.join(__dirname, '..', name + '.png'),
          style: clean ? '#hud,#notice,#markers{opacity:0!important}' : '',
        });
      console.log(name);
    };

    await tap('expand');
    await tap('cityDesk');
    await tap('delegate0');
    await tap('appoint1');
    await tap('cityDesk');
    await tap('buildDistrict');
    await p.waitForTimeout(1100);
    await tap('goal');
    await tap('appoint2');
    const data = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
    assert.equal((await data()).city.built, 1);
    assert.deepEqual((await data()).city.leads, [2]);
    assert.equal((await data()).shops[0].ceo, 1);
    await tap('headOffice');
    await shot('Founder-office');
    await tap('pause');
    await tap('masterKey');
    await btn('Start test mode');
    await tap('unlockCity');
    await shot('City-mobile');
    await tap('goal');
    await shot('Operations');
    await tap('tradeDesk');
    await tap('ship-export');
    await p.waitForSelector('[data-marker=ship-clock]');
    await shot('Cargo-mobile');
    await p.setViewportSize({ width: 1200, height: 785 });
    await tap('goal');
    await tap('dismiss');
    await shot('West-port', true);
    await tap('pause');
    await tap('openCity');
    await tap('skyline');
    await shot('Tawa-city', true);
    await tap('goal');
    await tap('headOffice');
    await shot('Office', true);
    await tap('goal');
    await p.locator('button.card').filter({ hasText: 'Bay Airport' }).first().tap();
    await shot('Airport', true);
    await tap('test');
    await btn('Return to normal save');
    assert.deepEqual((await data()).city.leads, [2]);
    assert.deepEqual(faults, []);
    console.log('City touch, appointments, trade and isolated sandbox passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
