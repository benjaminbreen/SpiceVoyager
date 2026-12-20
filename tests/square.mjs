import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 1400, height: 880 } })
  p.on('console', (m) => {
    if (m.type() === 'error' || /INVALID_|GL_ERROR/.test(m.text())) errors.push(m.text())
  })
  p.on('pageerror', (e) => errors.push(e.message))
  const shot = async (name) => p.screenshot({ path: '/private/tmp/mon-' + name + '.png' })
  await p.goto('http://127.0.0.1:5178/')
  await p.click('[data-a=new]')
  await p.waitForTimeout(3000)
  await shot('square')
  await p.keyboard.press('e')
  await p.keyboard.press('q')
  await p.waitForFunction(() => preview.game.street.held)
  await p.waitForTimeout(2300)
  await shot('throw')
  await p.keyboard.press('e')
  await p.waitForFunction(() => preview.game.street.won)
  await shot('strike')
  assert.equal(await p.evaluate(() => preview.game.s.bag.pearl), 1)
  await p.evaluate(() => {
    const { game, view } = preview
    game.s.yaw = Math.PI * 0.63
    view.zoom = 0.66
  })
  await p.waitForTimeout(2700)
  await shot('marketplace')
  await p.evaluate(() => {
    const { game, view } = preview
    game.s.yaw = -1.41
    view.zoom = 0.56
  })
  await p.waitForTimeout(500)
  await shot('close')
  assert.deepEqual(errors, [])
  console.log('From the opening position, E Q E succeeds, with no browser or WebGL errors.')
} finally {
  await b.close()
}
