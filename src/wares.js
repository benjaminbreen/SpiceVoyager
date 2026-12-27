// What each port has standing about on the quay, by the counters and at the
// doors. All of it is loose: it goes into the same list as the casks and jars in
// looseCargo.js, so it can be shoved, toppled or broken like them.
// { kind, x, z, y (off the ground), k (size), axis (way it faces), q, c (colour) }
import { onEnd, shapes } from './rigid.js'
import { neighbour } from './neighbours.js'
const { cos, sin, PI } = Math
const linen = '#fff1cd',
  clay = '#bd7040',
  teak = '#8a5c40',
  red = '#a43a26',
  cane = '#ce9b60'

// Four sacks stood close, and one laid across their mouths.
function sacks(out, x, z, c) {
  const [w, h] = shapes.sack.half
  for (let k = 0; k < 4; k++)
    out.push({
      kind: 'sack',
      x: x + ((k % 2) - 0.5) * 2.06 * w,
      z: z + (k < 2 ? -1.03 : 1.03) * w,
      axis: k * 1.7,
      c: k % 2 ? c : cane,
    })
  out.push({ kind: 'sack', x, z, y: 2 * h, q: onEnd, c: cane })
}
// Bales in a square, with one on top across the joins.
function bales(out, x, z, c) {
  const [w, h, d] = shapes.bale.half
  for (let k = 0; k < 4; k++)
    out.push({
      kind: 'bale',
      x: x + ((k % 2) - 0.5) * 2.05 * w,
      z: z + (k < 2 ? -1.03 : 1.03) * d,
      c: k % 2 ? linen : c,
    })
  out.push({ kind: 'bale', x, z, y: 2 * h, c })
}
const pot = (out, x, z, k, c) => out.push({ kind: 'pot', x, z, k, c, axis: x })

const quay = {
  3: (out, dye) => bales(out, 5, -3, dye),
  4(out, dye) {
    pot(out, 5, -3, 1.37, clay)
    pot(out, 6.12, -3.6, 0.85, dye)
  },
  5(out, dye) {
    sacks(out, -6, -3, cane)
    sacks(out, -9, -4, linen)
    sacks(out, 7, -5, linen)
    for (const k of [-1, 1])
      for (let j = 0; j < 3; j++)
        pot(out, k * (4.7 + 1.45 * j), -0.4, 1.22 + 0.4 * cos(j), j === 2 ? dye : clay)
  },
  6(out, dye) {
    for (const k of [-1, 1]) {
      pot(out, k * 4.1, -5.75, 1.5, clay)
      pot(out, k * 5.46, -5.6, 1.08, teak)
    }
    sacks(out, -8, -2, dye)
  },
  7(out) {
    bales(out, 6, -4, red)
    bales(out, -10, -5, red)
  },
  8(out) {
    bales(out, -5, -7, red)
    bales(out, -9, -7, red)
    for (let j = 0; j < 3; j++) pot(out, 5 + j * 1.14, -6.47, 1.12, clay)
  },
  9(out, dye) {
    sacks(out, 6, -4, '#b0824e')
    for (let k = 0; k < 3; k++)
      pot(out, -6.2 + k * 1.3, -4.1 + 0.6 * sin(k), 1.14 + 0.31 * cos(k), k ? teak : dye)
  },
  10: (out) => bales(out, 6, -4, '#b88c48'),
  11(out) {
    for (const side of [-1, 1]) {
      sacks(out, 8 * side, -4, linen)
      for (let j = 0; j < 3; j++)
        out.push({ kind: 'barrel', x: side * (4.1 + j * 0.92), z: -4 + 0.49 * cos(j * 7), k: 0.92, q: onEnd })
    }
  },
}
// What a street seller has laid out on the mat: four things in front, three behind.
const mats = {
  3: [(j) => (j % 2 ? heap('#e2a93c') : { kind: 'coconut', k: 1.15 }), () => melon('#7f9a48')],
  4: [
    (j) => heap(['#c2412c', '#e9d6a6', '#7d5a34', '#6d9a3f'][j]),
    (j) => jar(1.1, j % 2 ? '#a9502f' : '#c7744a'),
  ],
  5: [
    (j) => heap(['#8a2f22', '#5e3822', '#c8b06a', '#5e3822'][j]),
    (j) => jar(1.2, j === 1 ? '#397a78' : clay),
  ],
  6: [(j) => heap(['#5c2217', '#9c4a21', '#d08b34', '#5c2217'][j])],
  7: [
    (j) => (j % 2 ? { kind: 'bale', k: 0.32, c: '#26356b' } : jar(0.95, '#d6a13a')),
    (j) => heap(['#e58a1c', '#c23a2a', '#efc443'][j]),
  ],
  8: [
    (j) => heap(['#ef8f1f', '#fff6df', '#d2445c', '#f3c33c'][j]),
    (j) =>
      [0, 1, 2].map((l) => ({
        kind: 'cloth',
        k: 0.78,
        y: 0.133 * l,
        turn: PI / 2,
        c: ['#31446f', '#b8432f', linen][(j + l) % 3],
      })),
  ],
  9: [(j) => heap(['#33231b', '#a83a25', '#33231b', '#7a9a3f'][j]), () => melon('#8a8b3c')],
  10: [
    (j) => jar(j % 2 ? 0.8 : 0.66, j % 2 ? '#e9f0ee' : '#41669c'),
    (j) => heap(['#5a1f38', '#d8632a', '#5a1f38'][j]),
  ],
  11: [
    (j) => heap(['#ef8a20', '#f7f0dc', '#c23a2a', '#6d9a3f'][j]),
    (j) => jar(1.05, ['#e9f0ee', '#6b4a35', '#e9f0ee'][j]),
  ],
}
const heap = (c) => ({ kind: 'heap', c }),
  melon = (c) => ({ kind: 'melon', c }),
  jar = (k, c) => ({ kind: 'jar', k, c })
function mat(out, i, { x, z, turn }) {
  const [front, back] = mats[i],
    C = cos(turn),
    S = sin(turn)
  const set = (u, v, things) => {
    for (const q of [things].flat())
      out.push({ axis: turn + (q.turn ?? u), ...q, x: x + u * C + v * S, z: z - u * S + v * C })
  }
  for (let j = 0; j < 4; j++) set(-1.08 + j * 0.72, -0.4 + 0.05 * sin(j * 5 + x), front(j))
  if (back) for (let j = 0; j < 3; j++) set(-0.95 + j * 0.88, 0.28, back(j))
}
// Beside a door stands what the house deals in.
function doorstep(out, i, q, trim, tile) {
  const b = q.house,
    a = neighbour(i, q.id),
    z = b.z + b.side * (b.d / 2 + 0.83)
  for (let k = 0; k < 3; k++) {
    const x = b.x + 1.76 + k * 0.7
    if (['cloth', 'loom', 'books'].includes(a.kind))
      for (let l = 0; l < 4; l++)
        out.push({
          kind: 'cloth',
          x,
          z,
          y: 0.17 * l,
          c: [trim, linen, tile][(k + l) % 3],
          axis: 0.05 * sin(k * 3 + l * 2),
        })
    else if (a.kind === 'rope')
      for (let l = 0; l < 3; l++) out.push({ kind: 'coil', x, z, y: 0.23 * l, axis: l + k })
    else out.push({ kind: 'basket', x, z, axis: k * 2, c: ['#fff', '#d8b49a', '#ffe9c4'][k] })
  }
}
// Baskets heaped in the yard of a country house, where there is no oven or well.
export const heaped = (i, id) => ![3, 5, 6].includes(i) && !(i === 11 && id === 5)
function stack(out, x, z) {
  const { half } = shapes.basket,
    k = 1.3,
    w = 2.04 * half[0] * k
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 3 - row; j++)
      out.push({
        kind: 'basket',
        x: x + (j - (2 - row) / 2) * w,
        z,
        y: row * 2 * half[1] * k,
        k,
        c: '#fff',
        axis: (j * PI) / 3,
      })
}

const known = new WeakMap()
export function waresOf(plan) {
  if (known.has(plan)) return known.get(plan)
  const out = [],
    { i, p, places } = plan,
    [tile, , trim] = p.palette
  if (!plan.country) {
    quay[i](out, trim)
    // Two water jars at the end of each counter.
    for (const q of plan.stops.slice(0, 3)) {
      out.push({ kind: 'pot', x: q.x + 2.4, z: q.z + 0.92, k: 0.79, c: clay })
      out.push({ kind: 'jar', x: q.x + 1.72, z: q.z + 1, k: 0.85, c: '#5f9088' })
    }
    for (const q of plan.pitches) mat(out, i, q)
  } else for (const q of places) if (q.house && heaped(i, q.id)) stack(out, q.x - 4, q.z - 3)
  for (const q of places) if (q.house) doorstep(out, i, q, trim, tile)
  known.set(plan, out)
  return out
}
