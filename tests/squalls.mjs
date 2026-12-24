// Squalls, crew orders and impact, in the running game: the gust front lays
// the ship over, the rain fills the jars, thunder follows its flash, an order
// runs and rests, and the shake setting is honoured. Desktop and phone.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const dir = 'playtests/squalls'
await mkdir(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5297, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
try {
  for (const [kind, width, height, layout] of [
    ['desktop', 1280, 800, 'helm'],
    ['portrait', 390, 844, 'helm'],
    ['astrolabe', 1280, 800, 'astrolabe'],
  ]) {
    if (process.argv[2] && kind !== process.argv[2]) continue
    const mobile = kind === 'portrait'
    const p = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => {
      console.error(e.message)
      errors.push(e.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error' && /shader|WebGL|GLSL|program/i.test(m.text()))
        errors.push(m.text().slice(0, 300))
    })
    await p.addInitScript((layout) => {
      const raf = requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
      localStorage.setItem(
        'monsoon.settings',
        JSON.stringify({
          sound: 0,
          music: false,
          quality: 'Light',
          layout,
          tone: 'dark',
          gauge: 'bars',
          helmFirst: 1,
          astrolabeFirst: 1,
        }),
      )
      window.clock = 0
    }, layout)
    await p.route('**/api/parley', (r) =>
      r.fulfill({ json: { enabled: true, model: 'test', locked: false } }),
    )
    const step = (n = 1) =>
      p.evaluate(async (n) => {
        for (let i = 0; i < n; i++) {
          draw((window.clock += 33))
          if (window.impact) window.peak = Math.max(window.peak || 0, impact.shake)
        }
        await document.fonts.ready
      }, n)
    const shot = async (key) => {
      await step()
      await p.waitForTimeout(400)
      await p.screenshot({ path: dir + '/' + kind + '-' + key + '.jpg', quality: 90 })
    }
    await p.goto(server.resolvedUrls.local[0])
    await p.waitForFunction(() => window.preview && window.draw)
    await p.locator('[data-a="atlas"]:visible').first().click()
    await p.locator('[data-a="start-atlas"]:visible').first().click()
    await step(20)

    // Open sea with a pilot and a carpenter aboard, and a record of what was said and felt.
    await p.evaluate(async () => {
      const { company } = await import('/src/company.js')
      const { impact } = await import('/src/impact.js')
      const g = preview.game,
        s = g.s
      // One fixed sky, so every run meets the same clouds.
      s.seed = 27
      s.wind = 0.9
      for (const [role, name] of [
        ['pilot', 'Ibrahim'],
        ['carpenter', 'Velu'],
      ])
        company(s).crew.push({ key: 'x-' + role, name, role, port: 1, craft: 'boatman', home: 1, trust: 1 })
      Object.assign(s, { port: -1, z: 85, x: 20 })
      s.ship.trade.declined = true
      preview.click('pause')
      preview.click('close')
      window.said = []
      window.rolls = []
      window.peak = 0
      window.impact = impact
      const emit = g.emit.bind(g)
      g.emit = (k, v) => {
        if (k === 'call') said.push(v.text)
        if (k === 'notice') said.push(String(v))
        if (['laidOver', 'frontHit', 'rainOn', 'order', 'capsize'].includes(k)) said.push('#' + k)
        return emit(k, v)
      }
      preview.sound.thunder = (near) => rolls.push(near)
    })
    await step(10)

    // Place the ship against a full-grown cell: `ahead` and `side` in rain radii.
    const place = (ahead, side, face, mode = 0) =>
      p.evaluate(
        async ([ahead, side, face, mode]) => {
          const q = await import('/src/squalls.js')
          const g = preview.game,
            s = g.s
          let c = null
          const { pushToSea } = await import('/src/coasts.js')
          // Open water along the ship's course, so no shore turns her.
          const start = (c) => [
            c.x + (c.ux * ahead - c.uz * side) * c.r,
            c.z + (c.uz * ahead + c.ux * side) * c.r,
          ]
          const course = (c) => Math.atan2(c.ux, -c.uz) + (face === 'run' ? 0 : face)
          const clear = (c) => {
            const [x, z] = start(c),
              a = course(c)
            for (let run = -15; run <= 150; run += 15)
              for (const off of [-14, 0, 14]) {
                const at = {
                  x: x + Math.sin(a) * run + Math.cos(a) * off,
                  z: z - Math.cos(a) * run + Math.sin(a) * off,
                }
                const was = { ...at }
                pushToSea(at)
                if (at.x !== was.x || at.z !== was.z) return false
              }
            return true
          }
          for (let n = 0; n < 900 && !c; n++) {
            c = q.squalls(s).find((c) => c.e >= 1 && c.age < 36 && c.id !== 'landfall' && clear(c))
            if (!c) s.time += 1
          }
          if (!c) return null
          ;[s.x, s.z] = start(c)
          const along = Math.atan2(c.ux, -c.uz)
          s.heading = s.yaw = face === 'run' ? along : along + face
          s.ship.mode = mode
          g.speed = 9
          g.rudder = 0
          g.squall = null
          if (g.orders) g.orders.seen = null
          said.length = 0
          return { id: c.id, r: c.r, ...q.weather(s) }
        },
        [ahead, side, face, mode],
      )
    const sail = async (frames, key = 'w') => {
      await p.keyboard.down(key)
      // Crossing into open sea offers the passage chart. Decline it and sail on.
      for (let i = 0; i < frames; i += 5) {
        await step(5)
        await p.evaluate(
          () => preview.panel === 'passages' && (preview.click('close'), (preview.game.speed = 9)),
        )
      }
      await p.keyboard.up(key)
    }
    const said = () => p.evaluate(() => said.join(' | '))

    // 1. Beam on to the gust front under full sail: laid over, and it is felt.
    const before = await place(2.3, -0.5, Math.PI / 2)
    assert.ok(before, kind + ': no squall found')
    assert.equal(before.rain, 0, 'starts clear of the rain')
    await p.evaluate(() => ((window.peak = 0), (impact.shake = 0)))
    let heard = ''
    for (let i = 0; i < 30 && !/#laidOver|#rainOn/.test(heard); i++) {
      await sail(10)
      // Hold the ship beam on while the cloud comes down on her.
      heard = await said()
    }
    const air = await p.evaluate(async () => {
      const q = await import('/src/squalls.js')
      const w = q.weather(preview.game.s)
      return [w.rain, w.front, w.lull, preview.game.speed, preview.game.s.ship.mode]
        .map((n) => +n.toFixed(2))
        .join(' ')
    })
    assert.match(heard, /#laidOver/, kind + ': the gust front should lay her over: ' + heard + ' / ' + air)
    assert.match(heard, /Laid over by the gust/)
    assert.ok((await p.evaluate(() => peak)) > 0.5, kind + ': the knock should shake the camera')
    await shot('laid-over')

    // 1b. The heel gauge shows, and holding Space lets the sheet fly and brings her up.
    const gauge = p.locator('.heelMeter')
    assert.ok(await gauge.isVisible(), kind + ': the heel gauge shows when she is laid over')
    assert.match(await gauge.textContent(), /ease the sheet|let fly the sheet/)
    const crowd = await p.evaluate(() => {
      const box = (el) => el.getBoundingClientRect()
      const hit = (a, b) =>
        a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2
      const meter = box(document.querySelector('.heelMeter'))
      return [
        ...document.querySelectorAll(
          '.hxVane, #tools, #pads, #papersCall, #compass, .hxSwell, .bearingRail, .orderStrip, #hint',
        ),
      ]
        .filter((el) => el.checkVisibility({ visibilityProperty: true }) && hit(meter, box(el)))
        .map((el) => el.id || el.className)
    })
    assert.deepEqual(crowd, [], kind + ': the heel gauge overlaps ' + crowd)
    await p.keyboard.down(' ')
    await sail(45)
    const up = await p.evaluate(() => ({
      eased: preview.game.eased,
      lean: preview.game.lean,
      lost: !!preview.game.s.life.wreck,
      text: document.querySelector('.heelMeter').textContent,
    }))
    assert.ok(up.eased, kind + ': holding Space eases the sheet')
    assert.ok(!up.lost && up.lean < 0.3, kind + ': easing brings her up, heel ' + up.lean.toFixed(2))
    assert.match(up.text, /Sheet/)
    await shot('eased')
    await p.keyboard.up(' ')
    await step(3)
    assert.ok(!(await p.evaluate(() => preview.game.eased)))

    // 2. Running before it: the front carries the ship and the run is counted.
    await place(1.5, 0, 'run')
    const pace = []
    for (let i = 0; i < 60; i++) {
      await sail(10)
      pace.push(await p.evaluate(() => preview.game.speed))
      if (process.env.TRACE)
        console.log(
          await p.evaluate(async () => {
            const q = await import('/src/squalls.js')
            const g = preview.game,
              w = q.weather(g.s),
              c = w.cell
            return (
              [
                g.speed,
                w.front,
                w.rain,
                w.force,
                c ? Math.hypot(c.x - g.s.x, c.z - g.s.z) / c.r : 0,
                g.squall?.ride || 0,
              ]
                .map((n) => n.toFixed(2))
                .join('  ') +
              '  panel=' +
              preview.panel +
              ' port=' +
              g.s.port +
              ' t=' +
              g.s.time.toFixed(1)
            )
          }),
        )
    }
    heard = await said()
    assert.match(heard, /Running before the squall/, kind + ': riding the front: ' + heard)
    assert.ok(
      Math.max(...pace) > 11,
      kind + ': the front should add speed, got ' + Math.max(...pace).toFixed(1),
    )
    await shot('running')

    // 3. Under the cloud, reefed: the jars fill and the hull is spared.
    await place(0, 0, 'run', 1)
    const jars = await p.evaluate(() => {
      const h = preview.game.s.ship
      h.water = 40
      h.hull = 70
      return h.water
    })
    await sail(60)
    const after = await p.evaluate(() => ({ ...preview.game.s.ship }))
    assert.ok(
      after.water > jars + 4,
      kind + ': rain should fill the jars, ' + jars + ' → ' + after.water.toFixed(1),
    )
    assert.ok(after.hull >= 69.9, kind + ': a reefed ship takes no strain')
    await shot('rain')

    // 4. Thunder comes after the flash, never without one.
    await p.evaluate(() => (rolls.length = 0))
    for (let i = 0; i < 40 && !(await p.evaluate(() => Math.max(0, ...rolls) > 0.5)); i++) {
      await place(0.2, 0, 'run', 1)
      await sail(30)
    }
    const near = await p.evaluate(() => Math.max(0, ...rolls))
    assert.ok(near > 0.5 && near <= 1, kind + ': thunder from a stroke overhead should be loud, got ' + near)

    // 5. An order: given, running, resting. It cannot be given twice.
    assert.equal(await p.locator('.orderStrip button').count(), 2)
    assert.equal(await p.locator('.orderStrip button:visible').count(), 2, kind + ': both orders show')
    if (mobile) await p.locator('.orderStrip [data-role="pilot"]').tap()
    else await p.keyboard.press('1')
    await step(4)
    assert.equal(await p.locator('.orderStrip [data-role="pilot"]').getAttribute('data-s'), 'on')
    assert.match(await said(), /#order.*Con the ship/)
    await shot('order')
    await p.evaluate(() => (preview.game.s.time += 21))
    await step(4)
    assert.equal(await p.locator('.orderStrip [data-role="pilot"]').getAttribute('data-s'), 'rest')
    await p.keyboard.press('1')
    await step(2)
    assert.match(await said(), /needs \d+ s more/)
    // The carpenter has nothing to do on a sound hull.
    await p.evaluate(() => (preview.game.s.ship.hull = 95))
    await p.keyboard.press('2')
    await step(2)
    assert.match(await said(), /tight enough/)
    await place(-3.4, 0, 'run')
    await p.evaluate(() => (preview.game.s.ship.hull = 40))
    await p.keyboard.press('2')
    await sail(240)
    const hull = await p.evaluate(() => preview.game.s.ship.hull)
    assert.ok(hull > 45, kind + ': the carpenter gains on the leak, hull ' + hull.toFixed(1))

    // 6. The strip stays clear of the other instruments.
    const clash = await p.evaluate(() => {
      const box = (el) => el.getBoundingClientRect()
      const hit = (a, b) =>
        a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2
      const strip = box(document.querySelector('.orderStrip'))
      return [
        ...document.querySelectorAll('.hxVane, #tools, #pads, #papersCall, #compass, .hxSwell, .bearingRail'),
      ]
        .filter((el) => el.checkVisibility({ visibilityProperty: true }) && hit(strip, box(el)))
        .map((el) => el.id || el.className)
    })
    assert.deepEqual(clash, [], kind + ': the order strip overlaps ' + clash)

    // 6b. Pressed and beam on, with nothing done about it: she goes over, and the swim is timed.
    await place(2.3, -0.5, Math.PI / 2, 2)
    await p.evaluate(async () => {
      const { windAngle } = await import('/src/world.js')
      const g = preview.game,
        s = g.s
      const berth = { x: s.x, z: s.z }
      // Hold her across the track so the front runs over her.
      window.hold = () => {
        if (s.life.wreck || g.over || s.port >= 0) return
        Object.assign(s, berth, { heading: windAngle(s) + Math.PI / 2 })
      }
    })
    for (let i = 0; i < 90 && !(await p.evaluate(() => !!preview.game.s.life.wreck)); i++) {
      await sail(4)
      await p.evaluate(() => hold())
    }
    heard = await said()
    assert.match(heard, /#capsize/, kind + ': a pressed ship held beam on should go over: ' + heard)
    assert.match(heard, /She is going over/)
    const swim = await p.evaluate(() => {
      const s = preview.game.s
      return { ...s.life.wreck, hull: s.ship.hull, port: s.port, breath: s.life.breath }
    })
    assert.ok(swim.capsized && swim.spar, kind + ': she is lost and the swimmer has a spar')
    assert.equal(swim.hull, 0)
    assert.ok(swim.port >= 0)
    await step(6)
    assert.ok(!(await gauge.isVisible()), kind + ': no heel gauge in the water')
    assert.match(
      await p.locator('#hazards').textContent(),
      /Strength.*\d+ s left.*to shore/,
      kind + ': the swim shows how long strength will last',
    )
    await shot('capsized')
    // Too far to swim: strength runs out and the game ends.
    await p.evaluate(() => {
      const s = preview.game.s
      s.life.wreck.shore = { x: s.x + 5000, z: s.z }
      s.life.breath = 2
    })
    for (let i = 0; i < 40 && (await p.evaluate(() => preview.panel)) !== 'overboard'; i++) await step(10)
    assert.equal(await p.evaluate(() => preview.panel), 'overboard', kind + ': the game ends')
    assert.match(await p.locator('#overlay').textContent(), /Game over[\s\S]*Capsized in a squall/)
    await shot('game-over')
    await p.evaluate(() => preview.click('rescue'))
    await step(10)
    const back = await p.evaluate(() => {
      const s = preview.game.s
      return { over: !!s.life.over, wreck: !!s.life.wreck, hull: s.ship.hull, port: s.port }
    })
    assert.deepEqual(back, { over: false, wreck: false, hull: 100, port: back.port })
    assert.ok(back.port >= 0)

    // 7. With shake off, nothing moves the camera or holds the clock.
    await p.evaluate(async () => {
      const { impact, jolt } = await import('/src/impact.js')
      impact.shake = impact.hold = impact.punch = 0
      jolt(0.8, { hold: 0.05 })
      window.full = impact.shake
      impact.shake = impact.hold = 0
      impact.level = 0
      jolt(0.8, { hold: 0.05 })
      window.off = impact.shake + impact.hold
      impact.level = 1
    })
    assert.ok((await p.evaluate(() => full)) > 0.7)
    assert.equal(await p.evaluate(() => off), 0)
    await p.evaluate(() => preview.click('pause'))
    await step(3)
    await p.evaluate(() => preview.click('settings'))
    await step(3)
    assert.equal(await p.locator('select[data-field="shake"]').count(), 1, kind + ': shake setting')
    await p.locator('select[data-field="shake"]').selectOption('Off')
    assert.equal(await p.evaluate(() => impact.level), 0)
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('monsoon.settings')).shake), 'Off')
    await p.close()
  }
} finally {
  await browser.close()
  await server.close()
}
if (errors.length) {
  console.error(errors)
  process.exit(1)
}
console.log('squalls ok')
