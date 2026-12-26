// The shapes of the ships, in metres. The bow is at +z, port is at +x and the
// sea is at y = 0. The player's three hulls follow the drawings John Edye
// measured on the Malabar and Coromandel coasts (Journal of the Royal Asiatic
// Society, 1834): a small patamar, a doni and a baggala. He gives the large
// patamar as 76 ft by 21, the doni as 70 by 20 and the baggala as 74 by 25.
const { min, max, sin, PI } = Math
const clamp = (v, a, b) => min(b, max(a, v))
const mix = (a, b, k) => a + (b - a) * k

// aft, fore: the stern and the stem at the rail. heel, toe: the ends of the
// keel. bow, tail: how the ends rise, 1 for a straight rake and less for a
// round one. boot: how high the white bottom shows. ends: width of the stern
// and the bow against the beam. fill: how full she is aft and forward.
// poop: where the raised deck begins and its height.
//
// The player's hulls also say where things stand on deck, as [x, z]: the hand on
// the tiller, the crew, and what a yard can fit. `walk` is a clear way along it.
// `hold` is the space below: the height of its floor, the middle of each place
// for a lot in the order they fill, where the anchor cable is kept, and how far
// out and between which points her side is cut away to show it all.
export const hulls = {
  standard: {
    about: 'patamar',
    boot: 0.46,
    aft: -7.1,
    fore: 7,
    heel: -5.4,
    toe: 1.3,
    keel: -1.5,
    beam: 2.1,
    widest: 0.4,
    ends: [0, 0],
    fill: [3.2, 0.72, 2, 0.95],
    bow: 1,
    tail: 1,
    rail: 1.2,
    sheer: [0.5, 1.05],
    deck: 0.66,
    masts: [
      {
        foot: 0.2,
        head: [10.1, 2.05],
        yard: [
          [-0.66, 2.05, 7.35],
          [1.55, 14.1, -3.3],
        ],
        clew: [3.5, 2.35, -5.7],
        gores: 16,
      },
    ],
    helm: [0, -4.35],
    tiller: 1,
    hatch: [-1.7, -0.35, 0.78],
    stern: 'round',
    crew: [
      [-1.2, -2.45],
      [-1.25, 0.5],
    ],
    walk: [-3.4, 1.5, 1.2],
    chest: [0.05, 2.25],
    jars: [-0.95, -0.5],
    locker: [-1.12, -3.7],
    gun: 2.7,
    hold: { floor: -0.98, cut: 0.85, open: [-5, 9], bays: [-0.95, -2.1, -3.25, 0.15, -4.4], tier: 1.6 },
  },
  coaster: {
    about: 'doni',
    boot: 0.38,
    aft: -5.9,
    fore: 5.9,
    heel: -4,
    toe: 4,
    keel: -0.8,
    beam: 1.95,
    widest: 0.5,
    ends: [0, 0],
    fill: [2.7, 0.62, 2.7, 0.68],
    bow: 0.5,
    tail: 0.55,
    rail: 0.98,
    sheer: [0.62, 0.86],
    deck: 0.52,
    masts: [
      {
        foot: 0.95,
        head: [7.5, 1.5],
        yard: [
          [-0.42, 5.15, 4],
          [1.15, 8.9, -2.5],
        ],
        clew: [2.65, 2.1, -4.15],
        tack: [-0.25, 1.95, 4.75],
        gores: 11,
      },
    ],
    helm: [0, -4.05],
    tiller: 1,
    hatch: [-0.55, 0.45, 0.62],
    stern: 'round',
    crew: [
      [-1.15, 1.05],
      [-1.02, 2.2],
    ],
    walk: [-0.45, 2.2, 1.15],
    chest: [-0.05, 2.2],
    jars: [-0.35, 0.1],
    locker: [-0.85, -1.4],
    gun: 3.1,
    hold: { floor: -0.62, cut: 0.85, open: [-3.4, 9], bays: [-0.1, 1.05, -1.25, 2.2, -2.4], tier: 3.5 },
  },
  trader: {
    about: 'baggala',
    boot: 0.62,
    aft: -8.8,
    fore: 9,
    heel: -7.5,
    toe: 4.4,
    keel: -2.1,
    beam: 2.9,
    widest: 0.45,
    ends: [0.62, 0],
    fill: [2.2, 1, 2.3, 0.86],
    bow: 1,
    tail: 1,
    rail: 1.85,
    sheer: [0.4, 0.8],
    deck: 1.12,
    poop: [-3.7, 1.72],
    masts: [
      {
        foot: 1.1,
        head: [13.3, 3],
        yard: [
          [-0.85, 3.15, 9.2],
          [2.05, 18.1, -4.1],
        ],
        clew: [4.6, 4.5, -5.6],
        gores: 19,
      },
      {
        foot: -6.2,
        head: [9.9, -5.6],
        yard: [
          [-0.45, 5.4, -2.7],
          [1.1, 12.3, -8.6],
        ],
        clew: [2.4, 5.1, -9.6],
        gores: 10,
      },
    ],
    helm: [0, -7.35],
    tiller: 1,
    hatch: [-1.75, 0.05, 1],
    stern: 'square',
    crew: [
      [-1.75, -1.85],
      [-1.7, 0.95],
    ],
    walk: [-2.9, 3, 1.75],
    chest: [0.2, 3.75],
    jars: [-1, -0.5],
    locker: [2.2, -3],
    gun: 4.5,
    hold: { floor: -1.62, cut: 1.05, open: [-5.6, 9], bays: [-0.85, 0.3, -2, -3.15, 1.45, -4.3], tier: 2.75 },
  },

  // ── Ships met at sea ──
  dhow: {
    about: 'dow',
    boot: 0.52,
    aft: -8.4,
    fore: 8.2,
    heel: -7,
    toe: 1.6,
    keel: -1.8,
    beam: 2.5,
    widest: 0.45,
    ends: [0.55, 0],
    fill: [2.2, 1, 2.1, 0.9],
    bow: 1,
    tail: 1,
    rail: 1.6,
    sheer: [0.45, 0.95],
    deck: 0.98,
    poop: [-5, 1.05],
    masts: [
      {
        foot: 0.4,
        head: [11.6, 2.5],
        yard: [
          [-0.75, 2.6, 8.4],
          [1.8, 16, -4],
        ],
        clew: [4, 3.5, -6.3],
        gores: 17,
      },
    ],
    crew: [
      [1.15, 0.9],
      [-1.1, -1.8],
      [1, 3.4],
    ],
    hatch: [-1.9, -0.2, 0.9],
    stern: 'square',
  },
  pinnace: {
    about: 'pinnace',
    boot: 0.5,
    aft: -8.3,
    fore: 7.6,
    heel: -7.5,
    toe: 4.9,
    keel: -1.9,
    beam: 2.45,
    widest: 0.5,
    ends: [0.6, 0],
    fill: [2.4, 1, 3, 0.62],
    bow: 0.62,
    tail: 1,
    rail: 1.75,
    sheer: [0.75, 0.7],
    deck: 1.1,
    poop: [-4.1, 1.5],
    masts: [
      { foot: 4.7, head: [11.2, 5], square: [2.75, 6.7, 3.45], top: [10.4, 1.75] },
      { foot: 0.2, head: [13.8, 0], square: [3.25, 7.9, 3.6], top: [12.7, 2.05] },
      {
        foot: -5.8,
        head: [8.8, -6],
        yard: [
          [-0.4, 4.9, -3.3],
          [0.9, 10.1, -8.2],
        ],
        clew: [1.7, 4.8, -8.8],
        gores: 8,
      },
    ],
    crew: [
      [1.1, 1.8],
      [-1.15, -2.4],
      [1.1, -1.2],
    ],
    hatch: [-1.7, -0.6, 0.8],
    stern: 'square',
  },
  junk: {
    about: 'junk',
    boot: 0.46,
    aft: -10.2,
    fore: 9.2,
    heel: -7.8,
    toe: 6,
    keel: -1.7,
    beam: 3,
    widest: 0.47,
    ends: [0.72, 0.42],
    fill: [2.6, 0.9, 2.5, 0.8],
    bow: 0.8,
    tail: 0.8,
    rail: 1.75,
    sheer: [1.75, 1.45],
    deck: 1.05,
    poop: [-5.6, 1.25],
    masts: [
      { foot: 6.2, head: [9.4, 6.9], junk: [4.2, 8.6, 1.45, 1.9, 5] },
      { foot: 0.8, head: [14.4, 0.8], junk: [3.8, 13.2, 1.5, 4.1, 8] },
      { foot: -7.7, head: [9.8, -7.9], junk: [5.7, 9.3, 0.85, 1.75, 4] },
    ],
    crew: [
      [1.5, 2.9],
      [-1.5, -2.4],
      [1.5, -3.6],
    ],
    hatch: [-2.2, -0.6, 1.1],
    stern: 'square',
  },
  galley: {
    about: 'gallivat',
    boot: 0.24,
    aft: -8.6,
    fore: 8.4,
    heel: -7,
    toe: 4.6,
    keel: -0.95,
    beam: 1.7,
    widest: 0.45,
    ends: [0.45, 0],
    fill: [2.6, 1, 2.3, 0.8],
    bow: 0.9,
    tail: 1,
    rail: 1.05,
    sheer: [0.75, 0.55],
    deck: 0.62,
    poop: [-5.8, 0.75],
    masts: [
      {
        foot: 2.2,
        head: [8.2, 3.4],
        yard: [
          [-0.5, 2, 7.9],
          [1.15, 11, -1.4],
        ],
        clew: [2.7, 2.2, -2.7],
        gores: 12,
      },
      {
        foot: -3.6,
        head: [6.9, -3],
        yard: [
          [-0.35, 3, -0.4],
          [0.85, 8.6, -6.6],
        ],
        clew: [1.9, 2.8, -7.5],
        gores: 9,
      },
    ],
    crew: [
      [0.2, 5.2],
      [-0.15, 0.5],
      [0.1, -4.4],
    ],
    oars: 9,
    load: [3.4, 4.8],
    stern: 'square',
  },
  barge: {
    about: 'patella',
    boot: 0.24,
    aft: -5.9,
    fore: 5.9,
    heel: -4.6,
    toe: 4.4,
    keel: -0.45,
    beam: 2,
    widest: 0.5,
    ends: [0.35, 0.3],
    fill: [3.4, 0.8, 3.4, 0.8],
    bow: 0.7,
    tail: 0.7,
    rail: 0.9,
    sheer: [0.6, 0.5],
    deck: 0.45,
    load: [2.8, 4.3],
    masts: [],
    crew: [
      [0.9, 3.6],
      [-0.8, 4.3],
      [0, -4.6],
    ],
    stern: 'square',
  },
  fisher: {
    about: 'fishing boat',
    boot: 0.12,
    aft: -3.3,
    fore: 3.4,
    heel: -2.5,
    toe: 1,
    keel: -0.5,
    beam: 0.95,
    widest: 0.45,
    ends: [0, 0],
    fill: [2.8, 0.8, 2.1, 0.9],
    bow: 1,
    tail: 1,
    rail: 0.62,
    sheer: [0.35, 0.6],
    deck: 0.22,
    masts: [
      {
        foot: 0.4,
        head: [4.7, 1],
        yard: [
          [-0.35, 1.15, 3.3],
          [0.75, 6.2, -1.5],
        ],
        clew: [1.6, 1.15, -2.6],
        gores: 8,
      },
    ],
    crew: [[0.2, -1.9]],
    stern: 'round',
  },
}

// The surface of a hull. Every height and width in the game comes from here:
// `half(z, y)` is how far the planking stands out from the middle of the ship.
const shapes = new Map()
export function shape(type) {
  if (shapes.has(type)) return shapes.get(type)
  const h = hulls[type]
  const [wa, wf] = h.ends,
    [pa, qa, pf, qf] = h.fill
  // The height of the rail, from u = 0 at the stern to 1 at the stem.
  const railAt = (u) => {
    const t = u < h.widest ? (h.widest - u) / h.widest : (u - h.widest) / (1 - h.widest)
    return h.rail + (u < h.widest ? h.sheer[0] * t ** 2.1 : h.sheer[1] * t ** 2.4)
  }
  const plan = (u) => {
    const aft = u < h.widest,
      t = clamp(aft ? (h.widest - u) / h.widest : (u - h.widest) / (1 - h.widest), 0, 1)
    return aft ? wa + (1 - wa) * (1 - t ** pa) ** qa : wf + (1 - wf) * (1 - t ** pf) ** qf
  }
  const ends = [railAt(0) - h.keel, railAt(1) - h.keel]
  const sternAt = (y) => {
    const k = (y - h.keel) / ends[0]
    return h.heel + (h.aft - h.heel) * (k <= 0 ? 0 : k <= 1 ? k ** h.tail : 1 + (k - 1) * h.tail)
  }
  const stemAt = (y) => {
    const k = (y - h.keel) / ends[1]
    return h.toe + (h.fore - h.toe) * (k <= 0 ? 0 : k <= 1 ? k ** h.bow : 1 + (k - 1) * h.bow)
  }
  const along = (z, y) => clamp((z - sternAt(y)) / (stemAt(y) - sternAt(y)), 0, 1)
  const at = (u, y) => {
    const p = plan(u),
      k = clamp((y - h.keel) / (railAt(u) - h.keel), 0, 1.4)
    // Round amidships, and hollow where the ends draw in to the keel.
    const full = mix(1.3, h.keel > -1 ? 0.24 : 0.44, min(1, p * p * 1.06))
    let x = h.beam * p * sin((min(1, k) * PI) / 2) ** full
    // A square stern draws in to the sternpost below the water.
    if (wa && u < 0.3)
      x *= mix(
        1,
        clamp((y - h.keel * 0.55) / (h.deck * 0.6 - h.keel * 0.55), 0, 1) ** 0.7,
        (1 - u / 0.3) ** 1.5,
      )
    if (wf && u > 0.75)
      x *= mix(1, clamp((y - h.keel) / (h.deck - h.keel), 0, 1) ** 0.6, ((u - 0.75) / 0.25) ** 1.5)
    // The sides of a raised stern lean in a little.
    return max(0.05, x * (1 - 0.05 * max(0, k - 1)))
  }
  const deckAt = (z, low = false) => {
    const u = along(z, h.deck),
      y = h.deck + 0.72 * (railAt(u) - h.rail)
    return h.poop && !low && z < h.poop[0] ? y + h.poop[1] : y
  }
  const s = {
    ...h,
    type,
    length: h.fore - h.aft,
    railAt,
    plan,
    sternAt,
    stemAt,
    along,
    at,
    deckAt,
    half: (z, y) => at(along(z, y), y),
    // A place on deck, `up` metres above the planks.
    on: (x, z, up = 0) => [x, deckAt(z) + up, z],
  }
  s.water = [sternAt(0), stemAt(0)]
  // Where someone stands to fish over the stern.
  if (h.helm) s.angler = s.on(-0.35, h.helm[1] - 0.6, 0.02)
  // The rail beside a place on deck, on the poop or in the waist.
  s.railY = (z) => (h.poop && z < h.poop[0] ? deckAt(z) + 0.72 : railAt(along(z, h.rail)))
  // How much larger she is than the eight-metre boat the cameras were set for.
  s.size = (s.length / 8) ** 0.8
  shapes.set(type, s)
  return s
}
export const hullOf = (s) => shape(s?.ship?.trade?.hullType || 'standard')

// She lies with her side against the pier: a berth is that far out from its middle.
export const berth = (s, i = s.port) => (i >= 3 ? 5.45 + hullOf(s).beam : 2.5 + hullOf(s).beam)

// How near two hulls lie, each taken as a rounded bar on the water. Returns the
// nearest points on the two centre lines and the width both hulls need.
const bar = (type) => {
  const h = shape(type),
    w = h.beam * 0.94
  return { w, fore: h.water[1] * 0.55 + h.fore * 0.45 - w, aft: h.water[0] * 0.6 + h.aft * 0.4 + w }
}
const bars = {}
export function nearestOn(type, b, o) {
  const { w, fore, aft } = (bars[type] ??= bar(type))
  const u = sin(b.heading),
    v = -Math.cos(b.heading)
  const along = clamp((o.x - b.x) * u + (o.z - b.z) * v, aft, fore)
  return { x: b.x + u * along, z: b.z + v * along, width: w }
}
export function hullGap(typeA, a, typeB, b) {
  const line = (type, o) => {
    const { w, fore, aft } = (bars[type] ??= bar(type)),
      u = sin(o.heading),
      v = -Math.cos(o.heading)
    return { u, v, fore, aft, at: (t) => ({ x: o.x + u * t, z: o.z + v * t, width: w }) }
  }
  const A = line(typeA, a),
    B = line(typeB, b),
    turn = A.u * B.v - A.v * B.u,
    dx = b.x - a.x,
    dz = b.z - a.z
  // Two hulls that cross meet at one point.
  if (Math.abs(turn) > 1e-6) {
    const t = (dx * B.v - dz * B.u) / turn,
      r = (dx * A.v - dz * A.u) / turn
    if (t >= A.aft && t <= A.fore && r >= B.aft && r <= B.fore) return { p: A.at(t), q: B.at(r) }
  }
  // Otherwise the nearest place on one of them is always an end.
  const far = ({ p, q }) => Math.hypot(p.x - q.x, p.z - q.z)
  return [
    ...[A.aft, A.fore].map((t) => ({ p: A.at(t), q: nearestOn(typeB, b, A.at(t)) })),
    ...[B.aft, B.fore].map((t) => ({ p: nearestOn(typeA, a, B.at(t)), q: B.at(t) })),
  ].reduce((best, one) => (far(one) < far(best) ? one : best))
}
