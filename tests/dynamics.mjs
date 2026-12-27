import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/dynamics' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: phone ? 5317 : 5318, hmr: false },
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
  await p.goto(server.resolvedUrls.local[0] + '?port=aceh')
  await p.waitForFunction(() => window.preview && window.draw, null, { timeout: 90000 })
  await p.evaluate(async () => {
    advance(2)
    const [{ newRun }, { seaTraffic }, { loose }, { moored }, { allPorts }] = await Promise.all([
      import('/src/world.js'),
      import('/src/shipping.js'),
      import('/src/looseCargo.js'),
      import('/src/smallboats.js'),
      import('/src/coasts.js'),
    ])
    window.ticks = (n, op = { x: 0, z: 0 }) => {
      const g = preview.game
      for (let k = 0; k < n && !preview.panel; k++) g.tick(1 / 60, op)
      advance(2)
    }
    window.begin = (port, data) => {
      preview.start(false, Object.assign(newRun(1, 1679), { port, coins: 96, time: 3, goal: 'market' }, data))
      preview.view.wasMenu = true
      preview.view.pitch = 0.27
      advance(2)
    }
    window.shoreCase = (id) => {
      const s = preview.game.s,
        a = loose(s).find((o) => o.source === 'landing' && o.kind === 'jar'),
        b = moored(s, id).sort(
          (b, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(a.x - c.x, a.z - c.z),
        )[0]
      const yaw = Math.atan2(b.x - a.x, a.z - b.z)
      Object.assign(s, {
        x: a.x - 0.98 * Math.sin(yaw),
        z: a.z + 0.98 * Math.cos(yaw),
        y: 1.36,
        yaw,
        heading: yaw,
      })
      preview.view.wasMenu = true
      preview.view.pitch = 0.36
      advance(4)
      return b.id
    }
    window.breakwater = () => {
      begin(9, { x: 0, z: 0, y: 1.36 })
      const s = preview.game.s,
        b = moored(s, 9)[0]
      const a = loose(s).find(
        (o) => o.kind === 'rock' && o.source === 'landing' && Math.hypot(o.x - b.x, o.z - b.z) < 8,
      )
      const yaw = Math.atan2(b.x - a.x, a.z - b.z)
      Object.assign(s, {
        x: a.x - 3.51 * Math.sin(yaw),
        z: a.z + 3.51 * Math.cos(yaw),
        y: 1.36,
        yaw,
        heading: yaw,
      })
      preview.view.wasMenu = true
      preview.view.pitch = 0.42
      advance(4)
      return b.id
    }
    window.stockCase = (id) => {
      begin(id, { x: 0, z: 0, y: 1.36 })
      const s = preview.game.s,
        all = loose(s)
      const a = all.find(
        (o) =>
          o.source === 'market' &&
          o.kind !== 'jar' &&
          all.some((q) => q.kind === 'jar' && Math.hypot(o.x - q.x, o.z - q.z) < 2.5),
      )
      const jar = all.find((q) => q.kind === 'jar' && Math.hypot(q.x - a.x, q.z - a.z) < 2.5)
      const yaw = Math.atan2(jar.x - a.x, a.z - jar.z)
      a.axis = -yaw
      Object.assign(s, {
        x: a.x - 1.6 * Math.sin(yaw),
        z: a.z + 1.6 * Math.cos(yaw),
        y: 1.36,
        yaw,
        heading: yaw,
      })
      window.first = { ...a }
      window.targetJar = jar
      window.load = a
      preview.view.wasMenu = true
      preview.view.pitch = 0.49
      advance(3)
    }
    window.hillside = async () => {
      const [{ surfaceHeight }, { portPlan }] = await Promise.all([
        import('/src/habitat.js'),
        import('/src/portPlan.js'),
      ])
      begin(6, { x: 0, z: 10, y: 1.36, country: true })
      const s = preview.game.s
      const h = (x, z) => surfaceHeight(6, x, z, true)
      const b = loose(s)
        .filter((q) => q.kind === 'rock' && q.source === 'outcrop' && portPlan(6, true).free(q.x, q.z + 1.5))
        .sort((a, b) => b.y - a.y)[0]
      const yaw = Math.atan2(h(b.x - 1, b.z) - h(b.x + 1, b.z), h(b.x, b.z + 1) - h(b.x, b.z - 1))
      Object.assign(s, { x: b.x - 1.6 * Math.sin(yaw), z: b.z + 1.6 * Math.cos(yaw), yaw, heading: yaw })
      s.y = h(s.x, s.z)
      window.first = { ...b }
      window.load = b
      preview.view.wasMenu = true
      preview.view.pitch = 0.39
      advance(3)
    }
    window.seaCase = (id) => {
      const p = allPorts[id]
      begin(id, { x: p.x, z: p.z, y: 1.36 })
      const g = preview.game,
        s = g.s,
        b = seaTraffic(s)[0]
      Object.assign(s, { x: b.x - 10, z: b.z + 8, port: -1, y: 0, foreignSea: id, yaw: 0.62, heading: 0.35 })
      preview.view.wasMenu = true
      preview.view.pitch = 0.34
      advance(2)
    }
  })
  const shot = async (name) => {
    await p.waitForTimeout(260)
    const result = await p.evaluate(() => {
      advance(2)
      const { view, game: g } = preview
      const { calls, triangles } = view.r.info.render
      return [calls, triangles, preview.panel, g.s.port, g.s.life.health, g.s.alarm?.mode, g.action?.[1]]
    })
    console.log(name, ...result)
    if (phone) assert.ok(result[0] < 320 && result[1] < 215000, name + ' exceeds mobile budget')
    await p.screenshot({ path: out + '/' + name + '.jpg', quality: 90 })
  }
  const play = async (key) =>
    phone ? p.locator('#pads [data-k="' + key + '"]').tap({ timeout: 4000 }) : p.keyboard.press(key)
  await p.evaluate(() => begin(9, { x: 4, z: 0, y: 1.36, yaw: -2.95, heading: -2.95, time: 11 }))
  await shot('aceh')
  await p.evaluate(() =>
    begin(9, { x: 4, z: 1.47, y: 1.36, yaw: -2.95, heading: -2.95, time: 36 - ((1679 * 13) % 27) }),
  )
  await shot('monsoon')
  await p.evaluate(() => begin(9, { x: -7, z: 44, y: 1.36, yaw: -2.3, heading: -2.3, time: 8 }))
  await shot('river')
  const id = await p.evaluate(() => shoreCase(9))
  await shot('landing')
  await play('e')
  await p.evaluate(() => ticks(22))
  await shot('carry')
  assert.equal(await p.evaluate(() => preview.game.s.holding), 'jar')
  await play('e')
  await p.evaluate(() => ticks(20))
  await shot('cast')
  await p.evaluate(() => ticks(36))
  assert.ok(
    await p.evaluate((id) => {
      const data = preview.game.s.waters.notes[id]
      return data.angry && data.hp < data.max
    }, id),
  )
  await shot('impact')
  await p.evaluate(() => {
    begin(4, { x: 0, z: 0, y: 1.36 })
    const s = preview.game.s,
      goods = s.waters.loose
    const rocks = goods.filter((o) => o.kind === 'rock')
    const pairs = goods
      .filter((o) => o.kind === 'barrel')
      .flatMap((a) => rocks.map((b) => ({ a, b, d: Math.hypot(a.x - b.x, a.z - b.z) })))
    const { a, b } = pairs.sort((u, v) => u.d - v.d)[0]
    const yaw = Math.atan2(b.x - a.x, a.z - b.z)
    // A cask rolls across its length, and its end can catch on a crate it passes.
    a.axis = -yaw
    const run = Math.hypot(a.x - b.x, a.z - b.z)
    for (const q of goods)
      if (q !== a && q !== b && [a, b].every((o) => Math.hypot(q.x - o.x, q.z - o.z) < run)) q.gone = true
    Object.assign(s, { x: a.x - 1.6 * Math.sin(yaw), z: a.z + 1.6 * Math.cos(yaw), yaw, heading: yaw })
    preview.view.wasMenu = true
    preview.view.pitch = 0.49
    window.initial = { ...b }
    window.rock = b
    advance(3)
  })
  await shot('cask')
  await play('f')
  await p.evaluate(() => ticks(99))
  await shot('rock')
  const shift = await p.evaluate(() => Math.hypot(rock.x - initial.x, rock.z - initial.z))
  console.log('Rock moved by cask', shift)
  assert.ok(shift > 1)
  const boat = await p.evaluate(() => breakwater())
  await shot('berth')
  if (phone) {
    await p.evaluate(() => {
      for (let i = 0; i < 14; i++) preview.game.tick(1 / 60, { x: 0, z: 1, sprint: true })
    })
    await play('f')
  } else {
    await p.keyboard.down('Shift')
    await p.keyboard.down('w')
    await p.evaluate(() => advance(14))
    await play('f')
    await p.keyboard.up('w')
    await p.keyboard.up('Shift')
  }
  await p.evaluate(() => ticks(62))
  await shot('capsize')
  await p.evaluate(() => ticks(94))
  await shot('survivors')
  assert.ok(
    await p.evaluate((id) => preview.game.s.sunk?.[id] && preview.game.action?.[1] === 'rescueLine', boat),
  )
  await play('e')
  await p.evaluate(() => ticks(34))
  await shot('line')
  await p.evaluate(() => ticks(86))
  assert.ok(await p.evaluate(() => !preview.game.s.waters.salvage.length && preview.game.s.coins === 100))
  for (const id of phone ? [4] : [3, 4, 10]) {
    await p.evaluate((id) => stockCase(id), id)
    await shot('goods-' + id)
    await play('f')
    await p.evaluate(() => ticks(50))
    await shot('broken-' + id)
    assert.ok(
      await p.evaluate(
        () => (targetJar.gone || targetJar.cracked) && preview.game.s.waters.lastImpact.speed > 2.7,
      ),
    )
  }
  if (!phone) {
    await p.evaluate(async () => {
      const { habitat } = await import('/src/habitat.js')
      const b = habitat(9).sheds[0],
        yaw = b.turn === 1 ? 0 : Math.PI
      begin(9, { x: b.x, z: b.z + 3.7 * b.turn, y: b.y, yaw, heading: yaw })
    })
    await shot('pepper')
  }
  if (!phone) {
    await p.evaluate(() => {
      begin(9, { x: 0, z: 0, y: 1.36, time: 0 })
      const s = preview.game.s,
        a = s.waters.loose.find((q) => q.kind === 'jar' && q.source === 'market')
      Object.assign(s, { x: a.x, z: a.z + 0.93, y: 1.36, yaw: 0, heading: 0 })
      preview.view.wasMenu = true
      advance(2)
    })
    await play('e')
    await p.evaluate(() => {
      ticks(11)
      ticks(35, { x: 0, z: 1 })
    })
    await p.evaluate(async () => {
      const { walkPosition } = await import('/src/country.js')
      const s = preview.game.s,
        walker = preview.view.remote.plan.places.find((q) => q.kind === 'walker')
      const target = walkPosition(walker, s.time + 0.43)
      s.yaw = Math.atan2(target.x - s.x, s.z - target.z)
      ticks(7)
    })
    await shot('aim')
    await play('e')
    await p.evaluate(() => ticks(45))
    await shot('alarm')
    assert.ok(
      await p.evaluate(
        () => preview.game.s.alarm?.mode === 'called' && Object.keys(preview.game.fleeing).length,
      ),
    )
  }
  await p.evaluate(() => hillside())
  await shot('ridge')
  await play('f')
  await p.evaluate(() => ticks(115))
  await shot('slope')
  await p.evaluate(() => ticks(104))
  const stats = await p.evaluate(() => [Math.hypot(load.x - first.x, load.z - first.z), first.y - load.y])
  console.log('Rolling distance and drop', ...stats)
  assert.ok(stats[0] > 11 && stats[1] > 3)
  await p.evaluate(() => seaCase(4))
  await shot('fleet')
  await play('e')
  await shot('hail')
  assert.equal(await p.evaluate(() => preview.panel), 'hailShip')
  await p.locator('[data-a="sea-aid"]').click({ timeout: 4000 })
  await play('e')
  await p.locator('[data-a="sea-freight"]').click({ timeout: 4000 })
  assert.ok(await p.evaluate(() => preview.game.s.quay.lot.paid > 0))
  await play('c')
  await p.evaluate(() => ticks(70))
  await shot('retaliation')
  assert.ok(await p.evaluate(() => preview.game.s.waters.ships[0].angry))
  await p.evaluate(() => {
    preview.game.s.ship.hull = 0
    ticks(9)
  })
  await shot('swim')
  assert.ok(await p.evaluate(() => preview.game.swimming))
  await p.evaluate(() => ticks(5000))
  await shot('death')
  assert.equal(await p.evaluate(() => preview.panel), 'overboard')
  await p.locator('[data-a="rescue"]').click({ timeout: 4000 })
  await p.evaluate(() => {
    begin(0, { x: 4, y: 1.24, z: 8.5, yaw: 0, heading: 0, time: 0 })
  })
  await play('f')
  await p.evaluate(() => ticks(22))
  await shot('witness')
  await p.evaluate(() => ticks(144))
  await shot('guard')
  assert.ok(await p.evaluate(() => preview.game.s.alarm))
  // Neither paid nor run from, he fights where they stand.
  await p.evaluate(() => ticks(500))
  assert.equal(await p.evaluate(() => preview.game.fight?.kind), 'watch')
  await shot('watch-fight')
  const purse = await p.evaluate(() => preview.game.s.coins)
  await p.evaluate(() => ticks(3000))
  assert.equal(await p.evaluate(() => preview.panel), 'fightResult')
  await shot('watch-lost')
  await p.locator('#overlay [data-a="road-out"]').click({ timeout: 4000 })
  assert.ok(await p.evaluate((n) => !preview.game.fight && !preview.game.s.alarm && preview.game.s.coins < n, purse))
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
