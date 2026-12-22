import { chromium } from 'playwright'
import { createServer, loadEnv } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const live = process.argv.includes('--live')
const phone = process.argv.includes('--phone')
const out = 'playtests/parley'
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 5292, hmr: false },
  logLevel: 'error',
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
  const p = await browser.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 800 } },
  )
  p.setDefaultTimeout(25000)
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.message)
  })
  await p.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
    localStorage.setItem('monsoon.settings', JSON.stringify({ sound: 0, quality: 'Light' }))
    window.clock = 0
  })
  const shot = async (name) => {
    await p.evaluate(() => draw((window.clock += 66)))
    await p.waitForTimeout(250)
    await p.screenshot({ path: out + '/' + (phone ? 'phone-' : '') + name + '.jpg', quality: 91 })
  }
  const click = async (op) => {
    const b = p.locator('[data-p="' + op + '"]:visible').first()
    if (phone) await b.tap()
    else await b.click()
  }
  const state = () => p.evaluate(() => preview.game.s)
  const enter = async () => {
    await p.waitForFunction(() => window.preview && window.draw && preview.panel === 'parley')
    await p.evaluate(() => draw(0))
    await p.locator('#words,.lineState').first().waitFor()
    assert.equal(await p.evaluate(() => localStorage.getItem('monsoon.v1')), null)
  }
  const url = server.resolvedUrls.local[0] + '?practice=botica'
  const send = async (line) => {
    await p.locator('#words').fill(line)
    if (phone) await p.locator('.lineIn button').tap()
    else await p.locator('#words').press('Enter')
  }
  let posted = [],
    offline = !live,
    hold,
    release
  if (!live)
    await p.route('**/api/parley', async (route) => {
      if (route.request().method() === 'GET')
        return route.fulfill({ json: { enabled: !offline, model: 'fixture', locked: false } })
      const body = route.request().postDataJSON()
      posted.push(body)
      if (hold) await hold
      return route.fulfill({
        json: {
          turn: {
            speech: 'I can spare thirteen silver today. <b>test</b>',
            appraisal: 'weigh',
            trust: 0,
            feeling: 'relief',
            memory: 'a pearl',
            offer: { give: 'none', giveCount: 0, take: 'pearl', takeCount: 1, pay: 13, days: 2 },
            dispatch: {
              recipient: body.context.correspondents[0].id,
              subject: 'pearl',
              opinion: 1,
              claim: 'A pearl on the counter.',
            },
          },
        },
      })
    })
  await p.goto(url)
  await enter()
  const initial = await state()
  const owned = Object.keys(initial.bourse.stones).find((t) => initial.bourse.stones[t].owner === 'you')
  assert.ok(owned)
  if (!live) assert.ok(await p.locator('.lineState').isVisible())
  await shot('counter')
  await click('inspect')
  assert.equal(initial.bourse.stones[owned].kind, 'bezoar')
  assert.match(await p.locator('.counter').innerText(), /Bezoar of/)
  assert.doesNotMatch(await p.locator('.counter').innerText(), /star|motif|Stone [A-L]\b/i)
  await click('blow')
  await click('weigh')
  assert.deepEqual((await state()).bourse.stones[owned].found, ['blow', 'weigh'])
  assert.match(await p.locator('.counter').innerText(), /on the balance/)
  await shot('study')
  if (!live) {
    // Water changes the stone for good, so the first press only warns.
    await click('steep')
    assert.ok(!(await state()).bourse.stones[owned].steeped)
    assert.match(await p.locator('.counterNotice').innerText(), /Warm water/)
    await click('steep')
    assert.equal((await state()).bourse.stones[owned].steeped, true)
    assert.equal(await p.locator('[data-p=steep]').count(), 0)
    await click('stock')
    await click('price-pearl')
    await click('settle')
    assert.equal((await state()).bag.pearl, 1)
    offline = false
    await p.reload()
    await enter()
    assert.equal((await state()).bourse.stones[owned].steeped, true)
  } else {
    await click('talk')
    if (await p.locator('#playCode').count())
      await p.locator('#playCode').fill(loadEnv('development', '.', ['MONSOON_PLAY_CODE']).MONSOON_PLAY_CODE)
  }
  await send('I have a pearl from Mannar. Will you buy just one today? Tell me your best offer in silver.')
  await p.waitForFunction(() => !document.querySelector('#words')?.disabled)
  const after = await state()
  if (after.bourse.turn !== 1) console.log(await p.locator('.counterNotice').textContent())
  assert.equal(after.bourse.turn, 1)
  assert.equal(
    after.bourse.people['1-0'].history.at(-1).player,
    'I have a pearl from Mannar. Will you buy just one today? Tell me your best offer in silver.',
  )
  const host = after.bourse.people['1-0']
  console.log(live ? 'OpenAI' : 'Fixture', host.history.at(-1), host.offer)
  await shot(live ? 'live' : 'offer')
  if (live && host.offer?.pay > 0 && host.offer.take === 'pearl' && host.offer.takeCount === 1) {
    await send(
      'Would you pay ' +
        (host.offer.pay + 1) +
        ' instead? The money goes to the men who hauled up the divers. I will accept your first offer if you cannot.',
    )
    await p.waitForFunction(() => !document.querySelector('#words')?.disabled)
    const revised = await state()
    if (revised.bourse.turn !== 2) console.log(await p.locator('.counterNotice').textContent())
    assert.equal(revised.bourse.turn, 2)
    Object.assign(host, revised.bourse.people['1-0'])
    console.log('Counteroffer', host.history.at(-1), host.offer)
    await shot('negotiation')
  }
  if (!live) {
    assert.equal(posted.length, 1)
    assert.equal(posted[0].context.focus, owned)
    assert.equal(await p.locator('.lastWord b').count(), 0)
    assert.equal(after.bourse.people[host.links[0]].heard.length, 1)
    await click('promise')
    await p.reload()
    await enter()
    assert.ok((await state()).bourse.people['1-0'].offer.signed)
    await click('settle')
    const paid = await state()
    assert.equal(paid.coins, after.coins + 13)
    assert.equal(paid.bag.pearl, undefined)
    await click('book')
    assert.match(await p.locator('.scroll').innerText(), /Settled in full/)
    await click('talk')
    hold = new Promise((resolve) => {
      release = resolve
    })
    await send('This answer arrives too late.')
    await p.waitForFunction(() => document.querySelector('#words').disabled)
    await click('leave')
    release()
    await p.waitForTimeout(250)
    assert.equal((await state()).bourse.turn, 1)
    assert.equal(await p.evaluate(() => preview.panel), '')
    await p.keyboard.press('e')
    await enter()
    await click('normal')
    assert.equal(await p.evaluate(() => preview.panel), 'host')
    await p.locator('[data-a=parley]').first().click()
    await enter()
    await click('book')
    await p.locator('.counter [data-a=track-stall-1]').first().click()
    assert.equal((await state()).goal, 'stall-1')
    assert.equal((await state()).room, null)
    await p.evaluate(async () => {
      const { ports } = await import('/src/world.js')
      Object.assign(preview.game.s, ports[1].market)
      preview.game.press('e')
    })
    await enter()
    assert.match(await p.locator('.counter h2').textContent(), /Rosa/)
    await shot('market')
    await click('normal')
    assert.equal(await p.evaluate(() => preview.panel), 'market')
    await p.keyboard.press('Escape')
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(() => preview.panel), 'pause')
    await p.locator('[data-a=new-ledger]').click()
    await p.locator('[data-a=fresh-ledger]').click()
    await enter()
    assert.equal((await state()).bourse.turn, 0)
    assert.equal((await state()).bag.pearl, 2)
    assert.notEqual((await state()).seed, initial.seed)
  } else {
    if (host.offer?.pay > 0 && host.offer.take === 'pearl' && host.offer.takeCount === 1) {
      await click('settle')
      assert.equal((await state()).coins, after.coins + host.offer.pay)
      await p.reload()
      await enter()
      assert.equal((await state()).bag.pearl, 1)
      assert.ok((await state()).bourse.people['1-0'].memory)
      console.log('Live exchange persisted')
    }
  }
  assert.deepEqual(errors, [])
  console.log('Private trade UI passed', phone ? 'phone' : 'desktop')
} finally {
  await browser?.close()
  await server.close()
}
