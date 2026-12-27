import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fieldJobs } from '../src/countryWork.js'
import { createServer } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/farms' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: phone ? 5541 : 5542, hmr: false },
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
  const jobs = Array.from({ length: 12 }, (_, i) => fieldJobs(i)).flat()
  for (const [j, b] of jobs.entries()) {
    const action = await p.evaluate(async (q) => {
      const { surfaceHeight } = await import('/src/habitat.js')
      const { view, game } = preview
      const d = q.kind === 'well' ? -1.52 : 1.52
      const x = q.x + d * Math.sin(q.yaw),
        z = q.z + d * Math.cos(q.yaw)
      Object.assign(game.s, {
        x,
        z,
        port: q.i,
        country: q.i >= 3,
        y: surfaceHeight(q.i, x, z, q.i >= 3),
        yaw: -q.yaw,
        heading: -q.yaw,
        time: 5.6,
      })
      view.wasMenu = true
      view.overview = view.reach = 0
      advance(2)
      return game.action?.[1]
    }, b)
    assert.equal(action, 'bench', b.name)
    if (phone) await p.locator('#pads [data-k="e"]').tap()
    else await p.keyboard.press('e')
    const { calls, triangles } = await p.evaluate(() => {
      advance(2)
      const { game, view } = preview
      const q = game.atBench
      if (!q?.field || !view.fields.cast.has(q)) throw Error('No worker')
      const figure = (q.i < 3 ? view.scene : view.remote.scene).getObjectByName(q.name)?.parent
      const sample = () => {
        const pose = []
        figure.traverseVisible((m) => {
          if (m.isSkinnedMesh) pose.push(...m.skeleton.boneMatrices)
        })
        return pose
      }
      const before = sample()
      game.s.time += 0.32
      advance(2)
      const after = sample()
      if (
        !after.length ||
        after.some((x) => !Number.isFinite(x)) ||
        !after.some((x, i) => Math.abs(before[i] - x) > 0.001)
      )
        throw Error('Invalid or stationary pose for ' + q.name)
      const { calls, triangles } = view.r.info.render
      return { calls, triangles }
    })
    console.log(j, b.name, calls, triangles)
    if (phone) assert.ok(calls < 320 && triangles < 215000, b.name + ' exceeds mobile budget')
    assert.equal(await p.locator('#compass').isVisible(), false)
    assert.match(await p.locator('#counterCaption b').innerText(), new RegExp(b.name))
    await p.screenshot({ path: out + '/' + j + '.jpg', quality: 92 })
    if (phone) await p.locator('#counterCaption button').tap()
    else await p.keyboard.press(j % 2 ? 'Escape' : 'e')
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
