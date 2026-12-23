import { actors } from '../src/factors.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { entries, overseas } from '../src/gazetteer.js'
import { createServer, loadEnv } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/workshops' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: phone ? 5267 : 5266, hmr: false },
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
  if (!process.argv.includes('--live'))
    await p.route('**/api/parley', (r) => r.fulfill({ json: { enabled: false } }))
  await p.goto(server.resolvedUrls.local[0] + '?port=melaka')
  await p.waitForFunction(() => window.preview && window.draw)
  p.setDefaultTimeout(9000)
  await p.evaluate(() => {
    advance(2)
  })
  const shot = async (name) => {
    await p.evaluate(() => advance(2))
    await p.screenshot({ path: out + '/' + name + '.jpg', quality: 90 })
  }
  const click = async (key) => {
    await p.evaluate((key) => preview.click(key), key)
    await p.waitForTimeout(470)
  }
  const act = async () => {
    if (phone) await p.locator('#pads button[data-k="e"]').tap()
    else await p.keyboard.press('e')
    return p.evaluate(() => {
      advance(2)
      return preview.panel
    })
  }
  const move = async (where, id) => {
    await p.evaluate(
      async ([where, id]) => {
        const { game: g, view: v } = preview,
          s = g.s
        const { portPlan } = await import('/src/portPlan.js')
        const plan = portPlan(s.port, s.country)
        const q = plan.places.find((q) => q.kind === where && (id == null || id === q.id))
        Object.assign(s, { x: q.x, z: q.z, yaw: q.house?.side === 1 ? 0 : Math.PI, goal: q.goal })
        s.heading = s.yaw
        v.wasMenu = true
        v.pitch = 0.22
        advance(2)
        if (!g.action) throw Error('No action at ' + q.label)
      },
      [where, id],
    )
    return act()
  }
  const indoor = async (left) => {
    await p.evaluate((left) => {
      const g = preview.game
      Object.assign(g.s.room, { x: left ? -2.42 : 3.2, z: -0.59 })
      advance(2)
    }, left)
    return act()
  }
  if (process.argv.includes('--live') || process.argv.includes('--delivery')) {
    // Opt-in, one server-backed conversation after completing a real batch.
    await p.goto(server.resolvedUrls.local[0] + '?port=surat&visit=5')
    await p.waitForFunction(() => window.preview && window.draw)
    await p.evaluate(() => {
      advance(2)
      preview.game.press('e')
      advance(2)
    })
    assert.equal(await indoor(false), 'folio')
    await p.waitForTimeout(480)
    for (let j = 0; j < 12; j++) {
      const next = await p.evaluate(async () => {
        const { batch } = await import('/src/piecework.js')
        const b = batch(preview.game.s)
        return b.cells.findIndex((v, k) => v !== b.pattern[k])
      })
      if (next < 0) break
      await p.locator('[data-a="bench-cell-' + next + '"]').click()
    }
    await p.locator('[data-a="bench-send"]').click()
    await p.locator('[data-a="bench-buy"]').click()
    await click('close')
    if (process.argv.includes('--live')) {
      assert.equal(await indoor(true), 'host')
      await click('parley')
      await p.locator('#words').waitFor()
      if (await p.locator('#playCode').count())
        await p
          .locator('#playCode')
          .fill(loadEnv('development', '.', ['MONSOON_PLAY_CODE']).MONSOON_PLAY_CODE)
      await p
        .locator('#words')
        .fill(
          'I have your receipt here. Remind me who in town I am carrying it to, and what should I say about our work?',
        )
      await p.locator('#words').press('Enter')
      await p.waitForFunction(() => preview.game.s.bourse.turn > 0, null, { timeout: 24000 })
      console.log(
        await p.evaluate(() => [
          preview.game.s.bourse.people['7-5'].history.at(-1).reply,
          preview.game.s.errand.receiver,
        ]),
      )
      await shot('surat-live')
      if (await p.locator('.referrals button').count()) {
        await p.locator('.referrals button').first().click()
        assert.ok(await p.evaluate(() => !preview.game.s.room && preview.game.s.goal.startsWith('door-7-')))
        console.log('Followed a live reference to a town address.')
      }
      if (await p.evaluate(() => !!preview.panel)) await click('close')
    }
    const order = await p.evaluate(() => preview.game.s.errand)
    if (await p.evaluate(() => !!preview.game.s.room)) await p.evaluate(() => preview.game.press('r'))
    await move('pass')
    await move('house', Number(order.to.split('-')[1]))
    const before = await p.evaluate(() => preview.game.s.coins)
    assert.equal(await indoor(true), 'host')
    await p.waitForTimeout(520)
    await shot('surat-receipt')
    const hand = p.locator('[data-a="bench-hand"]')
    if (phone) await hand.tap()
    else await hand.click()
    assert.deepEqual(
      await p.evaluate(() => [
        preview.game.s.coins,
        preview.game.s.errand,
        preview.game.s.ship.trade.lots.length,
      ]),
      [before + order.pay, null, 1],
    )
    console.log('Receipt paid once. Cargo retained.')
    assert.deepEqual(errors, [])
  } else
    for (const { id, slug } of overseas) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(slug)) continue
      await p.evaluate((id) => {
        Object.assign(preview.game.s, { port: id, country: false, x: 0, z: -14, room: null, goal: 'market' })
        advance(2)
      }, id)
      const record = slug === (phone ? 'aceh' : 'muscat')
      if (record) {
        await click('map')
        await shot(slug + '-map')
        await click('close')
      }
      assert.equal(await move('walker', 7), 'parley')
      if (record) await shot(slug + '-walker')
      await click('close')
      await move('house', 2)
      await p.waitForTimeout(530)
      await shot(slug + '-shop')
      // The resident's own page comes first. Trade and Talk both lead on from it.
      assert.equal(await indoor(true), 'host')
      await click('parley')
      assert.equal(await p.evaluate(() => preview.panel), 'parley')
      if (record) await shot(slug + '-talk')
      const normal = p.locator('button[data-p="normal"]').first()
      if (phone) await normal.tap()
      else await normal.click()
      await p.waitForTimeout(250)
      assert.equal(await p.evaluate(() => preview.panel), 'host')
      if (record) {
        await p.waitForTimeout(480)
        await shot(slug + '-host')
      }
      await click('close')
      assert.equal(await indoor(false), 'folio')
      if (record) {
        await p.waitForTimeout(550)
        await shot(slug + '-folio')
      }
      await click('close')
      await p.evaluate(() => preview.game.press('r'))
      await move('pass')
      assert.ok(await p.evaluate(() => preview.game.s.country))
      await p.evaluate(() => {
        const v = preview.view
        v.overview = v.reach = 0.39
        v.wasMenu = true
        advance(2)
      })
      await p.waitForTimeout(420)
      await shot(slug + '-land')
      const budget = await p.evaluate(() => {
        const v = preview.view
        v.overview = v.reach = 0
        v.wasMenu = true
        const { calls, triangles } = v.r.info.render
        return [calls, triangles]
      })
      console.log(slug, budget)
      if (phone) assert.ok(budget[0] < 320 && budget[1] < 215000)
      if (record) {
        await click('map')
        await shot(slug + '-fields')
        await click('close')
      }
      if (record) {
        await p.evaluate(() => {
          preview.view.pitch = 0.17
          preview.view.wasMenu = true
          advance(2)
        })
        await shot(slug + '-path')
      }
      await move('house', 5)
      await p.waitForTimeout(460)
      await shot(slug + '-inland')
      assert.equal(await indoor(true), 'host')
      await click('close')
      await p.evaluate(() => preview.game.press('r'))
      await move('pass')
      assert.ok(!(await p.evaluate(() => preview.game.s.country)))
      assert.deepEqual(errors, [])
    }
} finally {
  await b.close()
  await server.close()
}
