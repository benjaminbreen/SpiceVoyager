import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { newRun, dist, target, walkable } from '../src/world.js'
import { trailhead, outpost, vegetation } from '../src/field.js'
import { site, outerNames, trail, height, terrace } from '../src/coasts.js'
for (const [i, name] of outerNames.entries()) {
  test(name + ' has a clear track from the lookout and pays only once', () => {
    for (let u = 160; u < 253; u += 0.1) {
      const v = trail(i, u),
        p = site(i, u, v)
      assert.ok(walkable(i, p.x, p.z, height(i, u, v)), name + ' at ' + u)
    }
    const game = new Game(newRun(i, 776))
    trailhead(game, i, true)
    const s = game.s
    assert.equal(target(s).label, name)
    for (let n = 0; n < 650 && dist(s, outpost(i)) > 1; n++) game.tick(1 / 60, { x: 0, z: 1 })
    assert.equal(game.action?.[1], 'survey')
    game.press('e')
    assert.deepEqual(s.survey, [i])
    assert.equal(s.coins, 45)
    assert.equal(s.bag.pearl, 1)
    const loaded = new Game(structuredClone(s))
    loaded.press('e')
    assert.equal(loaded.s.coins, 45)
  })
  if (i !== 2)
    test(name + ' keeps palms and rocks out of the fields and supports each pond', () => {
      for (const p of vegetation(i)) assert.ok(p.u < 188 || p.u > 241 || Math.abs(p.v - 6) > 15.5 + p.space)
      for (let x = 196; x <= 232; x += 12)
        for (let a of [-1, 1])
          for (let b of [-1, 1])
            for (let row = 0; row <= 1; row++) {
              const h = height(i, x + 4.8 * a, 6 + b * (5.25 + row * 7.5))
              assert.ok(Math.abs(h - (i ? terrace(x) + 1.12 * row : 1.12)) < 0.11, x + ' ground height ' + h)
            }
    })
}
