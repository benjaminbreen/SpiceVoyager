import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const film = process.argv.includes('--film')
const out = 'playtests/action'
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5250, hmr: false },
  logLevel: 'error',
})
await server.listen()
let b, ff
try {
  b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: film ? { width: 1152, height: 648 } : { width: 800, height: 450 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(-300))
    }
  })
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => (fn.name === 'frame' ? ((window.draw = fn), 0) : raf(fn))
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.waitForFunction(() => window.preview && window.draw)
  await p.evaluate(() => {
    draw(0)
    preview.click('atlas')
    preview.click('start-atlas')
  })
  await p.keyboard.down('w')
  await p.keyboard.down('Shift')
  await p.evaluate(() => {
    for (let i = 1; i <= 6; i++) draw(i * 50)
  })
  assert.ok(await p.evaluate(() => preview.game.sprint > 0.9 && !preview.game.roll))
  await p.keyboard.press('Space')
  assert.ok(await p.evaluate(() => !!preview.game.bound))
  await p.keyboard.up('Shift')
  await p.keyboard.up('w')
  await p.evaluate(async () => {
    const { Game } = await import('/src/game.js'),
      { newRun, floor } = await import('/src/world.js')
    const { view } = preview
    let g, s
    window.shoot = (i, draw) => {
      const scene = i < 210 ? 0 : i < 314 ? 1 : i < 414 ? 2 : i < 498 ? 3 : 4
      const t = i - [0, 210, 314, 414, 498][scene]
      const [x, z, yaw, pitch, zoom] = [
        [0, 12, -1.17, 0.175, 0.66],
        [-2.57, 9.28, 0.74, 0.27, 0.68],
        [4, 8.5, -1.09, 0.23, 0.68],
        [6.97, -4.6, -0.82, 0.26, 0.64],
        [6.97, -4.6, -1.28, 0.28, 0.83],
      ][scene]
      if (!t) {
        g = new Game(newRun(scene === 0 ? 1 : 0, 140))
        s = g.s
        Object.assign(s, { x, z, y: floor(0, x, z), heading: 0, yaw: 0, weighed: true })
        Object.assign(view, { wasMenu: true, pitch, zoom })
      }
      if (scene === 0 && t === 112) g.press(' ')
      if (scene === 4) {
        if (t === 11 || t === 60) g.press('e')
        if (t > 11) s.yaw = -Math.PI / 2
      }
      if (scene && scene < 4 && [19, 40, 62].includes(t) && (scene === 1 || t === 19)) g.press('f')
      g.tick(1 / 60, { x: 0, z: scene === 0 && t >= 9 && t < 187 ? 1 : 0, sprint: scene === 0 && t >= 69 })
      if (!draw) return null
      s.yaw =
        scene === 4 ? yaw + 0.008 * Math.max(0, t - 53) : scene ? yaw : yaw + Math.max(0, t - 86) * 0.008
      view.render(g, 1 / 60, false, { style: 'Sunwash', quality: 'Balanced' })
      s.yaw = 0
      return {
        jpg: view.r.domElement.toDataURL('image/jpeg', 0.92).split(',')[1],
        events: [g.smash, g.chain, g.attack?.hit.size, g.street.walkers.some((a) => a.flee > 0), s.x, s.z],
      }
    }
  })
  if (film)
    ff = spawn(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        '60',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '18',
        '-movflags',
        '+faststart',
        'screenshots/momentum.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
  for (let i = 0; i < 643; i++) {
    const save = i % 9 === 0 || [240, 246, 345, 445].includes(i)
    const result = await p.evaluate(([i, d]) => shoot(i, d), [i, film || save])
    if (!result) continue
    if ([108, 144, 189, 246, 297, 351, 459].includes(i)) console.log(i, result.events)
    const jpg = Buffer.from(result.jpg, 'base64')
    if (save) await writeFile(out + '/shot' + String(i).padStart(3, '0') + '.jpg', jpg)
    if (ff && !ff.stdin.write(jpg)) await once(ff.stdin, 'drain')
  }
  assert.deepEqual(errors, [])
} finally {
  if (ff) {
    ff.stdin.end()
    await once(ff, 'exit')
  }
  await b?.close()
  await server.close()
}
