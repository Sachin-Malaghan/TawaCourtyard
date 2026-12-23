const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { buildStore } = require('../build.cjs');
const { key, sample } = require('./state.cjs');
// The store version must hold no way to unlock the game or spend freely.
const folder = path.join(__dirname, '../build/store');
buildStore();
const code = fs.readFileSync(path.join(folder, 'game.js'), 'utf8');
for (const word of ['Master key', 'Tester controls', 'Free purchases', 'unlockCity', 'City speed test'])
  assert.ok(!code.includes(word), word + ' is in the store build');
assert.ok(fs.readFileSync(path.join(__dirname, '../web/game.js'), 'utf8').includes('Master key'));
(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const page = await browser.newPage({ viewport: { width: 393, height: 800 }, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), {
      key,
      save: sample(12, true),
    });
    await page.goto(pathToFileURL(path.join(folder, 'index.html')).href);
    await page.locator('#pause').tap();
    await page.locator('#soundMix').waitFor();
    assert.equal(await page.locator('#masterKey').count(), 0);
    assert.equal(await page.getByText(/master key|tester/i).count(), 0);
    assert.equal(await page.getByText('Test', { exact: true }).filter({ visible: true }).count(), 0);
    await page.getByText('Resume', { exact: true }).tap();
    await page.waitForTimeout(500);
    assert.deepEqual(errors, []);
    console.log('Store build without tester controls passed');
  } finally {
    await browser.close();
  }
})();
