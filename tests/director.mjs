import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const [name = 'latest', ...routes] = process.argv.slice(2)
if (!routes.length) routes.push('roofs', 'story1', '0')
assert.match(name, /^[a-zA-Z0-9_-]+$/)
for (const route of routes) assert.match(route, /^(roofs|kite|story[012]|[012]L?)$/)
const root = 'playtests/' + name
await mkdir(root, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5232, hmr: false },
  logLevel: 'error',
})
await server.listen()
let b
try {
  b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(-500))
      errors.push(m.text())
    }
  })
  await p.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => (fn.name === 'frame' ? ((window.draw = fn), 0) : raf(fn))
    localStorage.setItem('monsoon.settings', JSON.stringify({ sound: 0, music: false }))
  })
  await p.goto(server.resolvedUrls.local[0] + '?lab=' + routes[0] + '&seed=140')
  await p.waitForFunction(() => window.preview?.report && window.draw)
  await p.evaluate(() => {
    window.clock = 0
    window.draw(clock)
  })
  for (const route of routes) {
    const report = await p.evaluate(async (route) => {
      const root = document.querySelector('#playtest').shadowRoot
      const pick = root.querySelector('#route')
      pick.value = route
      pick.dispatchEvent(new Event('change'))
      const { game: g, view: v } = preview,
        s = g.s
      const data = [],
        shots = {},
        step = route === 'kite' || route === 'roofs' ? 1 : route.startsWith('story') ? 5 : 3
      let first = true,
        last = '',
        age = 0,
        prev,
        thuds = 0,
        contact = false
      const shot = (key) => (shots[key] = v.r.domElement.toDataURL('image/jpeg', 0.85).split(',')[1])
      for (let i = 0; i < Math.ceil((100 * 60) / step); i++) {
        window.draw((window.clock += (step * 1000) / 60))
        const journey = preview.report().journey
        const phase = journey?.phase || 'Flag ' + (s.ship.run?.leg ?? 'end')
        if (last !== phase) {
          last = phase
          first = true
          age = 0
        }
        age += step
        const pos = v.cam.position.clone(),
          q = v.cam.quaternion.clone()
        const anchor = v.eye.clone().set(s.x, s.y + 1, s.z)
        const screen = anchor.clone().project(v.cam)
        if (!contact && g.hit > 0.9) thuds++
        contact = g.hit > 0.5
        if (!g.dialog && !prev?.dialog && prev && s.port === prev.port) {
          const angle = (q.angleTo(prev.q) * 180) / Math.PI / step,
            move = pos.distanceTo(prev.pos) / step
          data.push({
            phase,
            t: +s.time.toFixed(3),
            distance: +pos.distanceTo(anchor).toFixed(2),
            move: +move.toFixed(3),
            angle: +angle.toFixed(2),
            y: +screen.y.toFixed(2),
            x: +screen.x.toFixed(2),
          })
        }
        prev = { phase, q, pos, port: s.port, dialog: !!g.dialog }
        if (first && age >= 16) {
          shot(phase)
          first = false
        }
        if (g.reel && g.reel.t > 0.45 && !shots['swing ' + s.port]) shot('swing ' + s.port)
        if (g.hit > 0.9 && !shots.impact) shot('impact')
        if (route === 'kite' && i % 27 === 0) shot('take' + String(i).padStart(3, '0'))
        if (route === 'roofs' && i % 16 === 0) shot('frame' + i)
        if (
          g.kites?.finished ||
          journey?.done ||
          journey?.error ||
          preview.panel === 'receipt' ||
          preview.panel === 'loss'
        )
          break
        if (i % 65 === 0) await new Promise((r) => setTimeout(r, 0))
      }
      return {
        data,
        shots,
        journey: preview.report().journey,
        thuds,
        visited: s.visited,
        record: s.record,
        panel: preview.panel,
        result: g.kites?.win || s.ship.runs,
        point: [s.x, s.z],
      }
    }, route)
    const { data, shots, ...summary } = report
    const stats = Object.fromEntries(
      ['move', 'angle', 'distance'].map((key) => [
        key,
        [...data].sort((a, b) => (key === 'distance' ? 1 : -1) * (a[key] - b[key]))[0],
      ]),
    )
    console.log(route, JSON.stringify({ ...summary, stats }))
    await Promise.all(
      Object.entries(shots).map(([k, jpg]) =>
        writeFile(root + '/' + route + '-' + k.replaceAll(' ', '_') + '.jpg', Buffer.from(jpg, 'base64')),
      ),
    )
    await writeFile(root + '/' + route + '.json', JSON.stringify({ summary, stats, data }))
    assert.ok(report.journey?.done || report.result)
    assert.ok(
      data.length > 0 && data.every((f) => Math.abs(f.x) < 1 && Math.abs(f.y) < 1),
      route + ' left the frame',
    )
    if (route === 'kite' || route === 'roofs') {
      assert.ok(stats.angle.angle < 4.7, 'Sudden camera rotation in ' + route)
      assert.ok(stats.move.move < 0.55, 'Camera jump in ' + route)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b?.close()
  await server.close()
}
