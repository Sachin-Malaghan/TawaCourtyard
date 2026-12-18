const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { fresh, key } = require('./state.cjs');
const pageURL = pathToFileURL(path.resolve(__dirname, '../web/index.html')).href;

async function checkGrid() {
  const browser = await chromium.launch({ headless: true });
  try {
    const errors = [];
    const pageWithSave = async (save) => {
      const page = await browser.newPage({
        viewport: { width: 390, height: 820 },
        isMobile: true,
        hasTouch: true,
      });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), {
        key,
        save,
      });
      await page.goto(pageURL);
      await page.waitForFunction(() =>
        document.getElementById('label').textContent.includes('Opening · 1 of 7'),
      );
      await page.waitForTimeout(1000);
      return page;
    };
    // A 0.9 land purchase has no restaurant record yet.
    let page = await pageWithSave({ ...fresh(), cash: 150, owned: true });
    const hitKitchen = async () => {
      await page.locator('#build').tap();
      await page.locator('#confirmJob').tap();
      await page.touchscreen.tap(260, 420);
    };
    await hitKitchen();
    const partial = await (
      await page.waitForFunction(
        (key) => {
          const p = JSON.parse(localStorage.getItem(key));
          return p.cash < 150 && p.cash > 110 && p;
        },
        key,
        { timeout: 30000 },
      )
    ).jsonValue();
    assert.equal(partial.shops[0].step, 0);
    assert.equal(partial.shops[0].payments['opening-0'], 150 - partial.cash);
    await page.close();
    page = await pageWithSave(partial);
    await page.locator('#build').tap();
    assert.ok((await page.locator('#confirmJob').textContent()).includes('₹' + (partial.cash - 110)));
    await page.locator('#dismiss').tap();
    await hitKitchen();
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).shops[0].step === 1, key);
    const completed = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
    assert.equal(completed.shops[0].kitchen, 1);
    assert.equal(completed.cash, 110);
    assert.deepEqual(errors, []);
    console.log('Direct touch, 0.9 land migration and interrupted payment recovery passed');
  } finally {
    await browser.close();
  }
}
checkGrid().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
