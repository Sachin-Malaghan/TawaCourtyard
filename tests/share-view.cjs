const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const { pathToFileURL } = require('node:url');
const { key, sample } = require('./state.cjs');
const page = pathToFileURL(path.resolve(__dirname, '../web/index.html')).href;
(async () => {
  const b = await chromium.launch({
    headless: true,
    ...(process.env.GPU
      ? { channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] }
      : {}),
  });
  try {
    const faults = [];
    const open = async (seed, prepare) => {
      const p = await b.newPage({
        viewport: { width: 390, height: 820 },
        hasTouch: true,
        isMobile: true,
        acceptDownloads: true,
      });
      p.setDefaultTimeout(30000);
      p.on('pageerror', (e) => faults.push(e.message));
      p.on('console', (m) => m.type() === 'error' && faults.push(m.text()));
      p.on('request', (r) => /^(file|data|blob):/.test(r.url()) || faults.push(r.url()));
      if (prepare) await p.addInitScript(prepare);
      await p.addInitScript(({ key, seed }) => localStorage.setItem(key, JSON.stringify(seed)), {
        key,
        seed,
      });
      await p.goto(page);
      return p;
    };
    // Headless software rendering can restart once, on the first page of a browser.
    const warm = await open(sample(2));
    await warm.waitForTimeout(3500);
    await warm.close();
    faults.length = 0;
    const tap = (p, id) => p.locator('#' + id).tap();

    // A player with three meals served already has a short, reachable first set.
    const early = sample(2);
    early.orders = 3;
    const p = await open(early, () => (navigator.canShare = undefined));
    await tap(p, 'goals');
    assert.equal(await p.locator('.goal-row').count(), 3);
    assert.doesNotMatch(await p.locator('#content').innerText(), /Serve \d+ VIP/);
    await tap(p, 'openShare');
    const card = p.locator('#postcard');
    await card.waitFor();
    if (process.env.SHOTS) await p.screenshot({ path: path.join(__dirname, '..', 'Share.png') });

    // The postcard holds a real picture, not the cleared 3D buffer.
    const look = await card.evaluate(async (img) => {
      await img.decode();
      const c = document.createElement('canvas'),
        g = c.getContext('2d');
      c.width = 54;
      c.height = 67;
      g.drawImage(img, 0, 0, 54, 67);
      const d = g.getImageData(0, 0, 54, 54).data,
        colours = new Set();
      for (let i = 0; i < d.length; i += 4)
        colours.add([d[i] >> 4, d[i + 1] >> 4, d[i + 2] >> 4].join());
      return { w: img.naturalWidth, h: img.naturalHeight, colours: colours.size };
    });
    assert.deepEqual([look.w, look.h], [1080, 1350]);
    assert.ok(look.colours > 25, 'only ' + look.colours + ' colours in the picture');
    assert.match(await card.getAttribute('alt'), /Street Corner.*1 café · 3 meals served/);

    // A browser without a share menu saves the picture.
    const saving = p.waitForEvent('download');
    await tap(p, 'sendPicture');
    const saved = await saving;
    assert.equal(saved.suggestedFilename(), 'tawa-courtyard.jpg');
    const file = fs.readFileSync(await saved.path());
    assert.deepEqual([...file.subarray(0, 2)], [0xff, 0xd8]);
    await tap(p, 'dismiss');
    await p.close();

    // Android receives one JPEG and a short text, only after the tap.
    const phone = await open(sample(9), () => {
      window.sent = [];
      window.TawaShare = { picture: (data, words) => window.sent.push([data, words]) > 0 };
    });
    await tap(phone, 'pause');
    await tap(phone, 'openShare');
    await phone.locator('#postcard').waitFor();
    assert.equal(await phone.evaluate(() => window.sent.length), 0);
    await tap(phone, 'sendPicture');
    await phone.waitForFunction(() => window.sent.length === 1);
    const [data, words] = await phone.evaluate(() => window.sent[0]);
    assert.match(data, /^\/9j\//, 'plain base64 of a JPEG');
    assert.match(words, /^My .+ in Tawa Courtyard: .+ meals served\.$/);
    assert.doesNotMatch(words, /₹/);

    // Closing a browser's share menu is not an error and saves nothing.
    const web = await open(sample(9), () => {
      navigator.canShare = () => true;
      navigator.share = async (d) => {
        window.shared = d.files[0].type;
        throw new DOMException('closed', 'AbortError');
      };
    });
    let downloads = 0;
    web.on('download', () => downloads++);
    await tap(web, 'pause');
    await tap(web, 'openShare');
    await tap(web, 'sendPicture');
    await web.waitForFunction(() => window.shared === 'image/jpeg');
    await web.waitForTimeout(300);
    assert.equal(downloads, 0);
    assert.deepEqual(faults, []);
    console.log('Early goals, postcard, download, Android and browser sharing passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
