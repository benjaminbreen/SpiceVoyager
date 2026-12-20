import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5269, hmr: false },
  logLevel: 'error',
})
await server.listen()
const out = 'playtests/aim'
await mkdir(out, { recursive: true })
let b
try {
  b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: 1120, height: 630 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(-250))
      errors.push(m.text())
    }
  })
  p.setDefaultTimeout(12000)
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => (fn.name === 'frame' ? ((window.draw = fn), 0) : raf(fn))
    window.clock = 0
    localStorage.setItem('monsoon.settings', JSON.stringify({ sound: 0 }))
  })
  await p.goto(server.resolvedUrls.local[0] + '?practice=bandits')
  await p.waitForFunction(() => window.preview && window.draw)
  const step = (n) =>
    p.evaluate((n) => {
      for (let i = 0; i < n; i++) draw((window.clock += 1000 / 60))
      const { game: g, view: v } = preview,
        c = g.fight,
        e = c?.target
      const proj = (h) => v.project(e.x, e.y + h, e.z)
      const top = e && proj(e.type === 1 ? 2.1 : 1.91),
        feet = e && proj(0)
      const el = document.getElementById('swingAim')
      return {
        top,
        feet,
        yaw: g.s.yaw,
        lock: c?.lock,
        preview: g.previewAim,
        label: el.hidden ? null : el.textContent,
        charge: g.windup?.time,
        aim: g.attack?.aim,
        active: !!g.attack,
        guard: c?.guarding,
        enemy: e?.hp,
        stumble: e?.stumble,
        phase: g.attack?.phase,
      }
    }, n)
  const shot = (name) => p.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  const reset = async (round = 0) => {
    await p.evaluate(async (round) => {
      const { startFight } = await import('/src/combat.js')
      const g = preview.game
      startFight(g, true)
      if (round) {
        g.fight.between = 0.001
        g.fight.started = true
        draw((window.clock += 1000 / 60))
        g.fight.started = false
      }
      const c = g.fight
      const s = g.s
      // Bring the subject into reach for the input checks, then let ordinary physics run.
      c.target.x = s.x + Math.sin(s.yaw) * 1.48
      c.target.z = s.z - Math.cos(s.yaw) * 1.48
      c.target.y = s.y
      c.next = 3
    }, round)
    return step(7)
  }
  const point = (state, h, x = 0) => {
    const { top, feet } = state,
      H = feet.y - top.y
    return [Math.round(feet.x + (top.x - feet.x) * h + x * H), Math.round(feet.y - h * H)]
  }
  let st = await reset()
  for (const [name, h, x, charge] of [
    ['high', 0.93, -0.25, 34],
    ['mid', 0.52, 0, 0],
    ['low', 0.19, 0.27, 0],
  ]) {
    st = await reset()
    const [px, py] = point(st, h, x)
    await p.mouse.move(px, py)
    const read = await step(8)
    assert.equal(read.preview?.zone, name)
    assert.equal(st.yaw, read.yaw)
    await shot(name + '-aim')
    await p.mouse.down()
    if (charge) {
      assert.match((await step(charge)).label, /Ready/)
      await shot('charge')
    }
    await p.mouse.up()
    const start = await step(4)
    assert.equal(start.aim?.zone, name)
    assert.equal(start.aim.dir, Math.sign(x))
    assert.equal(start.aim.charged, !!charge)
    const mid = await step(9)
    await shot(name + '-swing')
    const end = await step(9)
    console.log(name, mid.phase, end.enemy, end.stumble)
    assert.ok(end.enemy < 5)
  }
  st = await reset()
  const [x, y] = point(st, 0.5)
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + 75, y + 2)
  await p.mouse.up()
  assert.equal((await step(2)).aim?.dir, 1)
  st = await reset()
  await p.mouse.move(...point(st, 0.53))
  await p.mouse.down()
  await step(16)
  await p.mouse.down({ button: 'right' })
  const interrupted = await step(6)
  assert.ok(interrupted.guard && !interrupted.charge)
  await p.mouse.up()
  await p.mouse.up({ button: 'right' })
  assert.ok(!(await step(18)).active)
  st = await reset()
  await p.mouse.down({ button: 'right' })
  assert.ok((await step(16)).guard)
  await p.mouse.up({ button: 'right' })
  assert.ok(!(await step(3)).guard)
  await p.mouse.click(x, y, { button: 'middle' })
  assert.equal((await step(1)).lock, false)
  const before = await step(2)
  await p.mouse.down()
  await p.mouse.move(x + 140, y + 10, { steps: 3 })
  await p.mouse.up()
  const after = await step(2)
  assert.ok(Math.abs(after.yaw - before.yaw) > 0.15 && !after.active)
  await p.mouse.click(x, y, { button: 'middle' })
  assert.equal((await step(2)).lock, true)
  await reset(1)
  await p.mouse.wheel(0, 90)
  await p.waitForFunction(() => preview.game.fight.target.type === 0)
  await p.mouse.down()
  await step(20)
  await p.keyboard.press('Escape')
  await p.mouse.up()
  await p.selectOption('[data-field="mouseAim"]', 'Assisted')
  await p.keyboard.press('Escape')
  await step(4)
  assert.ok(!(await step(2)).active)
  st = await reset()
  await p.mouse.click(...point(st, 0.9))
  const assisted = await step(3)
  assert.ok(assisted.active && !assisted.aim && !assisted.label)
  await p.keyboard.press('Escape')
  await p.selectOption('[data-field="mouseAim"]', 'Hybrid')
  await p.click('[data-a=road-out]')
  await p.click('[data-a=new]')
  await p.evaluate(() => {
    Object.assign(preview.game.s, { x: 6.97, z: -4.6, y: 1.22, heading: 1.8, yaw: -0.37, weighed: true })
    preview.view.wasMenu = true
  })
  await step(22)
  const jar = () =>
    p.evaluate(() => {
      const { view, game } = preview
      const item = game.street.objects.find((o) => o.kind === 'jar')
      const { x, y, z } = item.body.position
      return { ...view.project(x, y, z), broken: !!item.broken }
    })
  const pointOnJar = await jar()
  assert.ok(pointOnJar.visible)
  await p.mouse.move(pointOnJar.x, pointOnJar.y)
  await p.mouse.down()
  await p.mouse.move(pointOnJar.x + 67, pointOnJar.y, { steps: 3 })
  await p.mouse.up()
  assert.ok(!(await step(8)).active)
  const movedJar = await jar()
  await p.mouse.click(movedJar.x, movedJar.y)
  assert.ok((await step(3)).aim?.prop)
  await step(18)
  assert.ok((await jar()).broken)
  await shot('jar')
  assert.deepEqual(errors, [])
  console.log('Mouse zones, charge, flick, guard, camera, wheel, pause and assisted mode passed')
} finally {
  await b?.close()
  await server.close()
}
