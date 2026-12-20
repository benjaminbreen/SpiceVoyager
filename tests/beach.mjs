import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const film = process.argv.includes('--film'),
  phone = process.argv.includes('--phone')
const out = 'playtests/' + (phone ? 'beach-phone' : 'beach')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5274, hmr: false },
  logLevel: 'error',
})
await server.listen()
let b, ff
try {
  b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await b.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
      : { viewport: { width: 1184, height: 666 } },
  )
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.stack)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (errors.length < 2) console.log(m.text().slice(-1700))
      errors.push(m.text().slice(-160))
    }
  })
  p.setDefaultTimeout(18000)
  await p.addInitScript((phone) => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
    window.clock = 0
    localStorage.setItem(
      'monsoon.settings',
      JSON.stringify({ quality: phone ? 'Light' : 'Balanced', sound: 42, music: false }),
    )
  }, phone)
  await p.goto(server.resolvedUrls.local[0] + '?practice=beach')
  await p.waitForFunction(() => window.preview && window.draw)
  await p.evaluate(() => {
    window.events = []
    window.audioEvents = []
    const g = preview.game,
      emit = g.emit
    g.emit = (k, v) => {
      if (k === 'splash') events.push(v.kind)
      if (['step', 'splash', 'jump', 'land'].includes(k))
        audioEvents.push({ k, v, time: g.s.time, speed: g.speed })
      emit(k, v)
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
        '19',
        '-movflags',
        '+faststart',
        out + '/video.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
  const run = async (n, label) => {
    for (let j = 0; j < n; j++) {
      await p.evaluate(() => draw((window.clock += 1000 / 30)))
      if (ff && !ff.stdin.write(await p.screenshot({ type: 'jpeg', quality: 92 })))
        await once(ff.stdin, 'drain')
    }
    if (!label) return
    const report = await p.evaluate(() => {
      const { s, swimming, wading, prints, kick } = preview.game
      return {
        swimming,
        wading,
        y: s.y,
        prints: prints.length,
        kick,
        events: [...new Set(events)],
        sound: preview.sound.ctx?.state,
      }
    })
    console.log(label, JSON.stringify(report))
    await p.screenshot({ path: out + '/' + label + '.jpg', quality: 94 })
    assert.equal(errors.length, 0)
    return report
  }
  if (process.argv.includes('--survey')) {
    const { mkdir } = await import('node:fs/promises')
    await mkdir('playtests/bays', { recursive: true })
    for (const [x, z, yaw] of [
      [25, 38.5, 3.5],
      [33, 41.25, 3.67],
      [40, 44.75, 2.9],
      [52, 40.25, 2.72],
      [66, 36, 3.65],
      [83, 75.75, 2.85],
      [98, 70.5, 2.84],
      [134, 67, 3.8],
      [148, 71.75, 2.72],
      [170, 76, 2.86],
      [218, 33, 3.4],
      [236, 47.25, 2.56],
    ]) {
      await p.evaluate(
        ([x, z, yaw]) => {
          Object.assign(preview.game.s, { x, z, yaw, heading: yaw, y: 0.9 })
          preview.view.wasMenu = true
          draw((window.clock += 1000 / 30))
        },
        [x, z, yaw],
      )
      await p.screenshot({ path: 'playtests/bays/' + x + '.jpg' })
    }
  } else {
    const stick = phone ? await p.locator('#stick').boundingBox() : null
    const forward = async (on) => {
      if (!phone) return on ? p.keyboard.down('w') : p.keyboard.up('w')
      if (!on) return p.mouse.up()
      await p.mouse.move(stick.x + stick.width / 2, stick.y + stick.height / 2 - 34)
      await p.mouse.down()
    }
    await run(14, 'start')
    await forward(true)
    await run(17, 'wet')
    await run(11, 'wade')
    await run(13, 'waist')
    const floating = await run(24, 'swim')
    assert.ok(floating.swimming)
    if (phone) await p.tap('[data-k=" "]')
    else await p.keyboard.press('Space')
    const fast = await run(7, 'kick')
    assert.ok(fast.kick > 0)
    await run(12)
    await forward(false)
    await run(29, 'tread')
    if (phone) await p.tap('[data-k=q]')
    else await p.keyboard.press('q')
    await run(25, 'back')
    await forward(true)
    await run(58, 'return')
    const home = await run(44, 'footprints')
    await forward(false)
    assert.ok(!home.swimming && home.y > 0)
    for (const k of ['entry', 'step', 'stroke', 'kick']) assert.ok(home.events.includes(k))
    assert.equal(home.sound, 'running')
    const audio = await p.evaluate(async (film) => {
      await preview.sound.ready
      const { Foley } = await import('/src/foley.js')
      const frames = Math.ceil((window.clock / 1000 + 0.15) * 44100)
      const c = new OfflineAudioContext(2, frames, 44100)
      const samples = preview.sound.samples,
        noise = preview.sound.foley.noise
      const master = c.createGain(),
        bed = c.createGain()
      master.gain.value = 0.79
      bed.gain.value = 0.173
      master.connect(c.destination)
      bed.connect(c.destination)
      const ocean = c.createBufferSource()
      ocean.buffer = samples.surf
      ocean.loop = true
      ocean.connect(bed)
      ocean.start(0, 6)
      const fx = new Foley(c, master, noise, samples)
      // Replay the same game events on the simulation clock, independent of capture speed.
      const groups = new Map()
      for (const e of audioEvents) {
        const t = Math.round(e.time * 60) / 60
        if (!groups.has(t)) groups.set(t, [])
        groups.get(t).push(e)
      }
      for (const [t, list] of groups)
        c.suspend(t).then(() => {
          for (const e of list) fx.fire(e.k, e.v, { speed: e.speed, surface: 'sand' })
          c.resume()
        })
      const buffer = await c.startRendering()
      const stereo = new Int16Array(buffer.length * 2)
      let peak = 0,
        sum = 0,
        pcm = ''
      for (let j = 0; j < 2; j++) {
        const a = buffer.getChannelData(j)
        for (let i = 0; i < a.length; i++) {
          peak = Math.max(peak, Math.abs(a[i]))
          sum += a[i] ** 2
          stereo[i * 2 + j] = Math.max(-1, Math.min(1, a[i])) * 32767
        }
      }
      if (film) {
        const bytes = new Uint8Array(stereo.buffer)
        for (let i = 0; i < bytes.length; i += 24000)
          pcm += btoa(String.fromCharCode(...bytes.subarray(i, i + 24000)))
      }
      return { peak, rms: Math.sqrt(sum / stereo.length), pcm }
    }, film)
    console.log('Shore mix peak', audio.peak, 'RMS', audio.rms)
    assert.ok(audio.peak < 1 && audio.rms > 0.001)
    if (film) {
      await writeFile(out + '/audio.pcm', Buffer.from(audio.pcm, 'base64'))
      ff.stdin.end()
      assert.equal((await once(ff, 'exit'))[0], 0)
      ff = null
      const mux = spawn(
        'ffmpeg',
        [
          '-v',
          'error',
          '-y',
          '-i',
          out + '/video.mp4',
          '-f',
          's16le',
          '-ar',
          '44100',
          '-ac',
          '2',
          '-i',
          out + '/audio.pcm',
          '-c:v',
          'copy',
          '-c:a',
          'aac',
          '-b:a',
          '192k',
          '-shortest',
          '-movflags',
          '+faststart',
          'screenshots/beach.mp4',
        ],
        { stdio: 'inherit' },
      )
      assert.equal((await once(mux, 'exit'))[0], 0)
    }
    assert.deepEqual(errors, [])
  }
} finally {
  if (ff) {
    ff.stdin.end()
    await once(ff, 'exit')
  }
  await b?.close()
  await server.close()
}
