import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const phone = process.argv.includes('--phone')
const folder = 'playtests/' + (phone ? 'goa-phone' : 'goa')
await mkdir(folder, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5287, hmr: false },
  logLevel: 'error',
})
await server.listen()
let b
try {
  b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await b.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5 }
      : { viewport: { width: 1340, height: 820 } },
  )
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  p.on('console', (msg) => {
    if (msg.type() === 'error') {
      const e = msg.text().slice(-750)
      if (errors.length < 5) console.log(e)
      errors.push(e)
    }
  })
  await p.addInitScript((phone) => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
    window.time = 0
    localStorage.setItem(
      'monsoon.settings',
      JSON.stringify({ sound: 0, quality: phone ? 'Light' : 'Balanced' }),
    )
  }, phone)
  await p.goto(server.resolvedUrls.local[0] + '?practice=goa')
  await p.waitForFunction(() => window.preview && window.draw)
  const shot = async (name, coords) => {
    const data = await p.evaluate(async (c) => {
      const { view: v, game: g } = preview,
        s = g.s
      if (c) {
        const [x, z, yaw, wide, pitch = 0.24, land = false] = c
        const { landHeight } = await import('/src/coasts.js')
        Object.assign(s, {
          port: land ? 1 : -1,
          x: x - 50,
          z: 945 + z,
          y: land ? landHeight(1, x - 50, 945 + z) : 0,
          yaw,
          heading: yaw,
          time: 2,
        })
        v.reach = v.overview = wide
        v.pitch = pitch
        v.wasMenu = true
      }
      draw((window.time += 66))
      const { calls, triangles } = v.r.info.render
      return [calls, triangles, v.cam.position.toArray().map(Math.round), v.reach]
    }, coords)
    await p.waitForTimeout(280)
    await p.screenshot({ path: folder + '/' + name + '.jpg', quality: 94 })
    console.log(name, data)
    if (phone && name !== 'map') {
      assert.ok(data[0] > 0 && data[0] < 320, name + ' draw call budget')
      assert.ok(data[1] > 0 && data[1] < 215000, name + ' triangle budget')
    }
  }
  await p.evaluate(() => {
    draw(0)
  })
  await p.waitForTimeout(550)
  await shot('a-overview')

  const click = async (sel) => (phone ? p.tap(sel) : p.click(sel))
  await click('.cityName[data-a="monument-1"]')
  const original = await p.evaluate(() => preview.game.s.time)
  for (const j of [1, 2]) {
    if (j === 2) await click('#surveyInfo [data-a="monument-2"]')
    await p.evaluate(() => {
      for (let f = 0; f < 8; f++) draw((window.time += 100))
    })
    await shot('site' + j)
  }
  assert.equal(original, await p.evaluate(() => preview.game.s.time))
  await click('[data-a=unfocus]')
  await p.evaluate(() => {
    preview.view.scan = 0
    draw((window.time += 100))
  })

  if (phone) {
    await p.tap('.openRose')
    await p.tap('[data-a=survey]:visible')
  } else await p.keyboard.press('z')
  assert.equal(await p.evaluate(() => preview.view.reach), 0)
  await shot('old-view', [74, 97, -0.48, 0.96, 0.235])
  if (!phone) await p.evaluate(() => preview.click('tone-dark'))
  await shot('river-quarter', [-16, -42, 1.26, 0.77, 0.33, true])
  await shot('b-river', [75, 96, -0.56, 0, 0.2])
  await shot('c-city', [0, 82, -0.17, 0.59, 0.13])
  await shot('d-landing', [2, 54, 0.01, 0, 0.14])
  await shot('e-arch', [0, 20, 0, 0, 0.09, true])
  await shot('f-se', [4, -38, Math.PI / 2, 0, -0.05, true])
  await shot('i-bazaar', [0, -73, 0, 0, 0.155, true])
  await shot('street', [-0.5, -81, 0.13, 0.28, 0.074, true])
  await shot('g-hill', [75, -76, 1.65, 0.53, 0.17])
  await shot('h-arrival', [157, 115, -1.047, 0, 0.17])
  if (!phone) {
    await p.mouse.move(640, 367)
    for (let j = 0; j < 8; j++) await p.mouse.wheel(0, 130)
    assert.ok(await p.evaluate(() => preview.view.reach > 0.6))
  }
  if (phone) {
    const touch = await p.context().newCDPSession(p)
    const move = async (type, d) =>
      touch.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: d
          ? [
              { x: 422 - d, y: 193, id: 0 },
              { x: 422 + d, y: 193, id: 1 },
            ]
          : [],
      })
    await move('touchStart', 146)
    for (let d = 136; d >= 26; d -= 10) await move('touchMove', d)
    await move('touchEnd', 0)
    assert.ok(await p.evaluate(() => preview.view.reach > 0.6))
  }
  await p.keyboard.press('m')
  await shot('map')
  await p.keyboard.press('m')
  assert.deepEqual(errors, [])
} finally {
  await b?.close()
  await server.close()
}
