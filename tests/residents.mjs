import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { overseas } from '../src/gazetteer.js'
import { createServer } from 'vite'
const phone = process.argv.includes('--phone')
const out = 'playtests/residents' + (phone ? '-phone' : '')
await mkdir(out, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: phone ? 5276 : 5277, hmr: false },
  logLevel: 'error',
})
await server.listen()
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage(
    phone
      ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 760 } },
  )
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e.stack)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      if (errors.length < 3) console.error(m.text().slice(-850))
      errors.push(m.text())
    }
  })
  await p.addInitScript((light) => {
    localStorage.setItem(
      'monsoon.settings',
      JSON.stringify({ quality: light ? 'Light' : 'Balanced', music: false, sound: 0 }),
    )
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (f.name === 'frame' ? ((window.draw = f), 0) : raf(f))
    window.ms = 0
    window.advance = (n = 1) => {
      for (let j = 0; j < n; j++) draw((ms += 1000 / 60))
    }
  }, phone)
  await p.route('**/api/parley', (r) => r.fulfill({ json: { enabled: false } }))
  await p.goto(server.resolvedUrls.local[0] + '?port=mombasa')
  await p.waitForFunction(() => window.preview && window.draw)
  await p.evaluate(() => advance(2))
  // Exercise the actual rig, facial animation and both LOD switches for every
  // registered inhabitant. No prompts are sent and no saves are written.
  const named = await p.evaluate(async () => {
    const [{ actors }, { citizen, retire }] = await Promise.all([
      import('/src/factors.js'),
      import('/src/citizen.js'),
    ])
    const g = preview.view.people[0].actor.clone(false)
    for (const key in actors) {
      const npc = citizen(g, key)
      npc.distant(true, 0.2, 0.3, 0.54)
      npc.distant(false, 0.4, 0.6, 0.62)
      const { body, arms, legs, eyes, mouth } = npc.rig
      if (!body.visible || arms.length !== 2 || eyes.length !== 2 || legs.length !== 2) throw Error(key)
      npc.animate(0.75, 2, 0.51)
      const lip = mouth.geometry.attributes.position.array.slice()
      npc.animate(0.98, 3, 0, false, 0, 0, false, false, {
        dialog: { time: 0.42, length: 2.4, emotion: 'pride' },
      })
      if (!lip.some((v, i) => v !== mouth.geometry.attributes.position.array[i]))
        throw Error('No speech ' + key)
      g.updateMatrixWorld(true)
      npc.actor.traverseVisible((o) => {
        if (!o.matrixWorld.elements.every(Number.isFinite)) throw Error('Transform ' + key)
      })
      retire(npc)
    }
    if (g.children.length) throw Error('Character still attached')
    return Object.keys(actors).length
  })
  console.log('Animated residents', named)
  for (const { id, slug } of overseas) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(slug)) continue
    for (const mode of ['street', 'crowd', 'quay', 'portrait', 'garden']) {
      if (process.env.SHOTS && !process.env.SHOTS.split(',').includes(mode)) continue
      const result = await p.evaluate(
        async ({ id, mode }) => {
          const { game, view: v } = preview,
            s = game.s
          const { portPlan } = await import('/src/portPlan.js')
          const country = mode === 'garden'
          const plan = portPlan(id, country)
          const q = country ? plan.places[0] : plan.stops[1]
          Object.assign(s, {
            port: id,
            country,
            x: q.x,
            y: 1.36,
            z: q.z - 2.3,
            yaw: Math.PI,
            heading: Math.PI,
          })
          Object.assign(v, { wasMenu: true, reach: 0, overview: 0, zoom: 1, pitch: 0.15 })
          if (mode === 'quay') Object.assign(s, { x: 0, z: 5.4, yaw: Math.PI / 2, heading: Math.PI / 2 })
          v.t = 1.25
          advance(2)
          await new Promise((r) => setTimeout(r, 190))
          if (mode === 'crowd') {
            const n = v.remote.traffic[1].root
            const a = n.rotation.y + 0.45
            Object.assign(s, {
              x: n.position.x + Math.sin(a) * 2,
              z: n.position.z + Math.cos(a) * 2,
              yaw: -a,
              heading: -a,
            })
            v.zoom = 0.88
            v.wasMenu = true
          }
          if (mode === 'portrait')
            game.dialog = {
              market: false,
              time: 0.34 + 0.14 * (id % 5),
              length: 4,
              emotion: ['relief', 'pride', 'worry'][id % 3],
            }
          advance(2)
          const { calls, triangles } = v.r.info.render
          const stats = v.remote.traffic
            .filter((w) => w.root.visible)
            .map(({ root }) => {
              let triangles = 0,
                skins = 0
              root.traverseVisible((m) => {
                if (m.isMesh) triangles += (m.geometry.index?.count ?? 0) / 3
                if (m.isSkinnedMesh) skins++
              })
              return {
                dist: Math.hypot(s.x - root.position.x, s.z - root.position.z),
                near: root.userData.detailed,
                skins,
                triangles,
              }
            })
          const jpg = v.r.domElement.toDataURL('image/jpeg', 0.95).split(',')[1]
          game.dialog = null
          return { calls, triangles, jpg, stats }
        },
        { id, mode },
      )
      await writeFile(out + '/' + slug + '-' + mode + '.jpg', Buffer.from(result.jpg, 'base64'))
      const { stats, calls, triangles } = result
      console.log(
        slug,
        mode,
        calls,
        triangles,
        stats.filter((w) => w.near).map((w) => Math.round(w.dist) + 'm ' + w.triangles),
      )
      if (mode === 'street')
        assert.ok(
          stats.some((w) => w.near),
          slug + ' market has no customers',
        )
      for (const w of stats) if (w.dist < 8) assert.ok(w.near && w.skins > 0 && w.triangles > 3000)
      if (phone) assert.ok(calls < 320 && triangles < 215000, slug + ' ' + mode)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
