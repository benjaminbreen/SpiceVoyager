import { asset } from './assets.js'
import { Ambience } from './ambience.js'
import { Foley } from './foley.js'
import { Music } from './music.js'
import { play, space, tone } from './instruments.js'

const recordings = {
  instruments: 'instruments.mp3',
  step: 'step-sand.mp3',
  goat: 'goat-bleat.mp3',
  surf: 'shore-surf.mp3',
}
const cues = {
  travel: [57, 64, 71, 76],
  burst: [60, 64, 67, 72, 76, 79],
  chime: [69, 76, 81],
  miss: [55, 52],
}
const steps = [57, 60, 64, 67, 69, 72, 76, 79]

export class Sound {
  constructor(settings, getScene) {
    this.cfg = settings
    this.getScene = getScene
    this.samples = {}
  }

  async load(name) {
    try {
      const response = await fetch(asset(recordings[name]))
      if (!response.ok) throw new Error(response.statusText)
      this.samples[name] = await this.ctx.decodeAudioData(await response.arrayBuffer())
    } catch (error) {
      // A missing recording shouldn't stop the other sounds or the synth tune.
      console.warn('Audio unavailable', name, error)
    }
  }

  init() {
    const c = (this.ctx = new AudioContext())
    const bus = (target) => {
      const channel = c.createGain()
      channel.connect(target)
      return channel
    }
    const limit = c.createDynamicsCompressor()
    limit.threshold.value = -5
    limit.knee.value = 5
    limit.ratio.value = 12
    limit.attack.value = 0.003
    limit.release.value = 0.18
    limit.connect(c.destination)
    this.master = bus(limit)
    this.master.gain.value = 0
    this.musicLevel = bus(this.master)
    this.effectsLevel = bus(this.master)
    this.environmentLevel = bus(this.master)
    this.filter = c.createBiquadFilter()
    this.filter.frequency.value = 16000
    this.filter.Q.value = -2
    this.filter.connect(this.effectsLevel)
    this.effects = bus(this.filter)
    this.room = space(this.effects, this.filter, 1.18, 0.4)
    const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const data = noise.getChannelData(0)
    for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1
    this.ambience = new Ambience(c, this.environmentLevel, noise, this.samples)
    this.foley = new Foley(c, this.effects, noise, this.samples)
    this.music = new Music(c, this.musicLevel, this.samples)
    this.ready = Promise.all(Object.keys(recordings).map((name) => this.load(name)))
    this.update()
  }

  start() {
    if (!globalThis.AudioContext || document.hidden || !this.cfg.sound) return
    if (!this.ctx) this.init()
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
    // Schedule ahead on the audio clock, independent of the WebGL frame rate.
    this.timer ??= setInterval(() => this.tick(), 85)
  }

  suspend() {
    clearInterval(this.timer)
    this.timer = null
    this.ctx?.suspend().catch(() => {})
  }

  update() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const cfg = this.cfg
    this.master.gain.setTargetAtTime(cfg.sound / 70, t, 0.012)
    this.effectsLevel.gain.setTargetAtTime(cfg.effectsLevel / 65, t, 0.016)
    this.environmentLevel.gain.setTargetAtTime(cfg.environmentLevel / 86, t, 0.016)
    this.mix(this.getScene())
  }

  mix(scene) {
    const t = this.ctx.currentTime
    const quiet = scene.paused && !scene.settings
    const level = this.cfg.music ? (this.cfg.musicLevel / 75) * (quiet ? 0.61 : 1) : 0
    if (this.level !== level) {
      this.level = level
      this.musicLevel.gain.setTargetAtTime(level, t, level ? 0.09 : 0.012)
    }
    const cutoff = scene.inside ? 6900 : 16000
    if (this.cutoff !== cutoff) {
      this.cutoff = cutoff
      this.filter.frequency.setTargetAtTime(cutoff, t, 0.12)
      this.room.gain.setTargetAtTime(scene.inside ? 0.88 : 0.29, t, 0.12)
    }
  }

  fire(kind, value) {
    if (!this.ctx || !this.cfg.sound || !this.cfg.effectsLevel) return
    const scene = this.getScene()
    const t = this.ctx.currentTime
    const out = this.effects
    if (kind === 'parry' || kind === 'clash' || kind === 'tell') {
      const parry = kind === 'parry',
        signal = kind === 'tell'
      const n = signal ? (value ? 40 : 55) : parry ? 78 : 58
      tone(out, n, t, signal ? 0.22 : 0.11, 0.145, 'triangle', 0.003)
      tone(out, n + (parry ? 12 : 7), t + 0.034, parry ? 0.38 : 0.15, 0.088, 'sine', 0.002)
      if (parry) tone(out, n + 19, t + 0.073, 0.42, 0.071, 'sine', 0.003)
      return
    }
    // A new level climbs and holds. A skill learned is a small bell with a shimmer.
    if (kind === 'level') {
      ;[57, 64, 69, 73, 76, 81].forEach((n, i) =>
        tone(out, n, t + i * 0.085, i > 3 ? 1.5 : 0.7, 0.075, i % 2 ? 'sine' : 'triangle', 0.004),
      )
      return
    }
    if (kind === 'star') {
      ;[76, 83, 88, 95].forEach((n, i) => tone(out, n, t + i * 0.055, 1.1 - i * 0.12, 0.062, 'sine', 0.002))
      return tone(out, 52, t, 0.9, 0.09, 'triangle', 0.01)
    }
    if (kind === 'notch') return tone(out, 91, t, 0.03, 0.017, 'triangle', 0.001)
    if (kind === 'click') {
      tone(out, 71, t, 0.085, 0.056, 'triangle', 0.004)
      tone(out, 83, t + 0.006, 0.094, 0.021, 'sine', 0.003)
      return
    }
    if (kind === 'silver') {
      for (let i = 0; i < 4; i++) {
        const note = 87 + Math.random() * 7
        const at = t + i * 0.058 + Math.random() * 0.024
        tone(out, note, at, 0.22, 0.043, 'sine', 0.002)
        tone(out, note + 15.4, at, 0.13, 0.019, 'sine', 0.002)
      }
      return
    }
    if (kind === 'crest') {
      const chain = Math.max(1, Math.min(8, value || 1))
      const n = steps[chain - 1]
      play(out, this.samples, 'harp', n, t, 0.92, 0.28, 0.04)
      tone(out, n, t, 0.34, 0.085, 'triangle', 0.004)
      tone(out, n + 12, t + 0.015, 0.44, 0.075, 'sine', 0.003)
      if (chain >= 4) {
        tone(out, n + 7, t + 0.05, 0.48, 0.058, 'sine', 0.003)
        tone(out, n + 19, t + 0.09, 0.56, 0.048, 'sine', 0.004)
      }
      return
    }
    if (kind === 'pluck') {
      const pitch = steps[value % steps.length]
      play(out, this.samples, 'harp', pitch, t, 0.86, 0.32, 0.09)
      tone(out, pitch + 12, t, 0.52, 0.105, 'sine', 0.007)
      tone(out, pitch + 24, t + 0.055, 0.36, 0.047)
      return
    }
    const notes = cues[kind]
    if (notes) {
      const travel = kind === 'travel'
      notes.forEach((pitch, i) => {
        const at = t + i * (travel ? 0.119 : 0.083)
        const v = travel ? 0.064 : 0.101
        tone(out, pitch, at, 0.82, v)
        tone(out, pitch + 12.07, at + 0.012, 0.47, v * 0.27)
        play(out, this.samples, 'harp', pitch, at, 1.09, v * 2.5, 0.14 * i - 0.28)
      })
      if (kind === 'burst') {
        play(out, this.samples, 'frame', 0, t, 1.3, 0.27)
        play(out, this.samples, 'viola', 64, t, 1.83, 0.17, 0.24)
      }
      return
    }
    this.foley.fire(kind, value, scene)
  }

  // Called when the sound of a lightning stroke reaches the traveller.
  thunder(near, pan) {
    if (!this.ctx || !this.cfg.sound || !this.cfg.environmentLevel || this.ctx.state !== 'running') return
    this.ambience.thunder(near, pan)
  }

  tick() {
    if (!this.cfg.sound || this.ctx.state !== 'running') return
    const scene = this.getScene()
    this.mix(scene)
    this.ambience.tick(scene)
    const t = this.ctx.currentTime
    if (this.level && (scene.menu || this.samples.instruments || t > 1))
      this.music.tick(scene, this.cfg.soundtrack)
  }
}
