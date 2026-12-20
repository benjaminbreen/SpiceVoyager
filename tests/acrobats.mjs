import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 400))
      errors.push(m.text())
    }
  })
  p.setDefaultTimeout(7000)
  const shot = async (name, t = 480) => {
    await p.waitForTimeout(t)
    console.log(
      name,
      await p.evaluate(() => [
        preview.panel,
        preview.game.motion?.kind,
        preview.game.s.y,
        document.querySelector('#hint')?.innerText,
      ]),
    )
    await p.screenshot({ path: '/private/tmp/mon-' + name + '.png' })
  }
  const act = (id) => p.click('[data-a="' + id + '"]:visible')
  const key = (k) => p.keyboard.press(k)
  await p.goto('http://127.0.0.1:5178')
  await act('trails')
  await act('practice')
  await shot('ready')
  await key('Space')
  await shot('hang', 1720)
  await key('Space')
  await shot('roof', 1140)
  assert.equal(await p.evaluate(() => preview.game.s.roofs?.length), 1)
  await key('q')
  await shot('target')
  await key('Space')
  await shot('across', 310)
  await shot('arrived', 670)
  assert.equal(await p.evaluate(() => preview.game.s.roofs?.length), 2)
  await key('g')
  await act('try-wrap')
  await act('wear')
  await shot('coat')
  await act('try-hair')
  await act('try-straw')
  await act('wear')
  await act('zoom')
  await shot('hat')
  await act('try-none')
  await act('try-gourd')
  await shot('pack')
  await act('try-lamp')
  await act('wear')
  await act('zoom')
  await shot('lamp')
  await act('close')
  await key('Escape')
  await act('title')
  await act('visit')
  await p.evaluate(() => Object.assign(preview.game.s.room, { x: -2.1, z: -0.48 }))
  await key('e')
  await shot('reply', 730)
  await act('line')
  await shot('gift')
  assert.equal(await p.evaluate(() => preview.game.s.kit.item), 'coil')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('giftphone')
  await key('Escape')
  await key('g')
  await shot('kitphone')
  await act('close')
  await p.reload()
  await act('continue')
  assert.equal(await p.evaluate(() => preview.game.s.kit.item), 'coil')
  await p.setViewportSize({ width: 1280, height: 800 })
  await p.evaluate(() => {
    let g = preview.game
    Object.assign(g.s, { room: null, port: 1, x: -46, z: 952, y: 1.22 })
  })
  await key('e')
  await shot('bento')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
