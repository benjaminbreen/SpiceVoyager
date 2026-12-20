// Run a repeatable camera test and a separate live frame pacing sample.
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const args = process.argv.slice(2)
const option = (key, def) => args.find((a) => a.startsWith('--' + key + '='))?.split('=')[1] ?? def
const mobile = args.includes('--phone'),
  safari = args.includes('--webkit')
const preset = option('quality', mobile ? 'Light' : 'Balanced')
const frames = Number(option('frames', '90'))
const name = option('name', 'latest')
assert.ok(['Light', 'Balanced', 'Fine'].includes(preset))
assert.ok(Number.isSafeInteger(frames) && frames >= 0)
assert.match(name, /^[a-zA-Z0-9_-]+$/)
const out = 'playtests/' + name
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5212, hmr: false },
  logLevel: 'error',
})
await server.listen()
let browser
try {
  browser = safari
    ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
    : await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage(
    mobile
      ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
      : { viewport: { width: 1120, height: 630 } },
  )
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message, e.stack)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(-600))
    }
  })
  page.setDefaultTimeout(60000)
  await page.addInitScript((quality) => {
    localStorage.setItem('monsoon.settings', JSON.stringify({ quality, sound: 0, music: false }))
    window.liveRAF = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => {
      if (fn.name === 'frame') {
        window.nextFrame = fn
        return 0
      }
      return window.liveRAF(fn)
    }
  }, preset)
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'load' })
  await page.waitForFunction(() => window.preview && window.nextFrame)
  const stats = await page.evaluate(
    async ({ frames, preset, work }) => {
      const { view, start } = preview

      start(false)
      const { game } = preview,
        s = game.s
      const sea = view.scene.getObjectByName('Sea')
      const r = view.r
      const gl = r.getContext()
      const dbg = gl.getExtension('WEBGL_debug_renderer_info')
      const adapter = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
      function stage() {
        Object.assign(s, {
          x: 17,
          z: -34,
          y: 0,
          port: -1,
          seed: 5,
          time: 2,
          yaw: 0.35,
          heading: 0.35,
          wind: 0.37,
        })
        s.ship.day = 0
        view.wasMenu = true
        view.zoom = 0.9
        view.pitch = 0.27
        game.speed = 11
      }
      stage()
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true }))
      let time = 0
      window.nextFrame(0)
      // Allow one 60 Hz tick for the first interpolation interval.
      let stops = 0,
        snaps = 0,
        waterStops = 0,
        clockError = 0,
        moves = [],
        previous
      for (let i = 1; i <= 38; i++) {
        time += 1000 / 120
        window.nextFrame(time)
        const b = view.ship.position,
          grid = sea.position,
          clock = sea.material.uniforms.time.value
        if (previous && i > 2) {
          const step = Math.hypot(previous.x - b.x, previous.z - b.z)
          moves.push(step)
          if (step < 0.00001) stops++
          if (clock === previous.clock) waterStops++
          clockError = Math.max(clockError, Math.abs(clock - previous.clock - 1 / 120))
          if (previous.grid.distanceTo(grid) > 0.5) snaps++
        }
        previous = { x: b.x, z: b.z, clock, grid: grid.clone() }
      }
      const report = {
        adapter,
        preset,
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
        stops,
        snaps,
        waterStops,
        clockError,
        maxMove: Math.max(...moves),
        minMove: Math.min(...moves),
      }
      console.log('Cadence', report)
      window.pose = async (shot) => {
        stage()
        const poses = {
          harbor: [-12, -25, -0.69, 0.39, 0, 1],
          blue: [28, -57, 0.61, 0.14, 0, 1],
          sunset: [56, -59, 0.76, 0.15, 0.3, 1],
          moon: [56, -59, 0.77, 0.18, 0.5, 1],
          rain: [24, -39, -0.34, 0.23, 0, 27],
        }
        const [x, z, yaw, pitch, day, seed] = poses[shot]
        Object.assign(s, { x, z, yaw, heading: yaw - 0.26, seed, time: shot === 'rain' ? 35 : 4 })
        s.ship.day = day
        view.pitch = pitch
        view.t = 4
        const config = JSON.parse(localStorage.getItem('monsoon.settings'))
        for (let i = 0; i < 5; i++) view.render(game, 1 / 60, false, config)
        return r.domElement.toDataURL('image/png').split(',')[1]
      }
      if (!frames) return report
      // A headless browser can itself cap RAF at 30 Hz. Sample its idle
      // cadence separately so a cap is distinguishable from GPU stalls.
      const idle = []
      for (let i = 0; i < 26; i++) idle.push(await new Promise(window.liveRAF))
      const intervals = idle
        .slice(5)
        .map((t, i) => t - idle[i + 4])
        .sort((a, b) => a - b)
      report.idleMedianMs = Number(intervals[10].toFixed(2))
      // Use unmodified display timestamps here. No GPU readbacks or screenshots during this run.
      const delta = [],
        cpu = [],
        draws = [],
        tris = []
      let last
      stage()
      r.info.autoReset = false
      for (let i = 0; i < frames + 12; i++) {
        const stamp = await new Promise(window.liveRAF)

        const ms = stamp - (last ?? stamp)
        time += ms
        r.info.reset()
        const begin = performance.now()
        window.nextFrame(time)
        if (i >= 12) {
          cpu.push(performance.now() - begin)
          delta.push(ms)
          draws.push(r.info.render.calls)
          tris.push(r.info.render.triangles)
        }
        last = stamp
      }
      r.info.autoReset = true
      const pct = (a, p) => Number([...a].sort((a, b) => a - b)[Math.floor((a.length - 1) * p)].toFixed(2))
      // Independent throughput check. Drain the GPU once per batch. This
      // measures the rendering workload, not the refresh rate of the display.
      if (work) {
        const batches = [],
          pixel = new Uint8Array(4)
        stage()
        for (let j = 0; j < 8; j++) {
          const start = performance.now()
          for (let k = 0; k < 10; k++) window.nextFrame((time += 1000 / 60))
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
          if (j) batches.push((performance.now() - start) / 10)
        }
        report.medianBatchMsPerFrame = pct(batches, 0.5)
      }
      return {
        ...report,
        frames,
        medianMs: pct(delta, 0.5),
        p95Ms: pct(delta, 0.95),
        p99Ms: pct(delta, 0.99),
        jsP95: pct(cpu, 0.95),
        framesOver33ms: delta.filter((v) => v > 33.5).length,
        draws: pct(draws, 0.5),
        triangles: pct(tris, 0.5),
        samples: delta,
      }
    },
    { frames, preset, work: args.includes('--work') },
  )
  const { samples, ...summary } = stats
  console.log(summary)
  const compare = option('compare', '')
  if (compare) {
    assert.match(compare, /^[a-zA-Z0-9_-]+$/)
    const prev = JSON.parse(await readFile('playtests/' + compare + '/timing.json', 'utf8'))
    for (const key of ['adapter', 'width', 'height', 'preset'])
      assert.equal(prev[key], stats[key], 'Different ' + key)
    console.table(
      ['stops', 'waterStops', 'snaps', 'medianMs', 'p95Ms', 'p99Ms', 'jsP95', 'draws', 'triangles'].map(
        (metric) => ({ metric, before: prev[metric], after: stats[metric] }),
      ),
    )
  }
  await writeFile(out + '/timing.json', JSON.stringify(stats, null, 2))
  if (!args.includes('--quick'))
    for (const shot of ['harbor', 'blue', 'sunset', 'moon', 'rain']) {
      const img = await page.evaluate((shot) => window.pose(shot), shot)
      await writeFile(out + '/' + shot + '.png', Buffer.from(img, 'base64'))
    }
  assert.deepEqual(errors, [])
  if (!args.includes('--baseline')) {
    assert.equal(stats.snaps, 0, 'Grid jumped across the camera')
    assert.equal(stats.stops + stats.waterStops, 0, 'Repeated poses at 120 Hz')
    assert.ok(stats.clockError < 0.00001, 'Uneven shader clock')
    assert.ok(stats.maxMove < stats.minMove * 1.28, 'Uneven displacement')
  }
} finally {
  await browser?.close()
  await server.close()
}
