// Side views of the ships for the pages, drawn from the same numbers as the
// models in shipModel.js. The bow is on the left and ten units are a metre.
import { shape } from './hulls.js'

const mix = (a, b, k) => a + (b - a) * k
const range = (n, f) => Array.from({ length: n + 1 }, (_, j) => f(j / n))
const P = (z, y) => `${Math.round(-z * 10)} ${Math.round(-y * 10)}`
const line = (pts) => 'M' + pts.map((p) => P(...p)).join('L')
const area = (c, pts, more = '') => `<path fill="${c}" ${more}d="${line(pts)}Z"/>`
const timbers = { patamar: '#b98558', doni: '#7d5539', baggala: '#9d623c' }
export const sheet = (box, art, cls = 'fitArt') => {
  const [fore, aft, top, low] = box,
    w = (fore - aft) * 10
  return `<svg class="${cls}" viewBox="${-fore * 10} ${-top * 10} ${w} ${(top - low) * 10}" style="stroke-width:${(w * 0.0125).toFixed(1)}" fill="none" stroke="currentColor" aria-hidden="true">${art}</svg>`
}
// Everything she is, from the end of one yard to the end of the other.
export function reachOf(type) {
  const s = shape(type),
    z = [s.aft - 1, s.fore + 1],
    y = []
  for (const m of s.masts) {
    z.push(m.clew[2], ...m.yard.map((p) => p[2]))
    y.push(m.head[0], ...m.yard.map((p) => p[1]))
  }
  return [Math.max(...z), Math.min(...z), Math.max(...y), s.keel]
}
// sail: how far it is let out, 1 for all of it. jib, net, ribs, tiller: what a
// yard has fitted. man: someone at the tiller, to show her size.
export function elevation(type, dye, { sail = 1, jib, net, ribs, tiller, man, tow } = {}) {
  const s = shape(type),
    [, band, cloth, paint] = dye,
    wood = timbers[s.about],
    top = s.railAt(1)
  const rail = range(18, (u) => {
    const y = s.railAt(u),
      z = mix(s.sternAt(y), s.stemAt(y), u)
    return [z, s.railY(z)]
  })
  const stern = (y) => [s.sternAt(y), y],
    stem = (y) => [s.stemAt(y), y],
    low = range(6, (k) => mix(s.keel, s.boot, k)),
    high = range(6, (k) => mix(s.boot, rail[0][1], k))
  const strake = (v) =>
    range(14, (k) => {
      const u = mix(0.015, 0.985, k),
        y = mix(s.boot, s.railAt(u), v)
      return [mix(s.sternAt(y), s.stemAt(y), u), y]
    })
  // The rudder, then the white bottom, then the planks above it.
  let art = area('#6d432b', [
    [s.sternAt(s.keel) - 0.1, s.keel],
    [s.sternAt(s.keel) - 0.9, s.keel + 0.1],
    [s.sternAt(0.3) - 1.1, 0.3],
    [s.sternAt(top) - 0.4, rail[0][1] + 0.2],
    [s.sternAt(rail[0][1]), rail[0][1]],
  ])
  art += area('#eadfc4', [...low.map(stern), ...low.map(stem).reverse()])
  art += area(wood, [...high.map(stern), ...rail, ...range(6, (k) => stem(mix(top, s.boot, k)))])
  art += area(paint, [...strake(0.7), ...strake(0.9).reverse()], 'stroke-width="0" ')
  if (s.poop)
    art += area(
      paint,
      rail
        .filter(([z]) => z < s.poop[0])
        .flatMap(([z, y], j, l) => (j && j < l.length - 1 ? [] : [[z, y - 0.3]]))
        .concat(
          rail
            .filter(([z]) => z < s.poop[0])
            .flatMap(([z, y], j, l) => (j && j < l.length - 1 ? [] : [[z, y - 1]]))
            .reverse(),
        ),
      'stroke-width="0" ',
    )
  if (ribs)
    for (let j = 0; j < 5; j++) {
      const z = mix(s.water[0] * 0.55, s.water[1] * 0.45, j / 4)
      art += area('#54301f', [
        [z - 0.13, -0.5],
        [z + 0.13, -0.5],
        [z + 0.13, s.railY(z) - 0.1],
        [z - 0.13, s.railY(z) - 0.1],
      ])
    }
  // What the builder set on the stem.
  const [z, y] = stem(top)
  art +=
    s.about === 'patamar'
      ? `<path stroke-width="4" stroke="#6d432b" d="M${P(z, y)}Q${P(z + 0.8, y + 0.5)} ${P(z + 0.95, y + 1.4)}"/><circle fill="#a8432c" cx="${-(z + 0.95) * 10}" cy="${-(y + 1.5) * 10}" r="2.2"/>`
      : s.about === 'doni'
        ? `<circle fill="#b5472d" cx="${-z * 10}" cy="${-(y + 0.35) * 10}" r="4.5"/><circle cx="${-z * 10}" cy="${-(y + 0.35) * 10}" r="1.6"/>`
        : `<path stroke-width="4" stroke="#6d432b" d="M${P(z, y)}L${P(z + 0.8, y + 0.85)}"/>`
  if (man) {
    const [x, q] = [s.helm[1] + 0.25, s.deckAt(s.helm[1])]
    art += `<path fill="#f3e6c8" d="M${P(x - 0.25, q)}L${P(x - 0.2, q + 1.4)}H${Math.round(-(x + 0.2) * 10)}L${P(x + 0.25, q)}Z"/><circle fill="#8a5636" cx="${-x * 10}" cy="${-(q + 1.6) * 10}" r="2"/>`
  }
  if (tiller)
    art += `<path stroke-width="2.5" d="M${P(s.sternAt(top), s.railAt(0) + 0.3)}L${P(s.helm[1] + 1, s.deckAt(s.helm[1]) + 1)}"/>`
  if (net) {
    const q = s.poop ? s.deckAt(s.aft + 0.4) : s.railAt(0),
      e = s.sternAt(q)
    art += `<path fill="#d8bd86" fill-opacity=".45" d="M${P(e, q)}L${P(e - 2.6, q + 0.8)}Q${P(e - 2.6, q - 1)} ${P(e - 0.9, q - 1.6)}Z"/><path stroke-width=".8" d="${[0.25, 0.5, 0.75].map((k) => `M${P(e - 2.6 * k, q + 0.8 * k)}L${P(e - 1.6 * k - 0.4, q - 1.5)}M${P(e - 0.2, q - 1.5 * k)}L${P(e - 2.5, q + 0.8 - 1.7 * k)}`).join('')}"/>`
  }
  for (const [n, m] of s.masts.entries()) {
    art += `<path stroke-width="3" stroke="#5b3626" d="M${P(m.foot, s.deckAt(m.foot))}L${P(m.head[1], m.head[0])}"/>`
    if (!sail) continue
    const flat = (p) => [p[2], p[1]],
      [a, b] = m.yard.map(flat),
      c = flat(m.clew),
      d = m.tack ? flat(m.tack) : a,
      sag = 0.045 * Math.hypot(a[0] - c[0], a[1] - c[1])
    const yard = (k) => a.map((v, j) => mix(v, b[j], k)),
      foot = (k) => {
        const p = [mix(d[0], c[0], k), mix(d[1], c[1], k) - sag * Math.sin(Math.PI * k)]
        return yard(k).map((v, j) => mix(v, p[j], sail))
      }
    if (jib && !n)
      art += area('#d8965a', [
        [s.stemAt(top) + 0.5, top + 0.7],
        [m.head[1] + 0.5, m.head[0] * 0.74],
        [m.head[1] - 0.4, s.rail + 0.75],
      ])
    art += area(cloth, [a, b, ...range(10, (k) => foot(1 - k))])
    for (const k of [2, m.gores - 3])
      art += area(
        band,
        [k, k + 1].flatMap((q, j) => (j ? [foot, yard] : [yard, foot]).map((f) => f(q / m.gores))),
        'stroke-width="0" ',
      )
    art += `<path stroke-width="2.6" stroke="#6d432b" d="${line([a, b])}"/>`
  }
  if (tow) {
    const e = s.sternAt(s.railAt(0)) - 3.4
    art += `<path d="M${P(s.sternAt(top), s.railAt(0))}Q${P(e + 1.6, 0.4)} ${P(e, 0.8)}"/><path fill="#8a5636" d="M${P(e, 0.85)}Q${P(e - 0.6, -0.3)} ${P(e - 1.4, -0.35)}H${Math.round(-(e - 3.4) * 10)}Q${P(e - 4.2, -0.2)} ${P(e - 4.5, 0.75)}Q${P(e - 2.2, 0.3)} ${P(e, 0.85)}Z"/>`
  }
  // The sea in front of her, thin enough to see her bottom through.
  const from = -s.fore * 10 - 260,
    waves = 'q12-5 24 0t24 0'.repeat(1) + 't24 0'.repeat(26)
  return art + `<path class="sea" d="M${from} 0${waves}V60H${from}Z"/>`
}

// ── A length of the deck, with one thing standing on it ──
const planks =
  '<path fill="#8f6242" d="M1 16H56V33H1Z"/><path d="M10 16V33M22 16V33M35 16V33M47 16V33M1 24.500H56" stroke-width=".7"/><path fill="#5f3a28" d="M0 13H57V16.500H0Z"/><path fill="#c9a27a" d="M0 33H57V39H0Z"/>'
const jar = (x) =>
  `<path fill="#a85a36" d="M${x} 34C${x - 4} 30 ${x - 6} 22 ${x - 2} 19V16H${x + 6}V19C${x + 10} 22 ${x + 8} 30 ${x + 4} 34Z"/><path stroke="#e9c18c" stroke-width="1" d="M${x - 3} 23H${x + 7}"/>`
const things = {
  clear:
    '<path fill="#8a5636" d="M8 22Q6 28 8 34H18Q20 28 18 22Z"/><path d="M7 25.500H19M7 30.500H19"/><path stroke="#c5a26b" stroke-width="2" d="M36 33.500H50M37 31.500H49M38 29.500H48"/>',
  jars: jar(9) + jar(26) + jar(43),
  chest:
    '<path fill="#8a5535" d="M12 16H45V31H12Z"/><path fill="#a16b41" d="M10 11H47V16H10Z"/><path fill="#c0914c" d="M17 11H20V31H17ZM37 11H40V31H37ZM26.500 17H30.500V22H26.500Z"/><path fill="#5d3524" d="M14 31H18V34H14ZM39 31H43V34H39Z"/>',
  open: '<path d="M14 2V13M30 2V13M43 2V13"/><path stroke="#c5a26b" stroke-width="2" d="M11 15Q14 24 17 15M27 15Q30 24 33 15M40 15Q43 24 46 15"/>',
  gun: '<path fill="#5d3524" d="M27 9H32V32H27Z"/><path fill="#393537" d="M7 3 40 6.500V12L7 8.500ZM4.500 2.500H8.500V9H4.500Z"/><path fill="#b98a4a" d="M20 4.400 23 4.700V10.300L20 10ZM33 5.800 36 6.100V11.700L33 11.300Z"/><path d="M40 9.500 50 12"/>',
  cabinet:
    '<path fill="#7b4a30" d="M13 4H45V34H13Z"/><path fill="#c08a5b" d="M15 6H24V12H15ZM25 6H34V12H25ZM35 6H43V12H35ZM15 13H24V19H15ZM25 13H34V19H25ZM35 13H43V19H35ZM15 20H24V26H15ZM25 20H34V26H25ZM35 20H43V26H35ZM15 27H24V32H15ZM25 27H34V32H25ZM35 27H43V32H35Z" stroke-width=".7"/><path stroke="#e3bd6c" stroke-width="1.6" d="M19 9H20M29 9H30M38.500 9H39.500M19 16H20M29 16H30M38.500 16H39.500M19 23H20M29 23H30M38.500 23H39.500M19 29.500H20M29 29.500H30M38.500 29.500H39.500"/>',
}
export const onDeck = (id) =>
  `<svg class="fitArt" viewBox="0 0 57 44" fill="none" stroke="currentColor" aria-hidden="true">${planks}${things[id]}</svg>`

// ── The picture for one choice at the yard ──
const player = ['standard', 'coaster', 'trader'].map(reachOf)
const all = [
  Math.max(...player.map((b) => b[0])),
  Math.min(...player.map((b) => b[1])),
  Math.max(...player.map((b) => b[2])) + 0.6,
  -2.2,
]
const frame = ([fore, aft, top], low = -1.6) => [fore + 0.4, aft - 0.4, top + 0.5, low]
export function fitting(k, id, type, dye) {
  const s = shape(type)
  if (k === 'hullType') return sheet(all, elevation(id, dye, { man: true }))
  if (k === 'rig' || k === 'paint' || k === 'trim')
    return sheet(
      frame(reachOf(type)),
      elevation(
        type,
        dye,
        {
          spread: { jib: true },
          handy: { sail: 0.74, tiller: true },
          reefed: { sail: 0.45 },
          press: { jib: true },
        }[id],
      ),
    )
  if (k === 'stern')
    return sheet(
      [s.aft + 5, s.aft - 4, s.railY(s.aft + 1) + 3.4, -2],
      elevation(type, dye, { sail: 0, net: id === 'net' }),
    )
  if (k === 'frame')
    return sheet([4.6, -4.6, 4, -2.6], elevation(type, dye, { sail: 0, ribs: id === 'ribs' }))
  if (id === 'tow')
    return sheet(
      [s.aft + 4, s.aft - 9, s.railY(s.aft + 1) + 5, -2],
      elevation(type, dye, { sail: 0, tow: true }),
    )
  return onDeck(id)
}
