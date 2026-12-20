// Capture the same renderer and physics as the game, two ticks per frame.
// Hide the HUD by recording the canvas directly. Stage the starting points of each shot.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
const kite = process.argv.includes('--kite')
const swell = process.argv.includes('--swell')
const charter = process.argv.includes('--charter')
const coasts = process.argv.includes('--coasts')
const movement = process.argv.includes('--movement')
const trails = process.argv.includes('--trails')
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const ff = spawn(
  'ffmpeg',
  [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-vcodec',
    'mjpeg',
    '-framerate',
    swell || kite ? '60' : '30',
    '-i',
    '-',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '17',
    '-movflags',
    '+faststart',
    kite
      ? 'screenshots/kite.mp4'
      : swell
        ? 'screenshots/swell.mp4'
        : charter
          ? 'screenshots/charter.mp4'
          : coasts
            ? 'screenshots/coasts.mp4'
            : movement
              ? 'screenshots/movement.mp4'
              : trails
                ? 'screenshots/wilds.mp4'
                : 'screenshots/monsoon.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
try {
  const p = await b.newPage({ viewport: { width: 1152, height: 648 } })
  await p.goto('http://127.0.0.1:5178/')
  await p.waitForFunction(() => window.preview?.view.r.info.render.frame > 8)
  await p.evaluate(
    async ({ trails, movement, coasts, charter, swell, kite }) => {
      const { order } = await import('/src/passage.js')
      const { site, height } = await import('/src/coasts.js')
      const { Game } = await import('/src/game.js')
      const { newRun, bearing, wrap, floor } = await import('/src/world.js')
      const { welcome } = await import('/src/work.js')
      const { startKites } = await import('/src/kites.js')
      const { view } = preview
      window.requestAnimationFrame = () => 0
      let g, s
      const settings = { style: 'Sunwash', quality: 'Balanced' }
      const { roofs, tile, link } = await import('/src/parkour.js')
      const { scatter } = await import('/src/field.js')
      let aim
      window.shoot = (i) => {
        let x = 0,
          z = 0
        if (kite) {
          if (i === 0) {
            g = new Game(newRun(1, 5))
            s = g.s
            startKites(g)
            Object.assign(view, { wasMenu: true, zoom: 1, t: 1 })
          }
          z = i < 35 ? 0 : 1
          if (!g.motion && g.kites.margin < 1.01) g.press(' ')
          if (i === 437 && !g.kites.win) throw new Error('Missed kite')
        } else if (swell) {
          const take = Math.floor(i / 180),
            j = i % 180
          if (!j) {
            g = new Game(newRun(1, 5))
            s = g.s
            const [x, z, yaw, pitch, day] = [
              [9, -29, 0.72, 0.28, 0],
              [31, -57, 0.5, 0.16, 0.273],
              [84, -74, 1.21, 0.175, 0.476],
            ][take]
            Object.assign(view, { wasMenu: true, pitch, zoom: 1, t: 1 })
            Object.assign(s, { x, z, y: 0, time: 1, wind: 0.87, yaw, heading: yaw - 0.31, port: -1 })
            Object.assign(s.ship, { day, dye: take === 0 ? 2 : 0, burgee: 2, gear: { tank: true } })
            g.speed = 9
          }
          x = take === 0 ? -0.13 : take === 1 ? 0.133 : -0.11
          z = 0.88
          if (j === 51 && take !== 1) g.press(' ')
          s.yaw = s.heading + 0.34 - 0.003 * j
          view.pitch -= take === 0 ? 0.00058 : 0
        } else if (charter) {
          const take = Math.floor(i / 90),
            j = i % 90
          if (j === 0) {
            g = new Game(newRun([1, 0, 2, 1, 0][take], 5))
            s = g.s
            Object.assign(view, { wasMenu: true, zoom: 1.14, pitch: 0.244 })
            if (take === 0 || take === 4) {
              const a = take === 0 ? -0.12 : 0.62
              Object.assign(s, {
                port: -1,
                y: 0,
                x: take === 0 ? 15 : 29,
                z: take === 0 ? -33 : -59,
                yaw: a + 0.56,
                heading: a,
                time: 2,
              })
              Object.assign(s.ship, {
                gear: { net: true, tank: true },
                dye: take === 0 ? 2 : 1,
                burgee: 2,
                day: take === 0 ? 0 : 0.254,
              })
              g.speed = 6
              view.zoom = 0.97
              view.pitch = 0.226
              if (take === 4) {
                s.ship.run = order(1, true)
                s.ship.run.leg = 2
              }
            } else {
              const n = [0, 0, 2, 1][take],
                u = 164,
                q = site(n, u, 6),
                a = bearing(q, site(n, 184, 6))
              Object.assign(s, q, { y: height(n, u, 6), yaw: a, heading: a, port: n, goal: 'inn' + n })
              s.kit.head = ['straw', 'straw', 'scarf'][take - 1]
              view.pitch = 0.28
            }
          }
          if (take === 0 || take === 4) {
            z = 1
            x = take === 0 ? -0.135 : 0.09
            s.yaw = s.heading + 0.56 - 0.0084 * j
            view.pitch -= 0.0014
            if (j === 33) g.press(' ')
          } else {
            z = 0.77
            view.pitch -= 0.00157
          }
        } else if (coasts) {
          const take = Math.floor(i / 90),
            j = i % 90
          if (!j) {
            g = new Game(newRun([0, 1, 2, 0, 1][take], 9))
            s = g.s
            Object.assign(view, { wasMenu: true, zoom: 1, pitch: 0.2 })
            if (take === 0) {
              welcome(g, 0)
              g.dialog = { emotion: 'worry', time: 0, length: 3.4 }
            } else if (take === 1) {
              Object.assign(s, { x: -23, z: -25, y: 0, port: -1, yaw: 1.99, heading: 1.58 })
              view.pitch = 0.36
              view.zoom = 0.86
              g.speed = 4
            } else {
              const region = take - 2,
                u = [193, 192, 198][region]
              const q = site(region, u, 6),
                yaw = bearing(q, site(region, 247, 6))
              Object.assign(s, q, { port: region, y: height(region, u, 6), yaw, heading: yaw })
              Object.assign(s.kit, {
                head: ['straw', 'hair', 'scarf'][region],
                coat: ['wrap', 'home', 'pilot'][region],
              })
              view.pitch = [0.31, 0.23, 0.04][region]
              view.zoom = [1.15, 0.91, 1.01][region]
            }
          }
          if (take === 0) {
            if (j === 46) g.dialog = { emotion: 'pride', time: 0, length: 3.4 }
            g.dialog.time += 1 / 30
          } else if (take === 1) {
            z = 0.64
            s.yaw -= 0.0047
            view.pitch -= 0.0017
          } else {
            z = take === 4 ? 1 : 0.79
            if (take === 2) view.pitch -= 0.0023
            if (take === 3) view.pitch += 0.0015
            if (take === 4 && j === 40) g.press(' ')
          }
        } else if (movement) {
          if ([0, 150, 222, 300, 375].includes(i)) {
            g = new Game(newRun(i === 150 || i === 300 ? 2 : i === 375 ? 1 : 0, 1))
            s = g.s
            Object.assign(view, { wasMenu: true, zoom: 0.81, pitch: 0.17 })
          }
          if (i === 0) {
            const r = roofs(0)[4],
              p = tile(r, 0.04, r.d + 0.91)
            Object.assign(s, { x: p.x, z: p.z, yaw: bearing(p, r), heading: bearing(p, r), y: 1.22 })
          }
          if (i === 6 || i === 62 || i === 113) g.press(' ')
          if (i >= 42 && i < 57) x = 1
          if (i === 84) aim = { from: s.yaw, turn: wrap(link(s, true).aim - s.yaw) }
          if (i >= 84 && i <= 112) {
            s.yaw = aim.from + aim.turn * (0.5 - 0.5 * Math.cos((Math.PI * (i - 84)) / 28))
            s.heading = s.yaw
            view.pitch += 0.006
          }
          if (i === 150) {
            const b = scatter(0).rocks.find((o) => o.w > 1.8 && o.x < 22 && o.x > 21)
            Object.assign(s, {
              x: b.x - 4,
              z: b.z,
              y: floor(0, b.x - 4, b.z),
              yaw: Math.PI / 2,
              heading: Math.PI / 2,
            })
            Object.assign(s.kit, { coat: 'pilot', head: 'scarf', feet: 'soft' })
            view.pitch = 0.13
            view.zoom = 0.68
          }
          if (i >= 150 && i < 165) z = 1
          if (i === 175) g.press(' ')

          if (i >= 198 && i < 216) {
            x = Math.cos(s.yaw)
            z = Math.sin(s.yaw)
          }
          if (i === 222) {
            welcome(g, 0)
            g.dialog = { emotion: 'worry', length: 4, time: 0 }
          }
          if (i >= 222 && i < 300) g.dialog.time += 1 / 30
          if (i === 300 || i === 375) {
            g.fitting = {
              outfit:
                i === 300
                  ? { coat: 'broker', head: 'scarf', feet: 'runner', item: 'coil' }
                  : { coat: 'wrap', head: 'straw', feet: 'soft', item: 'lamp' },
              turn: i === 300 ? 3.72 : -0.95,
              detail: false,
            }
          }
          if (i >= 300) g.fitting.turn += i < 375 ? -0.047 : 0.023
        } else if (trails) {
          const cuts = [
            [1, 57, -4, 77, -6, -0.054, 1.18, 0],
            [0, 36, 3, 49, 9, 0.19, 1.15, 1],
            [0, 74, 32, 84, 38, 0.23, 1, 1],
            [2, 60, 9, 75, -7, 0.025, 1.18, 2],
          ]
          const n = Math.floor(i / 90),
            j = i % 90
          if (j === 0) {
            const [region, u, v, a, b, pitch, zoom, id] = cuts[n]
            g = new Game(newRun(id, 1))
            s = g.s
            const pos = site(region, u, v)
            const yaw = bearing(pos, site(region, a, b))
            Object.assign(s, pos, { port: region, y: height(region, u, v), yaw, heading: yaw })
            Object.assign(view, { pitch, zoom, wasMenu: true })
          }
          if (n === 0) {
            if (j < 57) z = 0.59
            view.pitch += 0.0019
          }
          if (n === 1 && j < 52) z = 1
          if (n === 2) {
            if (j < 37) z = 0.68
            view.pitch = Math.max(-0.11, view.pitch - 0.0048)
            s.yaw += 0.0025
          }
          if (n === 3) {
            if (j < 32) z = 0.72
            if (j === 33) g.press('r')
            view.pitch += 0.0023
          }
        } else {
          if ([0, 124, 196, 267].includes(i)) {
            g = new Game(newRun(i === 196 ? 2 : i === 267 ? 1 : 0, 1))
            s = g.s
            view.pitch = 0.29
            view.wasMenu = true
            view.zoom = 1
          }
          if (i === 22) g.press('e')
          if (i === 36) s.yaw = s.heading = bearing(s, g.street.goal)
          if (i === 64) g.press('e')
          if (i === 124) {
            Object.assign(s, { x: -2.59, z: 11.42, yaw: 0.3 })
            view.zoom = 0.81
          }
          if (i >= 133 && i < 165) {
            x = -Math.sin(s.yaw)
            z = Math.cos(s.yaw)
          }
          if (i >= 165 && i < 196) s.yaw += 0.016
          if (i === 196) welcome(g, 0)
          if (i >= 202 && i < 239) {
            x = -1
          }
          if (i >= 239 && i < 259) {
            z = 1
          }
          if (i === 267) {
            Object.assign(s, { x: 14, z: -30, y: 0, port: -1, yaw: -0.71, heading: -0.36 })
            g.press(' ')
            view.pitch = 0.23
            view.zoom = 0.84
          }
          if (i >= 267) {
            z = 1
            x = 0.18
            s.yaw += 0.008
          }
        }
        if (!g.dialog && !g.fitting)
          for (let j = 0; j < (swell || kite ? 1 : 2); j++) g.tick(1 / 60, { x, z })
        const yaw = s.yaw
        if (charter && i >= 90 && i < 360)
          s.yaw += [0, -0.265, 0.34, 0.21][Math.floor(i / 90)] * Math.sin(((i % 90) * Math.PI) / 90)
        if (movement && i >= 150 && i < 222) s.yaw = 0.48 + 0.008 * (i - 150)
        if (coasts && i >= 180 && i < 360)
          s.yaw += (i < 270 ? -0.34 : 0.42) * Math.sin((Math.PI * (i % 90)) / 90)
        view.render(g, swell || kite ? 1 / 60 : 1 / 30, false, settings)
        s.yaw = yaw
        if (!(view.cam.fov > 25 && view.cam.fov < 80))
          throw new Error('Unexpected camera angle at frame ' + i + ' ' + view.cam.fov)
        return view.r.domElement.toDataURL('image/jpeg', 0.94).split(',')[1]
      }
    },
    { trails, movement, coasts, charter, swell, kite },
  )
  for (let i = 0; i < (kite ? 465 : swell ? 540 : charter || movement || coasts ? 450 : 360); i++) {
    const jpg = await p.evaluate((i) => window.shoot(i), i)
    if (!ff.stdin.write(Buffer.from(jpg, 'base64'))) await once(ff.stdin, 'drain')
  }
} finally {
  ff.stdin.end()
  await b.close()
}
