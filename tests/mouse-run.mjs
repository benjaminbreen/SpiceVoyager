// A full practice circuit with browser mouse buttons and movement keys.
// The pilot only observes combat state. Every move goes through the same listeners as a player's input.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5271, hmr: false },
  logLevel: 'error',
})
await server.listen()
const film = process.argv.includes('--film')
const out = 'playtests/aim-run'
await mkdir(out, { recursive: true })
let browser, ff
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await browser.newPage({ viewport: { width: 1120, height: 630 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-150))
  })
  await p.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => (fn.name === 'frame' ? ((window.draw = fn), 0) : raf(fn))
    window.clock = 0
    localStorage.setItem('monsoon.settings', JSON.stringify({ sound: 0 }))
  })
  await p.goto(server.resolvedUrls.local[0] + '?practice=bandits')
  await p.waitForFunction(() => window.preview && window.draw)
  await p.evaluate(async () => {
    const { fightPilot } = await import('/tests/fightPilot.js')
    window.decide = () => {
      const { game: g, view: v } = preview,
        c = g.fight,
        actions = []
      const input = fightPilot({ s: g.s, fight: c, swing: g.swing, press: (k) => actions.push(k) })
      const e = c.target
      const proj = (h) => v.project(e.x, e.y + h, e.z)
      const feet = e && proj(0),
        top = e && proj(e.type === 1 ? 2.1 : 1.91)
      return {
        input,
        actions,
        feet,
        top,
        type: e?.type,
        time: c.elapsed,
        round: c.round,
        win: c.win,
        finished: c.finished,
        hp: c.hp,
        parries: c.parries,
        dodges: c.evades,
        aim: g.attack?.aim,
        phase: g.attack?.phase,
        charge: g.windup?.time,
      }
    }
    draw(0)
  })
  if (film)
    ff = spawn(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        '30',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '20',
        '-movflags',
        '+faststart',
        'screenshots/mouse-aim.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
  const keys = new Set(),
    used = new Set()
  let guard = false,
    clicks = 0,
    s,
    prior = 0,
    charged = false,
    opening = true
  const frame = async () => {
    await p.evaluate(() => draw((window.clock += 1000 / 30)))
    if (film) {
      const jpg = await p.screenshot({ type: 'jpeg', quality: 91 })
      if (!ff.stdin.write(jpg)) await once(ff.stdin, 'drain')
    }
  }
  const key = async (k, on) => {
    if (on && !keys.has(k)) {
      await p.keyboard.down(k)
      keys.add(k)
    }
    if (!on && keys.has(k)) {
      await p.keyboard.up(k)
      keys.delete(k)
    }
  }
  for (let i = 0; i < 1550; i++) {
    s = await p.evaluate(() => decide())
    if (s.finished) break
    const { input, actions, top, feet } = s
    if (s.aim) {
      used.add(s.aim.zone)
      if (s.aim.charged) charged = true
    }
    if (actions.includes('e')) await p.mouse.wheel(0, 100)
    const blocking = !!input.guard
    if (guard !== blocking) {
      if (blocking) await p.mouse.down({ button: 'right' })
      else await p.mouse.up({ button: 'right' })
      guard = blocking
    }
    await key('w', input.z > 0.28)
    await key('a', input.x < -0.5)
    await key('d', input.x > 0.5)
    if (actions.includes(' ')) await p.keyboard.press('Space')
    if (
      top &&
      feet &&
      !guard &&
      !actions.includes('e') &&
      (opening || (actions.includes('f') && i - prior >= 6))
    ) {
      const mode = opening ? 0 : clicks % 3
      const height = [0.88, 0.52, 0.17][mode],
        dx = clicks % 2 ? 0.2 : -0.2
      const H = feet.y - top.y
      await p.mouse.move(
        Math.round(feet.x + (top.x - feet.x) * height + dx * H),
        Math.round(feet.y - height * H),
      )
      if (opening) {
        for (let j = 0; j < 8; j++) await frame()
        await p.mouse.down()
        for (let j = 0; j < 17; j++) await frame()
        await p.mouse.up()
        opening = false
      } else {
        await p.mouse.down()
        await p.mouse.up()
      }
      clicks++
      prior = i
    }
    await frame()
    if (!film && i % 41 === 0)
      await p.screenshot({ path: out + '/battle' + String(i).padStart(4, '0') + '.jpg' })
  }
  console.log({
    clicks,
    used: [...used],
    charged,
    win: s.win,
    hp: s.hp,
    round: s.round,
    time: s.time,
    parries: s.parries,
    dodges: s.dodges,
  })
  assert.deepEqual(errors, [])
  assert.ok(s.win && charged && used.size === 3)
} finally {
  if (ff) {
    ff.stdin.end()
    await once(ff, 'exit')
  }
  await browser?.close()
  await server.close()
}
