// The words on every screen, checked against DESIGN.md: plain language, no
// vocabulary from systems that were cut, period terms only from the glossary,
// and a named person with a role on every screen where someone deals.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { script } from './script.js'
import { merchantOf } from '../src/cast.js'

const pages = script()
const design = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8')
// The first column of the table under "## Words".
const glossary = design
  .slice(design.indexOf('## Words'), design.indexOf('## What is out'))
  .split('\n')
  .filter((l) => l.startsWith('| ') && !l.startsWith('| Term') && !l.startsWith('|---'))
  .map((l) => l.split('|')[1].trim().toLowerCase())

// Words that belonged to systems the rebuild removed. If one comes back on a
// screen, either the system came back or the wording drifted.
const cut = [
  /\b(quay|tally|landing) clerk\b/i,
  /\bquay\b/i,
  /\btally\b/i,
  /pocket money/i,
  /\bbundles?\b/i,
  /\bwages?\b/i,
  /\berrands?\b/i,
  /\bcharters?\b/i,
  /\bexpeditions?\b/i,
  /\bpearl run\b/i,
  /\bkite (race|run|string)\b/i,
  /\bpanniers?\b/i,
  /\bpractice\b/i,
  /\bcabinet complete\b/i,
  /\bhousehold work\b/i,
]
// Period and foreign terms a screen might reach for. Any that appears must be
// in the glossary. Extend this list when a new one turns up in review.
const period =
  /\b(shahbandar|shroff|nakhuda|banyan|bania|dubash|godown|maund|bahar|candy|picul|kati|tael|pagoda|fanam|larin|xerafim|mohur|rial|serang|tindal|lascar|peon|chetty|kling|mutasaddi|furza|alfândega|alfandega|cartaz|farman|dastak|hundi|respondentia|bottomry|supercargo|kintledge|dunnage)s?\b/gi

test('the script has every port and the screens a merchant uses', () => {
  const ports = new Set(pages.map((p) => p.port))
  assert.equal(ports.size, 12)
  for (const port of ports)
    for (const screen of ['merchant', 'deals', 'cargo', 'ship'])
      assert.ok(
        pages.some((p) => p.port === port && p.screen === screen),
        screen + ' screen missing at port ' + port,
      )
})
test('no screen uses the vocabulary of a system that was cut', () => {
  const found = []
  for (const p of pages)
    for (const re of cut) {
      const m = re.exec(p.text)
      if (m) found.push(p.place + ' · ' + p.screen + ' · ' + p.state + ': “' + m[0] + '”')
    }
  assert.deepEqual(found, [])
})
test('a period term appears only if DESIGN.md explains it', () => {
  const found = new Set()
  for (const p of pages)
    for (const [word] of p.text.matchAll(period)) {
      const term = word.toLowerCase().replace(/s$/, '')
      if (!glossary.includes(term) && !glossary.includes(word.toLowerCase())) found.add(word.toLowerCase())
    }
  assert.deepEqual([...found], [])
})
test('the merchant’s screen names the merchant, their role and the port', () => {
  for (const p of pages.filter((p) => p.screen === 'merchant')) {
    const [title, sub] = p.text.split('\n')
    assert.match(title, /^# \S/, p.place)
    assert.ok(sub.toLowerCase().includes(p.place.toLowerCase()), p.place + ': ' + sub)
    assert.ok(sub.startsWith(merchantOf(p.port).craft + ' · '), p.place + ': ' + sub)
  }
})
test('a screen says what is on offer before it explains anything', () => {
  // What a reader sees before opening a fold. The pin is the longest screen
  // on the day this was written, in words; it may only come down.
  const longest = Math.max(...pages.map((p) => p.open))
  assert.ok(longest <= 260, 'the longest unfolded screen has ' + longest + ' words')
})
test('every screen has something on it', () => {
  for (const p of pages)
    assert.ok(p.text.split(/\s+/).length > 12, p.place + ' · ' + p.screen + ' · ' + p.state + ' is empty')
})
test('no screen leaves template or code text showing', () => {
  for (const p of pages)
    assert.doesNotMatch(
      p.text,
      /undefined|NaN|\[object|\$\{|null\b/,
      p.place + ' · ' + p.screen + ' · ' + p.state,
    )
})
