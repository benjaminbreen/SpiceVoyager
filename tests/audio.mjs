import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1024, height: 740 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
try {
  // Load the same sampler as the game without starting a WebGL render loop.
  await page.goto('http://127.0.0.1:5178/sun.svg')
  const names = await page.evaluate(async () => {
    const c = new OfflineAudioContext(2, 1, 44100)
    const buffer = await (await fetch('/art/instruments.mp3')).arrayBuffer()
    window.samples = { instruments: await c.decodeAudioData(buffer) }
    const { tracks } = await import('/src/score.js')
    return Object.keys(tracks)
  })
  for (const name of names) {
    const { peak, rms, pcm } = await page.evaluate(
      async ({ name, exportAudio }) => {
        const { Music, bar, trackLevel } = await import('/src/music.js')
        const { tracks } = await import('/src/score.js')
        const part = tracks[name]
        const count = part.tune?.length || 4
        const duration = (part.tune?.[0].length ?? 8) * part.pulse * count
        const c = new OfflineAudioContext(2, Math.ceil(duration * 44100), 44100)
        const music = new Music(c, c.destination, window.samples)
        const channel = c.createGain()
        channel.gain.value = trackLevel(name)
        channel.connect(music.input)
        let t = 0
        for (let i = 0; i < count; i++) t += bar(channel, window.samples, name, i, t)
        const buffer = await c.startRendering()
        let peak = 0,
          sum = 0,
          pcm = ''
        for (let ch = 0; ch < 2; ch++) {
          for (const sample of buffer.getChannelData(ch)) {
            peak = Math.max(peak, Math.abs(sample))
            sum += sample * sample
          }
        }
        if (exportAudio) {
          const stereo = new Int16Array(buffer.length * 2)
          for (let ch = 0; ch < 2; ch++) {
            const samples = buffer.getChannelData(ch)
            for (let i = 0; i < buffer.length; i++) stereo[i * 2 + ch] = samples[i] * 32767
          }
          const bytes = new Uint8Array(stereo.buffer)
          for (let i = 0; i < bytes.length; i += 24000)
            pcm += btoa(String.fromCharCode(...bytes.subarray(i, i + 24000)))
        }
        return { peak, rms: Math.sqrt(sum / (2 * buffer.length)), pcm }
      },
      { name, exportAudio: process.argv.includes('--export') },
    )
    console.log(name, 'peak', peak.toFixed(3), 'RMS', rms.toFixed(3))
    if (pcm) writeFileSync('/private/tmp/monsoon-' + name + '.pcm', Buffer.from(pcm, 'base64'))
    assert.ok(peak < 0.95 && rms > 0.01 && rms < 0.14)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
