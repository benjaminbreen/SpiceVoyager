import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { benches } from '../src/bench.js'
import { createServer } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/benches' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: phone ? 5476 : 5477, hmr: false },
  logLevel: 'error',
})
await server.listen()
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 760 } },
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
  await p.goto(server.resolvedUrls.local[0] + '?port=mombasa')
  await p.waitForFunction(() => window.preview && window.draw)
  await p.evaluate(() => advance(2))
  // Drive the real action controls. Only the walk along the pier is skipped.
  const moments = [1.9, 1.24, 2.36, 2.42, 1.34, 0.66, 0.61, 2.93, 3.44, 1.36, 2.53, 2.36]
  for (const [i, b] of benches.entries()) {
    const action = await p.evaluate(
      async ([id, time]) => {
        const { counterPlace } = await import('/src/quay.js')
        const { view, game } = preview
        const pos = counterPlace(id)
        Object.assign(game.s, pos, {
          port: id,
          x: pos.x + 0.53,
          yaw: -Math.PI / 2,
          heading: -Math.PI / 2,
          goal: 'market',
          time,
        })
        view.wasMenu = true
        view.overview = view.reach = 0
        advance(2)
        return game.action?.[1]
      },
      [i, moments[i]],
    )
    assert.equal(action, 'bench', b.name)
    if (phone) await p.locator('#pads [data-k="e"]').tap()
    else await p.keyboard.press('e')
    const { calls, triangles } = await p.evaluate(() => {
      advance(2)
      const { game, view } = preview
      const { hands, bench } = view.working
      if (!game.atBench || !hands[0].root.userData.detailed || !bench.moving.visible) throw Error('No worker')
      const { calls, triangles } = view.r.info.render
      return { calls, triangles }
    })
    console.log(i, b.name, calls, triangles)
    if (phone) assert.ok(calls < 320 && triangles < 215000, b.name + ' exceeds mobile budget')
    assert.equal(await p.locator('#compass').isVisible(), false)
    assert.match(await p.locator('#counterCaption b').innerText(), new RegExp(b.name))
    await p.screenshot({ path: out + '/' + i + '.jpg', quality: 92 })
    await p.evaluate(() => {
      const { game, view } = preview
      const m = view.working.bench.moving
      // Track the goods and tools themselves. The hand shadows update even
      // when all the objects on the counter are stationary.
      function state() {
        const parts = []
        m.traverseVisible((o) => {
          if (!o.isMesh || o.material.transparent) return
          parts.push([
            ...o.matrixWorld.elements,
            o.geometry.attributes.position.version,
            o.geometry.drawRange.count,
          ])
        })
        return JSON.stringify(parts)
      }
      const before = state()
      game.s.time += 0.85
      advance(2)
      if (before === state()) throw Error('No activity at ' + game.atBench.name)
      m.traverseVisible((o) => {
        if (
          o.isMesh &&
          (!o.matrixWorld.elements.every(Number.isFinite) ||
            !o.geometry.attributes.position.array.every(Number.isFinite))
        )
          throw Error('Invalid geometry')
      })
    })
    if (phone) await p.locator('#counterCaption button').tap()
    else await p.keyboard.press(i % 2 ? 'Escape' : 'e')
    assert.ok(
      await p.evaluate(() => {
        advance(2)
        return !preview.game.atBench && preview.view.people[preview.game.s.id].actor.visible
      }),
      b.name + ' exit',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
