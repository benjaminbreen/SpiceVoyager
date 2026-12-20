import { spawn } from 'node:child_process'
import { once } from 'node:events'
const film = process.argv.includes('--film')
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/tides' + (process.argv.includes('--before') ? '-before' : phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5275, hmr: false },
  logLevel: 'error',
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await browser.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 720 } },
  )
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      if (errors.length <= 2) console.log(m.text().slice(-1200))
    }
  })
  await p.addInitScript((light) => {
    localStorage.setItem(
      'monsoon.settings',
      JSON.stringify({ sound: 0, music: false, quality: light ? 'Light' : 'Balanced' }),
    )
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
  }, phone)
  await p.goto(server.resolvedUrls.local[0] + (film ? '?practice=sail' : ''))
  await p.waitForFunction(() => window.preview && window.draw)
  if (film) {
    await reel(p, out)
  } else {
    await p.evaluate(() => {
      window.draw(0)
      preview.click('visit')
      preview.game.s.seed = 1
    })
    await p.waitForTimeout(300)
    for (const name of ['room', 'portrait']) {
      const data = await p.evaluate((name) => {
        const { game, view } = preview
        if (name === 'portrait') {
          Object.assign(game.s.room, { x: -2.37, z: -1.4 })
          game.dialog = { emotion: 'warm', time: 0.42, length: 5 }
        }
        for (let i = 0; i < 4; i++)
          view.render(game, 1 / 30, false, JSON.parse(localStorage.getItem('monsoon.settings')))
        return view.r.domElement.toDataURL('image/jpeg', 0.96).split(',')[1]
      }, name)
      await writeFile(out + '/' + name + '.jpg', Buffer.from(data, 'base64'))
    }
    await p.evaluate(() => {
      preview.start(false)
      preview.view.cam.fov = 54
    })
    await p.waitForTimeout(450)
    const shots = [
      ['swell', -1, 28, -57, 0.61, 0.14],
      ['harbour', -1, -12, -25, -0.69, 0.39],
      ['open', -1, 15, -159, -0.87, 0.21],
      ['sunset', -1, 56, -59, 0.76, 0.15, 0, 0.3],
      ['night', -1, 56, -59, 0.77, 0.18, 0, 0.5],
      ['storm', -1, 24, -39, -0.34, 0.23, 0, 0, 27],
      ['beach', 0, 40, 44.75, 3.42, 0.23],
      ['village', 0, 0, 8, 0, 0.19],
      ['from-sea', -1, 5, -53, 3.16, 0.26],
      ['coast', 0, 10, 4, 0.55, 0.19, 0.47],
      ['shore', 0, 75, 31, 2.65, 0.25],
      ['sindh', 2, 0, 8, 0, 0.2],
      ['pass', 2, 60, 9, -0.28, 0.15],
      ['sindh-port', -1, -6, -1078, -0.32, 0.26],
      ['falls', 1, 68, -6, -1.57, 0.055],
      ['goa', -1, 24, 1042, 0.82, 0.022, 0.795],
      ['market', 1, 0, -78, 0.14, 0.11],
    ]
    for (const [name, ...args] of shots) {
      const wanted = process.argv
        .filter((x) => x.startsWith('--only='))[0]
        ?.slice(7)
        .split(',')
      if (wanted && !wanted.includes(name)) continue
      const [jpg, stats] = await p.evaluate(async (c) => {
        const { game, view } = preview,
          s = game.s
        const [i, u, v, yaw, pitch, wide = 0, day = 0, seed = 1] = c
        const { site, height } = await import('/src/coasts.js')
        const conf = JSON.parse(localStorage.getItem('monsoon.settings'))
        Object.assign(s, i < 0 ? { x: u, z: v } : site(i, u, v), {
          port: i,
          y: i < 0 ? 0 : height(i, u, v),
          time: seed === 27 ? 35 : 4,
          yaw,
          heading: yaw - 0.21,
          wind: 0.37,
          seed,
        })
        s.ship.day = day
        game.speed = i < 0 ? 11 : 0
        Object.assign(view, { wasMenu: true, pitch, zoom: 1, overview: wide, reach: wide, t: 4 })
        for (let j = 0; j < 3; j++) {
          view.render(game, 1 / 60, false, conf)
          if (!j) await new Promise((r) => setTimeout(r, 150))
        }
        const { calls, triangles } = view.r.info.render
        return [view.r.domElement.toDataURL('image/jpeg', 0.96).split(',')[1], [calls, triangles]]
      }, args)
      await writeFile(out + '/' + name + '.jpg', Buffer.from(jpg, 'base64'))
      console.log(name, ...stats)
      if (phone) {
        assert.ok(stats[0] > 0 && stats[0] < 320, name + ' exceeded the Light draw budget')
        assert.ok(stats[1] > 0 && stats[1] < 215000, name + ' exceeded the Light triangle budget')
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}

// Run the same fixed-step simulation and interpolated camera as a live voyage.
// The first take starts from the public practice URL. Stage weather for the other two.
async function reel(p, out) {
  const fps = 30
  const ff = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-i',
      'pipe:0',
      '-an',
      '-c:v',
      'libx264',
      '-crf',
      '17',
      '-preset',
      'veryfast',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      out + '/Monsoon.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const closed = once(ff, 'close')
  try {
    await p.evaluate(() => {
      window.draw(0)
      window.clock = 0
    })
    await p.waitForTimeout(650)
    await p.keyboard.down('w')
    for (const [seconds, weather] of [
      [4, 'sun'],
      [3, 'rain'],
      [4, 'evening'],
    ]) {
      const start = await p.evaluate((weather) => {
        const { game, view } = preview,
          s = game.s
        if (weather !== 'sun') {
          const rain = weather === 'rain'
          Object.assign(
            s,
            rain
              ? { x: 24, z: -39, yaw: -0.34, heading: -0.55, seed: 27, time: 35 }
              : { x: 28, z: -52, yaw: 0.92, heading: 0.67, seed: 1, time: 3 },
          )
          s.ship.day = rain ? 0 : 0.3
          game.speed = 10
          view.pitch = rain ? 0.193 : 0.125
        }
        view.wasMenu = true
        return [s.x, s.z]
      }, weather)
      for (let j = 0; j < seconds * fps; j++) {
        const jpg = await p.evaluate((dt) => {
          window.draw((window.clock += dt))
          return preview.view.r.domElement.toDataURL('image/jpeg', 0.94).split(',')[1]
        }, 1000 / fps)
        if (!ff.stdin.write(Buffer.from(jpg, 'base64'))) await once(ff.stdin, 'drain')
      }
      const end = await p.evaluate(() => {
        const { x, z, port } = preview.game.s
        return [x, z, port, preview.panel, localStorage.getItem('monsoon.v1') === null]
      })
      console.log(weather, start, end)
      assert.equal(end[2], -1)
      assert.ok(Math.hypot(start[0] - end[0], start[1] - end[1]) > 6)
      assert.ok(end[4])
    }
    await p.keyboard.up('w')
  } finally {
    ff.stdin.end()
    assert.equal((await closed)[0], 0)
  }
}
