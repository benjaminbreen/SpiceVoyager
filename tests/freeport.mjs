import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/freeport' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: phone ? 5286 : 5287, hmr: false },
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
  let loaded = false
  async function start(url) {
    if (!loaded) {
      await p.goto(server.resolvedUrls.local[0] + url, { waitUntil: 'domcontentloaded', timeout: 120000 })
      await p.waitForFunction(() => window.preview && window.draw, null, { timeout: 60000 })
      loaded = true
    } else {
      // Keep the renderer and its caches alive across regions, as on a voyage.
      await p.evaluate(async (url) => {
        const [{ newRun }, { entries }, { besideBoat }, { roofStart }] = await Promise.all([
          import('/src/world.js'),
          import('/src/gazetteer.js'),
          import('/src/smallboats.js'),
          import('/src/parkour.js'),
        ])
        const params = new URLSearchParams(url)
        const i = entries.find((q) => q.slug === params.get('port')).id
        const s = Object.assign(
          newRun(preview.game.s.id, 1679),
          { port: i, visited: [i], goal: 'market', coins: 96, network: true, openVoyage: true },
          params.has('boats') ? besideBoat(i) : roofStart(i),
        )
        preview.start(false, s)
        preview.view.pitch = params.has('boats') ? 0.346 : 0.155
      }, url)
    }
    await p.evaluate(async () => {
      advance(2)
      await document.fonts.ready
    })
    await p.waitForTimeout(280)
    await p.evaluate(() => advance(2))
  }
  const key = async (k) => {
    if (phone) {
      await p
        .locator('[data-k="' + (k === 'Space' ? ' ' : k) + '"]')
        .first()
        .tap({ timeout: 2500 })
    } else await p.keyboard.press(k)
    await p.evaluate(() => advance(2))
  }
  async function step(n, x = 0, z = 0, sprint = false) {
    await p.evaluate(
      ({ n, x, z, sprint }) => {
        for (let j = 0; j < n; j++) preview.game.tick(1 / 60, { x, z, sprint })
        advance(3)
      },
      { n, x, z, sprint },
    )
  }
  async function shot(file) {
    const info = await p.evaluate(() => {
      advance(1)
      const g = preview.game,
        s = g.s,
        r = preview.view.r.info.render
      const actor = preview.view.people[s.id].actor
      if (!actor.visible || (s.port >= 0 && Math.abs(actor.position.y - s.y) > 0.79))
        throw Error('Traveller is missing or detached from the visible roof')
      return [
        s.port,
        g.motion?.kind,
        g.action?.[1],
        s.skiff?.type,
        ...[s.x, s.y, s.z].map(Math.round),
        r.calls,
        r.triangles,
      ]
    })
    console.log(file, info.join(' '))
    if (phone) assert.ok(info[7] < 320 && info[8] < 215000, file + ' exceeds mobile budget')
    await p.screenshot({ path: out + '/' + file + '.jpg', quality: 90, scale: 'css' })
    return info
  }
  await start('?port=mombasa&boats')
  assert.equal((await shot('beach'))[2], 'takeTender')
  await key('e')
  await step(42, 0, 1)
  await key('Space')
  await step(15, 0, 1)
  assert.equal((await shot('oars'))[3], 'outrigger')
  await step(126, 0.25, 1)
  await key('f')
  await step(15, 0.8, 0)
  await shot('turn')
  await p.evaluate(() => {
    const g = preview.game
    g.s.yaw = g.s.heading + Math.PI * 0.33
    advance(17)
  })
  await shot('broadside')
  await start('?port=mombasa&roofs')
  await shot('alley')
  await key('Space')
  await step(92)
  assert.equal((await shot('grip'))[1], 'hang')
  await step(46, 1, 0, true)
  await step(45, 0, 1)
  await shot('roof')
  await key('q')
  await key('Space')
  await step(15)
  assert.equal((await shot('leap'))[1], 'leap')
  await step(62)
  await shot('arrive')
  assert.equal(await p.evaluate(() => preview.game.roofChain), 1)
  await start('?port=goa&boats')
  await key('e')
  await step(44, 0, 1)
  await p.evaluate(() => {
    const g = preview.game
    g.s.yaw = g.s.heading - 1.11
    advance(24)
  })
  assert.equal((await shot('lateen'))[3], 'cutter')
  await start('?port=aceh&boats')
  await key('e')
  await step(85, 0, 1)
  assert.equal((await shot('prahu'))[3], 'prahu')
  await start('?port=mannar&boats')
  await key('e')
  assert.equal((await shot('mannar'))[3], 'outrigger')
  await key('e')
  assert.equal(await p.evaluate(() => preview.game.s.port), 0)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
