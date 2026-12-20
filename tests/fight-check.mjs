import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const film = process.argv.includes('--film')
const name = process.argv[2] || 'road'
assert.match(name, /^[a-zA-Z0-9_-]+$/)
const out = 'playtests/' + name
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5237, hmr: false },
  logLevel: 'error',
})
await server.listen()
let b, ff
try {
  b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const phone = process.argv.includes('--phone')
  const p = await b.newPage({
    viewport: phone ? { width: 844, height: 390 } : { width: 1120, height: 630 },
    hasTouch: phone,
    isMobile: phone,
  })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(-300))
      errors.push(m.text())
    }
  })
  p.setDefaultTimeout(12000)
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => (fn.name === 'frame' ? ((window.draw = fn), 0) : raf(fn))
    window.clock = 0
    localStorage.setItem('monsoon.settings', JSON.stringify({ sound: 0 }))
  })
  // Practice and reset are checked through the real menu. Use the lab for the full run.
  const url = server.resolvedUrls.local[0]
  await p.goto(url + '?lab=fight&seed=9')
  await p.waitForFunction(() => window.preview?.report && window.draw)
  await p.evaluate(() => {
    window.draw(0)
    document.querySelector('#playtest').shadowRoot.querySelector('#fold').click()
  })
  const shot = async (name) => p.screenshot({ path: out + '/' + name + '.jpg', quality: 88 })
  if (film) {
    await p.evaluate(() => (document.querySelector('#playtest').style.display = 'none'))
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
        '18',
        '-movflags',
        '+faststart',
        'screenshots/bandit-road.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
  }
  const frames = []
  for (let j = 0; j < (film ? 1080 : 360); j++) {
    const frame = await p.evaluate(
      (steps) => {
        for (let i = 0; i < steps; i++) draw((window.clock += 1000 / 30))
        const { view: v, game: g } = preview,
          c = g.fight
        const screen = (e) => {
          const q = v.project(e.x, e.y + 1, e.z)
          return [Math.round(q.x), Math.round(q.y), q.visible]
        }
        return {
          time: c.elapsed,
          round: c.round,
          hp: c.hp,
          foes: c.foes.map((e) => [e.mode, e.hp, ...screen(e)]),
          target: c.target ? screen(c.target) : null,
          me: screen(g.s),
          tag: c.flash ? c.msg : '',
          win: c.win,
          done: c.finished,
          parry: c.parries,
          dodge: c.evades,
        }
      },
      film ? 1 : 3,
    )
    if (film) {
      const image = await p.screenshot({ type: 'jpeg', quality: 92 })
      if (!ff.stdin.write(image)) await once(ff.stdin, 'drain')
    }
    frames.push(frame)
    if (!film && (j % 14 === 4 || [8, 11, 14, 16, 21, 24].includes(j) || frame.done))
      await shot('round' + String(j).padStart(3, '0'))
    if (frame.done) break
  }
  console.log(
    frames.at(-1),
    'target outside',
    frames.filter((f) => f.target && !f.target[2]).length,
    'player outside',
    frames.filter((f) => !f.me[2]).length,
  )
  await writeFile(out + '/fight.json', JSON.stringify(frames))
  assert.equal(frames.at(-1).win, true)
  assert.ok(
    frames.every((f) => f.me[2]),
    'Player left the frame',
  )
  assert.ok(
    frames.filter((f) => f.target && !f.target[2]).length < frames.length * 0.02,
    'Lost lock-on framing',
  )
  assert.deepEqual(errors, [])
} finally {
  if (ff) {
    ff.stdin.end()
    await once(ff, 'exit')
  }
  await b?.close()
  await server.close()
}
