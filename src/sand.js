import { rng } from './world.js'

// Make a repeatable grain bed. Dunes and dampness are added at world scale in the terrain shader.
export function grains(n) {
  const random = rng(1680)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const c = canvas.getContext('2d')
  const image = c.createImageData(n, n)
  const f = new Float32Array(n * n)
  for (let step = n / 4; step >= 2; step /= 2) {
    const k = n / step
    const field = Float32Array.from({ length: k * k }, () => random() - 0.5)
    const at = (x, y) => field[(y % k) * k + (x % k)]
    const ease = (a) => a * a * (3 - 2 * a)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = Math.floor(i / step),
          y = Math.floor(j / step)
        const a = ease(i / step - x),
          b = ease(j / step - y)
        f[j * n + i] +=
          (1 - b) * (at(x, y) * (1 - a) + at(x + 1, y) * a) +
          b * (at(x, y + 1) * (1 - a) + at(x + 1, y + 1) * a)
      }
  }
  for (let k = 0; k < f.length; k++) {
    const speck = random()
    const a = 8 * f[k] + (random() - 0.5) * 30 + (speck < 0.048 ? -47 : speck > 0.96 ? 34 : 0)
    image.data[4 * k] = 222 + a * 0.73
    image.data[4 * k + 1] = 183 + a
    image.data[4 * k + 2] = 129 + a * 1.1
    image.data[4 * k + 3] = 255
  }
  c.putImageData(image, 0, 0)
  c.scale(n / 512, n / 512)
  // Tiny flakes of worn shell with a dark buried side.
  for (let i = 0; i < 530; i++) {
    const x = random() * 502 + 5,
      y = random() * 502 + 5,
      w = 0.6 + random() ** 4 * 3.4
    const tint = ['#fff1ce', '#d08b57', '#956758', '#f9d3a0', '#fff7e3'][Math.floor(random() * 5)]
    c.save()
    c.translate(x, y)
    c.rotate(random() * Math.PI)
    for (const [dy, col] of [
      [0.85, '#76442171'],
      [0, tint],
    ]) {
      c.fillStyle = col
      c.beginPath()
      c.ellipse(0, dy, w, w * 0.58, 0, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
  }
  return canvas
}
