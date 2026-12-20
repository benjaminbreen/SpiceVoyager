// Bake a wraparound bank of cumulus. The two color channels hold optical
// thickness and scattered light, so the same clouds work at dawn and at night.
import { spawnSync } from 'node:child_process'
import { rng } from '../src/world.js'
const random = rng(7319)
const width = 3072,
  height = 512
const values = Float32Array.from({ length: 128 ** 3 }, () => random() - 0.5)
const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (u) => u * u * (3 - 2 * u)
const mix = (a, b, t) => a + (b - a) * t
function noise(x, y, z) {
  const a = Math.floor(x),
    b = Math.floor(y),
    c = Math.floor(z)
  const f = ease(x - a),
    g = ease(y - b),
    h = ease(z - c)
  const i = a & 127,
    j = (a + 1) & 127,
    k = (b & 127) * 128,
    l = ((b + 1) & 127) * 128
  const m = (c & 127) * 16384,
    n = ((c + 1) & 127) * 16384
  return mix(
    mix(mix(values[m + k + i], values[m + k + j], f), mix(values[m + l + i], values[m + l + j], f), g),
    mix(mix(values[n + k + i], values[n + k + j], f), mix(values[n + l + i], values[n + l + j], f), g),
    h,
  )
}
const out = Buffer.alloc(width * height * 3)
// March from the far edge towards the viewer, accumulating sunlight along
// a second, sloping ray. A cylindrical domain joins the panorama at the seam.
const size = width * height
const opacity = new Float32Array(size),
  light = new Float32Array(size),
  shadow = new Float32Array(size)
const bands = Float32Array.from({ length: width }, (_, i) => {
  const u = (i * 2 * Math.PI) / width
  return 0.25 + 0.145 * Math.sin(7 * u) + 0.078 * Math.sin(19 * u + 0.7) + 0.082 * Math.cos(3 * u)
})
const rim = Array.from({ length: width }, (_, i) => [
  Math.cos((i * 2 * Math.PI) / width),
  Math.sin((i * 2 * Math.PI) / width),
])
for (let k = 0; k < 52; k++) {
  const r = 5.4 + k * 0.044
  for (let i = 0; i < width; i++) {
    const [a, b] = rim[i]
    const x = r * a,
      z = r * b
    const top = bands[i]
    for (let j = 0; j < height * 0.75; j++) {
      const y = j / height,
        n = i + width * j
      const sun = shadow[((i + (a > 0 ? width - 3 : 3)) % width) + width * (j + 7)]
      const warp = noise(3 * x, 6 * y, 3 * z)
      const cell = noise(2 * x, y * 9 + warp * 0.5, 2 * z)
      const bias = 0.09 + (y - top) * 1.31
      const shape = cell * 0.67 - bias + warp * 0.25
      if (shape < -0.28 || y < 0.023) {
        shadow[n] = sun * 0.96
        continue
      }
      const depth =
        noise(x * 6, y * 27, z * 6) * 0.38 +
        noise(x * 14, y * 72, z * 14) * 0.215 +
        noise(x * 32, y * 166, z * 32) * 0.122 +
        noise(x * 64, y * 285, z * 64) * 0.056
      const alpha =
        clamp(4.1 * (shape + depth)) *
        ease(clamp((y - 0.027 + 0.015 * warp) * 16)) *
        ease(clamp((0.71 - y) * 6)) *
        0.44
      const through = Math.exp(-0.75 * sun - 0.58 * alpha)
      shadow[n] = sun * 0.96 + alpha
      light[n] = mix(light[n], 0.08 + 0.84 * through + 0.08 * clamp(y * 3), alpha)
      opacity[n] = mix(opacity[n], 1, alpha)
    }
  }
}
for (let i = 0; i < width; i++) {
  const [a, b] = rim[i],
    x = 7 * a,
    z = 7 * b
  for (let j = 0; j < height; j++) {
    const y = j / height,
      n = i + width * j,
      offset = ((height - j - 1) * width + i) * 3
    const w = noise(x * 2.1, y * 22, z * 2.1)
    const d = noise(x * 7, y * 44, z * 7)
    const veil = clamp((noise(x * 0.79, y * 23 + 1.6 * w, z * 0.79) + 0.46 * d + 0.15 * w - 0.16) * 1.51)
    const haze = ease(clamp(0.54 - 6 * y + w * 0.69 + 0.36 * d))
    out[offset] = 255 * Math.max(haze, opacity[n])
    out[offset + 1] = 255 * clamp(light[n] + (1 - opacity[n]) * 0.78)
    out[offset + 2] = 255 * veil
  }
}
const result = spawnSync('cwebp', ['-quiet', '-q', '92', '-o', 'public/art/monsoon-clouds.webp', '--', '-'], {
  input: Buffer.concat([Buffer.from('P6\n' + width + ' ' + height + '\n255\n'), out]),
})
if (result.status !== 0) throw result.error ?? Error(result.stderr.toString())
