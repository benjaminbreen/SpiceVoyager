import * as T from 'three'
import { rng } from './world.js'

// Recessed wooden panels. Dark gaps and slat shadows stay legible across the street.
export function shutters(style) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 320
  const g = c.getContext('2d'),
    rand = rng(1987)
  const line = (a, b, x, y, w, col) => {
    g.strokeStyle = col
    g.lineWidth = w
    g.beginPath()
    g.moveTo(a, b)
    g.lineTo(x, y)
    g.stroke()
  }
  function rail(x, y, w, h, col) {
    g.fillStyle = col
    g.fillRect(x, y, w, h)
    g.fillStyle = '#ffffff4b'
    g.fillRect(x, y, w, 2)
    g.fillStyle = '#130b18ba'
    g.fillRect(x, y + h - 3, w, 3)
    g.fillStyle = '#18101b7e'
    g.fillRect(x, y, 3, h)
  }
  g.fillStyle = '#211925'
  g.fillRect(0, 0, 256, 320)
  if (style === 'lattice') {
    for (let i = -15; i <= 15; i++) {
      const offset = i * 28
      line(0, offset, 256, offset + 256, 6, '#c89960')
      line(0, offset, 256, offset - 256, 6, '#ffe9a7')
    }
    for (let j = 0; j < 2; j++) rail(0, 106 + j * 103, 256, 8, '#c78450')
  } else if (style === 'panels') {
    for (let i = 0; i < 6; i++) rail(17 + 37 * i, 11, 36, 289, i % 2 ? '#edbd8e' : '#d29a63')
    for (let j = 0; j < 3; j++) {
      const y = 54 + j * 99
      rail(8, y, 240, 18, '#b57c50')
      for (let i = 0; i < 8; i++) {
        g.fillStyle = '#39201b'
        g.beginPath()
        g.arc(30 + i * 28, y + 10, 4, 0, 7)
        g.fill()
        g.fillStyle = '#fff6b9'
        g.beginPath()
        g.arc(30 + i * 28, y + 8, 3, 0, 7)
        g.fill()
      }
    }
  } else {
    for (let j = 0; j < 12; j++) rail(15, 16 + j * 24, 226, 20, j % 2 ? '#ebd9cb' : '#c8b4a1')
    for (let j = 0; j < 2; j++) rail(17, 58 + j * 196, 220, 9, '#ffe9bf')
  }
  for (let k = 0; k < 3; k++) rail(5 + k * 116, 0, 14, 320, '#cfb08e')
  for (let k = 0; k < 2; k++) rail(0, 2 + k * 301, 256, 16, '#edcb9d')
  const shadow = g.createLinearGradient(0, 0, 0, 320)
  shadow.addColorStop(0, '#130a12d9')
  shadow.addColorStop(0.36, '#44211217')
  shadow.addColorStop(1, '#ffffff11')
  g.fillStyle = shadow
  g.fillRect(0, 0, 256, 320)
  for (let j = 0; j < 3400; j++) {
    g.fillStyle = j % 2 ? '#64361742' : '#ede3c035'
    g.fillRect(rand() * 256, rand() * 320, 1, rand() * 4)
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 2
  return tex
}
