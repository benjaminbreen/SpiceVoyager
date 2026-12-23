import * as T from 'three'
import { rng } from './world.js'
import { handheld } from './mesh.js'

// One spray of leaves seen from outside the tree. The deep leaves come first
// and the ones in the light last. `tones` runs from shade to sun.
export function spray(g, R, size, tones) {
  const count = 112
  for (let j = 0; j < count; j++) {
    const front = j / count,
      a = R() * Math.PI * 2,
      t = Math.sqrt(R()) * (1 - 0.34 * front)
    const x = size * (0.5 + 0.29 * t * Math.cos(a)),
      y = size * (0.5 + 0.29 * t * Math.sin(a) - 0.045 * front)
    const d = size * (0.12 + 0.07 * R()),
      w = d * (0.25 + 0.08 * R())
    const lift = 0.72 * front + 0.45 * (0.5 - y / size) + 0.22 * R()
    const k = Math.max(0, Math.min(tones.length - 2, Math.floor(lift * (tones.length - 1))))
    g.save()
    g.translate(x, y)
    g.rotate(a + (R() - 0.5) * 1.8)
    for (const [half, tone] of [
      [1, tones[k]],
      [0, tones[k + 1]],
    ]) {
      g.beginPath()
      g.fillStyle = tone
      g.moveTo(0, 0)
      g.bezierCurveTo(0.2 * d, -w, 0.68 * d, -0.62 * w, d, 0)
      if (half) g.bezierCurveTo(0.68 * d, 0.62 * w, 0.2 * d, w, 0, 0)
      else g.quadraticCurveTo(0.5 * d, -0.06 * w, 0, 0)
      g.fill()
    }
    g.restore()
  }
}

// One illustrated cutout sheet for all near-field plant and building details.
// Atlas coordinates start at the top left. Leave a gutter for the mip chain.
let map
export function botanicalAtlas() {
  if (map) return map
  const N = handheld ? 256 : 384
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 4 * N
  const g = sheet.getContext('2d'),
    R = rng(9041)
  const line = (x, y, u, v, w, c) => {
    g.beginPath()
    g.strokeStyle = c
    g.lineWidth = w
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.stroke()
  }
  function leaf(x, y, tx, ty, w, c) {
    const a = Math.atan2(ty - y, tx - x),
      d = Math.hypot(tx - x, ty - y)
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.beginPath()
    g.fillStyle = c
    g.moveTo(0, 0)
    g.bezierCurveTo(0.23 * d, -w, 0.66 * d, -w * 0.47, d, 0)
    g.bezierCurveTo(0.68 * d, 0.22 * w, 0.3 * d, 0.83 * w, 0, 0)
    g.fill()
    g.restore()
  }
  for (let id = 0; id < 16; id++) {
    g.save()
    g.translate((id % 4) * N, Math.floor(id / 4) * N)
    g.scale(N / 256, N / 256)
    g.beginPath()
    g.rect(2, 2, 252, 252)
    g.clip()
    if (id === 0) {
      // A spare white swatch also carries the grain on small solid shapes.
      g.fillStyle = '#fff'
      g.fillRect(0, 0, 256, 256)
      g.fillStyle = '#68483b1a'
      for (let j = 0; j < 1500; j++) g.fillRect(R() * 256, R() * 256, 1, 1)
    } else if (id === 1) {
      for (const sign of [-1, 1])
        for (let j = 0; j < 67; j++) {
          const t = j / 67,
            y = 246 - t * 227,
            w = 112 * (0.8 + R() * 0.2) * Math.sin(t * 3.14) ** 0.64
          leaf(
            128,
            y,
            128 + w * sign,
            y - 18 - w * (0.13 + 0.19 * t),
            4 + R() * 4,
            j % 3 ? '#fffac5' : '#bdd699',
          )
        }
      line(128, 252, 128, 8, 3.5, '#ffe09a')
    } else if (id === 2) {
      for (let j = -19; j <= 19; j++) {
        const a = j * 0.063,
          d = 114 + R() * 15
        leaf(128, 147, 128 + d * Math.sin(a), 152 - d * Math.cos(a), 17, j % 2 ? '#eff5b6' : '#98c78e')
      }
      line(128, 252, 128, 134, 6, '#dcb675')
    } else if (id === 3) {
      for (const sign of [-1, 1])
        for (let j = 1; j < 56; j++) {
          const y = 249 - j * 4.1,
            w = 105 * Math.sin((Math.PI * j) / 56) ** 0.58
          if (j % 14 === 2) continue
          const x = 128 + sign * w
          line(128, y, x, y - 23, 5.3, j % 3 ? '#bddd99' : '#e1f398')
          line(128, y, x, y - 23, 1.3, '#9aba78')
        }
      line(128, 252, 128, 18, 6, '#ffeea6')
    } else if (id === 4) {
      spray(g, R, 256, ['#4d6b52', '#6d8f66', '#94b57c', '#bdd493', '#e4eeae', '#f6f8cd'])
    } else if (id === 5) {
      for (let j = 0; j < 58; j++) {
        const x = R() * 201 + 24,
          k = R() * 55 - 28,
          y = 10 + R() * 153
        leaf(x, 256, x + k, y, 4 + R() * 6, ['#f9ed99', '#9abe71', '#d1e18d', '#ffdf85'][j % 4])
        if (j % 7 === 2) leaf(x + k * 0.85, y + 25, x + k, y, 6, '#f8cd81')
      }
    } else if (id === 6) {
      // Splints, shredded husks and dropped leaves.
      for (let j = 0; j < 29; j++) {
        const x = 38 + R() * 180,
          y = 38 + R() * 180,
          q = R() * 6.28
        leaf(
          x,
          y,
          x + Math.sin(q) * 37,
          y + Math.cos(q) * 36,
          R() * 17 + 7,
          ['#b89759', '#576c33', '#debb5c', '#8e6336'][j % 4],
        )
        line(x, y, x + Math.sin(q) * 28, y + Math.cos(q) * 27, 1.2, '#e5cb91')
      }
    } else if (id === 7) {
      for (const side of [-1, 1])
        for (let j = -17; j <= 17; j++)
          line(128 + side * 17 * j, 0, 128 + side * 17 * (j + 8), 256, 1.9, '#ede0ce')
      for (const y of [4, 250]) line(0, y, 256, y, 7, '#ffe59d')
    } else if (id === 8 || id === 9) {
      g.fillStyle = id === 9 ? '#fff4d8' : '#e6c094'
      g.fillRect(0, 0, 256, 256)
      for (let j = 0; j < 540; j++) {
        const x = R() * 256,
          y = R() * 256
        g.fillStyle = R() < 0.5 ? '#60372034' : '#fff1ac45'
        g.fillRect(x, y, id === 9 ? 0.81 : 1 + R() * 3, 10 + R() * 92)
      }
      if (id === 8) {
        for (let j = 0; j <= 4; j++) {
          line(0, j * 64, 256, j * 64, 4, '#563627')
          line(0, j * 64 + 3, 256, j * 64 + 3, 1, '#ffce8c')
          for (let x = 0; x < 256; x += 5) line(x, j * 64 - 5, x, j * 64 + 4, 2, '#e6b47d')
        }
      } else
        for (const y of [8, 225]) {
          for (let j = 0; j < 16; j++) {
            const x = j * 16
            line(x, y, x + 8, y + 13, 3, '#822f26')
            line(x + 8, y + 13, x + 16, y, 3, '#822f26')
          }
          for (const k of [-3, 17, 21]) line(0, y + k, 256, y + k, 2, '#572325')
        }
    } else if (id === 10) {
      for (let j = 0; j < 74; j++) {
        const x = R() * 256
        line(x, 0, x - 8 + 16 * R(), 256, 2 + R() * 6, R() < 0.6 ? '#e0bc88' : '#b28b62')
      }
      for (let j = 0; j < 25; j++) line(0, j * 11, 256, j * 11, 3, '#71453162')
    } else if (id === 11) {
      for (let j = 0; j < 62; j++) {
        const x = R() * 256,
          y = R() * 256
        g.fillStyle = j % 2 ? '#552f2294' : '#f9d68985'
        g.fillRect(x, y, 2 + R() * 12, 1 + R() * 3)
      }
    } else if (id === 12) {
      // Palm leaf plaited into sheets: each course slants against the last and
      // is lapped over the one below.
      g.fillStyle = '#6d4a2c'
      g.fillRect(0, 0, 256, 256)
      for (let j = 7; j >= 0; j--) {
        const y = j * 32,
          slant = j % 2 ? 22 : -22
        for (let x = -30; x < 290; x += 6.4) {
          const tone = R()
          line(x, y, x + slant, y + 35, 6, tone < 0.2 ? '#a98351' : tone < 0.7 ? '#d6b57c' : '#efd9a4')
          line(x + 2.6, y, x + 2.6 + slant, y + 35, 0.9, '#6b45277d')
        }
        g.fillStyle = '#3d241470'
        g.fillRect(0, y, 256, 4)
        line(0, y + 32, 256, y + 32, 2, '#f7e6b88c')
      }
    } else if (id === 13) {
      for (let j = 0; j < 25; j++) {
        const a = j * 2.4,
          rad = R() * 95,
          x = 128 + rad * Math.cos(a),
          y = 128 + rad * Math.sin(a)
        leaf(x, y, x + R() * 66 - 33, y + 24, 24, '#90ad5a')
        if (j % 3 === 1)
          for (let k = 0; k < 9; k++) {
            g.beginPath()
            g.fillStyle = k % 2 ? '#ffa645' : '#dd6030'
            g.arc(x + 2 * Math.sin(k), y + k * 3, 2.8, 0, 6.29)
            g.fill()
          }
      }
    } else if (id === 14) {
      for (let j = 0; j < 550; j++) {
        const x = R() * 256,
          y = R() * 256
        leaf(x, y, x + R() * 6, y + 32, 12, y < 120 ? '#95b47c' : '#648a6c')
      }
    } else {
      const grad = g.createRadialGradient(128, 128, 0, 128, 128, 124)
      grad.addColorStop(0, '#fff')
      grad.addColorStop(0.54, '#ffffffa9')
      grad.addColorStop(1, '#ffffff00')
      g.fillStyle = grad
      g.fillRect(0, 0, 256, 256)
    }
    g.restore()
  }
  map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.premultiplyAlpha = true
  map.anisotropy = handheld ? 1 : 4
  return map
}
