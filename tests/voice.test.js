// Sanity checks on rendered screens: every port renders, no screen is empty,
// and no broken template text (`undefined`, `NaN`, `[object`) leaks onto a page.
import test from 'node:test'
import assert from 'node:assert/strict'
import { script } from './script.js'
import { merchantOf } from '../src/cast.js'

const pages = script()

test('every port renders its core screens', () => {
  const ports = new Set(pages.map((p) => p.port))
  assert.equal(ports.size, 12)
  for (const port of ports)
    for (const screen of ['merchant', 'deals', 'cargo', 'ship'])
      assert.ok(
        pages.some((p) => p.port === port && p.screen === screen),
        screen + ' screen missing at port ' + port,
      )
})

test('every merchant screen names the merchant, their role and the port', () => {
  for (const p of pages.filter((p) => p.screen === 'merchant')) {
    const [title, sub] = p.text.split('\n')
    assert.match(title, /^# \S/, p.place)
    assert.ok(sub.toLowerCase().includes(p.place.toLowerCase()), p.place + ': ' + sub)
    assert.ok(sub.startsWith(merchantOf(p.port).craft + ' · '), p.place + ': ' + sub)
  }
})

test('every screen has content', () => {
  for (const p of pages)
    assert.ok(p.text.split(/\s+/).length > 8, p.place + ' · ' + p.screen + ' · ' + p.state + ' is empty')
})

test('no screen leaves template or code text showing', () => {
  for (const p of pages)
    assert.doesNotMatch(
      p.text,
      /undefined|NaN|\[object|\$\{|null\b/,
      p.place + ' · ' + p.screen + ' · ' + p.state,
    )
})
