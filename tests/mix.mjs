import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1152, height: 800 }, hasTouch: true })
const errors = []
page.on('pageerror', e => { errors.push(e.message); console.error(e) })
page.on('console', m => { if (m.text().startsWith('Audio unavailable')) errors.push(m.text()) })
const act = a => page.click('[data-a="' + a + '"]:visible')
const field = name => '[data-field="' + name + '"]'
const track = name => page.waitForFunction(name => preview.sound.music?.name === name, name, {timeout: 10000})
const record = process.argv.includes('--record')
try {
  await page.goto('http://127.0.0.1:5178')
  await page.tap('#start h1')
  await track('original')
  await act('settings')
  await page.evaluate(() => preview.sound.ready)
  assert.equal(await page.evaluate(() => Object.keys(preview.sound.samples).length), 4)
  await track('original')
  await page.screenshot({path:'/private/tmp/monsoon-settings.png'})
  await page.selectOption(field('soundtrack'), 'sail')
  await track('sail')
  await page.fill(field('effectsLevel'), '0')
  await page.waitForFunction(() => preview.sound.effectsLevel.gain.value < 0.001)
  await page.reload()
  await page.tap('[data-a="settings"]:visible')
  await track('sail')
  assert.equal(await page.inputValue(field('effectsLevel')), '0')
  assert.equal(await page.inputValue(field('soundtrack')), 'sail')
  await page.fill(field('effectsLevel'), '82')
  await page.uncheck(field('music'))
  await page.waitForFunction(() => preview.sound.musicLevel.gain.value < 0.001)
  await page.check(field('music'))
  await page.selectOption(field('soundtrack'), 'auto')
  await track('original')
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:'/private/tmp/monsoon-settings-phone.png'})
  await page.setViewportSize({width:800,height:600})
  await act('close')
  await act('new')
  await page.evaluate(() => {
    Object.assign(preview.game.s, {time:0, seed:1})
    const sound = preview.sound
    const meter = window.meter = sound.ctx.createAnalyser()
    meter.fftSize = 8192
    sound.master.connect(meter)
    window.peak = () => {
      const data = new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(data)
      return Math.max(...data)
    }
  })
  await track('mannar')
  await page.waitForFunction(() => window.peak() > 0.02)
  if (record) {
    await page.evaluate(() => {
      const stream = preview.sound.ctx.createMediaStreamDestination()
      preview.sound.master.connect(stream)
      const recorder = new MediaRecorder(stream.stream)
      const chunks = []
      recorder.ondataavailable = e => chunks.push(e.data)
      window.stopMix = () => new Promise(resolve => {
        recorder.onstop = () => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob(chunks))
        }
        recorder.stop()
      })
      recorder.start()
    })
    await page.keyboard.down('w')
    await page.waitForTimeout(1600)
    await page.keyboard.press('Space')
    await page.waitForTimeout(1350)
    await page.keyboard.up('w')
    await page.keyboard.press('Shift')
    await page.waitForTimeout(1100)
    await page.keyboard.press('f')
    await page.waitForTimeout(1700)
  }
  await page.evaluate(() => Object.assign(preview.game.s, {port: -1, x:0, z:-30, y:0, time:0}))
  await track('sail')
  await page.keyboard.press('Space')
  if (record) await page.waitForTimeout(3600)
  await page.evaluate(() => { preview.game.s.time = 24 })
  await track('storm')
  if (record) await page.waitForTimeout(3600)
  await page.evaluate(async () => {
    const {welcome, startDive} = await import('/src/work.js')
    const g = preview.game
    Object.assign(g.s, {port:0, x:0, z:5, time:0})
    welcome(g, 0)
    startDive(g)
  })
  await track('dive')
  await page.keyboard.press('Space')
  if (record) {
    await page.keyboard.down('w')
    await page.waitForTimeout(2800)
    await page.keyboard.up('w')
    writeFileSync('/private/tmp/monsoon-mix.webm', Buffer.from(await page.evaluate(() => stopMix()), 'base64'))
  }
  await page.keyboard.press('r')
  await track('house')
  await page.evaluate(() => { preview.sound.cfg.sound = 0; preview.sound.update() })
  await page.waitForFunction(() => window.peak() < 0.00001)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.waitForFunction(() => preview.sound.ctx.state === 'suspended')
  assert.deepEqual(errors, [])
  console.log('Recording decode, music selection, scene transitions, master mute and suspension passed')
} finally {
  await browser.close()
}
