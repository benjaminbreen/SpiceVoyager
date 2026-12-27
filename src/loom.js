import { rng } from './world.js'
// Cloths that travelers brought with them. These carry their own dyes.
const bolts = {
  // Painted cotton for the Coromandel stalls. Indigo leaves, red flowers and
  // a running vine on undyed ground. An original repeat, with colours from
  // metmuseum.org/perspectives/painting-with-dyes-early-modern-south-asia
  chintz(g) {
    const outline = '#48212b'
    const stroke = (d, color, w) => {
      g.strokeStyle = color
      g.lineWidth = w
      g.stroke(new Path2D(d))
    }
    const petal = (d, color) => {
      g.fillStyle = color
      g.fill(new Path2D(d))
      stroke(d, outline, 2)
    }
    g.lineCap = 'round'
    for (let i = 0; i < 2; i++)
      for (let j = -1; j < 5; j++) {
        g.save()
        g.translate(128 + i * 256, j * 128 + i * 64)
        g.scale(j % 2 ? -1 : 1, 1)
        stroke('M0 0 C-76 51 -27 109 0 128 M-30 69 Q-6 58 35 64', outline, 7)
        stroke('M0 0 C-76 51 -27 109 0 128 M-30 69 Q-6 58 35 64', '#af5530', 3)
        for (const sign of [-1, 1]) {
          g.save()
          g.translate(-33, 63)
          g.scale(1, sign)
          petal('M0 0 Q-28 1 -41 16 L-42 10 Q-62 20 -77 50 Q-58 42 -38 39 L-45 36 Q-13 34 0 0Z', '#275368')
          stroke('M-9 8 Q-32 27 -64 41 M-26 20 L-33 29 M-47 32 L-47 23', '#f8d590', 2.5)
          g.restore()
        }
        g.translate(47, 63)
        for (let k = 0; k < 8; k++) {
          g.rotate(Math.PI / 4)
          petal('M0 4 C-10 21 -24 34 -12 48 Q-2 46 0 56 Q2 46 12 48 C24 34 10 21 0 4Z', '#ae2921')
          stroke('M0 17 Q-12 31 -8 41 M0 20 L0 44 M0 17 Q12 31 8 41', '#ffe1a4', 2.6)
        }
        for (const [r, dye] of [
          [18, outline],
          [15, '#ecaa44'],
          [10, '#243659'],
          [5, '#fff0c5'],
        ]) {
          g.beginPath()
          g.arc(0, 0, r, 0, 2 * Math.PI)
          g.fillStyle = dye
          g.fill()
        }
        g.restore()
      }
  },
  // Red cotton painted on the Coromandel coast for the Siamese market: a net of
  // small lozenges, each with a flame-edged flower.
  siamese(g) {
    g.fillStyle = '#8e2a22'
    g.fillRect(0, 0, 512, 512)
    const step = 128
    for (let i = -1; i <= 8; i++)
      for (let j = -1; j <= 8; j++) {
        if ((i + j) % 2) continue
        g.save()
        g.translate((i * step) / 2, (j * step) / 2)
        g.strokeStyle = '#f0cf8d'
        g.lineWidth = 3.4
        g.beginPath()
        for (const [x, y] of [
          [0, -60],
          [56, 0],
          [0, 60],
          [-56, 0],
          [0, -60],
        ])
          g.lineTo(x, y)
        g.stroke()
        for (let k = 0; k < 4; k++) {
          g.rotate(Math.PI / 2)
          g.fillStyle = '#f3dba6'
          g.beginPath()
          g.moveTo(0, -46)
          g.bezierCurveTo(9, -33, 15, -24, 0, -9)
          g.bezierCurveTo(-15, -24, -9, -33, 0, -46)
          g.fill()
          g.fillStyle = '#28433f'
          g.beginPath()
          g.moveTo(0, -36)
          g.bezierCurveTo(5, -28, 7, -22, 0, -14)
          g.bezierCurveTo(-7, -22, -5, -28, 0, -36)
          g.fill()
          g.fillStyle = '#d98f3f'
          g.beginPath()
          g.arc(15, -15, 4, 0, 7)
          g.fill()
        }
        g.fillStyle = '#f3dba6'
        g.beginPath()
        g.arc(0, 0, 8, 0, 7)
        g.fill()
        g.fillStyle = '#8e2a22'
        g.beginPath()
        g.arc(0, 0, 3.6, 0, 7)
        g.fill()
        g.restore()
      }
  },
  // Silk and cotton stripe, with a small flower sprig up every broad stripe.
  sprig(g) {
    for (let x = 0; x < 512; x += 128) {
      for (const [at, w, col] of [
        [0, 72, '#d99a3c'],
        [72, 5, '#5f1f26'],
        [77, 6, '#f6e3b4'],
        [83, 28, '#8b2b2f'],
        [111, 6, '#f6e3b4'],
        [117, 5, '#5f1f26'],
        [122, 6, '#d99a3c'],
      ]) {
        g.fillStyle = col
        g.fillRect(x + at, 0, w, 512)
      }
      for (let j = 0; j < 8; j++) {
        const y = j * 64 + (x / 128) * 32,
          lean = j % 2 ? 1 : -1
        g.strokeStyle = '#3d5a45'
        g.lineWidth = 3
        g.beginPath()
        g.moveTo(x + 36, y + 24)
        g.quadraticCurveTo(x + 36 + 9 * lean, y + 6, x + 36, y - 10)
        g.stroke()
        g.fillStyle = '#3d5a45'
        for (const s of [-1, 1]) {
          g.beginPath()
          g.ellipse(x + 36 + 10 * s, y + 9, 8, 3.6, 0.6 * s, 0, 7)
          g.fill()
        }
        for (let k = 0; k < 5; k++) {
          const a = (k * 2 * Math.PI) / 5
          g.fillStyle = '#a5322d'
          g.beginPath()
          g.arc(x + 36 + 7 * Math.sin(a), y - 14 - 7 * Math.cos(a), 5.4, 0, 7)
          g.fill()
        }
        g.fillStyle = '#fbe8bc'
        g.beginPath()
        g.arc(x + 36, y - 14, 4, 0, 7)
        g.fill()
        g.fillStyle = '#f0c65f'
        g.beginPath()
        g.arc(x + 97, y + 30, 4, 0, 7)
        g.fill()
      }
    }
  },
  // Gujarati check: the yarns are dyed first, so the colours cross.
  check(g) {
    g.fillStyle = '#f1e6cc'
    g.fillRect(0, 0, 512, 512)
    for (const turn of [0, 1]) {
      g.save()
      if (turn) {
        g.translate(512, 0)
        g.rotate(Math.PI / 2)
      }
      for (let x = 0; x < 512; x += 128)
        for (const [at, w, col] of [
          [0, 58, 'rgba(28,44,92,.62)'],
          [66, 6, 'rgba(28,44,92,.7)'],
          [88, 16, 'rgba(168,40,38,.72)'],
          [112, 6, 'rgba(28,44,92,.7)'],
        ]) {
          g.fillStyle = col
          g.fillRect(x + at, 0, w, 512)
        }
      g.restore()
    }
  },
  // A sash woven across with bars and little flowers.
  sashwork(g) {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 128) {
      for (const [at, h, col] of [
        [0, 8, '#c98f3a'],
        [12, 4, '#5a2430'],
        [96, 4, '#5a2430'],
        [104, 8, '#c98f3a'],
      ]) {
        g.fillStyle = col
        g.fillRect(0, y + at, 512, h)
      }
      for (let x = 0; x < 512; x += 64) {
        g.fillStyle = '#c98f3a'
        g.beginPath()
        g.moveTo(x + 32, y + 26)
        g.lineTo(x + 50, y + 56)
        g.lineTo(x + 32, y + 86)
        g.lineTo(x + 14, y + 56)
        g.fill()
        g.fillStyle = '#5a2430'
        g.beginPath()
        g.arc(x + 32, y + 56, 8, 0, 7)
        g.fill()
      }
    }
  },
}
export const bolt = (name) => name in bolts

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
  if (bolts[name]) bolts[name](g)
  else if (name === 'pinstripe') {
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
