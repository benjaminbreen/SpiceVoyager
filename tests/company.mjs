import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5359, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const out = 'playtests/company'
await mkdir(out, { recursive: true })
try {
  for (const [kind, width, height] of [
    ['desktop', 1260, 794],
    ['phone', 390, 844],
    ['wide', 844, 390],
  ]) {
    if (process.argv[2] && kind !== process.argv[2]) continue
    const phone = kind !== 'desktop'
    const p = await browser.newPage({ viewport: { width, height }, isMobile: phone, hasTouch: phone })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.stack)
    })
    p.setDefaultTimeout(10500)
    await p.addInitScript((kind) => {
      localStorage.setItem(
        'monsoon.settings',
        JSON.stringify({
          layout: kind === 'phone' ? 'helm' : 'astrolabe',
          helmFirst: 1,
          astrolabeFirst: 1,
          tone: kind === 'phone' ? 'dark' : 'light',
          music: false,
          sound: 0,
          quality: 'Light',
        }),
      )
      const raf = requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
      let ms = 0
      window.step = (n = 1) => {
        while (n--) draw((ms += 1000 / 60))
      }
    }, kind)
    await p.route('**/api/parley', (r) =>
      r.fulfill({
        json:
          r.request().method() === 'GET'
            ? { enabled: false }
            : { turn: { speech: 'It was a hard crossing.', memory: 'I remember.', trust: 1, raise: 2 } },
      }),
    )
    await p.goto(server.resolvedUrls.local[0] + '?port=' + (kind === 'wide' ? 'goa' : 'madras') + '&stall=0')
    await p.waitForFunction(() => window.preview && window.draw)
    await p.evaluate(() => step(3))
    const click = async (k) => {
      const el = p.locator(/^[#.[]/.test(k) ? k : '[data-a="co:' + k + '"]').first()
      await (phone ? el.tap() : el.click())
      await p.evaluate(() => step(2))
    }
    const shot = async (tag) => {
      await p.waitForTimeout(340)
      await p.screenshot({ path: out + '/' + kind + '-' + tag + '.jpg', quality: 91 })
      const overflow = await p.evaluate(() =>
        [...document.querySelectorAll('.paper,.crewSheet,.companyBook')].some(
          (n) => n.scrollWidth - n.clientWidth > 2,
        ),
      )
      assert.equal(overflow, false, kind + ' / ' + tag)
    }
    await shot('hud')
    await click(kind === 'phone' ? '#papersCall' : '.asOrbit [data-a="co:offers"]')
    await shot('offers')
    const talk = async () => {
      await p.locator('.parleyNote summary').click()
      await p.locator('#captainTalk input').fill('Will you pay two more?')
      await p.locator('#captainTalk button').click()
      await p.locator('.parleyNote p').filter({ hasText: 'hard crossing' }).waitFor({ state: 'attached' })
    }
    if (!phone) {
      await talk()
      assert.equal(
        await p.evaluate(() => preview.game.s.company.captains[preview.game.book.selected].quote),
        2,
      )
    }
    assert.equal(await p.evaluate(() => preview.game.s.company.captains.length), 30)
    await click('[data-a^="co:accept:"][data-a$="-freight"]')
    await shot('signed')
    await click('list')
    assert.equal(await p.locator('.skipper').count(), 30)
    await click('crew')
    await shot('crew')
    for (const pet of ['parrot', 'monkey']) {
      await click('pet:' + pet)
      await shot(pet)
      await click('feed:' + pet)
      await click('feed:' + pet)
      await click('crew')
    }
    await click('deck')
    await shot('aboard')
    const people = await p.evaluate(() => preview.game.s.company.crew)
    assert.equal(people.length, 2)
    await click('crew')
    await click('focus:' + people[0].key)
    await click('part:' + people[0].key)
    await click('[data-a^="co:meet:"]')
    await click('[data-a^="co:share:"]')
    await click('[data-a^="co:invite:"]')
    if (!phone) {
      await talk()
      assert.equal(await p.evaluate(() => preview.game.s.company.crew[1].loyalty), 2)
    }
    await click('crew')
    await click('deck')
    await shot('human')
    const z = await p.evaluate(() => preview.game.onDeck.z)
    if (!phone) await p.keyboard.down('w')
    else await click('bow')
    await p.evaluate(() => step(5))
    if (!phone) await p.keyboard.up('w')
    assert.ok((await p.evaluate(() => preview.game.onDeck.z)) > z)
    await click('list')
    await click('crew')
    await click('focus:' + people[1].key)
    await click('[aria-label=Close]')
    await p.evaluate(() => step(2))
    assert.equal(await p.evaluate(() => preview.game.s.company.crew.length), 2)
    if (!phone) {
      await p.evaluate(() => {
        preview.game.s.company.crew.length = 0
        preview.game.s.company.friends = {}
        preview.click('market')
        preview.click('parley')
        step(2)
      })
      // The port's merchant has a business ashore and does not sign on.
      assert.equal(await p.locator('[data-p=meal]').count(), 0)
      await p.evaluate(() => {
        preview.click('close')
        // Arul the boat builder has a ship's trade.
        preview.game.s.room = { id: 3, x: -1.85, z: -0.8, yaw: 0, heading: 0, side: 1 }
        preview.game.press('e')
        step(2)
      })
      await click('[data-a="parley"]')
      await click('[data-p=meal]')
      await click('[data-p=sign]')
      assert.equal(await p.evaluate(() => preview.game.s.company.crew.length), 1)
    }
    if (!phone) {
      await p.goto(server.resolvedUrls.local[0] + '?atlas')
      await p.waitForFunction(() => window.preview && window.draw)
      await click('[data-a="embark-8"]')
      await click('[data-a="start-atlas"]')
      await p.keyboard.press('n')
      await click('[data-a^="co:accept:"][data-a$="-news"]')
      await click('crew')
      await click('pet:parrot')
      await click('feed:parrot')
      await click('feed:parrot')
      const snapshot = await p.evaluate(() => preview.game.s.company)
      assert.equal(snapshot.jobs.length, 1)
      assert.equal(snapshot.crew.length, 1)
      await p.goto(server.resolvedUrls.local[0])
      await p.waitForFunction(() => window.preview && window.draw)
      await click('[data-a="continue"]')
      assert.deepEqual(await p.evaluate(() => preview.game.s.company), snapshot)
    }
    assert.deepEqual(errors, [])
    await p.close()
    console.log(kind, 'passed')
  }
} finally {
  await browser.close()
  await server.close()
}
