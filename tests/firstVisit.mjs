import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const err = []
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text())
      err.push(m.text())
    }
  })
  p.on('pageerror', (e) => {
    console.log(e.stack)
    err.push(e.message)
  })
  p.setDefaultTimeout(25000)
  const shot = async (k) => {
    await p.waitForTimeout(590)
    await p.screenshot({ path: '/private/tmp/mon-' + k + '.png' })
  }
  await p.goto('http://127.0.0.1:5178')
  await p.click('[data-a=visit]')
  await p.waitForTimeout(2400)
  await shot('first')
  await p.keyboard.down('w')
  await p.keyboard.down('a')
  await p.waitForFunction(() => preview.game.action?.[1] === 'host')
  await p.keyboard.up('a')
  await p.keyboard.up('w')
  await p.keyboard.press('e')
  await p.keyboard.press('e')
  await p.waitForFunction(() => !!preview.game.dive)
  await p.waitForTimeout(1850)
  await shot('bank')
  await p.keyboard.press('r')
  await p.reload()
  await p.click('[data-a=continue]')
  assert.equal(await p.evaluate(() => preview.game.s.room.id), 0)
  await p.keyboard.press('r')
  await shot('street')
  await p.waitForTimeout(1700)
  await p.evaluate(() =>
    Object.assign(preview.game.s, {
      port: -1,
      x: 18,
      z: -39,
      seed: 27,
      time: 35,
      heading: -1.2,
      yaw: -1.2,
      y: 0,
    }),
  )
  await p.keyboard.down('w')
  await shot('rain')
  await p.keyboard.up('w')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.evaluate(() => Object.assign(preview.game.s, { x: -7.59, z: 8.08, port: 0, y: 1.22 }))
  await p.keyboard.press('e')
  await shot('narrow')
  assert.deepEqual(err, [])
} finally {
  await b.close()
}
