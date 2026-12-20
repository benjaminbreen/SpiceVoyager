import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { entries } from '../src/gazetteer.js'
import { createServer } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/quay' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: phone ? 5297 : 5298, hmr: false },
  logLevel: 'error',
})
await server.listen()
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1088, height: 682 } },
  )
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e.stack)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (errors.length < 3) console.error(m.text().slice(-850))
      errors.push(m.text())
    }
  })
  await p.addInitScript((light) => {
    localStorage.setItem(
      'monsoon.settings',
      JSON.stringify({ quality: light ? 'Light' : 'Balanced', music: false, sound: 0 }),
    )
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
    window.ms = 0
    window.advance = (n = 1) => {
      for (let j = 0; j < n; j++) draw((ms += 1000 / 60))
    }
  }, phone)
  await p.route('**/api/parley', (r) => r.fulfill({ json: { enabled: false } }))
  await p.goto(server.resolvedUrls.local[0] + '?port=mombasa&quay')
  await p.waitForFunction(() => window.preview && window.draw, null, { timeout: 90000 })
  await p.evaluate(async () => {
    const [{ stations }, { newRun }, { allPorts }] = await Promise.all([
      import('/src/quay.js'),
      import('/src/world.js'),
      import('/src/coasts.js'),
    ])
    window.shotAt = (i, mode) => {
      const { view } = preview
      const port = allPorts[i]
      const sign = port.sign
      if (preview.game.s.port !== i)
        preview.start(
          false,
          Object.assign(newRun(1, 1679), {
            network: true,
            openVoyage: true,
            port: i,
            coins: 96,
            x: port.x,
            z: port.z,
          }),
        )
      const g = preview.game,
        s = g.s
      const loc = stations(s)
      const yaw = sign === 1 ? -2.86 : -0.28
      Object.assign(s, {
        x: port.x + 0.6,
        z: loc.clerk.z - sign * 3,
        y: loc.boat.y,
        yaw,
        heading: yaw,
        goal: 'quay',
        time: 3.1,
      })
      view.pitch = 0.17
      if (mode === 'clerk') Object.assign(s, { x: port.x + 0.26, z: loc.clerk.z, yaw: -1.37 })
      if (mode === 'deck' || mode === 'carry')
        Object.assign(s, {
          x: port.x + 0.99,
          z: loc.boat.z,
          yaw: sign === 1 ? -2.08 : -1.06,
          time: mode === 'deck' ? 3.2 : 7.67,
        })
      if (mode === 'roof')
        Object.assign(s, loc.roof, { yaw: loc.climb.yaw + 1.8, heading: loc.climb.heading })
      view.wasMenu = true
      view.t = s.time
      advance(3)
      const { calls, triangles } = view.r.info.render
      const { load, frame } = view.working
      return {
        calls,
        triangles,
        load: load.position.toArray(),
        frame: frame.position.toArray(),
        prompt: g.action?.[1],
      }
    }
    advance(2)
  })
  const snap = async (name) => p.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  const list = process.env.ONLY
    ? entries.filter((e) => process.env.ONLY.split(',').includes(e.slug))
    : entries
  for (const { id, slug } of list) {
    let sample
    for (const mode of ['land', 'deck', 'carry', 'roof', 'clerk']) {
      const shot = await p.evaluate(([id, mode]) => shotAt(id, mode), [id, mode])
      if (mode === 'land') await p.waitForTimeout(200)
      if (mode === 'deck') sample = shot
      if (mode === 'carry') assert.ok(Math.abs(sample.load[2] - shot.load[2]) > 1)
      if (mode === 'clerk') assert.equal(shot.prompt, 'quay')
      await p.evaluate(() => advance())
      await snap(slug + '-' + mode)
      console.log(slug, mode, shot.calls, shot.triangles)
      if (phone) assert.ok(shot.calls < 320 && shot.triangles < 215000)
    }
    await p.evaluate(() => preview.game.press('e'))
    assert.equal(await p.evaluate(() => preview.panel), 'quay')
    if (id === list[0].id) {
      await p.waitForTimeout(800)
      await snap('book')
    }
    const choose = async (a) =>
      p
        .locator('[data-a="quay-' + a + '"]')
        .first()
        .click({ timeout: 5000 })
    await choose('boat')
    await p.evaluate(async () => {
      const g = preview.game
      Object.assign(g.s, (await import('/src/quay.js')).stations(g.s).boat)
      g.press('e')
    })
    await choose('check')
    await choose('roof')
    await p.evaluate(async () => {
      const g = preview.game
      Object.assign(g.s, (await import('/src/quay.js')).stations(g.s).climb)
      const step = (n) => {
        for (let j = 0; j < n; j++) g.tick(1 / 60, { x: 0, z: 0 })
      }
      g.press(' ')
      step(145)
      g.press(' ')
      step(40)
      preview.view.wasMenu = true
      advance(2)
      g.press('e')
    })
    await choose('check')
    await choose('return')
    await p.evaluate(async () => {
      const g = preview.game
      Object.assign(g.s, (await import('/src/quay.js')).stations(g.s).clerk)
      g.press('e')
    })
    if (id % 2) {
      await choose('bond')
      assert.ok(await p.evaluate(() => preview.game.s.quay.lot.extra > 0))
    } else {
      await choose('collect')
      await choose('buy')
    }
    assert.equal(await p.evaluate(() => preview.game.s.quay.lot.id), id)
    await p.evaluate(() => preview.click('close'))
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
