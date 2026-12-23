// The sand recording is a whole walk. Cue one contact at a time so the
// scrape ends when the player stops. The lighter contacts make good grit.
const sand = [0.024, 0.576, 1.13, 3.912, 4.498]
const grit = [1.726, 2.28, 2.85, 3.4, 5.08]
const between = (a, b) => a + Math.random() * (b - a)

// All layers of a gesture share one stereo position and pitch variation.
class Gesture {
  constructor(foley, pan, level, sweep) {
    this.ctx = foley.ctx
    this.noise = foley.noise
    this.t = this.ctx.currentTime
    this.pitch = between(0.93, 1.07)
    this.level = level
    this.out = this.ctx.createStereoPanner()
    this.out.pan.setValueAtTime(pan, this.t)
    if (sweep) this.out.pan.linearRampToValueAtTime(-pan, this.t + sweep)
    this.out.connect(foley.output)
  }
  envelope(input, start, duration, volume, attack) {
    const gain = this.ctx.createGain()
    const peak = volume * this.level
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(peak, start + attack)
    gain.gain.exponentialRampToValueAtTime(peak * 0.001, start + duration)
    input.connect(gain).connect(this.out)
  }
  tone(delay, hz, duration, level, end = hz, attack = 0.001) {
    const t = this.t + delay
    const o = this.ctx.createOscillator()
    o.frequency.setValueAtTime(hz * this.pitch, t)
    if (hz !== end) o.frequency.exponentialRampToValueAtTime(end * this.pitch, t + duration * 0.42)
    this.envelope(o, t, duration, level, attack)
    o.start(t)
    o.stop(t + duration)
  }
  rustle(delay, hz, duration, level, end = hz, attack = 0.003, q = 0.95) {
    const t = this.t + delay
    const source = this.ctx.createBufferSource()
    source.buffer = this.noise
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(hz * this.pitch, t)
    filter.frequency.exponentialRampToValueAtTime(end * this.pitch, t + duration * 0.75)
    source.connect(filter)
    this.envelope(filter, t, duration, level, attack)
    source.start(t, between(0, this.noise.duration - duration))
    source.stop(t + duration)
  }
  clip(buffer, offset, length, level, rate = 1) {
    if (!buffer) return
    const t = this.t
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate * this.pitch
    const end = t + length / source.playbackRate.value
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level * this.level, t + 0.004)
    gain.gain.setValueAtTime(level * this.level, end - 0.048)
    gain.gain.linearRampToValueAtTime(0, end)
    source.connect(gain).connect(this.out)
    source.start(t, offset)
    source.stop(end)
  }
}

export class Foley {
  constructor(ctx, output, noise, samples) {
    this.ctx = ctx
    this.output = output
    this.noise = noise
    this.samples = samples
    this.side = 1
    this.take = 0
    this.nextStep = 0
    this.bleat = false
  }
  foot(kind, value, { speed = 6, creep, surface }) {
    const land = kind === 'land'
    const jump = kind === 'jump'
    if (!land && !jump && this.ctx.currentTime < this.nextStep) return
    this.nextStep = this.ctx.currentTime + (land ? 0.14 : 0.085)
    this.side *= -1
    this.take = (this.take + 1 + Math.floor(Math.random() * 3)) % sand.length
    const force = land ? 1 + (value ?? 0.8) : jump ? 0.89 : creep ? 0.4 : Math.min(1.1, 0.53 + speed * 0.08)
    const f = new Gesture(this, this.side * 0.115, force * between(0.91, 1.04))
    const toe = between(0.032, 0.068)
    // A heel impact, the surface under it and the weight rolling onto the toes.
    f.tone(0, land ? 119 : 151, land ? 0.22 : 0.12, 0.089, land ? 58 : 84, 0.004)
    f.rustle(0, 356, 0.135, 0.21, 123)
    f.rustle(toe, 485, 0.135, 0.126, 220, 0.009)
    if (surface === 'water') {
      f.rustle(0, 670, 0.33, 0.231, 3800, 0.027)
      for (let i = 1; i < 6; i++) {
        const hz = between(360, 1200)
        f.tone(i * 0.03 + between(0, 0.023), hz, 0.052, 0.038, hz * 1.48)
      }
    } else if (surface === 'wood' || surface === 'stone') {
      const plank = surface === 'wood'
      f.tone(0, plank ? 242 : 397, plank ? 0.166 : 0.054, 0.047)
      f.tone(0, plank ? 475 : 916, 0.065, 0.027)
      f.rustle(toe, plank ? 906 : 1978, 0.082, 0.115)
      f.clip(this.samples.step, grit[this.take], 0.14, plank ? 0.056 : 0.096, 1.21)
    } else {
      const grass = surface === 'grass'
      f.clip(this.samples.step, sand[this.take], 0.235, grass ? 0.124 : 0.185, grass ? 1.31 : 0.94)
      f.rustle(toe, grass ? 3740 : 1810, 0.19, grass ? 0.081 : 0.049, 710, 0.016)
    }
    if (land) f.tone(0.049, 105, 0.18, 0.059, 68, 0.009)
    if (jump) f.rustle(0.02, 319, 0.36, 0.25, 1600, 0.074)
  }
  impact(clatter, { kind, force = 3, pan = 0, distance = 0 }) {
    const level = Math.min(1.04, 0.34 + 0.098 * force) / (1 + distance * 0.055)
    const hit = new Gesture(this, pan * 0.68, level)
    if (kind === 'fruit' || kind === 'ball') {
      const soft = kind === 'fruit'
      hit.rustle(0, 890, 0.109, soft ? 0.098 : 0.21, 241)
      hit.tone(0, soft ? 285 : 187, 0.143, soft ? 0.092 : 0.165, soft ? 159 : 92)
      return
    }
    hit.rustle(0, 1650, 0.105, 0.28, 253, 0.001)
    if (clatter) {
      // Inharmonic overtones of glazed clay and a lighter second contact.
      const hz = kind === 'tin' ? 828 : 526
      hit.tone(0, hz, 0.284, 0.116)
      hit.tone(0, hz * 1.68, 0.39, 0.07)
      hit.tone(0, hz * 2.87, 0.194, 0.046)
      hit.tone(0, hz * 4.62, 0.088, 0.027)
      hit.tone(between(0.046, 0.099), hz * 1.68, 0.174, 0.059)
    } else {
      hit.tone(0, 133, 0.235, 0.181, 58, 0.005)
      hit.tone(0.002, 226, 0.116, 0.102, 156)
      hit.rustle(0.036, 380, 0.215, 0.304, 191)
      if (kind === 'cask') hit.tone(0.026, 742, 0.258, 0.048)
      if (kind === 'crate') hit.tone(0.021, 419, 0.103, 0.067)
    }
  }
  splash({ kind, power, side }) {
    const deep = kind === 'plunge',
      stroke = kind === 'stroke'
    const pan = side * (stroke ? 0.31 : 0.154)
    const f = new Gesture(this, pan, Math.min(1.63, power) * between(0.93, 1.07), 0.48)
    // Air trapped at entry, a short slap, then spray separating into individual drops.
    f.rustle(0, deep ? 189 : 316, deep ? 0.57 : 0.23, 0.48, 88, 0.011, 0.67)
    f.rustle(0.009, stroke ? 1450 : 890, 0.34, 0.36, 3910, 0.021, 0.53)
    f.rustle(0.063, 3100, deep ? 0.81 : 0.41, 0.19, 840, 0.061, 0.81)
    if (deep || kind === 'kick') f.rustle(0.026, 460, 0.81, 0.43, 117, 0.068, 0.6)
    if (this.samples.surf)
      f.clip(
        this.samples.surf,
        between(0.18, Math.max(0.19, this.samples.surf.duration - 1.7)),
        deep ? 0.76 : 0.36,
        0.137,
        between(1.17, 1.64),
      )
    for (let j = 0; j < (deep ? 13 : stroke ? 4 : 6); j++) {
      const time = between(0.013, deep ? 0.54 : 0.235)
      const hz = between(284, 1270) * (deep ? 0.76 : 1)
      f.tone(time, hz, between(0.022, 0.074), between(0.009, 0.028), hz * between(1.16, 1.68), 0.003)
      if (j % 2 === 0) f.rustle(time, hz * 2.7, 0.07, 0.085, hz * 0.83)
    }
  }
  fire(kind, value, scene = {}) {
    if (kind === 'ordnance') {
      const e = new Gesture(this, value.pan, 1 / (1 + value.distance * 0.05))
      if (value.arm === 'darts' || value.arm === 'hook') {
        e.rustle(0, 4500, 0.27, 0.22, 550)
        e.tone(0.012, 342, 0.146, 0.084, 121)
      } else {
        e.rustle(0, 3400, 0.077, 0.34, 900)
        e.rustle(0.009, 760, 0.55, 0.76, 70, 0.008, 0.46)
        e.tone(0.008, value.arm === 'chase' ? 104 : 137, 0.48, 0.24, 39, 0.003)
        e.rustle(0.169, 291, 0.87, 0.26, 116, 0.07, 0.69)
      }
      return
    }
    if (kind === 'splash') return this.splash(value)
    if (kind === 'step' || kind === 'jump' || kind === 'land') return this.foot(kind, value, scene)
    if (kind === 'goat') {
      const voice = new Gesture(this, between(-0.22, 0.22), 1)
      this.bleat = !this.bleat
      if (this.bleat) voice.clip(this.samples.goat, 0.168, 1.28, 1.84)
      else voice.clip(this.samples.goat, 1.47, 0.89, 1.43)
    } else if (kind === 'thud' || kind === 'clatter') {
      this.impact(kind === 'clatter', value?.kind ? value : { force: value })
    } else if (kind === 'hook') {
      // Line pays out, hits the ring about a tenth of a second into the
      // animation and tightens. The last rush crests at the top of the arc.
      const line = new Gesture(this, 0.22, 1, 0.55)
      line.rustle(0, 550, 0.2, 0.25, 3750, 0.042)
      line.rustle(0.093, 3524, 0.112, 0.151)
      line.tone(0.093, 858, 0.47, 0.116)
      line.tone(0.093, 1905, 0.64, 0.08)
      line.tone(0.093, 3408, 0.39, 0.051)
      line.tone(0.132, 192, 0.405, 0.071, 295)
      line.rustle(0.173, 1040, 0.73, 0.339, 228, 0.24, 1.62)
    } else if (kind === 'skid') {
      // Soles dragging over grit, or hissing over wet stone.
      const power = Math.min(1.3, Math.max(0.6, value?.power ?? 1))
      const drag = new Gesture(this, 0.1, power, 0.3)
      if (value?.wet) {
        drag.rustle(0, 2600, 0.46, 0.2, 900, 0.03, 0.5)
        drag.rustle(0.05, 1300, 0.36, 0.14, 420, 0.04, 0.8)
      } else {
        drag.rustle(0, 1500, 0.36, 0.24, 420, 0.02, 0.7)
        drag.rustle(0.02, 3300, 0.26, 0.09, 1700, 0.02)
        drag.tone(0, 104, 0.12, 0.05, 72)
      }
      this.nextStep = this.ctx.currentTime + 0.25
    } else if (kind === 'roll') {
      this.nextStep = this.ctx.currentTime + 0.35
      const roll = new Gesture(this, -0.18, 1, 0.36)
      roll.rustle(0, 1718, 0.39, 0.16, 271, 0.061)
      roll.tone(0.093, 118, 0.201, 0.106, 61)
      roll.rustle(0.14, 432, 0.37, 0.229, 1400, 0.094)
      roll.tone(0.249, 166, 0.128, 0.082, 94)
    } else if (kind === 'swing' || kind === 'throw' || kind === 'whoosh') {
      const swing = kind === 'swing'
      const air = new Gesture(this, swing ? 0.56 : 0.21, kind === 'throw' ? 0.78 : 1, 0.21)
      air.rustle(0, swing ? 1960 : 1080, 0.38, 0.29, 150, 0.086)
      air.rustle(0.028, 493, 0.32, 0.59, 95, 0.082, 1.76)
      if (swing) air.rustle(0.045, 1037, 0.195, 0.46, 309, 0.061, 6)
    } else if (kind === 'scale' || kind === 'mirror') {
      const brass = new Gesture(this, -0.12, 1, 0.15)
      if (kind === 'scale') {
        brass.rustle(0.036, 660, 0.22, 0.27, 1280, 0.069)
        brass.tone(0.143, 289, 0.175, 0.11, 243)
        brass.tone(0.145, 1530, 0.107, 0.046)
      } else {
        brass.tone(0.078, 626, 0.47, 0.083)
        brass.tone(0.079, 948, 0.72, 0.058)
        brass.tone(0.081, 1683, 0.31, 0.038)
        brass.rustle(0.11, 1380, 0.28, 0.15, 290)
      }
    } else if (kind === 'dash') {
      const swim = new Gesture(this, -0.28, 1, 0.46)
      swim.rustle(0, 472, 0.68, 0.57, 77, 0.054)
      for (let i = 0; i < 7; i++) {
        const hz = between(190, 790)
        swim.tone(0.035 + i * 0.051, hz, 0.105, 0.029, hz * 1.63)
      }
    } else if (kind === 'breath') {
      // A trial of a stone: breath across it,
      const air = new Gesture(this, -0.12, 1)
      air.rustle(0.25, 520, 1.1, 0.15, 760, 0.35, 0.6)
    } else if (kind === 'steep') {
      // warm water poured over it and two drops after,
      const water = new Gesture(this, -0.12, 1)
      water.rustle(0, 700, 0.5, 0.19, 2400, 0.03)
      water.tone(0.38, 900, 0.09, 0.045, 1500)
      water.tone(0.63, 760, 0.08, 0.035, 1300)
    } else if (kind === 'sizzle') {
      // the hot iron as it touches, a second into the act,
      const iron = new Gesture(this, -0.12, 1)
      iron.rustle(1.1, 6200, 1.3, 0.17, 3600, 0.02, 0.7)
      iron.rustle(1.14, 2100, 0.7, 0.1, 900, 0.01, 2)
    } else if (kind === 'prick') {
      // and a pin going in.
      new Gesture(this, -0.12, 1).tone(0.9, 2400, 0.04, 0.03, 1800)
    } else if (kind === 'gust') {
      const sail = new Gesture(this, -0.26, 1, 0.76)
      sail.rustle(0, 265, 1.54, 0.43, 1740, 0.19)
      sail.rustle(0.11, 550, 0.5, 0.24, 118, 0.012)
      sail.rustle(0.17, 727, 0.27, 0.21, 144, 0.023)
    } else if (kind === 'frontHit' || kind === 'laidOver') {
      // The gust front arrives: wind in the rigging, then the sail filling
      // hard. Laid over, the hull groans and water runs along the lee rail.
      const hard = kind === 'laidOver'
      const air = new Gesture(this, 0.18, 1, 0.6)
      air.rustle(0, 320, 1.9, hard ? 0.5 : 0.36, 2100, 0.34)
      air.rustle(0.22, 620, 0.42, 0.26, 130, 0.012)
      if (hard) {
        air.tone(0.3, 92, 0.7, 0.16, 54, 0.05)
        air.rustle(0.42, 900, 1.1, 0.42, 180, 0.12, 0.6)
      }
    } else if (kind === 'paper') {
      const page = new Gesture(this, 0.34, 1, 0.23)
      page.rustle(0, 1530, 0.19, 0.136, 3400, 0.04)
      page.rustle(0.09, 2780, 0.27, 0.145, 670, 0.066)
      page.rustle(0.179, 520, 0.101, 0.24, 220)
    } else if (kind === 'cloth' || kind === 'catch') {
      const cloth = new Gesture(this, -0.21, 1, 0.24)
      cloth.rustle(0, 1039, 0.235, 0.123, 3200, 0.046)
      cloth.rustle(0.079, 2900, 0.284, 0.113, 584, 0.045)
      if (kind === 'catch') cloth.tone(0, 208, 0.158, 0.126, 91)
    } else if (kind === 'stamp' || kind === 'ring') {
      const press = new Gesture(this, 0, 1)
      const hz = (value || 0) * 24
      if (kind === 'stamp') {
        press.tone(0, 243 + hz, 0.138, 0.138)
        press.tone(0, 598 + hz, 0.069, 0.051)
        press.rustle(0, 920, 0.14, 0.23, 350)
        press.rustle(0.072, 1480, 0.112, 0.12, 2650, 0.016)
      } else {
        press.rustle(0, 1380, 0.166, 0.14, 3210, 0.047)
        press.tone(0, 957 + hz, 0.092, 0.061)
        press.tone(0.068, 537 + hz, 0.143, 0.089)
        press.tone(0.068, 1654 + hz, 0.231, 0.054)
      }
    }
  }
}
