const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('path');
(async () => {
  const b = await chromium.launch({ headless: true });
  try {
    let errors = [];
    const p = await b.newPage({ viewport: { width: 390, height: 820 }, isMobile: true, hasTouch: true });
    p.on('pageerror', (e) => {
      console.log(e.stack);
      errors.push(e.message);
    });
    p.on('request', (r) => {
      if (!r.url().startsWith('file:')) errors.push(r.url());
    });
    await p.goto(require('url').pathToFileURL(path.resolve(__dirname, '../web/index.html')).href);
    const tap = async (id) => p.locator('#' + id).tap();
    const btn = async (name) => p.getByRole('button', { name, exact: true }).tap();
    const shot = async (name) => {
      if (process.env.SHOTS) {
        await p.screenshot({ path: path.resolve(__dirname, '../' + name + '.png') });
        console.log(name);
      }
    };
    const reveal = async (title, name) => {
      await p.waitForFunction(
        (title) => {
          const el = document.querySelector('#completion');
          return (
            !el.hidden &&
            el.dataset.phase === 'arrived' &&
            document.querySelector('#resultTitle').textContent === title
          );
        },
        title,
        { timeout: 20000 },
      );
      await p.waitForTimeout(400);
      await shot(name);
    };
    await p.waitForTimeout(1150);
    assert.deepEqual(errors, []);
    await shot('Land-purchase');
    await tap('deal');
    const stage = async (n) =>
      p.waitForFunction(
        (n) => {
          const step = JSON.parse(localStorage.getItem('tawa.property.3')).shops[0].step;
          const label = document.querySelector('#label').textContent;
          return (
            step === n &&
            (n === 3 ? !label.includes('Opening') : label.includes('Opening · ' + (n + 1) + ' of 3'))
          );
        },
        n,
        { timeout: 50000 },
      );
    await p.waitForFunction(() => !!document.querySelector('.work-clock'));
    await p.waitForTimeout(1100);
    await shot('Clearing');
    assert.equal(await p.locator('.clean-pin').innerText(), 'Finish free');
    assert.equal(await p.locator('#nextAction').innerText(), 'Finish free');
    await tap('goal');
    await stage(0);
    await reveal('Land cleared', 'Cleared');
    await p.locator('#completion').waitFor({ state: 'hidden' });
    await p.reload();
    await stage(0);
    await p.waitForTimeout(1400);
    await shot('Foundation');
    await tap('pause');
    await btn('Player guide');
    assert.equal(await p.locator('.milestone').count(), 3);
    await shot('Guide');
    await tap('dismiss');
    const waitCoach = async (id) =>
      p.waitForFunction((id) => document.getElementById(id).classList.contains('coach'), id);
    const waitDone = () => p.locator('#completion').waitFor({ state: 'hidden' });
    await waitCoach('build');
    assert.equal(await p.locator('#nextAction').innerText(), 'Build');
    await tap('goal');
    assert.match(await p.locator('#confirmJob').innerText(), /✦55/);
    await tap('confirmJob');
    await p.locator('.work-clock').waitFor();
    await shot('Construction');
    await p.reload();
    await stage(1);
    await p.waitForFunction(
      () => document.getElementById('resultTitle').textContent === 'Billing counter ready',
    );
    await tap('completion');
    await waitDone();
    console.log('Dismissed the counter reveal by touch');
    const pin = p.locator('[data-marker="add-0-0"]');
    await pin.waitFor();
    await p.waitForTimeout(1700);
    assert.equal(await pin.evaluate((el) => getComputedStyle(el).borderStyle), 'dotted');
    assert.equal(await p.locator('.add-pin').count(), 6);
    await shot('Table-positions');
    await tap('goal');
    assert.match(await p.locator('#content').innerText(), /Table 1/);
    await tap('dismiss');
    await pin.tap();
    await p.locator('#confirmJob').waitFor();
    assert.match(await p.locator('#content').innerText(), /✦50/);
    assert.match(await p.locator('#content').innerText(), /0:05/);
    await shot('Table-lesson');
    await tap('confirmJob');
    await stage(2);
    await reveal('First table ready', 'Table-ready');
    await waitDone();
    await waitCoach('hr');
    await shot('Cook-arrow');
    assert.equal(await p.locator('#nextAction').innerText(), 'HR & skills');
    await tap('goal');
    assert.match(await p.locator('#confirmJob').innerText(), /✦45/);
    await shot('Cook-lesson');
    await tap('confirmJob');
    await stage(3);
    await reveal('Cook hired', 'Cook-hired');
    assert.match(await p.locator('#resultDetail').innerText(), /Tawa House is open/);
    await waitDone();
    assert.equal(await p.locator('#balance').innerText(), '✦0');
    await tap('hr');
    assert.ok(await p.locator('#hireServer').isDisabled());
    await tap('dismiss');
    await p.locator('.action-arrow').waitFor();
    assert.equal(await p.locator('.add-pin').count(), 0);
    await tap('pause');
    await btn('Player guide');
    assert.match(await p.locator('#content').innerText(), /guests will wait/);
    await tap('dismiss');
    await shot('Solo-shift');
    const seen = new Set();
    const initialHint = await p.locator('#hint').innerText();
    if (initialHint.startsWith('Stock the billing')) {
      seen.add(initialHint);
      await shot('Stock-counter');
    }
    await p.locator('.action-arrow').tap();
    for (let i = 0; i < 95; i++) {
      await p.waitForTimeout(850);
      const hint = await p.locator('#hint').innerText();
      if (hint.includes('Hire server')) break;
      if (!seen.has(hint)) {
        console.log('Task', hint);
        seen.add(hint);
        if (hint.startsWith('Stock the billing')) await shot('Stock-counter');
        if (hint.startsWith('Serve table')) await shot('Serve-guest');
      }
      await tap('goal');
    }
    assert.ok([...seen].some((t) => t.startsWith('Stock the billing')));
    assert.ok([...seen].some((t) => t.startsWith('Serve table')));
    assert.ok([...seen].some((t) => t.startsWith('Return the plate')));
    await waitCoach('hr');
    assert.equal(await p.locator('#balance').innerText(), '✦47');
    await tap('hr');
    assert.match(await p.locator('#hireServer').innerText(), /✦38/);
    await shot('Earned-helper');
    await tap('hireServer');
    await reveal('Mina hired', 'Server-hired');
    await waitDone();
    assert.equal(await p.locator('#balance').innerText(), '✦9');
    await tap('team');
    await shot('Duty-lesson');
    await btn('Stock');
    await p.waitForFunction(() =>
      document.querySelector('#content small').textContent.includes('2 / 2'),
    );
    await btn('Service');
    await p.waitForTimeout(1700);
    await shot('First-shift');
    await tap('goal');
    await p.waitForTimeout(1400);
    await tap('pause');
    await tap('masterKey');
    await btn('Start test mode');
    await shot('Developer');
    await p.getByLabel('Test level').selectOption('12');
    await btn('Load selected level');
    await tap('build');
    await btn('Table 3');
    await tap('confirmJob');
    await p.waitForFunction(() => !document.getElementById('completion').hidden, null, {
      timeout: 45000,
    });
    await tap('build');
    await btn('Table 3');
    assert.match(await p.locator('#content').innerText(), /LEVEL 1 OF 4/);
    await shot('Table-upgrade');
    await tap('dismiss');
    assert.equal(await p.locator('#boost').count(), 0);
    await tap('test');
    await btn('Full team and property');
    await p.waitForTimeout(3500);
    await shot('Property-mobile');
    await tap('build');
    await shot('Dining');
    await btn('Kitchen');
    await shot('Kitchen');
    await tap('dismiss');
    await tap('team');
    await shot('Team');
    await tap('dismiss');
    await tap('hr');
    await shot('HR');
    await tap('dismiss');
    await tap('land');
    await p.waitForTimeout(3000);
    await shot('Premium');
    await p.setViewportSize({ width: 1230, height: 784 });
    await tap('land');
    await p.waitForTimeout(3700);
    await shot('Full-property');
    if (process.env.SHOTS) {
      await p.setViewportSize({ width: 1000, height: 886 });
      for (const [i, name] of [
        'Tawa-House',
        'Marigold',
        'Palm-and-Rice',
        'Butterfold',
        'Copper-Pot',
        'Honey-Spiral',
      ].entries()) {
        await tap('build');
        await p.getByLabel('Restaurant', { exact: true }).selectOption(String(i));
        await btn('Inspect restaurant');
        await p.waitForTimeout(2250);
        await p.screenshot({
          path: path.resolve(__dirname, '../' + name + '.png'),
          style: '#hud,#notice{opacity:0!important}',
        });
        console.log(name);
      }
    }
    await tap('test');
    await btn('Return to normal save');
    await p.setViewportSize({ width: 390, height: 820 });
    await tap('expand');
    assert.ok(!(await p.locator('#content').innerText()).includes('Marigold'));
    await shot('Expansion');
    await tap('dismiss');
    const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('tawa.property.3')));
    assert.equal(stored.shops.length, 1);
    assert.equal(stored.shops[0].step, 3);
    assert.ok(stored.shops[0].server && stored.shops[0].selfServed >= 3);
    assert.equal(stored.shops[0].tables[2], 0);
    assert.deepEqual(errors, []);
    console.log('Touch UI, test isolation and local requests passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
