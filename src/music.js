import { play, tone, space } from './instruments.js'
import { theme, tracks } from './score.js'

const levels = { original: 1.65, chase: 0.86, storm: 0.92, house: 1.1, dive: 1.13 }
export const trackLevel = (name) => levels[name] ?? 1

// Keep the original 32-step tune, including its shift on the third pass.
function original(out, bar, time) {
  const notes = [0, 7, 12, 14, 15, 19, 14, 12, 7, 3, 5, 7, 10, 7, 5, 3]
  tone(out, bar % 4 === 2 ? 40 : 45, time, 3, 0.087)
  tone(out, 52, time, 2, 0.034)
  for (let i = 0; i < 8; i++) {
    const j = (bar % 4) * 8 + i
    if (j >= 23 || j % 7 === 5) continue
    const pitch = 57 + notes[(j + (bar >= 8 ? 4 : 0)) % 16]
    tone(out, pitch, time + 0.41 * i, 1.1, 0.049, 'triangle')
    tone(out, pitch + 12, time + 0.41 * i + 0.15, 0.9, 0.022)
  }
  return 8 * 0.41
}

function drums(hit, pattern, time, pulse, level, bar) {
  for (let i = 0; i < pattern.length; i++) {
    const t = time + pulse * i
    const side = (bar + i) % 2
    switch (pattern[i]) {
      case 'D':
        hit('frame', side, t, 1.49, 0.28 * level, -0.08)
        break
      case 'd':
        hit('frame', side ? 2 : 4, t, 0.65, 0.16 * level, -0.19)
        break
      case 'o':
        hit('darbuka', 0, t, 0.76, 0.19 * level, 0.28)
        break
      case 't':
        hit('darbuka', side ? 2 : 1, t + 0.007, 0.4, 0.145 * level, 0.32)
        break
      case 's':
        hit('shaker', side, t + 0.012, 0.32, 0.093 * level, -0.5)
        break
      case 'r':
        for (let j = 0; j < 3; j++)
          hit('darbuka', [3, 2, 4][j], t + (j * pulse) / 3, 0.37, (0.081 + 0.024 * j) * level, 0.3)
    }
  }
}

// Schedule a complete bar against the audio clock. The second pass changes
// the soloist, and the third leaves room for the sound of the landscape.
export function bar(out, samples, name, count, time, motion = 1) {
  if (name === 'original') return original(out, count, time)
  const part = tracks[name]
  const i = count % part.tune.length
  const line = part.tune[i]
  const chord = part.chords[i]
  const pulse = part.pulse
  const length = line.length * pulse
  const pass = Math.floor(count / part.tune.length) % 3
  const quiet = pass === 2
  const brisk = name === 'chase' || name === 'storm'
  const intimate = name === 'house' || name === 'dive' || name === 'cave'
  const second = i >= part.tune.length / 2
  const lift = (second ? 1.07 : 0.94) * (quiet ? 0.8 : 1)
  const hit = (voice, pitch, t, d, v, pan, bend) =>
    play(out, samples, voice, pitch, t, d, v * lift, pan, bend)

  // The bass bow crosses the barline. The upper strings enter in answer.
  if (name !== 'house' || second) hit('cello', chord[0], time, length + 0.38, intimate ? 0.124 : 0.205, -0.17)
  if ((second || name === 'sail' || name === 'ending' || name === 'dive') && !quiet) {
    const harmony = chord[3]
    hit('viola', harmony, time + 0.075, length + 0.24, intimate ? 0.09 : 0.136, 0.37)
    if (name === 'ending' || (second && name === 'sail'))
      hit('viola', chord[4], time + pulse, length - pulse + 0.25, 0.1, -0.49)
  }
  if (name === 'dive') {
    tone(out, chord[0] + 12, time, length + 0.5, 0.041, 'sine', 0.75)
    tone(out, chord[4] + 12, time + pulse * 2, length, 0.013, 'sine', 0.86)
  }
  if (!quiet && (name === 'sail' || name === 'storm' || name === 'ending')) {
    const call = name === 'sail' && i % 8 >= 4
    if (!call) hit('horn', chord[2], time + 0.04, length + 0.19, 0.15, -0.31)
    if (name === 'storm') hit('trem', chord[4] + 12, time + 0.12, length + 0.32, 0.125, 0.49)
  }
  if (brisk || name === 'sail' || name === 'sindh' || name === 'goa') {
    hit('pizz', chord[0], time, 1.38, 0.231, -0.04)
    if (!quiet && name !== 'goa') hit('pizz', chord[1], time + pulse * 3, 0.7, 0.135, -0.04)
  }

  const picking = part.picking[(i + pass) % part.picking.length]
  const pick = (brisk || name === 'mannar' || name === 'wild') && pass !== 1 ? 'zither' : 'harp'
  for (let j = 0; j < picking.length; j++) {
    if (picking[j] === '.' || (quiet && j % 2)) continue
    const pitch = chord[picking[j]]
    const v = j === 0 ? 0.192 : j % 3 === 0 ? 0.153 : 0.115
    const at = time + j * pulse + (j % 2 ? 0.014 : 0)
    hit(pick, pitch, at, brisk ? 0.36 : intimate ? 1.98 : 1.05, v, -0.43)
    if (name === 'cave' && j === 0) {
      hit('zither', chord[4] + 12, at + 2.5 * pulse, 1.4, 0.081, 0.62)
      hit('zither', chord[4] + 12, at + 3 * pulse, 1.3, 0.033, -0.53)
    }
    if (name === 'dive') hit('harp', pitch + 12, at + 1.5 * pulse, 2.3, v * 0.42, 0.56)
  }
  if (part.drums && (!quiet || brisk) && (brisk || i % 8 !== 7)) {
    const energy = brisk ? 1.02 : (second ? 0.89 : 0.74) * (0.58 + 0.42 * motion)
    drums(hit, part.drums[i % 4], time, pulse, energy, i)
  }

  // Short slides between neighboring flute notes. A zither answers on
  // the last beats of the longer phrases.
  const swap = pass === 1 || (i % 8 >= 4 && !intimate && !brisk)
  let lead = part.lead
  if (swap) lead = lead === 'flute' ? 'zither' : 'flute'
  if (swap && ['goa', 'wild', 'ending'].includes(name)) lead = 'violin'
  if (name === 'sail' && i % 8 >= 4) lead = 'horn'
  if (name === 'storm' && second) lead = 'violin'
  if (quiet) lead = 'harp'
  if (!quiet || i % 4 >= 2) {
    let prev
    for (let j = 0; j < line.length; j++) {
      const note = line[j]
      if (typeof note !== 'number') continue
      let hold = 1
      while (line[j + hold] === '-') hold++
      const t = time + j * pulse + 0.024
      const v = j === 0 || hold > 2 ? 0.265 : 0.207
      const step = note - prev
      if (lead === 'flute') {
        const slide = Math.abs(step) <= 3 ? -step * 29 : 0
        hit(lead, note, t, pulse * hold + 0.06, v * 0.84, 0.15, slide)
      } else if (lead === 'horn') {
        hit(lead, note - 12, t, hold * pulse + 0.145, v * 1.18, 0.18)
      } else if (lead === 'viola' || lead === 'violin') {
        hit(lead, note, t, hold * pulse + 0.16, v * 0.91, 0.19)
      } else {
        hit(lead, note, t, hold * pulse + 0.68, v * (lead === 'zither' ? 0.94 : 1.16), 0.21)
        if (name === 'sindh' && hold >= 3) hit(lead, note, t + pulse * 0.55, 0.49, v * 0.46, 0.26)
      }
      if (name === 'dive' || (name === 'goa' && j === 0)) tone(out, note + 12, t + 0.008, 1.68, 0.021)
      if (name === 'ending' && hold >= 2) hit('harp', note, t, 1.22, 0.19, -0.24)
      prev = note
    }
  }
  if (!quiet && i % 4 === 3 && !brisk) {
    for (let j = 0; j < 3; j++)
      hit('zither', chord[4 - j], time + length - (3 - j) * pulse * 0.5, 0.82, 0.13 - j * 0.02, -0.23)
  }
  return length
}

export class Music {
  constructor(ctx, output, samples) {
    this.ctx = ctx
    this.samples = samples
    this.input = ctx.createGain()
    this.input.connect(output)
    space(this.input, output, 2.9, 1.07)
    this.position = {}
  }

  tick(scene, choice) {
    const now = this.ctx.currentTime
    const desired = this.samples.instruments ? theme(scene, this.name, choice) : 'original'
    if (desired !== this.pending) {
      this.pending = desired
      this.since = now
    }
    // Crossing the edge of a roof or veering in and out of whale range
    // shouldn't restart the band with every step.
    const transient = desired === 'wild' || this.name === 'wild' || this.name === 'chase'
    const immediate =
      !this.name ||
      choice !== this.choice ||
      !transient ||
      scene.dive ||
      scene.inside ||
      scene.ending ||
      scene.menu
    if (desired !== this.name && (immediate || now - this.since > 1.25)) {
      if (this.channel) this.channel.gain.setTargetAtTime(0, now, 0.23)
      const gain = (this.channel = this.ctx.createGain())
      gain.connect(this.input)
      gain.gain.value = this.name ? 0 : 0.75
      gain.gain.setTargetAtTime(trackLevel(desired), now, this.name ? 0.22 : 0.07)
      this.next = now + (this.name ? 0.12 : 0.025)
      this.name = desired
      this.count = this.position[desired] || 0
    }
    this.choice = choice
    if (this.next < now) this.next = now + 0.025
    if (this.next < now + 0.55) {
      const motion =
        choice !== 'auto' || scene.ending || scene.gust ? 1 : Math.min(1, scene.speed / (scene.sea ? 10 : 6))
      this.next += bar(this.channel, this.samples, this.name, this.count++, this.next, motion)
      this.position[this.name] = this.count
    }
  }
}
