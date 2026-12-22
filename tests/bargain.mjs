// Plays a bargain, the porters, a favour with its bundle, the celebration and a
// rest in every port. The phone run also holds each view to the drawing budget.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
import { entries } from '../src/gazetteer.js'
const phone = process.argv.includes('--phone')
const out = 'playtests/bargain' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: phone ? 5285 : 5286, hmr: false },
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
  p.on('pageerror', (e) => errors.push(e.stack))
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 400)))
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
    const parts = ['world', 'coasts', 'gazetteer', 'manners', 'haggle', 'goodname', 'portPlan']
    window.M = Object.assign({}, ...(await Promise.all(parts.map((n) => import('/src/' + n + '.js')))))
    window.land = (i) => {
      const from = i === 7 ? 9 : 7,
        { mid, out, y } = M.stage(i)
      const yaw = out > 0 ? 0 : Math.PI
      preview.start(
        false,
        Object.assign(M.newRun(1, 1679), {
          network: true,
          openVoyage: true,
          port: i,
          coins: 160,
          goal: 'market',
          x: mid.x,
          z: mid.z + out * 0.6,
          y,
          yaw,
          heading: yaw,
          time: 40,
        }),
      )
      const s = preview.game.s
      s.ship.trade.lots.push(
        ...M.localKeys(from)
          .slice(0, 2)
          .map((key, n) => ({ id: 900 + n, key, from, owed: 0, cost: 20 })),
      )
      s.ship.water = s.ship.food = 100
      preview.view.wasMenu = true
      advance(4)
    }
    window.cost = () => {
      const { calls, triangles } = preview.view.r.info.render
      return { calls, triangles }
    }
    window.until = (test, most = 900) => {
      for (let j = 0; j < most && !test(); j++) advance(1)
      return !!test()
    }
    window.place = (q, y) => {
      Object.assign(preview.game.s, { x: q.x, z: q.z, y: y ?? preview.game.s.y })
      preview.view.wasMenu = true
      advance(3)
    }
  })
  const snap = (name) => p.screenshot({ path: out + '/' + name + '.jpg', quality: 90, type: 'jpeg' })
  let base
  const within = async (slug, what) => {
    const c = await p.evaluate(() => cost())
    // Goa's square is over the budget before anybody new walks into it. Nothing here may add much to that.
    const calls = Math.max(320, base.calls + 8),
      triangles = Math.max(215000, base.triangles * 1.02)
    if (phone) assert.ok(c.calls < calls && c.triangles < triangles, `${slug} ${what} ${JSON.stringify(c)}`)
    return c
  }
  const list = process.env.ONLY
    ? entries.filter((e) => process.env.ONLY.split(',').includes(e.slug))
    : entries
  for (const { id, slug } of list) {
    const seen = []
    await p.evaluate((id) => land(id), id)
    base = await p.evaluate(() => (advance(20), cost()))
    await p.keyboard.press('e')
    if ((await p.evaluate(() => preview.panel)) !== 'market') await p.evaluate(() => preview.click('market'))
    await p.locator('[data-a="haggle"]').click()
    assert.equal(await p.evaluate(() => preview.panel), 'haggle')
    await p.evaluate(() => advance(105))
    seen.push(await within(slug, 'weigh'))
    await snap(slug + '-weigh')
    const coins = await p.evaluate(() => preview.game.s.coins)
    for (let n = 0; n < 3; n++) {
      assert.ok(await p.evaluate(() => until(() => preview.game.haggle.phase === 'tell')))
      const key = await p.evaluate(() => {
        advance(60)
        const h = preview.game.haggle
        return 1 + ['hold', 'show', 'treat'].indexOf(M.tells[h.rounds[h.n].kind].answer)
      })
      if (!n) await snap(slug + '-tell')
      seen.push(await within(slug, 'tell'))
      if (phone)
        await p
          .locator('.haggle .move')
          .nth(key - 1)
          .tap()
      else await p.keyboard.press(String(key))
      assert.equal(await p.evaluate(() => preview.game.haggle.won), n + 1)
    }
    assert.ok(await p.evaluate(() => until(() => preview.game.haggle.phase === 'clasp')))
    await p.evaluate(() => advance(45))
    seen.push(await within(slug, 'clasp'))
    await snap(slug + '-clasp')
    assert.ok(await p.evaluate(() => until(() => preview.game.haggle.phase === 'done')))
    const sold = await p.evaluate(() => preview.game.haggle.sold)
    assert.ok(sold.over > 0 && sold.count === 2)
    assert.equal(await p.evaluate(() => preview.game.s.coins), coins + sold.cash)
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(() => preview.panel), '')
    await p.evaluate(() => advance(90))
    const porters = () =>
      p.evaluate(() => {
        let n = 0
        for (const a of preview.view.acts.values()) n += a.porters.filter((w) => w.man.root.visible).length
        return n
      })
    assert.ok((await porters()) > 0, slug + ' porters')
    seen.push(await within(slug, 'porters'))
    await snap(slug + '-porters')
    assert.ok(await p.evaluate(() => until(() => !preview.game.haul, 1500)))
    assert.equal(await porters(), 0)

    // A friend calls. The seed is only moved on to reach the kind with a bundle.
    await p.evaluate(() => {
      const s = preview.game.s
      M.vouch(s, 'roof')
      for (let n = 0; n < 40 && M.caller(s)?.kind !== 'carry'; n++) s.seed++
      const q = M.caller(s)
      place({ x: q.x + 1.6, z: q.z }, q.y)
      advance(30)
    })
    seen.push(await within(slug, 'caller'))
    await snap(slug + '-caller')
    await p.keyboard.press('e')
    assert.ok(await p.evaluate(() => !!M.parcelOf(preview.game.s)), slug + ' bundle')
    await p.evaluate(() => advance(30))
    assert.equal(await p.locator('#parcelSlip').isVisible(), true)
    seen.push(await within(slug, 'carry'))
    await p.evaluate(() => {
      const s = preview.game.s
      place(s.parcel, s.port < 3 ? M.landHeight(s.port, s.parcel.x, s.parcel.z) : 1.36)
    })
    await p.keyboard.press('e')
    await p.evaluate(() => advance(50))
    const after = await p.evaluate(() => ({
      parcel: preview.game.s.parcel,
      mood: preview.game.emotion?.name,
      seals: preview.game.s.regard.seals.length,
    }))
    assert.deepEqual(after, { parcel: null, mood: 'cheer', seals: 3 })
    seen.push(await within(slug, 'celebration'))
    await snap(slug + '-sealed')
    await p.evaluate(() => {
      const { mid, out, y } = M.stage(preview.game.s.port)
      place({ x: mid.x, z: mid.z + out * 2 }, y)
      advance(200)
    })
    await p.keyboard.press('t')
    await p.evaluate(() => advance(60))
    assert.ok(await p.evaluate(() => preview.game.sitting?.t > 0.5))
    seen.push(await within(slug, 'rest'))
    await snap(slug + '-rest')
    await p.keyboard.down('w')
    await p.evaluate(() => advance(4))
    await p.keyboard.up('w')
    assert.equal(await p.evaluate(() => !!preview.game.sitting), false)
    console.log(
      slug,
      '+' + sold.over,
      Math.max(...seen.map((c) => c.calls)),
      Math.max(...seen.map((c) => c.triangles)),
    )
    assert.deepEqual(errors, [])
  }
} finally {
  await b.close()
  await server.close()
}
