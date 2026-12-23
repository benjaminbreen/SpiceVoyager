import { rng } from './world.js'
// White ground lets the dyer tint a bolt without repainting the border.
// The same repeats appear at a trader's counter and on finished clothing.
export function weave(name) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d'),
    rand = rng(6043)
  g.fillStyle = '#fff7e2'
  g.fillRect(0, 0, 512, 512)
  const stripe = (x, w, color) => {
    g.fillStyle = color
    g.fillRect(x, 0, w, 512)
  }
  const ink = '#483139',
    mid = '#996354'
  if (name === 'canvas') {
    // Plain sailcloth: slubs in the yarn, and the sun and salt of a few seasons.
    for (let i = 0; i < 46; i++) {
      const x = rand() * 512,
        y = rand() * 512,
        r = 30 + rand() * 90
      const spot = g.createRadialGradient(x, y, 0, x, y, r)
      spot.addColorStop(0, i % 3 ? 'rgba(150,112,64,.10)' : 'rgba(255,255,250,.34)')
      spot.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = spot
      // The cloth repeats, so a stain at one side goes on at the other.
      for (const u of [-512, 0, 512])
        for (const v of [-512, 0, 512]) {
          g.setTransform(1, 0, 0, 1, u, v)
          g.fillRect(x - r, y - r, 2 * r, 2 * r)
        }
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
    for (let i = 0; i < 512; i += 4)
      for (let j = 0; j < 512; j += 4) {
        const over = (i + j) % 8 === 0
        g.fillStyle = `rgba(${over ? '255,250,236' : '92,66,38'},${(over ? 0.1 : 0.09) + rand() * 0.13})`
        g.fillRect(i, j, over ? 4 : 3, over ? 3 : 4)
      }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = 'rgba(98,70,40,.13)'
      g.fillRect(rand() * 512, Math.floor(rand() * 128) * 4, 16 + rand() * 60, 2)
    }
    return c
  }
  if (name === 'pinstripe') {
    for (let i = 0; i < 512; i += 32) {
      stripe(i, 3, mid)
      stripe(i + 6, 1, ink)
    }
  } else if (name === 'ikat') {
    for (let x = 0; x < 512; x += 2) {
      const h = 2 + rand() * 5
      for (let j = -1; j < 5; j++) {
        const y = j * 128 + Math.abs((x % 128) - 64) * 0.95 + h
        for (const [dy, d, col] of [
          [0, 47, ink],
          [9, 27, mid],
          [17, 6, '#f9dfa7'],
          [62, 6, ink],
          [75, 6, mid],
        ]) {
          g.fillStyle = col
          g.fillRect(x, y + dy, 2, d)
        }
      }
    }
  } else {
    for (let i = 0; i <= 8; i++)
      for (let j = 0; j <= 8; j++) {
        const small = (i + j) % 2 === 1
        g.save()
        g.translate(i * 64, j * 64)
        g.rotate(small ? Math.PI / 4 : 0)
        if (small) g.scale(0.46, 0.46)
        for (let k = 0; k < 8; k++) {
          g.rotate(Math.PI / 4)
          g.fillStyle = ink
          g.beginPath()
          g.ellipse(0, -22, 7, 15, 0, 0, 7)
          g.fill()
          g.fillStyle = '#ffcf91'
          g.beginPath()
          g.ellipse(0, -20, 2.6, 7, 0, 0, 7)
          g.fill()
          g.fillStyle = mid
          g.fillRect(-2, -46, 4, 5)
        }
        g.fillStyle = mid
        g.beginPath()
        g.arc(0, 0, 10, 0, 7)
        g.fill()
        g.fillStyle = ink
        g.fillRect(-4, -4, 8, 8)
        g.restore()
      }
  }
  for (let i = 0; i < 512; i += 2) {
    stripe(i, 1, 'rgba(64,30,16,' + rand() * 0.19 + ')')
    g.fillStyle = 'rgba(72,39,20,' + rand() * 0.16 + ')'
    g.fillRect(0, i, 512, 1)
  }
  return c
}
