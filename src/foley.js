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
    if (kind === 'stone' || kind === 'metal') {
      hit.rustle(0, 3460, 0.072, 0.37, 600)
      hit.tone(0, 198, 0.124, 0.24, 88)
      hit.tone(0.002, between(1167, 1290), kind === 'metal' ? 0.41 : 0.055, 0.09)
      if (kind === 'metal') hit.tone(0.004, 1972, 0.317, 0.076)
      else hit.rustle(0.052, 1758, 0.15, 0.093, 952)
      return
    }
    if (kind === 'trunk' || kind === 'stalk') {
      const hard = kind === 'trunk'
      hit.rustle(0, hard ? 1430 : 680, 0.14, 0.4, 188)
      hit.tone(0, hard ? 243 : 165, 0.14, 0.32, hard ? 116 : 72)
      if (hard) hit.tone(0.008, 470, 0.072, 0.12, 370)
      else hit.rustle(0.024, 2350, 0.18, 0.22, 490, 0.012)
      return
    }
    if (kind === 'wood') {
      for (const delay of [0, 0.092, 0.259]) {
        const level = 1 - delay * 2
        hit.tone(delay, between(204, 251), 0.15, 0.22 * level, 129)
        hit.tone(delay + 0.025, 497, 0.087, 0.08 * level, 309)
        hit.rustle(delay, 900, 0.12, 0.27 * level, 233)
      }
      return
    }
    if (kind === 'dust' || kind === 'leaf' || kind === 'cloth') {
      hit.rustle(0, kind === 'dust' ? 1430 : 885, 0.17, 0.34, 231)
      hit.tone(0, 156, 0.097, 0.096, 86)
      return
    }
    if (kind === 'jar') clatter = true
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
  // A keel on rock cracks and splinters. On sand it grinds, and the timbers groan.
  aground({ kind, force, pan = 0 }) {
    const hit = new Gesture(this, Math.max(-0.7, Math.min(0.7, pan)), 0.5 + 0.8 * force)
    hit.tone(0, 74, 0.52, 0.42, 38, 0.004)
    hit.rustle(0, 300, 0.4, 0.4, 96, 0.004, 0.7)
    if (kind === 'rock') {
      for (const delay of [0, 0.06, between(0.13, 0.19)]) {
        hit.rustle(delay, between(1500, 2400), 0.09, 0.42 - delay, 520, 0.001, 1.2)
        hit.tone(delay, between(300, 420), 0.13, 0.2 - 0.5 * delay, 140)
      }
      hit.rustle(0.2, 720, 0.6, 0.16, 210, 0.05, 2.4)
    } else {
      hit.rustle(0.02, 1050, 0.9, 0.3, 260, 0.09, 0.6)
      hit.rustle(0.05, 3200, 0.7, 0.09, 1500, 0.12, 0.6)
    }
    hit.tone(0.16, between(118, 134), 0.62, 0.07 + 0.05 * force, 86, 0.12)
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
    if (
      kind === 'jostle' ||
      kind === 'arrange' ||
      kind === 'tread' ||
      kind === 'flock-call' ||
      kind === 'bell' ||
      kind === 'field-work' ||
      kind === 'animal-reply'
    ) {
      const level = 1 / (1 + 0.14 * value.distance + 0.015 * value.distance ** 2)
      const e = new Gesture(this, value.pan * 0.85, level)
      if (kind === 'jostle') {
        const w = value.force
        e.rustle(0, 1100, 0.24, 0.28 * w, 233, 0.024)
        e.tone(0.014, 182, 0.13, 0.16 * w, 87)
        e.rustle(0.036, 2493, 0.34, 0.29 * w, 653, 0.042)
        e.clip(this.samples.step, grit[Math.floor(Math.random() * grit.length)], 0.22, 0.18 * w, 0.83)
        e.tone(0.169, 131, 0.12, 0.083 * w, 69)
      } else if (kind === 'tread') {
        const hoof = value.hoof
        const n = Math.floor(Math.random() * sand.length)
        e.clip(
          this.samples.step,
          (value.grass ? sand : grit)[n],
          0.147,
          0.074 * value.force,
          hoof ? 1.5 : 1.13,
        )
        e.tone(0, hoof ? 303 : 152, 0.098, 0.053 * value.force, hoof ? 146 : 86)
        if (hoof) e.tone(0.072, 391, 0.078, 0.039, 227)
      } else if (kind === 'arrange') {
        e.rustle(0, 1570, 0.19, 0.175, 577, 0.022)
        if (value.place) {
          e.tone(0.027, 184, 0.174, 0.14, 77)
          e.rustle(0.037, 731, 0.14, 0.18, 228)
          if (value.kind === 'jar') e.tone(0.042, 875, 0.29, 0.063)
        } else {
          e.rustle(0.115, 775, 0.31, 0.16, 2490, 0.066)
          if (value.kind === 'fruit' || value.kind === 'orange') e.tone(0.64, 261, 0.135, 0.067, 136)
        }
      } else if (kind === 'bell') {
        const hz = between(814, 866)
        for (const delay of [0, between(0.107, 0.185)]) {
          e.tone(delay, hz, 0.49, 0.036 - delay * 0.108)
          e.tone(delay, hz * 1.57, 0.235, 0.018)
          e.tone(delay, hz * 2.47, 0.166, 0.009)
        }
      } else if (kind === 'animal-reply') {
        e.clip(this.samples.goat, 1.47, 0.89, 0.64, value.lamb ? 1.29 : 0.95)
      } else if (kind === 'flock-call') {
        // Breath under a rising lip whistle and a shorter falling chirp.
        e.rustle(0, 1800, 0.44, 0.081, 2480, 0.06, 3)
        e.tone(0.014, 1230, 0.36, 0.042, 1870, 0.095)
        e.tone(0.257, 1810, 0.31, 0.039, 1190, 0.03)
        e.rustle(0.29, 2120, 0.27, 0.071, 918, 0.013, 3)
        e.tone(0.58, 229, 0.12, 0.08, 126)
      } else if (value.wet) {
        e.rustle(0, 1138, 0.267, 0.26, 329, 0.008)
        e.rustle(0.09, 2358, 0.34, 0.153, 584, 0.032)
        for (let j = 0; j < 4; j++) {
          const f = between(480, 946)
          e.tone(between(0.02, 0.29), f, 0.059, 0.03, f * 1.55)
        }
      } else if (value.cut) {
        e.rustle(0, 963, 0.223, 0.21, 3890, 0.054)
        e.rustle(0.057, 3540, 0.121, 0.24, 722)
        e.tone(0.061, 386, 0.11, 0.059, 196)
      } else {
        e.tone(0, 208, 0.149, 0.153, 79)
        e.rustle(0, 918, 0.138, 0.29, 180)
        e.rustle(0.069, 2117, 0.47, 0.185, 483, 0.091)
        if (value.iron) e.tone(0.003, 867, 0.17, 0.047, 768)
      }
      return
    }
    if (kind === 'windlass') {
      const reel = new Gesture(this, value.pan * 0.85, 0.84 / (1 + 0.19 * value.distance))
      // Hemp running over the sheave and the pawl seating under weight.
      reel.rustle(0, 355, 0.83, 0.23, 1162, 0.11)
      reel.rustle(0.12, 706, 0.67, 0.16, 237, 0.08, 5)
      reel.tone(0.029, 179, 0.43, 0.039, 264, 0.08)
      for (const t of [0, 0.116, 0.255, 0.422]) {
        reel.tone(t, 306, 0.087, 0.072, 138)
        reel.rustle(t, 1630, 0.065, 0.131, 365)
      }
      return
    }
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
    if (kind === 'basket-bounce') return this.impact(false, value)
    if (kind === 'cask-roll') {
      const level = Math.min(1, value.force * 0.23) / (1 + value.distance * 0.16)
      const rim = new Gesture(this, value.pan * 0.77, level)
      rim.tone(0, between(146, 169), 0.117, 0.172, 75)
      rim.rustle(0, 451, 0.21, 0.28, 209)
      rim.tone(0.038, 516, 0.053, 0.034, 338)
      return
    }
    if (kind === 'hooves') {
      const step = new Gesture(this, value.pan, 0.55 / (1 + value.distance * 0.19))
      for (const beat of [0, 0.049, 0.137]) {
        step.tone(beat, between(297, 403), 0.075, 0.085, 148)
        step.rustle(beat, 1560, 0.096, 0.25, 350)
      }
      return
    }
    if (kind === 'rope-slip') {
      const pull = new Gesture(this, -0.31, 1, 0.52)
      pull.rustle(0, 1025, 0.64, 0.29, 2900, 0.035)
      for (let i = 0; i < 6; i++) {
        const t = i * 0.069 + i * i * 0.004
        pull.tone(t, 178 + 6 * i, 0.123, 0.053, 122 + i * 19, 0.014)
        pull.rustle(t, 475, 0.142, 0.32, 171, 0.009)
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
    } else if (kind === 'unlatch') {
      const hinge = new Gesture(this, 0, 0.68)
      hinge.rustle(0, 2010, 0.072, 0.27, 490)
      hinge.tone(0.045, 1407, 0.135, 0.068, 1230)
      hinge.tone(0.072, 630, 0.09, 0.07)
      hinge.rustle(0.17, 670, 0.52, 0.18, 189, 0.052, 4)
      for (let j = 0; j < 6; j++)
        hinge.tone(0.19 + j * 0.047, 331 - j * 28, 0.098, 0.036, 273 - j * 22, 0.012)
      hinge.tone(0.713, 190, 0.158, 0.16, 97)
      hinge.rustle(0.72, 948, 0.121, 0.16, 322)
    } else if (kind === 'aground') {
      this.aground(value)
    } else if (kind === 'thud' || kind === 'clatter') {
      this.impact(kind === 'clatter', value && typeof value === 'object' ? value : { force: value })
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
    } else if (kind === 'spurt') {
      // Water running in through a seam, louder and brighter as you come to it.
      const { near, open, side } = value
      const run = new Gesture(
        this,
        Math.max(-0.7, Math.min(0.7, side * 1.6)),
        (0.1 + 0.9 * near * near) * (0.25 + 0.75 * open),
      )
      run.rustle(0, 900 + 1900 * near, 0.3, 0.12, 2600, 0.04, 0.7)
      run.tone(between(0, 0.12), between(620, 1300), 0.05, 0.03, 1700)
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
    } else if (kind === 'cloth' && value?.leaf) {
      // The first scrape travels with the body. The lighter return is
      // delayed as the stalk straightens, with more crackle in dry grass.
      const { pan, strength, dry, woody } = value
      const leaves = new Gesture(this, pan, (0.37 + 0.78 * strength) * (value.passive ? 0.6 : 1))
      leaves.rustle(0, dry ? 3810 : 1810, 0.25, 0.21, dry ? 1270 : 520, 0.011)
      leaves.rustle(0.033, 740, 0.31, 0.17, dry ? 5060 : 3280, 0.051)
      leaves.rustle(woody ? 0.24 : 0.16, dry ? 5140 : 3400, 0.28, 0.113, 840, 0.012)
      if (woody || dry) leaves.rustle(0.072, woody ? 650 : 3430, 0.073, 0.18, 137, 0.003, 1.82)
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
