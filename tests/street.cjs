const assert = require('node:assert/strict');
const path = require('node:path');
const { buildSync } = require('esbuild');
const { chromium } = require('playwright');

// Exercise the same meshes and lane updates as the main scene, with the camera
// close enough to inspect the road without the café frontage blocking the view.
(async () => {
  const bundle = buildSync({
    stdin: {
      resolveDir: path.resolve(__dirname, '../src'),
      contents: `
        import { T, camera, scene, renderer, group, bake } from './art/engine.js';
        import { runtime, visuals } from './core/session.js';
        import { highStreet, setupTraffic, traffic } from './art/street.js';
        visuals.world = group(scene);
        const road=group(visuals.world);
        highStreet(road);
        bake(road);
        setupTraffic();
        const cars=visuals.world.cars;
        window.inspectStreet=(time) => {
          runtime.time=time;
          traffic();
          return cars.map(({g,lane,axles,radius,half})=>({
            lane, x:g.position.x, z:g.position.z, radius, half, coach: half > 4,
            angle:axles[0].rotation.z, visible:g.visible
          }));
        };
        window.viewStreet=(distance) => {
          camera.position.set(distance*0.32,distance*0.38,45.55-distance*0.88);
          camera.lookAt(0,0.98,45.55);
          renderer.render(scene,camera);
          return renderer.info.render.triangles;
        };`,
    },
    write: false,
    bundle: true,
  });
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1050, height: 434 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<style>body{margin:0}</style><canvas></canvas>');
    await page.addScriptTag({ path: path.resolve(__dirname, '../web/three.min.js') });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const at = (t) => page.evaluate((t) => window.inspectStreet(t), t);
    const before = await at(0);
    const after = await at(0.05);
    for (const [i, a] of before.entries()) {
      if (!a.visible) continue;
      const b = after[i],
        distance = Math.abs(b.x - a.x);
      assert.ok(distance > 0 && distance < 0.5);
      assert.equal(a.z, b.z);
      assert.ok(Math.abs(distance + (b.angle - a.angle) * a.radius) < 0.0001);
    }
    for (const lane of [0, 1]) {
      const line = before.filter((car) => car.lane === lane).sort((a, b) => a.x - b.x);
      assert.ok(line.some((car) => car.coach) && line.some((car) => !car.coach));
      for (let i = 1; i < line.length; i++) {
        const gap = line[i].x - line[i - 1].x - line[i].half - line[i - 1].half;
        assert.ok(gap > 2, 'bumper gap ' + gap);
      }
    }
    const scene = await at(0);
    assert.ok(scene.some((car) => car.coach && Math.abs(car.x) < 4));
    for (const distance of [17, 9]) {
      await at(distance === 9 ? 1.4 : 0.94);
      const count = await page.evaluate((d) => window.viewStreet(d), distance);
      assert.ok(count > 0, 'triangles ' + count + ' ' + errors);
      if (process.env.SHOTS)
        await page.screenshot({
          path: path.resolve(__dirname, distance === 9 ? '../Street-close.png' : '../Street.png'),
        });
    }
    assert.deepEqual(errors, []);
    console.log('Vehicle spacing, rolling wheels and both street camera distances passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
