import test from 'node:test'
import assert from 'node:assert/strict'
import { theme, tracks } from '../src/score.js'
import { bar } from '../src/music.js'

test('The score keeps melody, chords, picking and drums in the same meter', () => {
  for (const part of Object.values(tracks)) {
    if (!part.tune) continue
    assert.equal(part.tune.length, part.chords.length, part.title)
    const beats = part.tune[0].length
    for (const measure of part.tune) {
      assert.equal(measure.length, beats, part.title)
      for (const note of measure) assert.ok(note === '-' || note === '.' || (note >= 48 && note <= 84))
    }
    for (const chord of part.chords) assert.equal(chord.length, 6)
    for (const riff of part.picking) {
      assert.equal(riff.length, beats, part.title)
      assert.match(riff, /^[0-5.]+$/)
    }
    for (const pattern of part.drums ?? []) {
      assert.equal(pattern.length, beats, part.title)
      assert.match(pattern, /^[Ddotsr.]+$/)
    }
  }
})

test('The original tune retains its timing, rests, bass change and third repeat', () => {
  const notes = []
  const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }
  const context = {
    createGain: () => ({ gain: param, connect() {} }),
    createOscillator: () => ({
      frequency: {}, connect: target => target, stop() {},
      start(t) { notes.push([t, this.frequency.value, this.type]) },
    }),
  }
  let t = 0
  for (let i = 0; i < 9; i++) t += bar({ context }, {}, 'original', i, t)
  const lead = notes.filter(([, , type]) => type === 'triangle')
  assert.deepEqual(lead[0], [0, 220, 'triangle'])
  assert.equal(lead[1][0], 0.41)
  assert.equal(lead[5][0], 6 * 0.41)
  assert.equal(lead[20][1], 220)
  assert.ok(Math.abs(lead[40][1] - 523.25) < 0.01)
  assert.ok(notes.some(([time, hz]) => time === 16 * 0.41 && Math.abs(hz - 82.41) < 0.01))
})

test('Automatic cues respect scene priority, weather thresholds and manual selection', () => {
  assert.deepEqual([0, 1, 2].map(port => theme({port})), ['mannar', 'goa', 'sindh'])
  assert.equal(theme({menu: true}), 'original')
  assert.equal(theme({port: 0, wild: true}), 'wild')
  assert.equal(theme({port: 1, roof: true}), 'chase')
  assert.equal(theme({sea: true, storm: 0.5}, 'sail'), 'sail')
  assert.equal(theme({sea: true, storm: 0.5}, 'storm'), 'storm')
  assert.equal(theme({sea: true, storm: 0.32}, 'storm'), 'sail')
  assert.equal(theme({storm: 1, inside: true}), 'house')
  assert.equal(theme({storm: 1, dive: true}), 'dive')
  assert.equal(theme({inside: true, ending: true}), 'ending')
  assert.equal(theme({chase: true}, 'chase', 'original'), 'original')
  assert.equal(theme({menu: true}, 'sail', 'goa'), 'goa')
})

test('Timed dispatches switch the expedition music to the chase', () => {
  assert.equal(theme({ cave: true }), 'cave')
  assert.equal(theme({ cave: true, dispatch: true }), 'chase')
})
