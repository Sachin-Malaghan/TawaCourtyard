const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')

;(async () => {
  const browser = await chromium.launch({headless: true})
  try {
    const page = await browser.newPage({viewport: {width: 420, height: 840}})
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => {if(!r.url().startsWith('file:')) errors.push(r.url())})
    await page.goto(pathToFileURL(__dirname + '/web/index.html').href)
    await page.waitForFunction(() => !!document.querySelector('#hint').textContent)
    assert.match(await page.locator('#coming').textContent(), /Lv 3.*Table A.*25/)
    assert.equal(await page.locator('#labels:visible, #lesson:visible, #toast:visible').count(), 0)
    await page.locator('#coming').click()
    assert.equal(await page.locator('article h2').textContent(), 'Saffron Quay map')
    await page.evaluate(() => resume())
    const point = await page.evaluate(() => {
      const v = new T.Vector3(-3.28, 1.77, -5.96).project(camera)
      return [(v.x + 1) * innerWidth / 2, (1 - v.y) * innerHeight / 2]
    })
    await page.mouse.click(...point)
    assert.equal(await page.evaluate(() => kitchenView), 0)
    await page.waitForFunction(() => document.querySelector('#zoom').textContent === 'Back')
    await page.locator('#zoom').click()
    const shift = await page.evaluate(() => {
      L.k = 20
      L.staff.fill(true)
      build()
      const stations = world.kitchen
      const result = []
      for (const count of [6, 0]) {
        L.tray.fill(count)
        draw()
        result.push(stations.map(({cook, tool}) => [cook.visible, tool.visible, cook.position.z < -5]))
      }
      for (let i = 0; i < 300; i++) tick(.025)
      draw()
      return {result, fixed: stations.every(({cook}) => cook.position.z < -5)}
    })
    assert.deepEqual(shift.result, [false, true].map(active => Array(3).fill([true, active, true])))
    assert.ok(shift.fixed)
    await page.locator('#teamToggle').click()
    assert.equal(await page.locator('#roster .worker').count(), 6)
    assert.match(await page.locator('#stationStatus').textContent(), /Ravi.*Noor.*Leela/)
    await page.locator('#dismiss').click()
    assert.equal(await page.locator('#teamPanel').isVisible(), false)
    assert.deepEqual(errors, [])
    console.log('Next unlock, unobstructed view, cooks, roster and offline requests passed')
  } finally {
    await browser.close()
  }
})()
