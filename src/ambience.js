const between = (a, b) => a + Math.random() * (b - a)

// The recording ends mid-wave. Blend its last half second with the opening,
// then loop back to the first sample after that opening.
function joinSurf(buffer) {
  const n = Math.min(Math.floor(buffer.length / 4), Math.floor(buffer.sampleRate / 2))
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 0.5
      const j = samples.length - n + i
      samples[j] = Math.cos(a) * samples[j] + Math.sin(a) * samples[i]
    }
  }
  return n / buffer.sampleRate
}

// Render individual raindrops once so even a downpour needs only one source.
function patter(ctx, noise) {
  const rate = 22050
  const buffer = ctx.createBuffer(2, rate * 5, rate)
  const hiss = noise.getChannelData(0)
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side)
    for (let j = 0; j < 590; j++) {
      const offset = Math.floor(Math.random() * data.length)
      const frequency = between(800, 5100)
      const level = between(0.05, 0.26) * (1 - frequency / 8000)
      const length = Math.round(between(150, 780))
      const start = Math.floor(Math.random() * (hiss.length - length))
      for (let i = 0; i < length; i++) {
        const t = i / length
        const ring = Math.sin((i * Math.PI * 2 * frequency * (1 + 0.16 * t)) / rate)
        const decay = (1 - t) * (1 - t)
        data[(offset + i) % data.length] += level * (hiss[start + i] + ring) * decay * decay
      }
    }
  }
  return buffer
}

export class Ambience {
  constructor(ctx, output, noise, samples) {
    this.ctx = ctx
    this.output = output
    this.noise = noise
    this.samples = samples
    this.wind = this.layer(noise, 0.77, -0.27)
    this.water = this.layer(noise, 1.13, 0.29)
    this.drops = this.layer(patter(ctx, noise), 1)
    this.nextBird = ctx.currentTime + between(2.5, 6)
    this.nextCreak = this.nextWave = this.nextBreath = this.nextSpark = 0
  }

  layer(buffer, rate, pan) {
    const c = this.ctx
    const src = c.createBufferSource()
    const filter = c.createBiquadFilter()
    const gain = c.createGain()
    src.loop = true
    if (buffer === this.samples.surf) src.loopStart = joinSurf(buffer)
    src.buffer = buffer
    src.playbackRate.value = rate
    gain.gain.value = 0
    filter.Q.value = 0.7
    if (pan != null) {
      const p = c.createStereoPanner()
      p.pan.value = pan
      filter.type = 'bandpass'
      gain.connect(p).connect(this.output)
    } else gain.connect(this.output)
    src.connect(filter).connect(gain)
    src.start()
    let level, cutoff
    return (v, hz) => {
      if (level !== v) gain.gain.setTargetAtTime(v, c.currentTime, 0.22)
      if (cutoff !== hz) filter.frequency.setTargetAtTime(hz, c.currentTime, 0.17)
      level = v
      cutoff = hz
    }
  }

  // A swept band of noise for wind and spray, or a pitched partial for tiny resonances.
  // Thunder for a lightning stroke the game has drawn. near runs from 0, far
  // off, to 1, overhead. Distance takes the crack away and leaves the roll.
  thunder(near = 1, pan = 0) {
    const t = this.ctx.currentTime,
      far = 1 - near,
      level = 0.22 + 0.78 * near * near
    if (near > 0.55) this.voice(t, pan, 0.34 * near, 0.026, 1.6, 506, 130, 0.82)
    this.voice(t, pan, 1.16 * level, 0.12 + 0.6 * far, 3.2 + 1.6 * far, 159 - 55 * far, 50, 0.78)
    this.voice(
      t + between(0.28, 0.82),
      -pan,
      1.09 * level,
      0.42 + 0.5 * far,
      4.6 + far,
      104 - 20 * far,
      45,
      0.74,
    )
  }
  voice(t, pan, volume, attack, duration, start, end, q = 0) {
    const c = this.ctx
    const p = c.createStereoPanner()
    const env = c.createGain()
    const source = q ? c.createBufferSource() : c.createOscillator()
    let voice = source
    if (q) {
      source.buffer = this.noise
      source.loop = true
      source.playbackRate.value = between(0.82, 1.18)
      voice = c.createBiquadFilter()
      voice.type = 'bandpass'
      voice.Q.value = q
      source.connect(voice)
    }
    p.pan.value = pan
    voice.connect(env).connect(p).connect(this.output)
    voice.frequency.setValueAtTime(start, t)
    voice.frequency.exponentialRampToValueAtTime(end, t + duration)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(volume, t + attack)
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    if (q) source.start(t, Math.random() * this.noise.duration)
    else source.start(t)
    source.stop(t + duration)
    return voice.frequency
  }

  bubbles(t, strength) {
    const pan = between(-0.6, 0.6)
    for (let i = 0; i < 6; i++) {
      const f = between(180, 780)
      const v = strength * between(0.02, 0.046)
      this.voice(t + between(0, 0.42), pan + between(-0.23, 0.23), v, 0.002, 0.134 - f / 11000, f, f * 1.6)
    }
  }

  creak(t, strength) {
    const pan = between(-0.61, 0.61)
    const f = between(220, 380)
    this.voice(t, pan, strength * 0.44, 0.023, 0.46, 161, 98, 1.5)
    this.voice(t, pan, strength * 0.73, 0.09, 0.69, f, f * 0.68, 15)
    // A block on the other side of the boat takes up the slack.
    const slack = t + between(0.17, 0.38)
    this.voice(slack, -pan, strength * 0.24, 0.002, 0.16, 736, 501, 5)
    this.voice(slack + 0.06, -pan, strength * 0.17, 0.004, 0.13, 630, 527, 4)
    for (let i = 0; i < 5; i++) {
      const start = t + i * between(0.022, 0.047)
      this.voice(start, pan, strength * (0.44 - 0.05 * i), 0.003, 0.13, f, f * 0.54, 3)
    }
  }

  bird(t, port) {
    const pan = between(-0.8, 0.8)
    const pitch = [1060, 2480, 1640][port] * between(0.86, 1.15)
    const length = [0.52, 0.16, 0.32][port]
    const count = port === 1 ? 4 : 2
    for (let i = 0; i < count; i++) {
      const f = pitch * between(0.84, 1.08)
      const d = length * between(0.72, 1.2)
      for (const harmonic of [1, 2]) {
        const hz = f * harmonic
        const bend = this.voice(t, pan, 0.008 / harmonic ** 2, d * 0.28, d, hz * 0.77, hz * 0.56)
        bend.exponentialRampToValueAtTime(hz, t + d * 0.21)
        bend.exponentialRampToValueAtTime(hz * 0.91, t + d * 0.44)
      }
      this.voice(t, pan, 0.064, d * 0.22, d, f * 1.12, f * 0.45, 7)
      t += d * between(0.86, 1.34)
    }
  }

  mix(scene, t, motion) {
    const { sea, storm, inside, dive, menu, paused, shore, falls, wild } = scene
    const breeze = 0.86 + Math.sin(t * 0.72) * 0.11 + Math.sin(t * 1.71) * 0.07
    const level = paused ? 0.46 : menu ? 0.74 : 1
    const weather = dive ? 0 : storm * (inside ? 0.34 : 1)
    const spray = motion * (1 - 0.48 * weather) + falls

    if (!this.surf && this.samples.surf) this.surf = this.layer(this.samples.surf, 1)
    const coast = sea ? 0.11 + shore * 0.09 : 0.038 + shore * 0.162
    const surf = inside ? 0.045 : dive ? 0.15 : menu ? 0.2 : coast
    this.surf?.(level * surf, dive ? 235 : inside ? 1200 : 13000)
    const wind = inside ? 0.028 : sea ? 0.17 : wild ? 0.14 : 0.084
    const windLevel = dive ? 0.39 : wind + (sea ? 0.16 : 0.23) * weather + 0.13 * spray
    this.wind(level * breeze * windLevel, dive ? 98 : 180 + 186 * weather)
    const swim = 0.08 + 0.095 * Math.min(1, scene.speed / 5)
    this.water(
      level * (dive ? swim : 0.11 * spray + 0.072 * weather + swim * (scene.wading || 0) * 0.76),
      dive ? 210 : 1070,
    )
    this.drops(level * (weather * 0.22 + falls * 0.11), inside ? 1420 : 6500)
  }

  tick(scene) {
    const { sea, storm, inside, dive, menu, paused, wild, whale, whalePan } = scene
    const t = this.ctx.currentTime
    const motion = sea ? Math.min(1, Math.abs(scene.speed) / 16) : 0
    this.mix(scene, t, motion)
    if (scene.cave && !paused && t >= this.nextCreak) {
      this.creak(t, 0.54)
      this.nextCreak = t + between(5, 12)
    }
    if (!menu && dive !== this.diving && this.diving != null) {
      this.voice(t, 0, 0.62, 0.057, 1.24, dive ? 1140 : 280, dive ? 85 : 2400, 0.85)
      this.bubbles(t + 0.1, 0.95)
      this.nextBreath = t + between(1.9, 3.8)
    }
    if (sea && !this.sailing && !menu) {
      this.creak(t, 1.3)
      this.nextCreak = t + between(3.6, 9.4)
    }
    if (whale && !this.spout && !paused) {
      this.voice(t, whalePan, 0.72 * whale, 0.12, 1.33, 320, 140, 0.75)
      this.voice(t, whalePan, 0.32 * whale, 0.24, 1.65, 2100, 620, 0.72)
    }
    this.spout = whale > 0
    this.sailing = sea
    this.diving = dive
    if (menu || paused) return

    if (scene.fire && t >= this.nextSpark) {
      const pan = scene.firePan * 0.7
      this.voice(t, pan, 0.19 * scene.fire, 0.061, 0.73, 475, 156, 1.1)
      for (let j = 0; j < 3; j++)
        this.voice(
          t + between(0, 0.23),
          pan,
          scene.fire * between(0.07, 0.25),
          0.001,
          between(0.026, 0.105),
          between(1300, 4900),
          380,
          1.3,
        )
      this.nextSpark = t + between(0.14, 0.48)
    }
    if (dive && t >= this.nextBreath) {
      this.bubbles(t, 0.5)
      this.nextBreath = t + between(1.9, 3.8)
    }
    if (sea && t >= this.nextWave) {
      const pan = between(-0.89, 0.89)
      const strength = 0.19 + 0.22 * motion + 0.13 * storm
      this.voice(t, pan, strength, 0.055, 0.83, 520, 145, 1.08)
      this.voice(t + 0.06, pan, strength * 0.39, 0.09, 0.7, 1740, 720, 0.74)
      this.nextWave = t + between(0.56, 1.66) * (1 - motion * 0.44)
    }
    if (sea && t >= this.nextCreak) {
      this.creak(t, between(0.76, 1.1))
      this.nextCreak = t + between(3.6, 9.4)
    }
    if (!inside && !sea && !dive && storm < 0.23 && t >= this.nextBird) {
      this.bird(t, scene.port)
      this.nextBird = t + between(wild ? 6 : 11, wild ? 16 : 26)
    }
  }
}
