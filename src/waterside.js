// Architecture facing the water. All projections start above head height,
// sit against an existing wall or share an existing pier's footprint.
import { handheld } from './mesh.js'
const { PI, sin, cos, round } = Math
const teak = '#643a28',
  shadow = '#362224',
  lime = '#fff0cf',
  ochre = '#da923c',
  red = '#ad3823'

// u runs along the wall, v out into the light. Face strips keep even the
// carved and painted trim in the existing batches for the building.
function elevation(m, x, z, s, end = false) {
  const pt = (u, y, v) => (end ? [x + s * v, y, z + u] : [x + u, y, z + s * v])
  const panel = (c, u, y, v, w, h, mat = '') => {
    const a = u - w / 2,
      b = u + w / 2
    m.face(c, pt(a, y, v), pt(b, y, v), pt(b, y + h, v), pt(a, y + h, v), mat, 1, 1, mat ? -1 : 0)
  }
  const shelf = (c, u, y, w, out, drop = 0, mat = '') => {
    const a = u - w / 2,
      b = u + w / 2
    m.face(
      c,
      pt(a, y, 0.01),
      pt(b, y, 0.01),
      pt(b, y - drop, out),
      pt(a, y - drop, out),
      mat,
      w * 0.28,
      mat === 'thatch' ? 2.4 : 0.62,
    )
    panel(c, u, y - drop - 0.115, out, w, 0.12)
  }
  const knee = (u, y, reach, c = teak) => {
    m.face(c, pt(u, y, 0.02), pt(u, y, reach), pt(u, y - 0.17, reach), pt(u, y - reach * 0.9, 0.02))
  }
  // A pair of splayed lights on the returns of a projecting screen.
  const bay = (u, y, w, h, out, c, binding, mat = 'lattice') => {
    const a = u - w / 2,
      b = u + w / 2
    panel(shadow, u, y - 0.05, out - 0.02, w, 0.14)
    panel(c, u, y, out, w, h, mat)
    for (const k of [a, b]) {
      m.face(c, pt(k, y, 0.01), pt(k, y, out), pt(k, y + h, out), pt(k, y + h, 0.01), mat, 0.6, 1)
      panel(binding, k, y - 0.08, out + 0.015, 0.12, h + 0.16)
      knee(k, y, out, binding)
    }
    for (const k of [0, 0.38, 1]) panel(binding, u, y + k * h - 0.052, out + 0.031, w + 0.17, 0.103)
    shelf(binding, u, y + h + 0.26, w + 0.41, out + 0.21, 0.165)
  }
  return { pt, panel, shelf, knee, bay }
}

export function watersideWall(m, i, b, shape, wall) {
  const { x, z, w, d, side, floors, type, shade } = b
  const h = shape.base,
    far = handheld && Math.hypot(x, z) > 31
  const front = z + (side * d) / 2,
    back = z - (side * d) / 2
  const { pt, panel, shelf, knee, bay } = elevation(m, x, back, -side)
  const pattern = (type + Math.floor(shade * 8)) % 3
  const paint = [red, '#247267', '#b87637'][pattern]
  // These houses turn a long, nearly blank wall to the sea. Give the
  // working rooms daylight without repeating the principal street door.
  if (i === 3) {
    const band = type % 2 ? '#d3834f' : '#619789'
    for (const k of [-1, 1]) {
      const u = k * (w / 2 - 0.31)
      panel(band, u, 1.36, 0.089, 0.58, h - 1.3)
      if (!far) {
        for (let j = 0; j < 4; j++) panel(lime, u, 1.93 + j * 0.48, 0.105, 0.6, 0.09)
        panel('#35564d', k * w * 0.31, h - 2.51, 0.06, 1.29, 1.69, 'blinds')
        shelf(lime, k * w * 0.31, h - 0.73, 1.64, 0.45, 0.12)
      }
    }
    panel(band, 0, h - 0.56, 0.094, w, 0.26)
    shelf(lime, 0, h - 0.24, w + 0.18, 0.285)
    panel(lime, 0, h + 0.49, 0.033, w, 0.17)
    for (const k of [-1, 1]) m.box(lime, x + k * w * 0.31, h - 0.12, back - side * 0.26, 0.23, 0.18, 0.78)
  } else if (i === 4) {
    // Deep reveals and a row of timber ends under a coral parapet.
    const n = round(w / 0.93)
    panel('#a4805a', 0, h - 0.47, 0.08, w, 0.28)
    for (let j = 1; j < n; j++) {
      const u = w * (j / n - 0.5)
      panel(shadow, u, h - 0.424, 0.17, 0.165, 0.159)
      if (!handheld) knee(u, h - 0.245, 0.34)
    }
    if (!far)
      for (const k of [-1, 1]) {
        const u = w * k * 0.292
        panel(lime, u, h - 2.63, 0.075, 1.66, 1.93)
        panel('#7f5034', u, h - 2.47, 0.098, 1.26, 1.59, 'lattice')
        shelf(teak, u, h - 0.814, 1.77, 0.41)
      }
    if (!shape.parapet) m.box(teak, x, h + 0.51, z, w + 0.42, 0.18, d + 0.39)
  } else if (i === 5) {
    const n = round(w / 1.45)
    for (let j = 0; j < n; j++) {
      const u = w * ((j + 0.5) / n - 0.5)
      m.face(lime, pt(u - 0.47, h + 0.43, 0.09), pt(u + 0.47, h + 0.43, 0.09), pt(u, h + 0.94, 0.09))
    }
    if (!far)
      for (const k of [-1, 1]) {
        const end = elevation(m, x + (k * w) / 2, z, k, true)
        m.box(wall, x + k * (w / 2 - 0.069), h + 0.132, z, 0.239, 0.35, d)
        for (let l = 1; l < floors; l++) {
          const y = 1.33 + l * 3.49
          end.panel(lime, 0, y + 0.213, 0.09, d, 0.115)
          end.bay((-1) ** l * d * 0.238, y + 0.79, 1.51, 1.53, 0.61, '#b38251', '#754433')
        }
        for (let j = 0; j < 5; j++) {
          const u = d * (j / 5 - 0.4)
          m.face(
            lime,
            end.pt(u - 0.41, h + 0.45, 0.065),
            end.pt(u + 0.41, h + 0.45, 0.065),
            end.pt(u, h + 0.92, 0.065),
          )
        }
      }
    for (let j = 1; j < floors; j++) {
      const y = 1.33 + j * 3.49
      panel(lime, 0, y + 0.18, 0.138, w, 0.17)
      panel(lime, 0, y + 0.47, 0.125, w, 0.052)
      if (!far) for (const k of [-1, 1]) bay(k * w * 0.3, y + 0.77, 1.69, 1.58, 0.76, '#c48d58', '#69412e')
    }
  } else if (i === 6) {
    // Mud plaster and white lime around little vents, deeply in shade.
    for (const k of [-1, 1]) {
      panel(lime, k * w * 0.312, h - 1.69, 0.12, 1.46, 0.9)
      for (let j = -1; j <= 1; j++) panel(shadow, k * w * 0.312 + j * 0.38, h - 1.57, 0.14, 0.253, 0.61)
      if (!far) shelf('#d19954', k * w * 0.312, h - 0.68, 1.83, 0.52, 0.12, 'cane')
    }
    shelf(lime, 0, h + 0.6, w + 0.09, 0.18)
    panel('#98673d', 0, h - 0.54, 0.09, w, 0.119)
  } else if (i === 7) {
    // Painted joinery on a heavier ground storey.
    if (floors > 1) {
      panel('#824028', 0, h - 3.49, 0.058, w, 3.36)
      const frame = ['#3f7564', '#86392b', '#73422d'][pattern]
      for (let j = -2; j <= 2; j++) {
        const u = j * w * 0.185
        if (j === 0 || !far) bay(u, h - 2.96, w * 0.168, 1.89, j === 0 ? 0.94 : 0.66, '#dcaa76', frame)
      }
      shelf('#703a1f', 0, h - 3.31, w + 0.17, 0.98)
      panel(ochre, 0, h - 3.47, 0.992, w + 0.15, 0.05)
    }
    for (const e of [-1, 1]) {
      const side = elevation(m, x + (e * w) / 2, z, e, true)
      side.shelf(teak, 0, h - 0.37, d + 0.7, 0.73, 0.28)
      if (!far && floors > 1)
        for (const k of [-1, 1]) side.bay(k * d * 0.281, h - 2.76, 1.86, 1.64, 0.61, '#d49c60', paint)
    }
  } else if (i === 8) {
    // A shaded work ledge on the seaward wall. Keep the strand open.
    const length = w * (pattern === 0 ? 0.56 : 0.89),
      reach = 1.32 + shade * 0.48
    const eave = 4.46
    shelf(shadow, 0, eave - 0.15, length, reach - 0.12, 0.47)
    const n = round(length / 1.36)
    for (let j = 0; j < n; j++) {
      const u = length * ((j + 0.5) / n - 0.5)
      shelf(
        pattern === 1 ? '#d98c56' : '#e6b66b',
        u,
        eave,
        length / n + 0.01,
        reach,
        0.5,
        pattern === 1 ? 'tile' : 'thatch',
      )
      if (!handheld || j % 2 === 0) knee(u, eave - 0.62, reach * 0.53)
    }
    for (const k of [-1, 1]) {
      const u = k * length * 0.444
      panel(teak, u, 1.36, 0.175, 0.22, 2.92)
      panel('#963b23', u, 1.64, 0.189, 0.41, 0.37)
      panel(lime, u, 1.98, 0.192, 0.43, 0.086)
    }
  } else if (i === 9 || shape.timber) {
    // Timber rails and a pierced frieze below the palm thatch.
    for (const s of [-1, 1]) {
      const f = elevation(m, x, z + (s * d) / 2, s)
      f.panel('#492c23', 0, h - 0.71, 0.091, w, 0.59)
      f.panel(ochre, 0, h - 0.79, 0.13, w, 0.076)
      const n = round(w / 0.77)
      for (let j = 0; j < n; j++) {
        const u = w * ((j + 0.5) / n - 0.5)
        m.face(
          j % 2 ? red : ochre,
          f.pt(u - 0.28, h - 0.4, 0.115),
          f.pt(u, h - 0.64, 0.115),
          f.pt(u + 0.28, h - 0.4, 0.115),
          f.pt(u, h - 0.17, 0.115),
        )
      }
    }
    shelf('#9d5d2d', 0, 2.89, w, 0.56)
    for (const k of [-1, 1]) bay(k * w * 0.315, h - 2.77, 1.67, 1.65, 0.35, '#ab774e', '#58372c', 'blinds')
  } else {
    // Gable coping, plank shutters and alternating lime and brick bands.
    const brick = type === 1 || type === 4,
      band = brick ? lime : '#b05235'
    const f = elevation(m, x, front, side)
    if (shape.gable)
      for (let j = 0; j < 4; j++) {
        const span = w * (1 - 0.234 * j)
        f.shelf(band, 0, h + 0.65 * (j + 1), span + 0.17, 0.38)
        f.panel(band, 0, h + 0.65 * (j + 1) - 0.093, 0.39, span + 0.18, 0.15)
      }
    if (i === 10 && type % 2) {
      const ridge = shape.base + shape.rise,
        half = w / 2 + 0.35
      for (const k of [-1, 1]) {
        const a = x + k * (half - 1.2),
          b = x + k * half
        m.face(
          '#297164',
          [a, ridge, z],
          [b, ridge - 0.13, z],
          [b + 0.5 * k, ridge + 0.75, z],
          [b - 0.13 * k, ridge + 0.33, z],
        )
      }
    }
    for (const k of [-1, 1]) {
      const end = elevation(m, x + (k * w) / 2, z, k, true)
      const c = i === 10 ? '#21695f' : red
      for (const u of [-d * 0.31, d * 0.31]) {
        end.panel(lime, u, h - 2.84, 0.044, 1.57, 1.98)
        end.panel('#31534a', u, h - 2.66, 0.064, 1.24, 1.65, 'blinds')
        for (const j of [-1, 1]) {
          const a = u + j * 0.68
          m.face(
            c,
            end.pt(a, h - 2.66, 0.089),
            end.pt(a + j * 0.53, h - 2.66, 0.36),
            end.pt(a + j * 0.53, h - 1, 0.36),
            end.pt(a, h - 1, 0.089),
          )
        }
        if (!far) end.shelf(band, u, h - 0.76, 1.79, 0.43, 0.102)
      }
      if (!far) {
        panel(band, k * w * 0.46, 1.34, 0.095, 0.27, h - 1.34)
        for (let j = 0; j < floors; j++) {
          const y = 2.13 + j * 3.49
          panel(c, k * w * 0.31, y, 0.081, 1.61, 1.65, 'blinds')
          shelf(lime, k * w * 0.31, y + 1.75, 1.82, 0.46, 0.11)
        }
      }
    }
  }
}

// Three open sheds share a post line, but the frames, roofs and coverings differ.
export function ferryHouse(m, i, x, z, w) {
  const roof = i === 9 ? 'thatch' : i === 4 ? 'thatch' : 'tile'
  const rise = i === 9 ? 3.42 : i === 4 ? 2.39 : 2.12
  const color = i === 9 ? '#d9a358' : i === 4 ? '#d0a067' : '#b96339'
  const hip = i === 9 ? 0.04 : i === 4 ? 2.41 : 1.18
  m.roof(color, x, 5, z, w + 1.4, 5.52, rise, hip, roof)
  for (const k of [-1, 1]) {
    const e = elevation(m, x, z + k * 1.85, k)
    const beam = i === 10 ? '#762f25' : teak
    m.box(beam, x, 4.47, z + k * 1.85, w + 0.25, 0.36, 0.29)
    for (const u of [-1, 1]) {
      const a = u * (w / 2 - 0.54),
        b = a - 1.19 * u
      m.face(
        beam,
        e.pt(a, 3.03, 0.09),
        e.pt(b, 4.48, 0.09),
        e.pt(b + 0.33 * u, 4.48, 0.09),
        e.pt(a, 3.52, 0.09),
      )
      m.box(beam, x + a, 4.13, z + k * 1.85, 0.39, 0.41, 0.4)
      m.box(i === 10 ? lime : ochre, x + a, 4.24, z + k * 1.85, 0.45, 0.1, 0.44)
    }
    if (i === 9) {
      e.panel('#552a1b', 0, 3.92, 0.17, w - 0.81, 0.62)
      for (let j = -6; j <= 6; j++) {
        const u = j * 0.59
        m.face(
          j % 2 ? ochre : red,
          e.pt(u - 0.26, 4.21, 0.19),
          e.pt(u, 3.955, 0.19),
          e.pt(u + 0.26, 4.21, 0.19),
          e.pt(u, 4.465, 0.19),
        )
        if (!handheld) e.panel('#332123', u, 4.14, 0.195, 0.14, 0.14)
      }
      e.panel(ochre, 0, 3.89, 0.19, w - 0.65, 0.062)
    }
    const n = round(w / (handheld ? 0.34 : 0.157))
    for (let j = 0; j < n; j++) {
      const u = (w + 1.4) * ((j + 0.5) / n - 0.5)
      const len = i === 10 ? 0.152 : 0.22 + 0.16 * cos(4 * j) + 0.08 * sin(1.71 * j)
      e.panel(
        i === 10 ? (j % 2 ? '#cf693d' : '#a24324') : j % 3 ? '#b88341' : '#93602e',
        u,
        4.86 - len,
        0.925,
        ((w + 1.4) / n) * 0.95,
        len + 0.17,
      )
    }
    if (i === 9) {
      const side = elevation(m, x + k * (w / 2 + 0.712), z, k, true)
      m.face('#633820', side.pt(-2.75, 5, 0), side.pt(2.75, 5, 0), side.pt(0, 5 + rise, 0))
      for (let j = 0; j < 7; j++)
        side.panel(j % 2 ? ochre : red, 0, 5.12 + 0.415 * j, 0.021, 4.61 - 0.67 * j, 0.15)
      for (const s of [-1, 1])
        m.face(
          ochre,
          side.pt(s * 2.99, 4.81, 0.08),
          side.pt(0, 5 + rise, 0.08),
          side.pt(0, 5 + rise + 0.23, 0.08),
          side.pt(s * 2.99, 5.05, 0.08),
        )
    }
  }
}

// Reuse the landing's walls, stone steps and post sockets. Nothing here
// closes a path across the pier or adds a support in the surf.
export function landingWorks(m, i) {
  m.cell(0, -4)
  if (i === 3) {
    // White lime arches, dressed footings and blue-green joinery.
    for (let j = 0; j < 5; j++) {
      const x = -4.08 - j * 3.85
      for (const [y, w, h, c] of [
        [1.35, 0.81, 0.51, '#bf9468'],
        [1.86, 0.76, 0.13, lime],
        [3.78, 0.85, 0.16, '#cf9461'],
        [3.94, 0.98, 0.17, lime],
      ]) {
        m.box(c, x, y, -2, w, h, 1.22)
      }
      m.box('#477568', x, 5.66, -2.77, 0.25, 0.83, 0.19)
      if (j === 4) break
      const f = elevation(m, x - 1.925, -2.51, -1)
      for (let k = 0; k < 9; k++) {
        const a = (k * PI) / 9,
          b = ((k + 1) * PI) / 9
        const pt = (t, r) => f.pt(r * cos(t), 3.97 + r * sin(t), 0.01)
        m.face(
          k === 4 ? '#d9ac79' : k % 2 ? '#dfc8a5' : lime,
          pt(a, 1.68),
          pt(b, 1.68),
          pt(b, 2.11),
          pt(a, 2.11),
        )
      }
      f.panel('#447561', 0, 6.09, 0.266, 3.78, 0.27)
      f.panel(lime, 0, 6.32, 0.285, 3.83, 0.067)
    }
  } else if (i === 6) {
    // Close the spandrels above the arch to the level of the tower caps.
    for (const k of [-1, 1]) {
      const f = elevation(m, 0, -3.65, k)
      for (let j = 0; j < 14; j++) {
        const a = (j * PI) / 14,
          b = ((j + 1) * PI) / 14
        const at = (t, r, d = 0) => f.pt(r * cos(t), 4.28 + r * sin(t), 0.97 + d)
        m.face(
          '#c89460',
          at(a, 4.06),
          at(b, 4.06),
          f.pt(4.06 * cos(b), 8.98, 0.97),
          f.pt(4.06 * cos(a), 8.98, 0.97),
          'masonry',
          0.43,
          1.25,
        )
        m.face(
          j % 2 ? '#dba86e' : '#e7ba82',
          at(a, 4.03, 0.09),
          at(b, 4.03, 0.09),
          at(b, 4.52, 0.09),
          at(a, 4.52, 0.09),
        )
      }
      const side = elevation(m, k * 5, -4.813, -1)
      for (const h of [3.11, 6.22]) {
        side.panel('#cc9467', 0, h - 0.18, 0.02, 0.68, 1.46)
        side.panel(shadow, 0, h, 0.031, 0.177, 1.13)
      }
      m.box('#d4a06c', 5 * k, 1.37, -3.6, 2.28, 0.75, 2.57, 'masonry')
      for (const y of [2.1, 4.07, 7.58]) m.box('#e3b379', 5 * k, y, -3.6, 2.22, 0.16, 2.57)
    }
    m.box('#dbaf77', 0, 8.89, -3.65, 8.46, 0.23, 2.32)
    for (let j = -4; j <= 4; j++) m.box('#bd8858', j * 0.907, 9.12, -3.65, 0.5, 0.48, 2.12)
  } else if (i === 11) {
    const f = elevation(m, -9, -5, -1)
    for (const side of [-1, 1]) {
      m.face(
        teak,
        f.pt(0, 5.28, side * 0.16),
        f.pt(3.48, 8.71, side * 0.16),
        f.pt(3.12, 8.71, side * 0.16),
        f.pt(0, 5.68, side * 0.16),
      )
      m.face(
        teak,
        f.pt(0, 6.05, side * 0.16),
        f.pt(-0.77, 8.7, side * 0.16),
        f.pt(-0.54, 8.7, side * 0.16),
        f.pt(0, 6.43, side * 0.16),
      )
    }
    for (const x of [-3.92, -3.75]) m.box(ochre, x, 4.29, -5, 0.069, 1.38, 1.49)
    for (const y of [4.61, 5.32, 8.17]) m.box('#322625', -9, y, -5, 0.43, 0.17, 0.43)
    for (const x of [-8.95, -3.9]) m.box('#412e21', x, 8.48, -5, 0.43, 0.62, 0.52)
  }
}

// Each landing meets the same route to the clerk. Keep the rope tied
// at its old height, with clear gaps beside the counter and companionway.
export function quayEdge(m, i, kit) {
  for (const sign of [-1, 1]) {
    const edge = sign * 2.9
    for (let j = 0; j < 17; j++) {
      const z = (-24 * j) / 17 - 0.017,
        low = (-24 * (j + 1)) / 17 + 0.015
      const inside = edge - sign * (i === 7 ? 0.57 : i === 4 ? 0.39 : 0.47)
      const h = 1.399 + 0.009 * sin(j * 9.42 + sign * j)
      const c =
        i === 7
          ? j % 3
            ? '#c98956'
            : '#e6b688'
          : i === 3
            ? j % 3
              ? '#eee0be'
              : '#d2c09e'
            : j % 2
              ? '#bd9664'
              : '#c8a673'
      // The top of each block is flush with the walkway except for the lip.
      m.face(c, [inside, h, z], [inside, h, low], [edge, h, low], [edge, h, z])
      m.face(
        c,
        [edge, h, z],
        [edge, h, low],
        [edge + sign * 0.013, h - 0.27, low],
        [edge + sign * 0.013, h - 0.27, z],
      )
      m.face('#613824', [inside, h, z], [inside, h, low], [inside, h - 0.05, low], [inside, h - 0.05, z])
    }
    for (let j = 0; j < 5; j++) {
      const x = sign * 2.44,
        z = -3 - j * 4.74
      const bollard = kit(m, x, 1.33, z)
      if (i === 4) {
        m.box('#af8e6e', x, 1.38, z, 0.68, 0.17, 0.71)
        bollard.lathe(
          ['#71402e', '#915133', '#d2a370', '#593922', '#a26137'],
          0,
          0,
          0,
          [
            [0.251, 0.19],
            [0.205, 0.53],
            [0.207, 0.66],
            [0.258, 0.681],
            [0.254, 0.78],
            [0.198, 0.99],
            [0, 1.01],
          ],
          handheld ? 6 : 12,
        )
      } else if (i === 3) {
        bollard.lathe(
          ['#9b774d', '#f5daaa', '#bfa27e', '#faf1d7', '#bf9662', '#f4e1bc'],
          0,
          0,
          0,
          [
            [0.389, 0.042],
            [0.364, 0.234],
            [0.236, 0.29],
            [0.226, 0.612],
            [0.363, 0.681],
            [0.362, 0.786],
            [0, 0.856],
          ],
          4,
          '',
          PI / 4,
        )
      } else {
        bollard.lathe(
          ['#c99262', '#a97254', '#8b4934', '#edbc80', '#9e5034', '#d8824b', '#ecb97c'],
          0,
          0,
          0,
          [
            [0.364, 0.046],
            [0.364, 0.164],
            [0.24, 0.226],
            [0.216, 0.561],
            [0.288, 0.623],
            [0.278, 0.74],
            [0.193, 0.816],
            [0, 0.857],
          ],
          handheld ? 6 : 12,
        )
      }
    }
  }
}

export function pierRail(m, i, point, u, v, v1) {
  const beam = (a, b, y, h, t, c) =>
    m.face(c, point(u, a, y), point(u, b, h), point(u, b, h + t), point(u, a, y + t))
  if (i === 11 || i === 10) {
    const spans = i === 11 ? 2 : 3
    for (let j = 0; j < spans; j++) {
      const a = v + ((v1 - v) * j) / spans,
        b = v + ((v1 - v) * (j + 1)) / spans
      const c = i === 11 ? '#f1e4c7' : '#873629'
      beam(a, b, 1.49, 2.129, 0.094, c)
      beam(a, b, 2.129, 1.49, 0.094, c)
      if (j) beam(a - 0.073, a + 0.073, 1.46, 1.46, 0.74, c)
    }
    beam(v, v1, 1.473, 1.473, 0.071, i === 11 ? '#935339' : '#db9336')
    return true
  }
  if (i === 9) {
    for (const k of [1.675, 1.973]) beam(v, v1, k, k + 0.031, 0.065, '#a66a2e')
    for (const x of [v + 0.16, v1 - 0.37])
      for (let j = 0; j < 3; j++) beam(x + 0.09 * j, x + 0.09 * j + 0.051, 1.63, 1.617, 0.46, '#eab968')
    return true
  }
  if (i === 6) {
    const mid = (v + v1) / 2
    beam(v, mid, 2.13, 1.51, 0.11, teak)
    beam(mid, v1, 1.51, 2.13, 0.11, teak)
    return true
  }
  return false
}
