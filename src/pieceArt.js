// Portraits of single pieces and the scenes for their trials. Every outline,
// vein and blotch is drawn from the piece's own record, so a piece looks the
// same each time it is shown and no two look alike.
import { kinds, shown } from './lots.js'

const f = (n) => Math.round(n * 10) / 10
const hash = (text) => {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}
const seeded = (n) => () => {
  n = (n + 0x6d2b79f5) | 0
  let t = Math.imul(n ^ (n >>> 15), 1 | n)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
// A closed, smooth outline through points set unevenly round an ellipse.
function outline(rnd, rx, ry, n, rough) {
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      k = 1 + rough * (rnd() * 2 - 1)
    pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k])
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n],
      p1 = pts[i],
      p2 = pts[(i + 1) % n],
      p3 = pts[(i + 2) % n]
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return d + 'Z'
}
const stops = (list) =>
  list
    .map(([at, colour, o = 1]) => `<stop offset="${at}" stop-color="${colour}" stop-opacity="${o}"/>`)
    .join('')
let serial = 0

const size = (lot) => 0.56 + 0.44 * Math.min(1, Math.sqrt(shown(lot) / (kinds[lot.kind].keep * 3)))
// The traveler knows a pearl's water and shape only after holding it to the light.
const lit = (lot) => lot.kind !== 'pearl' || lot.found.includes('light') || lot.by === 'your own find'

// The piece itself, drawn about the origin and resting on y = base.
function body(lot) {
  const veil = !lit(lot),
    u = 'pc' + ++serial,
    rnd = seeded(hash([lot.look, lot.kind, lot.place, lot.by, lot.core, lot.colour, lot.shape].join('|'))),
    k = size(lot)
  const blur = `<filter id="${u}b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.6"/></filter><filter id="${u}s" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1"/></filter>`
  let defs = blur,
    art = '',
    ry = 26,
    rx = 36
  if (!lot.weight) {
    // What warm water leaves of a stone that was paste throughout.
    const d = 'M-40 22q4-13 18-11 6-11 20-6 15-6 24 6 14 0 18 11Z'
    defs += `<linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1">${stops([
      [0, '#cbbf98'],
      [1, '#8d835f'],
    ])}</linearGradient>`
    art = `<path d="${d}" fill="url(#${u}g)" stroke="#5d543a" stroke-width=".8"/><path d="M-22 15q8-5 17-2M6 12q9-4 18 2" stroke="#f1e8c6" stroke-width="1.6" opacity=".6"/><path d="M-52 24q4-3 8 0M44 25q5-3 9 0M-8 27q5-2 9 1" stroke="#a79c76" stroke-width="2"/>`
    return { defs, art, base: 22, rx: 44, ry: 12, k: 1 }
  }
  if (lot.kind === 'bezoar') {
    const tone = rnd()
    const hue =
      tone < 0.4
        ? ['#cdbd74', '#8d7f41', '#463d1f']
        : tone < 0.75
          ? ['#c4a56b', '#86663a', '#42301c']
          : ['#b9bf7c', '#74783f', '#373a1d']
    const d = outline(rnd, rx, ry, 9, 0.045),
      turn = f(rnd() * 16 - 8)
    defs +=
      `<radialGradient id="${u}g" cx="34%" cy="28%" r="78%">${stops([
        [0, hue[0]],
        [0.46, hue[1]],
        [1, hue[2]],
      ])}</radialGradient>` +
      `<radialGradient id="${u}d" cx="36%" cy="30%" r="74%">${stops([
        [0.55, '#150f05', 0],
        [1, '#150f05', 0.62],
      ])}</radialGradient>` +
      `<radialGradient id="${u}k" cx="50%" cy="50%" r="50%">${stops([
        [0, '#0d0705'],
        [0.55, '#1c100b', 0.9],
        [1, '#2a1a10', 0],
      ])}</radialGradient>` +
      `<clipPath id="${u}c"><path d="${d}"/></clipPath>`
    // A bezoar is built up in coats, like an onion. They show faintly through the polish.
    const coats = [0, 1, 2, 3]
      .map(
        (i) =>
          `<ellipse cx="${f(7 - i * 1.5)}" cy="${f(6 - i)}" rx="${f(30 - i * 7)}" ry="${f(21 - i * 5)}" stroke="#2b2410" stroke-width=".9" opacity="${f(0.2 - i * 0.03)}"/>`,
      )
      .join('')
    const gloss = lot.shed ? 0.16 : 0.42
    const scorch = lot.fried
      ? `<ellipse cx="-8" cy="-6" rx="12" ry="9" fill="url(#${u}k)"/><path d="${outline(rnd, 5.4, 4.2, 7, 0.22)}" transform="translate(-8 -6)" fill="#050302"/><path d="M-3-1l7 5M-14-2l-7 4M-9-13l-2-7M-1-11l5-5" stroke="#120a06" stroke-width="1.1" opacity=".75"/><path d="M-12-9q3-3 7-1" stroke="#c9a56a" stroke-width=".9" opacity=".55"/>`
      : lot.marked
        ? `<ellipse cx="-8" cy="-6" rx="8.5" ry="6.5" fill="url(#${u}k)" opacity=".88"/><ellipse cx="-8" cy="-6" rx="2.2" ry="1.7" fill="#0a0604"/>`
        : ''
    art =
      `<g transform="rotate(${turn})"><path d="${d}" fill="url(#${u}g)"/>` +
      `<g clip-path="url(#${u}c)">${coats}<path d="${d}" fill="url(#${u}d)"/>` +
      `<ellipse cx="14" cy="17" rx="20" ry="6" fill="#e9dca4" opacity=".13" filter="url(#${u}b)"/>` +
      `<ellipse cx="-13" cy="-11" rx="14" ry="6.5" transform="rotate(-24 -13 -11)" fill="#fff8d8" opacity="${gloss}" filter="url(#${u}b)"/>` +
      (lot.shed
        ? ''
        : `<ellipse cx="-15" cy="-13" rx="5" ry="2" transform="rotate(-24 -15 -13)" fill="#fffdf0" opacity=".8" filter="url(#${u}s)"/>`) +
      `${scorch}</g><path d="${d}" stroke="#231b0b" stroke-width=".9" opacity=".7"/></g>`
    if (lot.shed)
      art += [0, 1, 2, 3, 4]
        .map((i) => {
          const x = f((rnd() * 2 - 1) * 46),
            y = f(ry + 2 + rnd() * 5)
          return `<path d="M${x} ${y}q${f(3 + rnd() * 3)}-${f(2 + rnd() * 2)} ${f(7 + rnd() * 4)} 0" stroke="#bdb08a" stroke-width="2.2" opacity=".8"/>`
        })
        .join('')
  } else if (lot.kind === 'pearl') {
    const round = veil || lot.shape === 'round'
    rx = round ? 25 : lot.shape === 'off-round' ? 27 : 26
    ry = round ? 25 : lot.shape === 'off-round' ? 22.5 : 24
    const d =
      round || lot.shape === 'off-round' ? outline(() => 0.5, rx, ry, 12, 0) : outline(rnd, rx, ry, 7, 0.15)
    const hue =
      veil || lot.water === 'white'
        ? ['#ffffff', '#f6f1ea', '#d6cfc9', '#a8a09f']
        : ['#fffdf0', '#f6e9bd', '#d9c48a', '#a38c58']
    defs +=
      `<radialGradient id="${u}g" cx="35%" cy="30%" r="76%">${stops([
        [0, hue[0]],
        [0.3, hue[1]],
        [0.72, hue[2]],
        [1, hue[3]],
      ])}</radialGradient>` +
      `<linearGradient id="${u}o" x1="0" y1="1" x2="1" y2="0">${stops([
        [0, '#f3a9c4', 0.5],
        [0.5, '#ffffff', 0],
        [1, '#9fd9cf', 0.45],
      ])}</linearGradient>` +
      `<clipPath id="${u}c"><path d="${d}"/></clipPath>`
    art =
      `<g transform="rotate(${round ? 0 : f(rnd() * 40 - 20)})"><path d="${d}" fill="url(#${u}g)"/>` +
      `<g clip-path="url(#${u}c)"><path d="${d}" fill="url(#${u}o)" opacity=".55"/>` +
      `<ellipse cx="5" cy="${f(ry * 0.68)}" rx="${f(rx * 0.62)}" ry="${f(ry * 0.22)}" fill="#fff" opacity=".42" filter="url(#${u}b)"/>` +
      `<ellipse cx="${f(-rx * 0.34)}" cy="${f(-ry * 0.38)}" rx="${f(rx * 0.3)}" ry="${f(ry * 0.2)}" transform="rotate(-28 ${f(-rx * 0.34)} ${f(-ry * 0.38)})" fill="#fff" opacity=".95" filter="url(#${u}s)"/>` +
      `<circle cx="${f(-rx * 0.13)}" cy="${f(-ry * 0.56)}" r="1.5" fill="#fff"/>` +
      (veil ? `<path d="${d}" fill="#3a332c" opacity=".34"/>` : '') +
      `</g><path d="${d}" stroke="#6d6259" stroke-width=".7" opacity=".65"/></g>`
  } else {
    rx = 38
    ry = 26
    const d = outline(rnd, rx, ry, 11, 0.15)
    const hue = {
      'pale grey': ['#ebe6d8', '#bfb9a8', '#847f72'],
      veined: ['#d9d3c3', '#a69f8f', '#6c675d'],
      black: ['#685c52', '#3c342e', '#1b1715'],
    }[lot.colour]
    defs += `<radialGradient id="${u}g" cx="36%" cy="28%" r="80%">${stops([
      [0, hue[0]],
      [0.5, hue[1]],
      [1, hue[2]],
    ])}</radialGradient><clipPath id="${u}c"><path d="${d}"/></clipPath>`
    // The waxy mottling of the lump, and the white and grey veins Orta calls the best.
    const blotch = [0, 1, 2, 3, 4, 5]
      .map(
        () =>
          `<ellipse cx="${f((rnd() * 2 - 1) * 28)}" cy="${f((rnd() * 2 - 1) * 18)}" rx="${f(6 + rnd() * 9)}" ry="${f(4 + rnd() * 6)}" fill="${rnd() < 0.5 ? hue[0] : hue[2]}" opacity="${f(0.16 + rnd() * 0.16)}" filter="url(#${u}b)"/>`,
      )
      .join('')
    const vein = (colour, width, o) => {
      const y = f((rnd() * 2 - 1) * 20)
      return `<path d="M-44 ${y}C${f(-20 + rnd() * 10)} ${f(y - 12 + rnd() * 24)} ${f(rnd() * 20)} ${f(y - 14 + rnd() * 28)} 46 ${f(y - 10 + rnd() * 20)}" stroke="${colour}" stroke-width="${width}" opacity="${o}"/>`
    }
    const veins =
      lot.colour === 'veined'
        ? vein('#f7f3e8', 3.4, 0.8) +
          vein('#f7f3e8', 1.8, 0.7) +
          vein('#4f4a42', 1.5, 0.55) +
          vein('#f7f3e8', 1.2, 0.6) +
          vein('#4f4a42', 2.4, 0.4)
        : lot.colour === 'pale grey'
          ? vein('#f7f3e8', 1.4, 0.4) + vein('#8d877a', 1.1, 0.35)
          : vein('#7b6d60', 1.2, 0.4)
    const pores = [0, 1, 2, 3, 4, 5, 6, 7]
      .map(
        () =>
          `<circle cx="${f((rnd() * 2 - 1) * 30)}" cy="${f((rnd() * 2 - 1) * 19)}" r="${f(0.5 + rnd() * 0.8)}" fill="#2d2924" opacity=".5"/>`,
      )
      .join('')
    const pin = lot.found.includes('pin')
      ? `<circle cx="9" cy="-4" r="1.5" fill="#1d1916"/>` +
        (lot.flaw === 'gypsum'
          ? `<circle cx="9" cy="-4" r="5" fill="#fbfaf4" opacity=".7" filter="url(#${u}s)"/>`
          : `<ellipse cx="10.5" cy="-1.5" rx="3.4" ry="4" fill="${lot.colour === 'black' ? '#33261c' : '#c88a2a'}" opacity=".92"/><circle cx="9.6" cy="-3" r="1" fill="#fff" opacity=".85"/>`)
      : ''
    art =
      `<path d="${d}" fill="url(#${u}g)"/><g clip-path="url(#${u}c)">${blotch}${veins}${pores}` +
      `<ellipse cx="-13" cy="-12" rx="17" ry="7" transform="rotate(-20 -13 -12)" fill="#fff" opacity="${lot.colour === 'black' ? 0.16 : 0.34}" filter="url(#${u}b)"/>` +
      `<path d="${d}" stroke="#14110e" stroke-width="7" opacity=".22" filter="url(#${u}b)"/>${pin}</g>` +
      `<path d="${d}" stroke="#2c2823" stroke-width=".8" opacity=".6"/>`
  }
  return { defs, art, base: ry, rx, ry, k }
}

const plate = (cls, box, defs, content) =>
  `<svg aria-hidden="true" class="${cls}" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${content}</svg>`
// The shadow a piece throws on the cloth.
const cast = (b, u) =>
  `<ellipse cy="${f(b.base * b.k + 1)}" rx="${f(b.rx * b.k * 0.96)}" ry="${f(5 + b.rx * b.k * 0.1)}" fill="#120c08" opacity=".34" filter="url(#${u})"/>`
const soft = (u) =>
  `<filter id="${u}" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="3.2"/></filter>`

export function pieceCut(lot, cls = 'jewel') {
  const b = body(lot),
    u = 'pc' + ++serial
  return plate(
    cls + ' piece',
    '-52 -50 104 100',
    b.defs + soft(u),
    `<g transform="translate(0 ${f(14 - b.base * b.k * 0.5)})">${cast(b, u)}<g transform="scale(${f(b.k)})">${b.art}</g></g>`,
  )
}

// The portrait, or the scene of the trial just made. A scene that has already
// played is shown at its end, so a redraw of the page does not play it again.
// The drawing where the Examine page shows the piece. It is tagged with the
// piece, so the solid model in pieceStage.js can take its place there.
export const pieceView = (lot, cls = 'jewel') =>
  pieceCut(lot, cls).replace('<svg ', '<svg data-piece="' + lot.id + '" ')
// What a solid model of the piece has to show: the same facts the drawing
// is made from, and nothing the traveler has not yet found out.
export function pieceLook(lot) {
  const seen = lit(lot)
  // The drawing's own seed, but with a pearl's shape left out until it has been seen.
  const seed = hash(
    [lot.look, lot.kind, lot.place, lot.by, lot.core, lot.colour, seen ? lot.shape : undefined].join('|'),
  )
  return {
    id: lot.id,
    kind: lot.weight ? lot.kind : 'paste',
    seed,
    tone: seeded(seed)(),
    size: size(lot),
    shed: !!lot.shed,
    burn: lot.fried ? 'fried' : lot.marked ? 'scorched' : '',
    veiled: !seen,
    short: lot.found.includes('weigh') && lot.said > lot.weight,
    shape: seen ? lot.shape : 'round',
    water: seen ? lot.water : 'white',
    colour: lot.colour,
    pin:
      lot.kind === 'ambergris' && lot.found.includes('pin')
        ? lot.flaw === 'gypsum'
          ? 'dust'
          : lot.colour === 'black'
            ? 'dark oil'
            : 'oil'
        : '',
  }
}
