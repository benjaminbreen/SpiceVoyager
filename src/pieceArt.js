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
function body(lot, { veil = !lit(lot) } = {}) {
  const u = 'pc' + ++serial,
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
export const pieceView = (lot, scene, cls = 'jewel') =>
  scene ? trialScene(lot, scene.trial, cls + (scene.fresh ? '' : ' still')) : pieceCut(lot, cls)

// One scene for each trial. The drawing is the end of the trial. The style
// sheet plays how it got there, and leaves it alone for anyone who has asked
// for less motion.
const brass = ['#f1d58a', '#b98a35', '#6b4a17']
export function trialScene(lot, trial, cls = 'jewel') {
  const veil = trial !== 'light' && !lit(lot)
  const b = body(lot, { veil }),
    u = 'pc' + ++serial
  // On the balance and in the bowl the piece is small. Elsewhere it fills the scene.
  if (!['weigh', 'steep'].includes(trial)) b.k *= 1.35
  const piece = (x, y, k = 1, extra = '') =>
    `<g transform="translate(${x} ${y})">${extra}<g transform="scale(${f(b.k * k)})">${b.art}</g></g>`
  let defs =
      b.defs +
      soft(u) +
      `<linearGradient id="${u}m" x1="0" y1="0" x2="0" y2="1">${stops([
        [0, brass[0]],
        [0.5, brass[1]],
        [1, brass[2]],
      ])}</linearGradient>`,
    art = ''
  if (trial === 'weigh') {
    // A hand balance. The weights make up what the piece was sold as, so a
    // piece sold above its weight leaves the beam hanging to their side.
    const short = lot.said > lot.weight
    const pan = (inside) =>
      `<path d="M0 0L-17 40M0 0L17 40M0 0V40" stroke="#5b4526" stroke-width=".8"/>${inside}<path d="M-21 40Q0 56 21 40Z" fill="url(#${u}m)" stroke="#4d3510" stroke-width=".8"/><path d="M-21 40h42" stroke="#fbe7ae" stroke-width="1"/>`
    const weights = [0, 1, 2]
      .map(
        (i) =>
          `<rect x="${-11 + i * 7.5}" y="${f(31 - i * 1.5 - (i === 1 ? 4 : 0))}" width="7" height="${f(9 + i * 1.5 + (i === 1 ? 4 : 0))}" rx="1.4" fill="url(#${u}m)" stroke="#4d3510" stroke-width=".6"/>`,
      )
      .join('')
    const k = Math.min(0.62, 16 / (b.rx * b.k))
    art =
      `<ellipse cy="78" rx="78" ry="8" fill="#120c08" opacity=".22" filter="url(#${u})"/><g transform="translate(0 30) scale(1.32)">` +
      `<path d="M0-70v12" stroke="#5b4526" stroke-width="1.2"/><circle cy="-73" r="3.6" stroke="url(#${u}m)" stroke-width="1.8"/>` +
      `<g transform="translate(0 -40)"><g class="pc-beam" style="--tilt:${short ? 7 : 0}deg">` +
      `<rect x="-61" y="-2" width="122" height="4" rx="2" fill="url(#${u}m)" stroke="#4d3510" stroke-width=".5"/><path d="M-58-1H58" stroke="#fbe7ae" stroke-width=".6"/><circle cx="-58" r="1.6" fill="#4d3510"/><circle cx="58" r="1.6" fill="#4d3510"/>` +
      `<path d="M0 0v-15" stroke="#6b4a17" stroke-width="1.4"/><circle r="3" fill="url(#${u}m)" stroke="#4d3510" stroke-width=".6"/>` +
      `<g transform="translate(-58 0)"><g class="pc-pan">${pan(`<g transform="translate(0 ${f(40 - b.base * b.k * k)})"><g transform="scale(${f(b.k * k)})">${b.art}</g></g>`)}</g></g>` +
      `<g transform="translate(58 0)"><g class="pc-pan">${pan(weights)}</g></g>` +
      `</g></g><path d="M0-58v18" stroke="#6b4a17" stroke-width="2"/><path d="M-3.6-59h7.2l-3.6 7Z" fill="url(#${u}m)" stroke="#4d3510" stroke-width=".5"/></g>`
  } else if (trial === 'blow') {
    const through = lot.flaw === 'paste'
    const edge = f(b.rx * b.k + 7)
    const breath = [-13, 2, 17]
      .map(
        (y, i) =>
          `<path class="pc-draw" style="--d:${i * 0.12}s" pathLength="1" d="M-98 ${y}q8-6 16 0t16 0 ${f(98 - edge - 32)} 0" stroke="#7f9c9e" stroke-width="2.3" opacity=".85"/>`,
      )
      .join('')
    // Air comes through a stone that is paste throughout. A true stone turns it aside.
    const out = through
      ? [-13, 2, 17]
          .map(
            (y, i) =>
              `<path class="pc-draw" style="--d:${0.75 + i * 0.12}s" pathLength="1" d="M${edge} ${y}q8-6 16 0t16 0 ${f(98 - edge - 32)} 0" stroke="#7f9c9e" stroke-width="2.3" opacity=".85"/>`,
          )
          .join('')
      : `<path class="pc-draw" style="--d:.6s" pathLength="1" d="M${-edge} -16q-12-8-5-24" stroke="#7f9c9e" stroke-width="2" opacity=".75"/><path class="pc-draw" style="--d:.66s" pathLength="1" d="M${-edge} 20q-12 8-5 24" stroke="#7f9c9e" stroke-width="2" opacity=".75"/>`
    art = `<g transform="translate(0 4)">${cast(b, u)}</g>${piece(0, 4)}${breath}${out}`
  } else if (trial === 'steep') {
    const cloud = !lot.weight || lot.shed
    const water = (id, list) =>
      `<radialGradient id="${id}" cx="42%" cy="36%" r="70%">${stops(list)}</radialGradient>`
    defs +=
      water(`${u}w`, [
        [0, '#d8f0ea', 0.42],
        [1, '#4f8f8a', 0.66],
      ]) +
      water(`${u}x`, [
        [0, '#ece2b8', 0.8],
        [1, '#9d8d5e', 0.9],
      ]) +
      `<clipPath id="${u}q"><ellipse cy="-4" rx="62" ry="27"/></clipPath>`
    const flakes = lot.shed
      ? [-36, -14, 16, 38, 2]
          .map(
            (x, i) =>
              `<path class="pc-drift" style="--d:${1.1 + i * 0.15}s" d="M${x} ${-12 + (i % 3) * 9}q4-3 8 0" stroke="#fbf4d8" stroke-width="2.2"/>`,
          )
          .join('')
      : ''
    const steam = [-26, 0, 26]
      .map(
        (x, i) =>
          `<path class="pc-steam" style="--d:${i * 0.6}s" d="M${x}-36q-7-9 0-18t0-18" stroke="#93a5a3" stroke-width="1.8"/>`,
      )
      .join('')
    const k = Math.min(34 / (b.rx * b.k), 15 / (b.ry * b.k), 1)
    art =
      `<ellipse cy="72" rx="62" ry="9" fill="#120c08" opacity=".32" filter="url(#${u})"/>` +
      `<path d="M-72-6Q-66 62 0 68Q66 62 72-6Z" fill="url(#${u}m)" stroke="#4d3510" stroke-width="1"/><path d="M-44 44q44 16 88 0" stroke="#fbe7ae" stroke-width="1" opacity=".45"/>` +
      `<ellipse cy="-6" rx="72" ry="32" fill="#2f210c" stroke="#4d3510" stroke-width="1"/>` +
      `<g clip-path="url(#${u}q)"><ellipse cy="-4" rx="62" ry="27" fill="#6b4a17"/><g class="pc-settle">${piece(0, 0, k)}</g>` +
      `<ellipse cy="-4" rx="62" ry="27" fill="url(#${cloud ? u + 'x' : u + 'w'})"/>` +
      (cloud ? `<ellipse class="pc-clear" cy="-4" rx="62" ry="27" fill="url(#${u}w)"/>` : '') +
      `<ellipse class="pc-ripple" cy="-4" rx="30" ry="13" stroke="#f4fbf8" stroke-width="1.2"/>${flakes}</g>` +
      `<path d="M-72-6a72 32 0 0 0 144 0" stroke="#fbe7ae" stroke-width="1.8"/>${steam}`
  } else if (trial === 'iron') {
    const deep = lot.fried ? 9 : 0
    defs += `<linearGradient id="${u}i" x1="1" y1="1" x2="0" y2="0">${stops([
      [0, '#fff3b0'],
      [0.16, '#ff8a2a'],
      [0.4, '#7c2c12'],
      [0.62, '#2b2b2d'],
      [1, '#3d3d40'],
    ])}</linearGradient>`
    const tip = [-8 * b.k + deep * 0.7, -6 * b.k + 4 + deep * 0.7]
    const smoke = [0, 1, 2]
      .map(
        (i) =>
          `<circle class="pc-smoke" style="--d:${1 + i * 0.35}s" cx="${f(tip[0] - 4 + i * 5)}" cy="${f(tip[1] - 8)}" r="${lot.fried ? 6 : 3.5}" fill="#d8d2c8" opacity="0" filter="url(#${u})"/>`,
      )
      .join('')
    const sparks = lot.fried
      ? [0, 1, 2, 3]
          .map(
            (i) =>
              `<path class="pc-spark" style="--d:${1 + i * 0.09}s" d="M${f(tip[0])} ${f(tip[1])}l${[-9, 8, -4, 11][i]} ${[-9, -10, -14, -3][i]}" stroke="#ffb34a" stroke-width="1.5"/>`,
          )
          .join('')
      : ''
    art =
      `<g transform="translate(0 4)">${cast(b, u)}</g>${piece(0, 4)}` +
      `<g class="pc-thrust"><path d="M${f(tip[0])} ${f(tip[1] + 4)}L${f(tip[0] - 52)} ${f(tip[1] - 48)}" stroke="url(#${u}i)" stroke-width="3.4"/>` +
      `<path d="M${f(tip[0] - 50)} ${f(tip[1] - 46)}l-26-26" stroke="#6b3f1f" stroke-width="9"/><path d="M${f(tip[0] - 53)} ${f(tip[1] - 51)}l-20-20" stroke="#a36a3a" stroke-width="2" opacity=".7"/></g>${smoke}${sparks}`
  } else if (trial === 'pin') {
    art =
      `<g transform="translate(0 6)">${cast(b, u)}</g>${piece(0, 6)}` +
      `<g transform="translate(${f(9 * b.k)} ${f(6 - 4 * b.k)})"><g class="pc-prick${lot.flaw === 'gypsum' ? ' pc-back' : ''}"><path d="M2-2L46-52" stroke="#4a545b" stroke-width="2.4"/><path d="M2-2L46-52" stroke="#e6eaed" stroke-width="1.1"/><path d="M2-2L46-52" stroke="#6f777d" stroke-width=".5"/><circle cx="48" cy="-54.5" r="3.6" fill="#e9edf0" stroke="#6f777d" stroke-width=".6"/></g>` +
      (lot.flaw === 'gypsum'
        ? [0, 1, 2, 3]
            .map(
              (i) =>
                `<circle class="pc-dust" style="--d:${1 + i * 0.12}s" cx="${3 + i * 4}" cy="${-4 - i * 4}" r="1.4" fill="#fbfaf4"/>`,
            )
            .join('')
        : `<circle class="pc-bead" r="7" fill="#ffd27a" opacity=".3" filter="url(#${u})"/>`) +
      `</g>`
  } else if (trial === 'light') {
    // Daylight from a window, falling across the cloth.
    defs += `<linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="1">${stops([
      [0, '#ffe7a0', 0.7],
      [0.7, '#ffe7a0', 0.16],
      [1, '#ffe7a0', 0],
    ])}</linearGradient><filter id="${u}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>`
    const dim = body(lot, { veil: true })
    defs += dim.defs
    const w = b.rx * b.k,
      h = b.ry * b.k
    art =
      `<path class="pc-ray" d="M-104-104L-40-104L${f(w + 26)} ${f(h + 30)}L${f(-w - 34)} ${f(h + 38)}L-104-30Z" fill="url(#${u}r)" filter="url(#${u}f)"/>` +
      `<g transform="translate(0 8)">${cast(b, u)}</g>${piece(0, 8)}` +
      `<g class="pc-veil" transform="translate(0 8)"><g transform="scale(${f(b.k)})">${dim.art}</g></g>` +
      `<path class="pc-glint" transform="translate(${f(-w * 0.34)} ${f(8 - h * 0.38)})" d="M0-12L2-2L12 0L2 2L0 12L-2 2L-12 0L-2-2Z" fill="#fff"/>`
  }
  return plate(cls + ' piece trial pc-' + trial, '-100 -104 200 200', defs, art)
}
