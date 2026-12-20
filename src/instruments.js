// Each row gives the offset in instruments.mp3, seconds per sample, and
// the recorded pitches (MIDI) or percussion takes, in playback order.
const bank = {
  cello: [0, 5, [36, 40, 43, 47, 50, 53, 57]],
  viola: [35, 5, [52, 55, 59, 62, 65, 69, 72]],
  flute: [70, 3.8, [60, 64, 69, 72, 76]],
  harp: [89, 3, [38, 45, 52, 55, 59, 62, 65, 69, 72, 76]],
  zither: [119, 2.4, [47, 51, 56, 59, 63, 68, 71, 75, 80]],
  pizz: [140.6, 1.6, [43, 50, 57]],
  frame: [145.4, 1.5],
  darbuka: [152.9, 0.8],
  shaker: [156.9, 0.4],
  horn: [157.7, 3.5, [43, 50, 53, 57, 60]],
  violin: [175.2, 3.8, [55, 60, 64, 69, 72, 76]],
  trem: [198, 3, [62, 69, 76]],
}
const scatter = (width) => (Math.random() - 0.5) * width

export function play(output, samples, instrument, note, time, duration, volume, pan = 0, bend = 0) {
  if (!samples.instruments) return
  const c = output.context
  const [offset, length, roots] = bank[instrument]
  let take = note
  if (roots) {
    take = 0
    while (take + 1 < roots.length && note > (roots[take] + roots[take + 1]) / 2) take++
  }
  const pitch = roots ? note - roots[take] + scatter(0.054) : scatter(0.73)
  const rate = 2 ** (pitch / 12)
  const bow = ['cello', 'viola', 'violin', 'trem', 'horn'].includes(instrument)
  const wind = instrument === 'flute'
  const source = c.createBufferSource()
  source.buffer = samples.instruments
  // Start the next legato note partway through the breath. Leave silence
  // at the far end of each slice, including when transposing upwards.
  const skip = wind && bend ? 0.19 : 0
  const span = Math.min(duration, (length - skip - 0.04) / rate)
  const t = Math.max(c.currentTime, time + scatter(roots ? 0.018 : 0.011))
  source.playbackRate.value = rate
  if (bend) {
    source.detune.setValueAtTime(bend, t)
    source.detune.linearRampToValueAtTime(0, t + Math.min(0.11, span * 0.34))
  }

  const gain = c.createGain()
  const level = volume * (1 + scatter(0.12))
  const attack = Math.min(span * 0.29, instrument === 'violin' ? 0.1 : bow ? 0.32 : wind ? 0.052 : 0.001)
  const release = Math.min(span * 0.38, bow ? 0.72 : wind ? 0.18 : 0.25)
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(level * (bow ? 0.68 : 1), t + attack)
  if (bow || wind) gain.gain.linearRampToValueAtTime(level * 1.1, t + span * 0.53)
  gain.gain.linearRampToValueAtTime(level * (bow || wind ? 0.83 : 0.99), t + span - release)
  gain.gain.linearRampToValueAtTime(0, t + span)
  const seat = c.createStereoPanner()
  seat.pan.value = pan + scatter(0.058)
  source.connect(gain).connect(seat).connect(output)
  source.start(t, offset + take * length + skip)
  source.stop(t + span)
}

// Shared by the original tune, the glass harmonics and the reward chimes.
export function tone(output, midi, t, duration, volume, type = 'sine', attack = 0.019) {
  const c = output.context
  const oscillator = c.createOscillator()
  oscillator.type = type
  oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12)
  const gain = c.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  oscillator.connect(gain).connect(output)
  oscillator.start(t)
  oscillator.stop(t + duration + 0.01)
}

// A short, dark stereo tail. Early reflections differ in each ear, and
// the high frequencies decay first. Build once per audio context.
export function space(input, output, seconds, amount) {
  const c = input.context
  const impulse = c.createBuffer(2, Math.floor(c.sampleRate * seconds), c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const a = impulse.getChannelData(ch)
    let filtered = 0
    for (let i = Math.floor(0.023 * c.sampleRate); i < a.length; i++) {
      const x = i / a.length
      filtered += (Math.random() * 2 - 1 - filtered) * (0.52 - 0.47 * x)
      a[i] = filtered * (1 - x) ** 3.6
    }
    for (const delay of [0.029, 0.043, 0.071]) a[Math.floor((delay + ch * 0.005) * c.sampleRate)] += 3
  }
  const reverb = c.createConvolver()
  reverb.buffer = impulse
  const wet = c.createGain()
  wet.gain.value = amount
  input.connect(reverb).connect(wet).connect(output)
  return wet
}
