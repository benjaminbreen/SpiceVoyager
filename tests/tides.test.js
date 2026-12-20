import test from 'node:test'
import assert from 'node:assert/strict'
import { spectrum, waveHeight, tide } from '../src/tide.js'
import { swell } from '../src/passage.js'

test('The crest gauge follows the same swell while turning and accelerating', () => {
  const [x, z, k, , frequency] = spectrum[3]
  for (let i = 0; i < 120; i++) {
    const t = i / 4
    const s = { x: 19 + 9 * Math.sin(t), z: -75 + t * 0.17 * t, time: t }
    const wave = Math.sin((s.x * x + s.z * z) * k - t * frequency)
    assert.ok(Math.abs(2 * swell(s) - 1 - wave) < 1e-10)
  }
})
test('Swells build in a squall and calm inside the estuary', () => {
  function rms(x, z, weather) {
    let sum = 0
    for (let j = 0; j < 1200; j++) {
      const t = j * 0.08,
        h = waveHeight(x, z, t, weather)
      assert.ok(Math.abs(h - waveHeight(x, z, t + 1 / 120, weather)) < 0.028)
      sum += h * h
    }
    return Math.sqrt(sum / 1200)
  }
  const gulf = rms(15, -159, 0)
  const delta = rms(15, -1010, 0)
  const river = rms(-17, 1040, 0)
  assert.ok(gulf > delta && delta > river)
  assert.ok(river < 0.55 * gulf)
  assert.ok(rms(15, -159, 1) > 1.5 * gulf)
})
test('The last breaker joins the offshore surface continuously', () => {
  for (const d of [2, 10]) {
    for (let t = 0; t < 14; t += 0.17) {
      const h = (gap) => tide(3, 4, t, d + gap, 0.35)
      assert.ok(Math.abs(h(-0.0001) - h(0.0001)) < 0.0002)
    }
  }
})
