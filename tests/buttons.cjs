const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { key, sample, coastKeys } = require('./state.cjs');
// Tap every visible button on every screen. A button fails when something
// covers it, when it lies off the screen or when tapping it changes nothing.
const problems = new Set();
const skipped = [];
let taps = 0;
const site = pathToFileURL(path.join(__dirname, '../web/index.html')).href;
const seeds = {
  new: () => null,
  early: () => sample(6),
  rich: () => {
    const d = sample(24, true);
    d.cash = 400000;
    d.till = 900;
    for (const k of coastKeys.slice(0, 4)) d.shops[0][k] = 1;
    Object.assign(d.city, { built: 3, leads: [1, 2], crates: 9 });
    for (const s of d.shops.slice(0, 3)) s.ceo = 1;
    return d;
  },
};
async function open(browser, name, size) {
  const page = await browser.newPage({ viewport: size, isMobile: true, hasTouch: true });
  page.on('pageerror', (e) => problems.add(name + ' error: ' + e.message));
  const d = seeds[name]();
  await page.addInitScript(
    ({ key, d }) => {
      if (d && !sessionStorage.seeded) localStorage.setItem(key, JSON.stringify(d));
      sessionStorage.seeded = 1;
    },
    { key, d },
  );
  await page.goto(site);
  await page.waitForTimeout(700);
  return page;
}
// Every enabled button in view, with what a finger would touch at its centre.
const list = (page, root) =>
  page.evaluate((root) => {
    const out = [];
    for (const e of document.querySelectorAll(root + ' button')) {
      if (e.disabled || !e.offsetParent || getComputedStyle(e).visibility === 'hidden') continue;
      if (e.closest('.panel')) e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect(),
        x = r.left + r.width / 2,
        y = r.top + r.height / 2,
        hit = document.elementFromPoint(x, y);
      out.push({
        id: e.id,
        name:
          (e.id || '') +
          ' "' +
          (e.getAttribute('aria-label') || e.innerText).replace(/\s+/g, ' ').slice(0, 40) +
          '"',
        x,
        y,
        covered:
          hit === e || e.contains(hit)
            ? ''
            : hit
              ? (hit.id || hit.className || hit.tagName) + ''
              : 'off screen',
        small: Math.min(r.width, r.height) < 30,
      });
    }
    return out;
  }, root);
const look = (page) =>
  page.evaluate(
    () =>
      document.querySelector('.panel').innerHTML +
      document.querySelector('#veil').hidden +
      document.querySelector('#notice').innerText +
      document.body.className +
      [...document.querySelectorAll('input')].map((e) => e.value) +
      localStorage.length +
      JSON.stringify(localStorage),
  );
const shut = async (page) => {
  for (let i = 0; i < 4 && !(await page.locator('#veil').isHidden()); i++) {
    await page.locator('#dismiss').tap({ timeout: 2000 });
    await page.waitForTimeout(40);
  }
};
// The buttons on the live screen must be free to touch, two fingers or not.
async function screen(page, label) {
  for (const b of await list(page, '#hud')) {
    if (b.covered) problems.add(label + ': ' + b.name + ' is covered by ' + b.covered);
    if (b.small) problems.add(label + ': ' + b.name + ' is too small');
  }
}
// Pages reached from a page are tapped as well, once each.
async function panel(page, label, enter, known = new Set(), depth = 0) {
  const next = [];
  // An earlier tap may have used up the way to a deeper page.
  try {
    await enter();
  } catch (e) {
    if (!depth) throw e;
    skipped.push(label);
    return shut(page);
  }
  await page.waitForTimeout(60);
  const all = await list(page, '.panel');
  if (depth && !all.length) return skipped.push(label);
  assert.ok(all.length, label + ' has buttons');
  for (let i = 0; i < all.length; i++) {
    if (/Erase everything|Erase my|Yes, erase/i.test(all[i].name)) continue;
    await shut(page);
    try {
      if (i) await enter();
    } catch (e) {
      if (!depth) throw e;
      skipped.push(label);
      break;
    }
    await page.waitForTimeout(40);
    const now = (await list(page, '.panel'))[i];
    if (!now) continue;
    if (now.covered) {
      problems.add(label + ': ' + now.name + ' is covered by ' + now.covered);
      continue;
    }
    // Listing scrolls the panel, so bring this one back into view.
    const at = await page.evaluate((i) => {
      const e = [...document.querySelectorAll('.panel button')].filter(
        (e) => !e.disabled && e.offsetParent && getComputedStyle(e).visibility !== 'hidden',
      )[i];
      e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect();
      return [
        r.left + r.width / 2,
        r.top + r.height / 2,
        e.matches('.chosen,.selected,[aria-selected=true],[aria-pressed=true]'),
      ];
    }, i);
    const before = await look(page);
    await page.touchscreen.tap(at[0], at[1]);
    await page.waitForTimeout(60);
    taps++;
    if ((await look(page)) === before && !at[2]) problems.add(label + ': ' + now.name + ' does nothing');
    const page2 = await page.evaluate(() =>
      document.querySelector('#veil').hidden
        ? ''
        : document.querySelector('#heading').textContent +
          '|' +
          (document.querySelector('#content h2')?.textContent || '').replace(/\d+/g, ''),
    );
    if (page2 && !known.has(page2)) {
      known.add(page2);
      next.push([page2, i]);
    }
  }
  await shut(page);
  if (depth < 2)
    for (const [name, i] of next)
      if (!name.startsWith('Erase'))
        await panel(
          page,
          label + ' > ' + name.replace('|', ' '),
          async () => {
            await enter();
            await page.waitForTimeout(40);
            await page
              .locator('.panel button:not([disabled])')
              .filter({ visible: true })
              .nth(i)
              .tap({ timeout: 2000 });
          },
          known,
          depth + 1,
        );
}
const tap = async (page, id) => {
  const button = page.locator('#' + id),
    leave = page.locator('#leave');
  // An earlier button may have opened the street, which has its own screen. It
  // appears with the next drawn frame, so the first try can come too early.
  if (await leave.isVisible()) await leave.tap({ timeout: 3000 });
  try {
    await button.tap({ timeout: 1500 });
  } catch (e) {
    if (!(await leave.isVisible())) throw e;
    await leave.tap({ timeout: 3000 });
    await button.tap({ timeout: 3000 });
  }
};
const openers = (page) => ({
  build: () => tap(page, 'build'),
  team: () => tap(page, 'team'),
  hr: () => tap(page, 'hr'),
  expand: () => tap(page, 'expand'),
  pause: () => tap(page, 'pause'),
  sales: () => tap(page, 'progress'),
  goals: () => tap(page, 'goals'),
  map: () => tap(page, 'minimap'),
  shore: async () => {
    await tap(page, 'pause');
    await page.getByRole('button', { name: 'Beach & lodging', exact: true }).tap();
  },
  sound: async () => {
    await tap(page, 'pause');
    await tap(page, 'soundMix');
  },
  city: async () => {
    await tap(page, 'pause');
    await tap(page, 'openCity');
  },
  guide: async () => {
    await tap(page, 'pause');
    await page.getByRole('button', { name: 'Player guide' }).tap();
  },
  tester: async () => {
    await tap(page, 'pause');
    await tap(page, 'masterKey');
  },
});
(async () => {
  const browser = await chromium.launch();
  const only = process.argv[2];
  const jobs = [];
  const size = { width: 360, height: 640 };
  for (const name of ['new', 'early', 'rich'])
    for (const part of name === 'new'
      ? [['pause', 'expand', 'build']]
      : [
          ['build', 'team', 'hr', 'goals'],
          ['expand', 'pause', 'sales', 'map', 'sound'],
          ['shore', 'city', 'guide', 'tester'],
        ])
      jobs.push(async () => {
        const page = await open(browser, name, size);
        const go = openers(page),
          known = new Set();
        for (const id of part) {
          const label = name + ' ' + id;
          try {
            const seen = await page.evaluate((id) => {
              const e = document.getElementById({ sales: 'progress', map: 'minimap' }[id] || id);
              return !e || !!e.offsetParent;
            }, id);
            if (seen) await panel(page, label, go[id], known);
          } catch (e) {
            problems.add(label + ': ' + e.message.split('\n')[0]);
            await page.reload();
            await page.waitForTimeout(600);
          }
        }
        await page.close();
      });
  // The live screens at three phone sizes.
  for (const view of [{ width: 320, height: 568 }, size, { width: 412, height: 915 }])
    jobs.push(async () => {
      const page = await open(browser, 'rich', view),
        at = view.width + 'px ';
      await screen(page, at + 'café');
      await tap(page, 'land');
      await page.waitForTimeout(300);
      await screen(page, at + 'land');
      await openers(page).shore();
      await page.getByRole('button', { name: 'View the beach', exact: true }).tap();
      await page.waitForTimeout(300);
      await screen(page, at + 'beach');
      await tap(page, 'return');
      await page.waitForTimeout(300);
      if (await page.locator('#walk').isVisible()) {
        await tap(page, 'walk');
        await page.waitForTimeout(400);
        await screen(page, at + 'street');
        for (const b of await list(page, '#street'))
          if (b.covered) problems.add(at + 'street: ' + b.name + ' is covered by ' + b.covered);
      }
      await page.close();
    });
  try {
    const queue = jobs.filter((_, i) => only === undefined || i === +only);
    await Promise.all(
      [0, 1, 2, 3].map(async () => {
        while (queue.length) await queue.shift()();
      }),
    );
    for (const p of problems) console.log(p);
    if (skipped.length) console.log('Changed before a second visit: ' + skipped.join(', '));
    assert.ok(taps > 400, 'only ' + taps + ' buttons were reached');
    assert.equal(problems.size, 0, problems.size + ' buttons need fixing');
    console.log(taps + ' buttons tapped on every screen, and each one works');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
