import { rng } from './world.js'

// One course of sun-dried palm strips. The overlap casts a narrow shadow at the top.
export function thatch() {
  const rand = rng(2771)
  const page = document.createElement('canvas')
  page.width = 1024
  page.height = 128
  const c = page.getContext('2d')
  c.fillStyle = '#63422e'
  c.fillRect(0, 0, 1024, 128)
  for (let x = -25; x < 1050; ) {
    const w = 6 + rand() * 14,
      drift = rand() * 16 - 8,
      light = 47 + rand() * 24 + 6 * Math.sin(x / 43)
    const end = 121 + rand() * 18
    c.fillStyle = 'hsl(' + (31 + rand() * 10) + ' 51% ' + light + '%)'
    c.beginPath()
    c.moveTo(x - 5, 0)
    c.lineTo(x + w + 4, 0)
    c.lineTo(x + w + drift, end - 4)
    c.lineTo(x + drift + 3, end)
    c.closePath()
    c.fill()
    for (let j = 0; j < 9; j++) {
      const dx = x + (j / 9) * w
      c.beginPath()
      c.moveTo(dx, 0)
      c.quadraticCurveTo(dx + drift * 0.75, 64, dx + drift + 2, end - 4)
      c.strokeStyle = j === 0 ? '#351d138c' : j === 1 ? '#fff7c684' : rand() < 0.5 ? '#4f2a1638' : '#fff8bf44'
      c.lineWidth = j < 2 ? 2 : 0.6 + rand()
      c.stroke()
    }
    x += w * 0.94
  }
  const shadow = c.createLinearGradient(0, 0, 0, 128)
  for (const [f, col] of [
    [0, '#2f1618b8'],
    [0.23, '#421f113b'],
    [0.77, '#fff0da21'],
    [0.96, '#fff0c441'],
    [1, '#48271966'],
  ])
    shadow.addColorStop(f, col)
  c.fillStyle = shadow
  c.fillRect(0, 0, 1024, 128)
  return page
}
