import { chromium } from 'playwright'
import { doors } from '../src/world.js'
import { hint } from '../src/work.js'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
  const err = []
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
  p.setDefaultTimeout(6000)
  await p.goto('http://127.0.0.1:5178')
  const key = (k) => p.keyboard.press(k),
    click = (k) => p.click('[data-a="' + k + '"]:visible'),
    state = () => p.evaluate(() => preview.game.s)
  const shot = async (k) => {
    await p.waitForTimeout(340)
    await p.screenshot({ path: '/private/tmp/mon-' + k + '.png' })
  }
  await click('new')
  await key('j')
  await shot('book')
  await click('track-door-0-0')
  async function enter(i, k) {
    const { x, z } = doors[i][k]
    await p.evaluate((v) => Object.assign(preview.game.s, v), { x, z, port: i, y: 1.22 })
    await key('e')
    assert.equal((await state()).room?.id, k)
    await p.waitForTimeout(2440)
    await shot('home' + i)
  }
  const move = async (x, z) => p.evaluate(([x, z]) => Object.assign(preview.game.s.room, { x, z }), [x, z])
  await enter(0, 0)
  await move(3, -0.53)
  await key('e')
  assert.equal((await state()).notes.length, 1)
  await key('Escape')
  await move(-2, -0.56)
  await key('e')
  await shot('host')
  await click('begin-work')
  await p.waitForTimeout(2320)
  await shot('dive')
  await p.keyboard.down('w')
  await p.waitForFunction(() => preview.game.dive?.count >= 1)
  await p.keyboard.up('w')
  await key('r')
  await shot('wages')
  let [port, id] = (await state()).order.to
  await click('track-dispatch')
  await enter(port, id)
  await move(-2, -0.56)
  await key('e')
  await click('settle')
  assert.equal((await state()).deliveries, 1)
  await key('r')
  for (let i of [1, 2]) {
    await enter(i, 0)
    await move(-2, -0.4)
    await key('e')
    await click('begin-work')
    await shot('work' + i)
    for (let j = 0; j < 24; j++) {
      if (await p.evaluate(() => preview.panel !== 'work')) break
      await click('tip')
      const txt = await p.innerText('#overlay')
      if (i === 1) {
        const m = txt.match(/try the (inner|middle|outer) ring · (right|left)/i)
        await click('pick-' + ['inner', 'middle', 'outer'].indexOf(m[1].toLowerCase()))
        await click('turn-' + m[2].toLowerCase())
      } else {
        const m = txt.match(/try row (\d), column (\d)/i)
        await click('tile-' + ((m[1] - 1) * 4 + Number(m[2]) - 1))
      }
    }
    assert.equal((await state()).work[i], 1)
    await key('Escape')
    await key('r')
  }
  assert.deepEqual(err, [])
  console.log('House book, interiors, dive, freight, case and textile activities passed')
} finally {
  await b.close()
}
