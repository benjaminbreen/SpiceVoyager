import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'

const phone = process.argv.includes('--phone')
const name = process.argv.find((a) => a.startsWith('--set='))?.slice(6) ?? 'strand'
assert.match(name, /^[a-z0-9-]+$/)
const out = 'playtests/' + name + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: phone ? 5289 : 5288, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width: 960, height: 740 } },
  )
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.stack)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (errors.length < 3) console.log(m.text().slice(-900))
      errors.push(m.text())
    }
  })
  await p.addInitScript((light) => {
    localStorage.setItem(
      'monsoon.settings',
      JSON.stringify({ quality: light ? 'Light' : 'Balanced', sound: 0, music: false }),
    )
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
  }, phone)
  await p.route('**/api/parley', (r) => r.fulfill({ json: { enabled: false } }))
  await p.goto(server.resolvedUrls.local[0] + '?port=mombasa&shore', { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(() => window.draw && window.preview)
  await p.evaluate(async () => {
    window.draw(0)
    const [{ newRun }, { besideBoat }] = await Promise.all([
      import('/src/world.js'),
      import('/src/smallboats.js'),
    ])
    const { view } = preview
    const config = JSON.parse(localStorage.getItem('monsoon.settings'))

    window.capture = ([label, i, x, z, yaw, pitch, clock = 3, day = 0, mode = 'land']) => {
      if (preview.game.s.port !== i || preview.game.s.skiff)
        preview.start(
          false,
          Object.assign(newRun(1, 1679), {
            port: i,
            x,
            z,
            y: i < 0 ? 0 : 1.36,
            yaw,
            heading: yaw,
            goal: 'market',
          }),
        )
      const g = preview.game,
        s = g.s
      Object.assign(s, { x, z, y: i < 0 ? 0 : 1.36, yaw, heading: yaw, time: clock, seed: 1679 })
      s.ship.day = day
      g.speed = i < 0 ? 10 : 0
      if (mode === 'boat') {
        Object.assign(s, besideBoat(i))
        g.press('e')
        for (let k = 0; k < 114; k++) g.tick(1 / 60, { x: 0, z: 1 })
        s.yaw = s.heading + 0.61
      }
      view.pitch = pitch
      view.t = clock
      view.wasMenu = true
      for (let j = 0; j < 3; j++) view.render(g, 1 / 60, false, config)
      const { calls, triangles } = view.r.info.render
      return { calls, triangles, data: view.r.domElement.toDataURL('image/jpeg', 0.95).split(',')[1] }
    }
    if (preview.game.s.x !== -46 || preview.game.s.port !== 4)
      throw Error('Shore preview did not start in Mombasa')
    capture(['west', 4, -46, 5.4, -1.54, 0.09])
  })
  await p.waitForTimeout(440)
  const scenes = [
    ['west', 4, -46, 5.4, -1.54, 0.09],
    ['strand', 4, -30, -0.35, -1.46, 0.28, 6],
    ['pier', 4, -6, -11, -0.25, 0.23, 8],
    ['coast', 4, -50, 7.7, -1.34, 0.09, 10],
    ['boat', 4, 0, 0, 0, 0.26, 6, 0, 'boat'],
    ['ocean', -1, 28, -57, 0.61, 0.14, 4],
    ['west-sea', -1, 28, -57, -1.43, 0.144, 4],
    ['dusk', -1, 56, -59, 0.76, 0.15, 4, 0.3],
    ['night', -1, 56, -59, 0.77, 0.18, 4, 0.5],
    ['goa', -1, -12, 996, 0.91, 0.15, 10],
    ['aceh', 9, 0, 0, 0, 0.26, 6, 0, 'boat'],
    ['muscat', 6, -30, -11, -1.21, 0.14, 3],
  ]
  for (const pose of scenes.slice(0, process.argv.includes('--quick') ? 6 : undefined)) {
    const { data, calls, triangles } = await p.evaluate((q) => capture(q), pose)
    await writeFile(out + '/' + pose[0] + '.jpg', Buffer.from(data, 'base64'))
    console.log(pose[0], calls, triangles)
    if (pose[0] === 'west') {
      // Sample the open channel to the right of the traveller. Seeing
      // the underside of the beach turns this strip almost charcoal.
      const mean = await p.evaluate(async (data) => {
        const photo = new Image()
        photo.src = 'data:image/jpeg;base64,' + data
        await photo.decode()
        const ctx = document.createElement('canvas').getContext('2d')
        ctx.drawImage(photo, 0, 0, 200, 120)
        const pixels = ctx.getImageData(130, 55, 35, 6).data
        const sum = [0, 0, 0]
        for (let k = 0; k < pixels.length; k += 4) for (let c = 0; c < 3; c++) sum[c] += pixels[k + c] / 210
        return sum
      }, data)
      assert.ok(mean[2] > 108 && mean[2] > mean[0] + 30, 'Channel no longer reflects the sky ' + mean)
    }
    if (phone) assert.ok(calls < 320 && triangles < 215000, pose[0] + ' over mobile budget')
  }
  // Check the end of the drawn iron, including the offset from the wrist.
  // A successful collision in the simulation can still look like a miss.
  for (const cave of [false, true]) {
    const contact = await p.evaluate(async (cave) => {
      const { newRun, bearing } = await import('/src/world.js')
      const { enterIsland, descendCave, wildHeight } = await import('/src/caverns.js')
      const { furnishings } = await import('/src/seaChest.js')
      preview.start(false, { ...newRun(2, 1679), port: 1 })
      const { game: g, view } = preview,
        s = g.s
      enterIsland(g, 0, { free: true })
      if (cave) descendCave(g)
      const { box: b } = furnishings(s.wild)
      s.x = b.x + 1.1 * Math.sin(b.turn)
      s.z = b.z + 1.1 * Math.cos(b.turn)
      s.y = wildHeight(s.wild, s.x, s.z)
      s.yaw = s.heading = bearing(s, b)
      const config = JSON.parse(localStorage.getItem('monsoon.settings'))
      const render = () => view.render(g, 1 / 60, false, config)
      const tick = () => g.tick(1 / 60, { x: 0, z: 0 })
      render()
      g.press('f')
      for (let n = 0; n < 16; n++) tick()
      render()
      const { pole } = view.people[s.id].rig
      let end = 0
      for (const mesh of pole.children) {
        mesh.geometry.computeBoundingBox()
        end = Math.max(end, mesh.geometry.boundingBox.max.y)
      }
      const tip = pole.localToWorld(pole.position.clone().set(0, end, 0))
      const hit = g.caseHit.point
      const error = Math.hypot(tip.x - hit.x, tip.y - hit.y, tip.z - hit.z)
      const blow = view.r.domElement.toDataURL('image/jpeg', 0.92).split(',')[1]
      for (let n = 0; n < 24; n++) tick()
      g.press('e')
      for (let n = 0; n < 63; n++) tick()
      render()
      const { calls, triangles } = view.r.info.render
      const open = view.r.domElement.toDataURL('image/jpeg', 0.92).split(',')[1]
      return { error, blow, open, calls, triangles }
    }, cave)
    const place = cave ? 'alcove' : 'wreck'
    for (const frame of ['blow', 'open'])
      await writeFile(out + '/' + place + '-' + frame + '.jpg', Buffer.from(contact[frame], 'base64'))
    console.log(place, contact.calls, contact.triangles, 'tip to impact', contact.error)
    assert.ok(contact.error < 0.095, place + ' pestle missed the wood')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
