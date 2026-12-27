// Draws any ship in hulls.js: planking, stem and stern, deck, rig and sails.
// The near model is planked and rigged. The far one is a few faces.
import * as T from 'three'
import {
  handheld,
  group,
  surface,
  box,
  cyl,
  oval,
  path,
  rod,
  ring,
  lathe,
  cloth,
  bake,
  finish,
  mesh as solid,
} from './mesh.js'
import { shape } from './hulls.js'

const { min, max, abs, sin, cos, sqrt, PI, round } = Math
const mix = (a, b, k) => a + (b - a) * k
const blend = (a, b, k) => a.map((x, j) => mix(x, b[j], k))
const range = (n, f) => Array.from({ length: n }, (_, j) => f(j))
const dark = '#2a1712',
  coir = '#a98552',
  rope = '#6f4c32',
  iron = '#393537',
  chunam = ['#e6dcc4', '#efe7d3', '#dfd3b8'],
  gilt = '#d9a441',
  white = '#f3e6c8'
const wood = (c, u = 0.34, v = 0.8, plane = 'zy', off = 0) => surface('timber', c, u, v, plane, off)

// A grid of points as one piece, so a plank is smooth along its length.
function sheet(g, c, rows) {
  const n = rows[0].length,
    faces = []
  for (let i = 1; i < rows.length; i++)
    for (let j = 1; j < n; j++) {
      const a = (i - 1) * n + j
      faces.push([a - 1, a, a + n, a - 1, a + n, a + n - 1])
    }
  return cloth(g, c, rows.flat(), faces)
}
// A squared timber along a line. `across` is its width out from the ship's side
// and `deep` its height, or its depth fore and aft for a stem or sternpost.
function timber(g, c, pts, across, deep, upright = false) {
  const up = new T.Vector3(0, 1, 0),
    side = new T.Vector3(1, 0, 0),
    d = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3()
  const loops = pts.map((p, j) => {
    const a = pts[max(0, j - 1)],
      b = pts[min(pts.length - 1, j + 1)]
    d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    if (upright) {
      u.copy(side)
      v.crossVectors(d, side).normalize()
    } else {
      u.crossVectors(up, d).normalize()
      v.copy(up)
    }
    const w = (Array.isArray(across) ? mix(across[0], across[1], j / (pts.length - 1)) : across) / 2,
      h = (Array.isArray(deep) ? mix(deep[0], deep[1], j / (pts.length - 1)) : deep) / 2
    return [
      [-w, -h],
      [w, -h],
      [w, h],
      [-w, h],
    ].map(([x, y]) => [p[0] + u.x * x + v.x * y, p[1] + u.y * x + v.y * y, p[2] + u.z * x + v.z * y])
  })
  for (let k = 0; k < 4; k++) sheet(g, c, [loops.map((l) => l[k]), loops.map((l) => l[(k + 1) % 4])])
  for (const l of [loops[0], loops.at(-1)]) cloth(g, c, l, [[0, 1, 2, 0, 2, 3]])
}
// A flat shape cut from a plank, drawn in (z, y) and set at `x`.
function slab(g, c, outline, thick, x = 0) {
  const s = new T.Shape(outline.map(([z, y]) => new T.Vector2(z, y)))
  const geo = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 6 })
  geo.applyMatrix4(new T.Matrix4().set(0, 0, 1, x - thick / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1))
  geo.computeVertexNormals()
  return solid(g, geo, c)
}
const cord = (g, a, b, r = 0.016, c = rope) => rod(g, c, a, b, r, r, 4)
function block(g, p, r = 0.09) {
  oval(g, '#7a4c30', ...p, r * 0.42, r * 0.78, r * 0.6)
}
function coilOf(g, x, y, z, r = 0.24) {
  for (let j = 0; j < 3; j++)
    ring(g, j % 2 ? '#c5a26b' : coir, x, y + 0.03 + j * 0.045, z, r - j * 0.014, 0.027).rotation.x = PI / 2
}

// ── Sails ──
// Every sail hangs from a yard, a to b, and reaches down to its foot, d to c. In
// a lateen the yard and the foot meet at the bow, so a and d are one point. Each
// point keeps where it lies in the cloth and how far a reef gathers it in.
function sailGeometry(m, look, coarse) {
  const { a, b, c, d = a, gores, belly = 0.1, way = [1, 0, 0], battens } = m
  const n = coarse ? 5 : gores,
    steps = coarse ? 3 : battens ? battens * 2 : handheld ? 8 : 14,
    inner = coarse || handheld ? 1 : 2
  const chord = Math.hypot(...a.map((x, j) => x - c[j])),
    mid = blend(a, b, 0.5),
    low = blend(a, b, 0.12)
  const place = (s, r) => {
    const p = blend(blend(a, b, s), blend(d, c, s), r)
    const full = sin(PI * min(1, r * 0.93 + 0.02)) * sin(PI * (0.06 + 0.88 * s ** 0.85)) ** 0.8
    let out = belly * chord * full
    // Between its battens a mat sail fills a little.
    if (battens) out = out * 0.6 + 0.11 * abs(sin(r * battens * PI))
    p[0] += way[0] * out
    p[2] += way[2] * out
    p[1] -= battens ? 0 : 0.035 * chord * sin(PI * s) * r * r
    return p
  }
  const at = [],
    cut = [],
    furl = [],
    uv = [],
    gore = [],
    faces = []
  for (let j = 0; j < n; j++)
    for (let i = 0; i <= inner; i++)
      for (let k = 0; k <= steps; k++) {
        const s = (j + i / inner) / n,
          r = k / steps,
          p = place(s, r)
        at.push(...p)
        uv.push((p[2] + p[0]) * 0.8, p[1] * 0.8)
        // How far it may flutter: not at all along the yard.
        cut.push(
          s * n,
          r,
          sin(PI * min(1, r * 0.8)) * (0.35 + 0.65 * s),
          min(r, 1 - r, d === a ? s * 0.6 : s, 1 - s) * chord,
        )
        furl.push(...p.map((_, q) => r * (s * (mid[q] - c[q]) + (1 - s) * (d === a ? 0 : low[q] - d[q]))))
        gore.push(j)
        if (i && k) {
          const q = at.length / 3 - 1,
            w = q - steps - 1
          faces.push(w - 1, w, q, w - 1, q, q - 1)
        }
      }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('cut', new T.Float32BufferAttribute(cut, 4))
  geo.setAttribute('furl', new T.Float32BufferAttribute(furl, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(at.length), 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  geo.userData = { gore, n, place }
  return geo
}
// Two narrow dyed widths for anonymous craft, a broad panel for a known master.
function dress(geo, cloth, band, patch) {
  const { gore, n } = geo.userData,
    colour = geo.attributes.color,
    cut = geo.attributes.cut,
    c = new T.Color()
  for (let j = 0; j < gore.length; j++) {
    const k = gore[j],
      dyed = patch
        ? abs(k + 0.5 - n * 0.54) + abs(cut.getY(j) - 0.44) * n * 0.55 < n * 0.25
        : n > 6 && (k === 2 || k === n - 3)
    c.set(dyed ? band : cloth)
    if (!dyed) c.multiplyScalar([1, 0.955, 1.02][k % 3])
    colour.setXYZ(j, c.r, c.g, c.b)
  }
  colour.needsUpdate = true
}
function sailcloth(base, gust, reef, plain) {
  const mat = base.clone(),
    before = base.onBeforeCompile
  mat.userData = { ...base.userData, shared: false }
  mat.side = T.DoubleSide
  mat.customProgramCacheKey = () => (plain ? 'sheet' : 'sailcloth')
  mat.onBeforeCompile = (shader) => {
    before.call(base, shader)
    shader.uniforms.gust = gust
    shader.uniforms.reef = reef
    shader.vertexShader =
      'attribute vec4 cut;attribute vec3 furl;uniform float gust,reef;varying vec4 vCut;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vCut=cut;
        transformed+=furl*reef;
        transformed+=objectNormal*cut.z*(.13*sin(gust*2.4+position.y*.6+position.z*.3)+.05*sin(gust*5.1+position.y*1.3-position.z*.9));`,
      )
    if (plain) return
    // Sewn seams on each cloth, a doubled hem, and the sun through the canvas.
    shader.fragmentShader =
      'varying vec4 vCut;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float width=min(.5,fwidth(vCut.x));
          float seam=abs(fract(vCut.x+.5)-.5);
          float stitch=1.-smoothstep(.02,.045+width,seam);
          float hem=1.-smoothstep(.13,.15+fwidth(vCut.w),vCut.w);
          float keep=1.-smoothstep(.12,.45,width);
          diffuseColor.rgb*=1.+(.05*cos(6.283*vCut.x)-.24*stitch)*keep-.13*hem;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `float through=(1.-.6*hem)*(1.-.5*stitch*keep)*.62;
          outgoingLight+=diffuseColor.rgb*vec3(1.,.82,.56)*through*min(.39,dot(outgoingLight,vec3(.6)));
          #include <opaque_fragment>`,
        )
  }
  return mat
}
// The sails a mast carries, as plain corner points.
function sailsOf(m) {
  const z = m.head[1]
  if (m.yard)
    return [
      {
        a: m.yard[0],
        b: m.yard[1],
        c: m.clew,
        d: m.tack ?? m.yard[0],
        gores: m.gores,
        belly: m.tack ? 0.08 : 0.095,
      },
    ]
  if (m.junk) {
    const [low, high, fore, aft, battens] = m.junk
    return [
      {
        a: [0.34, high - 1.1, z + fore * 0.9],
        b: [0.72, high, z - aft * 0.72],
        c: [1.05, low + 0.35, z - aft],
        d: [0.3, low, z + fore],
        gores: 8,
        belly: 0.05,
        battens,
      },
    ]
  }
  const [w, y, low] = m.square,
    list = [
      {
        a: [-w, y, z + 0.3],
        b: [w, y, z + 0.3],
        c: [w * 1.04, low, z + 0.7],
        d: [-w * 1.04, low, z + 0.7],
        gores: 9,
        belly: 0.13,
        way: [0, 0, 1],
      },
    ]
  if (m.top)
    list.push({
      a: [-m.top[1], m.top[0], z + 0.24],
      b: [m.top[1], m.top[0], z + 0.24],
      c: [w * 0.93, y + 0.25, z + 0.35],
      d: [-w * 0.93, y + 0.25, z + 0.35],
      gores: 7,
      belly: 0.12,
      way: [0, 0, 1],
    })
  return list
}

// ── The hull ──
const looks = {
  standard: {
    sides: ['#c39066', '#b17d55', '#cd9d72', '#b98660'],
    wale: '#5a3323',
    inner: '#c49870',
    sewn: true,
  },
  coaster: {
    sides: ['#8f6145', '#7f5238', '#9a6b4c', '#885a3f'],
    wale: '#46291d',
    inner: '#a57a57',
    sewn: true,
  },
  trader: { sides: ['#a9683f', '#9b5c36', '#b4754a', '#a26440'], wale: '#4a2619', inner: '#bb8a5e' },
  dhow: { sides: ['#a36a43', '#b27850', '#995f3b', '#ad7349'], wale: '#4d2a1c', inner: '#b98a60' },
  pinnace: { sides: ['#8d5a37', '#9c6841', '#835230', '#95613c'], wale: '#33211b', inner: '#b88b5f' },
  junk: { sides: ['#7a4a33', '#875640', '#6f422d', '#80503a'], wale: '#3a231b', inner: '#a4744d' },
  galley: { sides: ['#b27f55', '#a26f47', '#bd8b60', '#aa774f'], wale: '#573222', inner: '#b98d62' },
  barge: {
    sides: ['#8a6a4d', '#7b5c41', '#967557', '#826349'],
    wale: '#4b3425',
    inner: '#a68460',
    sewn: true,
  },
  fisher: {
    sides: ['#9a6b48', '#8a5d3d', '#a67855', '#916444'],
    wale: '#4a2c1e',
    inner: '#ab7f58',
    sewn: true,
  },
}
function hullSkin(g, fine, s, look, coat) {
  const { sides, wale, inner, sewn } = look,
    n = handheld ? 14 : 30,
    under = handheld ? 2 : 4,
    rows = handheld ? 6 : s.type === 'fisher' ? 6 : 10,
    boot = s.boot,
    us = range(n + 1, (j) => 0.5 - 0.5 * cos((PI * j) / n)).map((u, j) => mix(u, j / n, 0.55))
  // The height of a plank edge, from the keel (0) by the white bottom (1) to the rail (2).
  const y = (u, v) => (v < 1 ? mix(s.keel, boot, v) : mix(boot, s.railAt(u), v - 1))
  const point = (u, v, side, off = 0) => {
    const h = y(u, v)
    return [side * max(0.03, s.at(u, h) + off), h, mix(s.sternAt(h), s.stemAt(h), u)]
  }
  // The strake of dye along her side, under the rail.
  const tall = s.type === 'fisher' ? 1 : 2,
    painted = rows - tall - (s.type === 'fisher' ? 0 : 1)
  for (const side of [-1, 1]) {
    for (let j = 0; j < under; j++)
      sheet(g, chunam[(j + (side > 0 ? 1 : 0)) % 3], [
        us.map((u) => point(u, j / under, side)),
        us.map((u) => point(u, (j + 1) / under, side)),
      ])
    // A line of weed and wear where the white meets the water.
    sheet(g, '#a19b75', [
      us.map((u) => point(u, 0.965, side, 0.004)),
      us.map((u) => point(u, 1.01, side, 0.004)),
    ])
    for (let j = 0; j < rows; j++) {
      const lo = 1 + j / rows,
        hi = 1 + (j + 0.952) / rows,
        paint = j >= painted && j < painted + tall
      sheet(
        paint ? coat : g,
        paint ? '#ffffff' : wood(sides[(j * 3 + (side > 0 ? 1 : 0)) % 4], 0.3, 0.8, 'zy', j * 0.37),
        [us.map((u) => point(u, lo, side)), us.map((u) => point(u, hi, side))],
      )
    }
    // Dark seams stand behind the planks, and a lining behind those.
    sheet(
      g,
      dark,
      [1, 1.5, 2].map((v) => us.map((u) => point(u, v, side, -0.018))),
    )
    sheet(
      g,
      wood(inner, 0.3, 1.2),
      [0, 0.5, 1].map((k) =>
        us.map((u) => {
          const h = mix(
            s.deckAt(mix(s.sternAt(s.deck), s.stemAt(s.deck), u), true) - 0.06,
            s.railAt(u) - 0.01,
            k,
          )
          return [side * max(0.02, s.at(u, h) - 0.075), h, mix(s.sternAt(h), s.stemAt(h), u)]
        }),
      ),
    )
    const rub = (v, w, h, c) =>
      timber(
        g,
        c,
        us.map((u) => point(u, v, side, 0.02)),
        w,
        h,
      )
    rub(1 + (painted - 0.03) / rows, 0.08, s.type === 'fisher' ? 0.05 : 0.08, wood(wale))
    if (s.type !== 'fisher') rub(1 + (painted + tall) / rows, 0.06, 0.05, wood(wale))
    // The rail.
    timber(
      g,
      wood(wale),
      us.map((u) => point(u, 2, side, -0.035)),
      s.type === 'fisher' ? 0.12 : 0.2,
      0.075,
    )

    // Coir stitches across the seams, or the heads of nails along the frames.
    const many = round(s.length / (sewn ? 0.21 : 0.72)),
      stitch = []
    const seams = sewn ? range(painted, (j) => j).filter((j) => j) : range(painted, (j) => j)
    const flat = (u, v, w, h, c) => {
      const a = point(u, v, side, 0.012),
        t = [0, 0, w / 2]
      stitch.push([
        [a[0], a[1] - h, a[2] - t[2]],
        [a[0], a[1] - h, a[2] + t[2]],
        [a[0], a[1] + h, a[2] + t[2]],
        [a[0], a[1] + h, a[2] - t[2]],
      ])
      return c
    }
    if (!handheld)
      for (const j of seams)
        for (let k = 2; k < many - 1; k++) {
          const u = (k + ((j * 0.37) % 1)) / many
          if (sewn) flat(u, 1 + j / rows, 0.02, 0.028)
          else for (const d of [0.3, 0.7]) flat(u, 1 + (j + d) / rows, 0.035, 0.018)
        }
    if (stitch.length)
      cloth(
        fine,
        sewn ? '#c9a878' : '#3c2620',
        stitch.flat(),
        stitch.map((_, k) => [k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3]),
      )
    // The ends of the deck beams come out through her side.
    if (s.type !== 'fisher' && s.type !== 'pinnace')
      for (let z = s.aft * 0.62; z < s.fore * 0.55; z += s.length / 13) {
        const h = s.deckAt(z, true) - 0.1
        box(g, wood('#6a4029', 1, 1, ''), side * (s.half(z, h) + 0.035), h, z, 0.13, 0.15, 0.17)
      }
    // Timbers inside the bulwark.
    if (s.type !== 'fisher')
      for (let z = s.sternAt(s.deck) + 0.7; z < s.stemAt(s.deck) - 0.9; z += handheld ? 1.15 : 0.72) {
        if (s.poop && z < s.poop[0] + 0.1) continue
        const lo = s.deckAt(z, true) - 0.03,
          hi = s.railAt(s.along(z, s.rail)) - 0.03
        rod(
          g,
          '#8d5d3c',
          [side * (s.half(z, lo) - 0.13), lo, z],
          [side * (s.half(z, hi) - 0.12), hi, z],
          0.06,
          0.05,
          4,
        )
      }
  }
  return { us, point, y }
}
// Boards laid fore and aft, each drawn in where the ship narrows.
function deck(g, s, from, to, level, hole) {
  const tint = ['#d9b48c', '#c9a27a', '#e2bf98', '#cfa981']
  const wide = handheld ? 0.4 : 0.215,
    count = Math.ceil(s.beam / wide),
    steps = handheld ? 9 : 18
  const zs = range(steps + 1, (j) => mix(from, to, j / steps))
  const edge = (z) => max(0.02, s.half(z, level(z)) - 0.09)
  // Under an open hatch each board stops at the coaming, and starts again beyond it.
  const lay = (c, a, b, y) => {
    const parts =
      hole && b > -hole[2] && a < hole[2]
        ? [
            [from, hole[0]],
            [hole[1], to],
          ]
        : [[from, to]]
    for (const [p, q] of parts) {
      const on = parts.length > 1 ? range(steps + 1, (j) => mix(p, q, j / steps)) : zs
      sheet(
        g,
        c,
        [a, b].map((x) => on.map((z) => [max(-edge(z), min(edge(z), x)), level(z) + y, z])),
      )
    }
  }
  for (const [a, b] of hole
    ? [
        [-9, -hole[2]],
        [-hole[2], hole[2]],
        [hole[2], 9],
      ]
    : [[-9, 9]])
    lay(dark, a, b, -0.014)
  for (let j = -count; j < count; j++)
    lay(
      wood(tint[(((j * 7) % 4) + 4) % 4], 0.36, 1.3, 'zx', j * 0.29),
      (j + 0.03) * wide,
      (j + 0.97) * wide,
      0,
    )
}
function curl(g, c, y, z, r, turns = 1.35, thick = 0.09) {
  const n = 26,
    pts = range(n, (j) => {
      const k = j / (n - 1),
        a = -PI / 2 - k * turns * 2 * PI,
        q = r * (1 - 0.8 * k)
      return [0, y + r + q * sin(a), z + q * -cos(a)]
    })
  path(g, c, pts, thick)
}
// The stem, and what each builder carved on top of it.
function stem(g, s, coat) {
  const n = 9,
    top = s.railAt(1),
    small = s.type === 'fisher',
    w = small ? 0.09 : 0.2,
    pts = range(n, (j) => {
      const y = mix(s.keel, top, j / (n - 1))
      return [0, y, s.stemAt(y) + 0.03]
    }),
    c = wood('#5d3524')
  timber(
    g,
    wood('#c9bda0'),
    [
      [0, s.keel - 0.08, s.heel - 0.1],
      [0, s.keel - 0.08, s.toe + 0.1],
    ],
    w * 1.1,
    0.22,
    true,
  )
  if (s.type === 'junk' || s.type === 'barge') {
    // A flat bow, closed with planks laid across.
    const rows = 7
    for (let j = 0; j < rows; j++) {
      const row = (k) => {
        const y = mix(s.keel * 0.4, top + (s.type === 'junk' ? 0.12 : 0), k / rows)
        return [-1, 0, 1].map((x) => [x * s.at(1, y), y, s.stemAt(y) + 0.05])
      }
      sheet(
        j === rows - 2 ? coat : g,
        j === rows - 2 ? '#ffffff' : wood(j % 2 ? '#80503a' : '#6f422d', 0.4, 0.8, 'xy'),
        [row(j), row(j + 0.95)],
      )
    }
    timber(
      g,
      c,
      [-1, 1].map((x) => [x * (s.at(1, top) + 0.12), top + 0.1, s.stemAt(top) + 0.06]),
      0.2,
      0.2,
    )
    return
  }
  timber(g, c, pts, w, small ? 0.16 : 0.34, true)
  const z = s.stemAt(top),
    lean = (s.fore - s.toe) * (s.bow < 1 ? 0.12 : 0.2)
  if (s.about === 'patamar') {
    // It sweeps up and ends in a turned knob, with scales cut down its back.
    const head = [
      [0, top, z + 0.03],
      [0, top + 0.34, z + 0.55],
      [0, top + 0.78, z + 0.88],
      [0, top + 1.28, z + 0.98],
    ]
    timber(g, c, head, [0.2, 0.17], [0.34, 0.24], true)
    for (let j = 0; j < 7; j++) {
      const k = j / 6,
        p = k < 0.5 ? blend(head[1], head[2], k * 2) : blend(head[2], head[3], k * 2 - 1)
      oval(g, j % 2 ? '#a8432c' : gilt, p[0], p[1], p[2] + 0.1, 0.112, 0.085, 0.07)
    }
    lathe(
      g,
      '#a8432c',
      0,
      top + 1.24,
      z + 0.98,
      [
        [0.1, 0],
        [0.15, 0.03],
        [0.09, 0.09],
        [0.17, 0.2],
        [0.18, 0.3],
        [0.1, 0.42],
        [0.03, 0.5],
        [0, 0.52],
      ],
      12,
    )
    lathe(
      g,
      gilt,
      0,
      top + 1.3,
      z + 0.98,
      [
        [0.1, 0],
        [0.135, 0.025],
        [0.1, 0.05],
      ],
      12,
    )
  } else if (s.about === 'doni') {
    curl(g, c, top - 0.05, z + 0.1, 0.42, 1.4, 0.1)
    cyl(g, '#b5472d', 0, top + 0.37, z + 0.1, 0.13, 0.13, 0.22, 12).rotation.z = PI / 2
    cyl(g, gilt, 0, top + 0.37, z + 0.1, 0.06, 0.06, 0.25, 10).rotation.z = PI / 2
  } else if (s.about === 'baggala') {
    // A plain stem, carried on up as a post for the tack of the sail.
    timber(
      g,
      c,
      [
        [0, top, z + 0.03],
        [0, top + 0.75, z + 0.03 + 0.75 * ((s.fore - s.toe) / (top - s.keel))],
      ],
      [0.22, 0.2],
      [0.4, 0.3],
      true,
    )
    const y = top + 0.8,
      q = z + 0.86
    box(g, '#a8432c', 0, y, q, 0.3, 0.16, 0.42)
    box(g, gilt, 0, y + 0.11, q, 0.32, 0.05, 0.44)
    // Rubbing pieces at the bow, and the timber the anchors hang from.
    rod(
      g,
      wood('#5d3524', 1, 1, ''),
      [-1.25, top - 0.02, z - 1.35],
      [1.25, top - 0.02, z - 1.35],
      0.1,
      0.1,
      6,
    )
  } else if (s.about === 'dow') {
    timber(
      g,
      c,
      [
        [0, top, z + 0.03],
        [0, top + 0.42, z + 0.75],
        [0, top + 0.66, z + 1.2],
      ],
      0.18,
      [0.3, 0.2],
      true,
    )
    curl(g, wood('#7a4129'), top + 0.62, z + 1.32, 0.26, 1.3, 0.075)
  } else if (s.about === 'pinnace') {
    // A beakhead and a bowsprit.
    timber(
      g,
      c,
      [
        [0, 0.7, s.stemAt(0.7) + 0.1],
        [0, 1.25, z + 0.75],
        [0, 1.9, z + 1.7],
      ],
      0.18,
      [0.5, 0.24],
      true,
    )
    for (const k of [-1, 1])
      timber(
        g,
        wood('#74452c'),
        [
          [k * 0.75, top - 0.1, z - 0.35],
          [k * 0.35, 1.85, z + 0.9],
          [0.05 * k, 2.02, z + 1.7],
        ],
        0.08,
        0.12,
      )
    oval(g, gilt, 0, 2.08, z + 1.86, 0.13, 0.2, 0.24)
    rod(g, wood('#6b412a', 1, 1, ''), [0, top - 0.05, z - 1.1], [0, top + 2.1, z + 3.6], 0.15, 0.085, 8)
  } else if (s.about === 'gallivat') {
    rod(g, c, [0, top - 0.12, z - 0.3], [0, top + 0.28, z + 1.9], 0.13, 0.05, 8)
    oval(g, '#a8432c', 0, top + 0.3, z + 1.95, 0.075, 0.075, 0.13)
  } else
    timber(
      g,
      c,
      [
        [0, top, z + 0.03],
        [0, top + 0.3, z + 0.03 + lean],
      ],
      w,
      small ? 0.13 : 0.3,
      true,
    )
}
// The sternpost, rudder and tiller, and the flat of a square stern.
function aft(g, fine, s, coat, look) {
  const top = s.railAt(0),
    small = s.type === 'fisher',
    c = wood('#5d3524'),
    post = (y) => s.sternAt(y) - 0.04,
    high = s.poop ? s.deckAt(s.aft + 0.5) - 0.35 : top + (small ? 0.1 : 0.42)
  timber(
    g,
    c,
    range(6, (j) => mix(s.keel, s.stern === 'square' ? s.deck : high, j / 5)).map((y) => [0, y, post(y)]),
    small ? 0.09 : 0.2,
    small ? 0.14 : 0.3,
    true,
  )
  // The rudder hangs behind it on rope and iron.
  if (s.type !== 'barge') {
    const reach = small ? 0.42 : s.type === 'junk' ? 1.5 : 0.85 + s.length * 0.018,
      head = s.poop ? s.deckAt(s.aft + 0.4) + 0.55 : high + 0.12,
      steps = [s.keel - 0.05, mix(s.keel, 0, 0.45), 0.1, mix(0.1, head, 0.35), head]
    const width = [0.62, 1, 0.92, 0.5, 0.34],
      lead = steps.map((y) => [post(y) - (small ? 0.09 : 0.2), y])
    slab(
      g,
      wood('#7b4a30', 0.8, 0.8),
      [...lead, ...lead.map(([z, y], j) => [z - reach * width[j], y]).reverse()],
      small ? 0.05 : 0.13,
    )
    if (!small)
      for (const y of [mix(s.keel, 0, 0.75), 0.42, mix(0.42, head, 0.55)]) {
        box(g, iron, 0, y, post(y) - 0.24, 0.3, 0.07, 0.52)
      }
    if (s.tiller) {
      const [x, z] = s.helm,
        hand = [x + 0.02, s.deckAt(z) + 0.95, z - 0.42],
        root = [0, head - 0.12, post(head) - 0.3]
      path(
        g,
        wood('#a5683f', 1, 1, ''),
        [root, [0, max(root[1], hand[1]) + 0.12, mix(root[2], hand[2], 0.4)], hand],
        0.055,
      )
      oval(g, '#a8432c', ...hand, 0.075)
    } else
      rod(
        g,
        wood('#8b5735', 1, 1, ''),
        [0, head - 0.1, post(head) - 0.3],
        [0, head + 0.05, post(head) + 1.1],
        0.05,
        0.035,
        6,
      )
  }
  if (s.stern === 'round') return
  const roof = s.poop ? s.railY(s.aft + 0.4) : top,
    rows = handheld ? 6 : 11,
    low = 0.05,
    row = (k) => {
      const y = mix(low, roof, k / rows)
      return [-1, -0.5, 0, 0.5, 1].map((x) => [x * s.at(0, y), y, s.sternAt(y) - 0.02 - 0.05 * (1 - x * x)])
    }
  for (let j = 0; j < rows; j++) {
    const paint = j === rows - 1 || (s.poop && j === round(rows * 0.42))
    sheet(paint ? coat : g, paint ? '#ffffff' : wood(look.sides[j % 4], 0.4, 0.8, 'xy', j * 0.3), [
      row(j),
      row(j + 0.96),
    ])
  }
  sheet(
    g,
    dark,
    [row(0), row(rows)].map((r) => r.map(([x, y, z]) => [x * 0.985, y, z + 0.03])),
  )
  for (const k of [-1, 1])
    timber(
      g,
      wood(look.wale),
      range(7, (j) => mix(low, roof, j / 6)).map((y) => [k * s.at(0, y), y, s.sternAt(y) - 0.03]),
      0.13,
      0.16,
      true,
    )
  timber(
    g,
    wood(look.wale),
    [-1, 0, 1].map((k) => [k * (s.at(0, roof) + 0.05), roof + 0.02, s.sternAt(roof) - 0.05]),
    0.18,
    0.1,
  )
  if (!s.poop || s.type === 'galley' || s.type === 'barge') return
  // A row of stern windows under a carved board.
  const base = s.deckAt(s.poop[0] - 1) - s.poop[1] * 0.78,
    h = s.poop[1] * 0.46,
    y = base + h * 0.62,
    z = s.sternAt(y) - 0.09,
    n = s.type === 'junk' ? 2 : 4,
    span = s.at(0, y) * 1.62
  for (let j = 0; j < n; j++) opening(g, ((j + 0.5) / n - 0.5) * span, y, z, (span / n) * 0.68, h, 'z', s)
  if (s.type === 'junk') return
  const shelf = (q, tall, colour) =>
    timber(
      g,
      colour,
      [-1, 0, 1].map((k) => [k * s.at(0, q) * 1.02, q, s.sternAt(q) - 0.1]),
      0.16,
      tall,
    )
  shelf(base - 0.02, 0.1, gilt)
  shelf(base + h * 1.32, 0.09, gilt)
}
// A shuttered window with a cusped head, facing aft ('z') or out to one side.
function opening(g, x, y, z, w, h, face, s) {
  const p = group(g, x, y, z)
  p.rotation.y = face === 'z' ? PI : x > 0 ? PI / 2 : -PI / 2
  box(p, '#1d1417', 0, 0, 0, w, h, 0.07)
  for (const k of [-1, 1]) box(p, white, k * w * 0.5, 0, 0.03, 0.06, h + 0.06, 0.09)
  box(p, white, 0, -h * 0.5, 0.05, w + 0.14, 0.07, 0.13)
  if (s.type === 'pinnace') {
    box(p, white, 0, h * 0.5, 0.05, w + 0.14, 0.07, 0.13)
    box(p, '#d8b46a', 0, 0, 0.045, 0.03, h, 0.03)
    box(p, '#d8b46a', 0, 0, 0.045, w, 0.03, 0.03)
    return
  }
  // Three cusps, cut from one board.
  const lobes = 3,
    pts = [[-w * 0.5, 0.1 * h]]
  for (let j = 0; j < lobes; j++)
    for (let k = 1; k <= 5; k++) {
      const a = PI - (k / 5) * PI,
        r = w / lobes / 2
      pts.push([-w * 0.5 + r * (2 * j + 1) + r * cos(a), h * (j === 1 ? 0.24 : 0.12) + r * 0.95 * sin(a)])
    }
  const board = new T.Shape(
    [[-w * 0.5, h * 0.54], ...pts, [w * 0.5, h * 0.54]].map((q) => new T.Vector2(...q)),
  )
  const geo = new T.ExtrudeGeometry(board, { depth: 0.05, bevelEnabled: false })
  const m = solid(p, geo, white)
  m.position.z = 0.03
  if (!handheld)
    for (let j = 1; j < 4; j++) box(p, '#8a5636', (j / 4 - 0.5) * w, -h * 0.2, 0.045, 0.022, h * 0.6, 0.022)
}
// The raised deck aft, its cabin front, and the painted sides above the rail.
function poop(g, fine, s, look, coat) {
  const [from, high] = s.poop,
    fancy = s.type === 'trader' || s.type === 'dhow',
    n = handheld ? 6 : 12,
    y0 = (z) => s.railAt(s.along(z, s.rail)),
    top = (z) => s.railY(min(z, from - 0.01)),
    // The rail comes down to the waist in a curve.
    line = (z) =>
      z <= from - 0.15 ? top(z) : mix(y0(z), top(from - 0.2), max(0, 1 - (z - from + 0.15) / 1.15) ** 2.2)
  const zs = range(n + 1, (j) => mix(s.sternAt(top(s.aft)) + 0.02, from + 1, j / n)),
    bands = fancy ? [0, 0.16, 0.2, 0.62, 0.68, 1] : [0, 0.3, 0.34, 0.66, 0.7, 1]
  const side = (z, k, sgn, off = 0) => {
    const y = mix(y0(z), line(z), k),
      zz = z < s.sternAt(y) + 0.02 ? s.sternAt(y) + 0.02 : z
    return [sgn * (s.half(zz, y) + off), y, zz]
  }
  for (const k of [-1, 1]) {
    bands.slice(1).forEach((hi, j) => {
      const paint = j === (fancy ? 2 : 0)
      sheet(
        paint ? coat : g,
        paint ? '#ffffff' : j === 1 || j === 3 ? white : wood(look.sides[(j + 1) % 4], 0.3, 0.8, 'zy', j),
        [zs.map((z) => side(z, bands[j], k)), zs.map((z) => side(z, hi - 0.006, k))],
      )
    })
    sheet(
      g,
      wood(look.inner, 0.3, 1),
      [0, 1].map((q) => zs.map((z) => side(z, q, k, -0.08))),
    )
    timber(
      g,
      wood(look.wale),
      zs.map((z) => side(z, 1, k, -0.03)),
      0.17,
      0.08,
    )
    // Windows along the cabin.
    const count = s.type === 'galley' ? 0 : s.type === 'junk' ? 2 : fancy ? 3 : 2
    for (let j = 0; j < count; j++) {
      const z = mix(s.aft + 1.25, from - 0.75, count > 1 ? j / (count - 1) : 0.5),
        y = mix(y0(z), top(z), 0.4)
      opening(g, k * (s.half(z, y) + 0.02), y, z, 0.42, high * 0.4, 'x', s)
    }
    // Posts and rope along the edge of the deck.
    if (!handheld && fancy)
      for (let z = s.aft + 0.9; z < from - 0.2; z += 0.62) {
        const [x, y] = side(z, 1, k, -0.03)
        cyl(fine, gilt, x, y + 0.09, z, 0.028, 0.05, 0.13, 7)
      }
  }
  // The cabin front, with a door and a ladder.
  const low = s.deckAt(from + 0.05, true),
    floor = s.deckAt(from - 0.05),
    half = s.half(from, low) - 0.08,
    boards = round((half * 2) / 0.26)
  for (let j = 0; j < boards; j++) {
    const x = ((j + 0.5) / boards - 0.5) * half * 2
    if (abs(x) < 0.4 && s.type !== 'galley') continue
    box(
      g,
      wood(j % 2 ? '#a56b43' : '#b67b50', 1, 1, ''),
      x,
      (low + floor) / 2,
      from,
      (half * 2) / boards - 0.012,
      floor - low,
      0.06,
    )
  }
  if (s.type !== 'galley') {
    box(g, '#1a1113', 0, low + high * 0.42, from - 0.06, 0.86, high * 0.86, 0.04)
    box(g, wood('#7a4329', 1, 1, ''), 0.27, low + high * 0.42, from + 0.13, 0.06, high * 0.8, 0.44, -0.5)
  }
  timber(
    g,
    wood(look.wale),
    [-1, 0, 1].map((k) => [k * half, floor + 0.01, from + 0.05]),
    0.2,
    0.13,
  )
  if (fancy || s.type === 'pinnace') {
    // A rail across the front, open at the ladder.
    for (const k of [-1, 1]) {
      const a = k * (half - 0.04),
        b = k * 0.42
      rod(g, wood('#6b3c26', 1, 1, ''), [a, floor + 0.62, from], [b, floor + 0.62, from], 0.045, 0.045, 6)
      for (let j = 0; j <= 5; j++)
        rod(
          g,
          j % 5 ? white : '#7a4329',
          [mix(a, b, j / 5), floor, from],
          [mix(a, b, j / 5), floor + 0.62, from],
          0.03,
          0.03,
          6,
        )
    }
  }
  const x = s.type === 'galley' ? 0 : -half * 0.62
  for (const k of [-1, 1])
    rod(
      g,
      wood('#8f5b37', 1, 1, ''),
      [x + k * 0.2, low, from + 0.62],
      [x + k * 0.2, floor + 0.1, from + 0.04],
      0.03,
      0.03,
      5,
    )
  for (let j = 1; j < 6; j++) {
    const v = j / 6
    box(
      g,
      wood('#c08a5b', 1, 1, ''),
      x,
      mix(low, floor + 0.05, v),
      mix(from + 0.62, from + 0.04, v),
      0.4,
      0.035,
      0.13,
    )
  }
  // A lantern on the taffrail.
  if (s.type !== 'galley') {
    const y = s.railY(s.aft + 0.3),
      z = s.sternAt(y) - 0.12
    cyl(g, iron, 0, y + 0.22, z, 0.022, 0.035, 0.5, 6)
    cyl(g, surface('brass', '#c9923f'), 0, y + 0.49, z, 0.15, 0.11, 0.06, 8)
    cyl(g, '#ffe3a0', 0, y + 0.66, z, 0.12, 0.12, 0.28, 8)
    for (let j = 0; j < 8; j++)
      rod(
        g,
        gilt,
        [0.125 * cos((j * PI) / 4), y + 0.52, z + 0.125 * sin((j * PI) / 4)],
        [0.125 * cos((j * PI) / 4), y + 0.8, z + 0.125 * sin((j * PI) / 4)],
        0.012,
        0.012,
        4,
      )
    cyl(g, surface('brass', '#c9923f'), 0, y + 0.88, z, 0.03, 0.17, 0.17, 8)
  }
}

// ── What stands on deck ──
function hatch(g, s, open) {
  const [from, to, w] = s.hatch,
    y = s.deckAt((from + to) / 2),
    c = wood('#6f4129', 1, 1, '')
  for (const k of [-1, 1]) {
    box(g, c, k * w, y + 0.1, (from + to) / 2, 0.09, 0.24, to - from + 0.09)
    box(g, c, 0, y + 0.1, k > 0 ? to : from, w * 2, 0.24, 0.09)
  }
  if (open) return
  const n = round((w * 2) / 0.24)
  for (let j = 0; j < n; j++)
    box(
      g,
      wood(j % 2 ? '#a4713f' : '#b98452', 1, 1, ''),
      ((j + 0.5) / n - 0.5) * w * 1.9,
      y + 0.2,
      (from + to) / 2,
      (w * 1.9) / n - 0.015,
      0.05,
      to - from - 0.08,
    )
  for (const z of [0.25, 0.75]) box(g, c, 0, y + 0.24, mix(from, to, z), w * 1.9, 0.045, 0.1)
}
// Three crooked branches lashed round heavy stones, on a coir cable.
function stoneAnchor(g, x, y, z, turn = 0) {
  const a = group(g, x, y, z)
  a.rotation.y = turn
  for (let j = 0; j < 3; j++) {
    const q = j * 2.094 + 0.4
    path(
      a,
      wood('#7d563a', 1, 1, ''),
      [
        [0.09 * cos(q), 0.1 + 0.09 * sin(q) + 0.12, -0.75],
        [0.13 * cos(q), 0.22 + 0.13 * sin(q), 0.25],
        [0.2 * cos(q), 0.24 + 0.2 * sin(q), 0.55],
        [0.44 * cos(q), 0.26 + 0.36 * max(-0.6, sin(q)), 0.42],
      ],
      0.045,
    )
  }
  oval(a, '#8b8277', 0, 0.24, 0.08, 0.15, 0.14, 0.26, true)
  for (const k of [-0.12, 0.26, -0.5]) ring(a, coir, 0, 0.23, k, 0.155, 0.022)
}
function ironAnchor(g, x, y, z, side) {
  const a = group(g, x, y, z)
  a.rotation.set(0.12, 0, side * 0.16)
  rod(a, iron, [0, 0.55, 0], [0, -0.85, 0], 0.05, 0.06, 6)
  path(
    a,
    iron,
    [
      [0, -0.5, 0.62],
      [0, -0.78, 0.4],
      [0, -0.88, 0],
      [0, -0.78, -0.4],
      [0, -0.5, -0.62],
    ],
    0.05,
  )
  for (const k of [-1, 1]) box(a, iron, 0, -0.52, k * 0.58, 0.2, 0.22, 0.04)
  rod(a, wood('#6b4029', 1, 1, ''), [-0.62, 0.42, 0], [0.62, 0.42, 0], 0.075, 0.075, 6)
  ring(a, iron, 0, 0.66, 0, 0.12, 0.022)
}
// A clay hearth in a box of sand, with the rice on.
function hearth(g, s, x, z) {
  const y = s.deckAt(z)
  box(g, wood('#7b4a30', 1, 1, ''), x, y + 0.13, z, 0.66, 0.26, 0.62)
  box(g, '#c9ab7a', x, y + 0.262, z, 0.56, 0.02, 0.52)
  for (let j = 0; j < 3; j++)
    oval(g, '#9a5136', x + 0.17 * cos(j * 2.1), y + 0.33, z + 0.17 * sin(j * 2.1), 0.075, 0.09, 0.075)
  lathe(
    g,
    '#2f2523',
    x,
    y + 0.38,
    z,
    [
      [0, 0],
      [0.13, 0.02],
      [0.2, 0.11],
      [0.17, 0.2],
      [0.15, 0.22],
      [0.19, 0.26],
    ],
    12,
  )
}
function windlass(g, s, z) {
  const y = s.deckAt(z),
    w = min(0.95, s.half(z, y) * 0.62)
  for (const k of [-1, 1])
    slab(
      g,
      wood('#6a3d27', 1, 1),
      [
        [z - 0.2, y],
        [z + 0.2, y],
        [z + 0.08, y + 0.62],
        [z - 0.08, y + 0.62],
      ],
      0.1,
      k * w,
    )
  rod(g, wood('#a16b41', 1, 1, ''), [-w - 0.14, y + 0.46, z], [w + 0.14, y + 0.46, z], 0.13, 0.13, 8)
  for (let j = -2; j <= 2; j++) ring(g, coir, j * 0.09, y + 0.46, z, 0.155, 0.03).rotation.y = PI / 2
  rod(g, '#8d5b38', [w * 0.6, y + 0.46, z], [w * 0.6, y + 1.05, z - 0.5], 0.03, 0.026, 5)
}
// A house of palm leaf over bamboo hoops.
function leafHouse(g, s, from, to, w, h, ends = false) {
  const n = handheld ? 7 : 13,
    hoops = Math.ceil((to - from) / 0.62),
    y = (z) => s.deckAt(z)
  const arch = (z, k, grow = 0) => {
    const a = PI * k
    return [-(w + grow) * cos(a), y(z) + 0.3 + (h - 0.3 + grow) * sin(a) ** 0.72, z]
  }
  for (const [lift, a, b] of [
    [0, from, to],
    [0.035, from - 0.1, mix(from, to, 0.36)],
    [0.035, mix(from, to, 0.64), to + 0.1],
  ])
    sheet(
      g,
      surface('thatch', lift ? '#c79d5d' : '#b48b50', 0.7, 0.7, 'zy'),
      range(5, (q) => mix(a, b, q / 4)).map((z) => range(n, (j) => arch(z, j / (n - 1), lift))),
    )
  for (const k of [-1, 1])
    sheet(
      g,
      surface('wicker', '#caa468', 1, 1, 'zy'),
      [0, 0.34].map((v) => range(4, (q) => mix(from, to, q / 3)).map((z) => [k * w, y(z) + v, z])),
    )
  for (let j = 0; j <= hoops; j++) {
    const z = mix(from, to, j / hoops)
    path(
      g,
      '#a77f45',
      range(9, (q) => arch(z, q / 8, 0.05)),
      0.028,
    )
  }
  for (const k of [0.18, 0.5, 0.82])
    rod(g, '#97703b', arch(from - 0.12, k, 0.07), arch(to + 0.12, k, 0.07), 0.026, 0.026, 5)
  if (ends)
    for (const z of [from + 0.03])
      sheet(g, surface('wicker', '#b78f55', 1, 1, 'xy'), [
        range(n, (j) => arch(z, j / (n - 1), -0.03)),
        range(n, (j) => [arch(z, j / (n - 1))[0], y(z), z]),
      ])
}
// Palm mats laced to posts, to keep the spray off the cargo.
function mats(g, s, from, to, h) {
  const n = max(2, round((to - from) / 0.9))
  for (const k of [-1, 1]) {
    const line = (z, v) => {
      const y = s.railY(z)
      return [k * (s.half(z, y) - 0.02), y + v, z]
    }
    const zs = range(n * 2 + 1, (j) => mix(from, to, j / (n * 2)))
    sheet(g, surface('wicker', '#c79d61', 1.3, 1.3, 'zy'), [
      zs.map((z) => line(z, 0.02)),
      zs.map((z) => line(z, h)),
    ])
    for (let j = 0; j <= n; j++)
      rod(
        g,
        '#8d653a',
        line(mix(from, to, j / n), -0.3),
        line(mix(from, to, j / n), h + 0.08),
        0.03,
        0.026,
        5,
      )
    rod(g, '#8d653a', line(from, h), line(to, h), 0.022, 0.022, 4)
  }
}
const fittings = {
  standard(g, fine, s, open) {
    hatch(g, s, open)
    swivel(g, s, -1, s.gun)
    mats(g, s, -2.6, 1.5, 0.42)
    windlass(g, s, 3.15)
    stoneAnchor(g, 0.32, s.deckAt(4.3), 4.35, 0.12)
    hearth(g, s, -1.12, 1.7)
    coilOf(fine, 0.95, s.deckAt(2.6), 2.6)
    coilOf(fine, 0.9, s.deckAt(-4.9), -4.9, 0.2)
    // A low bench across the stern for the steersman.
    const y = s.deckAt(-5.4)
    box(g, wood('#a9744a', 1, 1, ''), 0, y + 0.3, -5.55, 1.9, 0.06, 0.4)
    for (const k of [-1, 1]) box(g, wood('#6b3f29', 1, 1, ''), k * 0.8, y + 0.15, -5.55, 0.08, 0.3, 0.36)
  },
  coaster(g, fine, s, open) {
    hatch(g, s, open)
    swivel(g, s, -1, s.gun)
    leafHouse(g, s, -3.35, -0.85, 1.42, 1.62, false)
    stoneAnchor(g, -0.3, s.deckAt(3.6), 3.55, -0.2)
    hearth(g, s, 0.86, 2.9)
    coilOf(fine, 0.75, s.deckAt(3.55), 3.55, 0.2)
    // Poles for pushing her over the shallows.
    for (const [x, d] of [
      [-1.42, 0],
      [-1.5, 0.12],
    ])
      rod(
        g,
        '#b78f52',
        [x, s.railY(-2.8) + 0.1 + d, -3.6],
        [x + 0.06, s.railY(3) + 0.1 + d, 3.7],
        0.035,
        0.028,
        5,
      )
    for (const z of [-3.1, 3.1])
      rod(
        g,
        '#6b4029',
        [-s.half(z, s.railY(z)) + 0.03, s.railY(z) - 0.2, z],
        [-s.half(z, s.railY(z)) + 0.03, s.railY(z) + 0.42, z],
        0.035,
        0.03,
        5,
      )
  },
  trader(g, fine, s, open) {
    hatch(g, s, open)
    swivel(g, s, -1, s.gun)
    windlass(g, s, 5.1)
    for (const k of [-1, 1])
      ironAnchor(g, k * (s.half(6.2, s.railY(6.2)) + 0.24), s.railY(6.2) - 0.35, 6.2, k)
    hearth(g, s, -1.45, 2.6)
    mats(g, s, -0.6, 3.8, 0.55)
    coilOf(fine, 1.5, s.deckAt(3.3), 3.3)
    coilOf(fine, -1.3, s.deckAt(-6.9), -6.9, 0.22)
    // Knights for the halyard, abaft the mast.
    for (const k of [-0.28, 0.28])
      box(g, wood('#6b3f29', 1, 1, ''), k, s.deckAt(0.3) + 0.45, 0.32, 0.16, 0.95, 0.18)
    box(g, wood('#8a5535', 1, 1, ''), 0, s.deckAt(0.3) + 0.72, 0.32, 0.9, 0.14, 0.14)
  },
  dhow(g, fine, s) {
    hatch(g, s)
    windlass(g, s, 4.3)
    hearth(fine, s, -1.1, 1.6)
    mats(g, s, -1.8, 2.6, 0.45)
    coilOf(fine, 1.2, s.deckAt(2.2), 2.2)
    stoneAnchor(g, 0.2, s.deckAt(5.4), 5.4)
  },
  pinnace(g, fine, s) {
    hatch(g, s)
    windlass(g, s, 5.7)
    for (const k of [-1, 1]) {
      ironAnchor(g, k * (s.half(5.2, s.railY(5.2)) + 0.22), s.railY(5.2) - 0.35, 5.2, k)
      // Gun ports, with the lids up.
      for (const z of [-3, -1.2, 0.6, 2.4]) {
        const y = 1.25,
          x = s.half(z, y)
        box(g, '#17110f', k * (x + 0.01), y, z, 0.07, 0.36, 0.42)
        box(g, '#a8432c', k * (x + 0.17), y + 0.27, z, 0.34, 0.045, 0.44).rotation.z = k * 0.35
        rod(g, iron, [k * (x - 0.2), y - 0.03, z], [k * (x + 0.3), y + 0.01, z], 0.085, 0.07, 8)
      }
    }
    coilOf(fine, 1.1, s.deckAt(3), 3)
  },
  junk(g, fine, s) {
    hatch(g, s)
    leafHouse(g, s, -5.2, -2.8, 1.75, 1.75)
    windlass(g, s, 4.4)
    // The eyes she sees her way by.
    for (const k of [-1, 1]) {
      const z = 6.9,
        y = 1.55,
        x = s.half(z, y),
        e = group(g, k * (x + 0.03), y, z)
      e.rotation.y = k * (PI / 2 - Math.atan2(s.half(z - 0.5, y) - s.half(z + 0.5, y), 1))
      e.scale.z = 0.3
      oval(e, white, 0, 0, 0, 0.42, 0.3, 0.12)
      oval(e, '#17110f', 0.05, 0, 0.08, 0.2, 0.2, 0.1)
      oval(e, white, 0.1, 0.06, 0.16, 0.05, 0.05, 0.05)
    }
    for (const x of [-1.6, 1.6])
      for (let j = 0; j < 3; j++)
        lathe(
          fine,
          surface('glaze', '#6d4a34'),
          x,
          s.deckAt(2),
          1.2 + j * 0.62,
          [
            [0, 0],
            [0.16, 0],
            [0.27, 0.28],
            [0.2, 0.52],
            [0.13, 0.56],
          ],
          12,
        )
  },
  galley(g, fine, s) {
    // Rowers' benches, a gangway between them, and the sweeps.
    box(g, wood('#b98452', 0.6, 1, 'zx'), 0, s.deck + 0.22, -0.6, 0.62, 0.09, 9.6)
    for (let j = 0; j < s.oars; j++) {
      const z = -4.6 + j * 1.02
      for (const k of [-1, 1]) {
        const y = s.railY(z),
          x = s.half(z, y)
        box(g, wood('#8a5a39', 1, 1, ''), k * (0.32 + (x - 0.32) / 2), s.deck + 0.28, z, x - 0.4, 0.06, 0.24)
        rod(
          g,
          wood('#c4966a', 1, 1, ''),
          [k * 0.5, y + 0.34, z + 0.35],
          [k * (x + 3), -0.12, z - 0.85],
          0.045,
          0.04,
          5,
        )
        const q = blend([k * 0.5, y + 0.34, z + 0.35], [k * (x + 3), -0.12, z - 0.85], 0.93)
        const b = box(g, wood('#c4966a', 1, 1, ''), ...q, 0.8, 0.04, 0.2)
        b.rotation.set(0, k * 0.42, -k * 0.35)
      }
    }
    // An awning over the officers aft.
    const y = s.deckAt(-7) + 1.95,
      zs = [-8.3, -7.1, -5.9]
    sheet(
      g,
      surface('canvas', '#e9d3a5', 0.8, 0.8, 'xz'),
      zs.map((z) => range(7, (j) => [(j / 3 - 1) * 1.25, y - 0.32 * (j / 3 - 1) ** 2, z])),
    )
    for (const z of [-8.2, -6])
      for (const k of [-1, 1])
        rod(g, '#8a5a39', [k * 1.15, s.railY(z) - 0.2, z], [k * 1.15, y - 0.27, z], 0.03, 0.03, 5)
  },
  barge(g, fine, s) {
    leafHouse(g, s, -3.5, 2.3, 1.62, 1.95, true)
    // A steersman's stage behind the house, and his long oar.
    const y = s.deckAt(-4.6)
    rod(g, wood('#a87b4e', 1, 1, ''), [0.2, y + 1.5, -3.9], [0.7, -0.35, -9.4], 0.06, 0.05, 6)
    const b = box(g, wood('#a87b4e', 1, 1, ''), 0.66, -0.2, -8.9, 0.07, 0.5, 1.4)
    b.rotation.x = -0.32
    rod(g, '#6b4029', [0.28, y, -4.9], [0.28, y + 1.25, -4.9], 0.06, 0.05, 6)
    stoneAnchor(g, 0.6, s.deckAt(4.7), 4.7, 0.3)
  },
  fisher(g, fine, s) {
    for (const z of [-1.6, 0.5, 1.7])
      box(g, wood('#8a5535', 1, 1, ''), 0, s.deckAt(z) + 0.2, z, s.half(z, s.rail) * 1.85, 0.06, 0.24)
    // Nets and a basket.
    oval(g, '#b9986a', 0.15, s.deckAt(-0.7) + 0.13, -0.6, 0.42, 0.16, 0.5)
    oval(fine, '#8f7a52', -0.1, s.deckAt(-0.7) + 0.2, -0.75, 0.3, 0.13, 0.34)
    lathe(
      fine,
      surface('wicker', '#c79d61', 2, 1),
      -0.35,
      s.deckAt(1.1),
      1.1,
      [
        [0, 0],
        [0.16, 0],
        [0.23, 0.22],
      ],
      10,
    )
  },
}

// A small gun that turns on a post in the rail.
function swivel(g, s, side, z) {
  const y = s.railY(z),
    x = side * (s.half(z, y) - 0.04)
  rod(g, wood('#633a26', 1, 1, ''), [x, y - 0.4, z], [x, y + 0.3, z], 0.075, 0.065, 7)
  const gun = group(g, x, y + 0.42, z)
  gun.rotation.y = side * 1.05
  rod(gun, iron, [0, -0.12, 0], [0, 0.02, 0], 0.03, 0.03, 6)
  lathe(
    gun,
    iron,
    0,
    0,
    0,
    [
      [0, -0.5],
      [0.05, -0.49],
      [0.085, -0.4],
      [0.085, -0.1],
      [0.07, 0.4],
      [0.075, 0.72],
      [0.09, 0.76],
      [0.05, 0.78],
      [0, 0.6],
    ],
    10,
  ).rotation.x = PI / 2
  for (const k of [-0.32, 0.08])
    cyl(gun, surface('brass', '#b98a4a'), 0, 0, k, 0.092, 0.092, 0.05, 10).rotation.x = PI / 2
  rod(gun, wood('#8a5535', 1, 1, ''), [0, 0, -0.48], [0, -0.06, -0.85], 0.028, 0.022, 6)
}
// Everything a yard can fit or an owner can load, each in its own group.
export function yardGear(ship) {
  const s = shape(ship.userData.type),
    gear = {}
  const make = (key, draw) => {
    gear[key] = group(ship)
    draw(gear[key])
    bake(gear[key])
  }
  const [cx, cz] = s.chest,
    [lx, lz] = s.locker,
    top = s.railAt(1),
    stem = s.stemAt(top)
  make('chest', (g) => {
    const y = s.deckAt(cz)
    box(g, wood('#8a5535', 1, 1, ''), cx, y + 0.42, cz, 1.15, 0.6, 0.78)
    box(g, wood('#a16b41', 1, 1, ''), cx, y + 0.76, cz, 1.22, 0.1, 0.86)
    for (const x of [-0.42, 0.42]) box(g, surface('brass', '#c0914c'), cx + x, y + 0.45, cz, 0.08, 0.76, 0.88)
    for (const x of [-0.45, 0.45]) box(g, wood('#5d3524', 1, 1, ''), cx + x, y + 0.06, cz, 0.12, 0.13, 0.8)
  })
  make('tank', (g) => {
    for (const side of [-1, 1])
      for (const z of s.jars) {
        const x = side * (s.half(z, s.deckAt(z, true)) - 0.42),
          y = s.deckAt(z)
        lathe(
          g,
          surface('glaze', '#a85a36'),
          x,
          y,
          z,
          [
            [0, 0],
            [0.12, 0],
            [0.24, 0.24],
            [0.25, 0.4],
            [0.14, 0.6],
            [0.13, 0.68],
            [0.17, 0.72],
          ],
          12,
        )
        cyl(g, wood('#7b4a30', 1, 1, ''), x, y + 0.74, z, 0.15, 0.15, 0.05, 10)
        cyl(g, coir, x, y + 0.42, z, 0.256, 0.256, 0.03, 12)
      }
  })
  make('helm', (g) => {
    // A longer tiller, with tackles to either side.
    const [, z] = s.helm,
      y = s.deckAt(z),
      root = s.sternAt(top) - 0.1
    path(
      g,
      wood('#e0b070', 1, 1, ''),
      [
        [0, y + 1.22, max(root, s.aft + 0.2)],
        [0, y + 1.25, z - 1],
        [0, y + 1.02, z + 0.5],
      ],
      0.06,
    )
    for (const k of [-1, 1]) {
      const rail = [k * s.half(z, s.railY(z)) * 0.97, s.railY(z) + 0.02, z - 0.1]
      cord(g, [0, y + 1.1, z + 0.2], rail, 0.016, coir)
      block(g, blend([0, y + 1.1, z + 0.2], rail, 0.75), 0.09)
    }
  })
  make('ribs', (g) => {
    // Riders bolted outside, from the wale down past the water.
    for (const k of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const z = mix(s.water[0] * 0.55, s.water[1] * 0.45, j / 4)
        timber(
          g,
          wood('#5d3524'),
          range(6, (q) => mix(-0.35, s.railAt(s.along(z, s.rail)) - 0.12, q / 5)).map((y) => [
            k * (s.half(z, y) + 0.05),
            y,
            z,
          ]),
          0.17,
          0.12,
          true,
        )
        for (const y of [0.35, 0.75]) oval(g, iron, k * (s.half(z, y) + 0.12), y, z, 0.035)
      }
  })
  make('net', (g) => {
    const y = s.poop ? s.deckAt(s.aft + 0.4) : s.railAt(0),
      z = s.sternAt(y),
      w = s.beam * 0.46
    for (const k of [-1, 1])
      rod(g, '#8a6a48', [k * w * 0.75, y - 0.05, z + 0.7], [k * w, y + 0.55, z - 1.5], 0.04, 0.03, 6)
    rod(g, '#8a6a48', [-w, y + 0.55, z - 1.5], [w, y + 0.55, z - 1.5], 0.03, 0.03, 6)
    const hang = (a, b) => [a * w * (1 - 0.18 * b), y + 0.55 - 1.15 * b + 0.12 * a * a, z - 1.5 + 0.5 * b * b]
    for (let j = 0; j <= 12; j++)
      path(
        g,
        '#c9ae78',
        range(5, (q) => hang(j / 6 - 1, q / 4)),
        0.011,
      )
    for (let q = 1; q <= 8; q++)
      path(
        g,
        '#bd936a',
        range(5, (j) => hang(j / 2 - 1, q / 8)),
        0.01,
      )
  })
  make('sail', (g) => {
    // A second sail, set forward of the mast on the clear side.
    const [h, z] = s.masts[0].head,
      a = [-0.2, top + 0.7, stem + 0.5],
      b = [-0.16, h * 0.74, z + 0.5],
      c = [-s.beam * 0.72, s.rail + 0.75, z - 0.4]
    const n = 8,
      at = (u, v) => {
        const p = blend(blend(a, b, u), blend(a, c, u), v)
        p[0] -= 0.09 * h * sin(PI * v) * sin(PI * min(1, u * 0.95))
        return p
      }
    for (let j = 0; j < n; j++)
      sheet(g, surface('canvas', j % 3 === 1 ? '#c8763d' : '#e3a566', 0.8, 0.8, 'zy'), [
        range(7, (q) => at(j / n, q / 6)),
        range(7, (q) => at((j + 0.985) / n, q / 6)),
      ])
    cord(g, a, [0, h * 0.8, z + 0.05], 0.02, coir)
    cord(g, c, [-s.half(z - 1.4, s.railY(z - 1.4)), s.railY(z - 1.4), z - 1.4], 0.018, coir)
  })
  make('gun', (g) => swivel(g, s, 1, s.gun))
  make('cabinet', (g) => {
    // Small drawers for samples, lashed where it is dry.
    const y = s.deckAt(lz),
      c = group(g, lx, y, lz)
    c.rotation.y = lx > 0 ? -PI / 2 : PI / 2
    box(c, wood('#7b4a30', 1, 1, ''), 0, 0.5, 0, 0.98, 0.96, 0.46)
    for (let j = 0; j < 12; j++) {
      const x = ((j % 3) - 1) * 0.3,
        q = 0.16 + Math.floor(j / 3) * 0.22
      box(c, wood('#c08a5b', 1, 1, ''), x, q, 0.235, 0.27, 0.19, 0.02)
      oval(c, surface('brass', '#d9ad5c'), x, q, 0.255, 0.018)
    }
  })
  // Lots that show on the hatch, two by two and then on top.
  const [from, to, w] = s.hatch,
    y = s.deckAt((from + to) / 2) + 0.26
  gear.bales = range(5, (j) => {
    const b = group(ship),
      x = j === 4 ? 0 : (j % 2 ? 1 : -1) * min(0.42, w * 0.55),
      z = (from + to) / 2 + (j === 4 ? 0 : j < 2 ? -0.33 : 0.33),
      up = y + 0.24 + (j === 4 ? 0.5 : 0)
    box(b, surface('canvas', j % 2 ? '#d8bd8b' : '#c9a56e', 1.6, 1.6), x, up, z, 0.78, 0.48, 0.6)
    for (const k of [-0.22, 0.22]) box(b, '#7d5b39', x + k, up, z, 0.03, 0.495, 0.615)
    box(
      b,
      ['#294c6f', '#a44827', '#3f6b4a', '#8a3a4c', '#b98a33'][j],
      x,
      up + 0.04,
      z + 0.305,
      0.16,
      0.16,
      0.01,
    )
    bake(b)
    return b
  })
  return gear
}

// ── Masts, yards and ropes ──
function rig(g, fine, s) {
  for (const m of s.masts) {
    const z0 = m.foot,
      [h, z1] = m.head,
      base = s.deckAt(z0),
      head = [0, h, z1],
      thick = 0.05 + h * 0.0125,
      on = (y) => [0, y, mix(z0, z1, (y - base) / (h - base))]
    rod(
      g,
      wood('#8c5a38', 0.8, 0.8, ''),
      [0, base - 0.3, on(base - 0.3)[2]],
      head,
      thick,
      thick * 0.6,
      handheld ? 7 : 12,
    )
    // Rope bands on the mast, and the mast partners on deck.
    if (!handheld)
      for (const k of [0.18, 0.36, 0.55]) {
        const p = on(mix(base, h, k))
        cyl(fine, coir, ...p, thick * 1.02, thick * 1.05, 0.16, 10).rotation.x = Math.atan2(z1 - z0, h - base)
      }
    if (s.type !== 'fisher')
      box(g, wood('#6f4129', 1, 1, ''), 0, base + 0.06, z0, thick * 4.4, 0.16, thick * 4.4)
    const rail = (z, side) => {
      const y = s.railY(z)
      return [side * (s.half(z, y) + 0.02), y + 0.02, z]
    }
    const square = !!m.square
    // Shrouds, set up with blocks and toggles at the rail.
    const spread = square
      ? [-1.7, -1.15, -0.6]
      : s.type === 'fisher'
        ? [-0.7]
        : m === s.masts[0]
          ? [-2.1, -1.2, -0.3]
          : [-1, -0.2]
    for (const side of [-1, 1]) {
      for (const d of spread) {
        const foot = rail(max(s.aft + 0.7, z0 + d), side),
          p = blend(foot, head, 0.13)
        cord(g, p, [0, h - 0.25, z1], 0.018)
        block(fine, p, s.type === 'fisher' ? 0.05 : 0.1)
        for (const k of [-0.035, 0.035])
          cord(g, [foot[0], foot[1], foot[2] + k], [p[0], p[1], p[2] + k], 0.011, coir)
      }
      if (square && !handheld)
        for (let j = 1; j < 9; j++) {
          const k = j * 0.1,
            a = blend(rail(z0 + spread[0], side), head, k),
            b = blend(rail(z0 + spread[2], side), head, k)
          cord(fine, a, b, 0.01)
        }
    }
    if (m.yard) {
      const [a, b] = m.yard,
        dir = blend(a, b, 1).map((x, j) => x - a[j]),
        long = Math.hypot(...dir),
        y = (k) => blend(a, b, k),
        r = 0.03 + long * 0.0046
      // Two spars overlapped and lashed.
      const bend = (k) => {
        const p = y(k)
        p[1] += long * 0.018 * sin(PI * k)
        return p
      }
      const off = m.tack ? -0.04 : -0.03
      path(g, wood('#7a4b2e', 0.8, 0.8, ''), [y(off), bend(0.2), bend(0.4), bend(0.62)], r)
      path(
        g,
        wood('#93613b', 0.8, 0.8, ''),
        [bend(0.38).map((v, j) => v + [0.02, r * 1.7, 0][j]), bend(0.6), bend(0.8), y(1.04)],
        r * 0.76,
      )
      const way = new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(...dir).normalize(),
      )
      for (const k of [0.4, 0.46, 0.52, 0.58]) {
        const p = bend(k)
        cyl(g, coir, p[0], p[1] + r * 0.7, p[2], r * 1.55, r * 1.55, 0.2, 8).quaternion.copy(way)
      }
      // The lacing.
      if (!handheld)
        for (let k = 0.02; k < 1; k += 0.46 / long)
          ring(fine, coir, ...y(k), r * 1.35, 0.011)
            .quaternion.copy(way)
            .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), PI / 2))
      // The halyard comes aft from the masthead and holds the mast back.
      const sling = bend(m.tack ? 0.36 : 0.42),
        fall = [0, s.deckAt(z0 - 1.5) + (s.type === 'fisher' ? 0.2 : 0.85), z0 - 1.5]
      cord(g, sling, [0, h - 0.12, z1], 0.028, coir)
      cord(g, [0, h - 0.12, z1], blend([0, h, z1], fall, 0.78), 0.028, coir)
      const p = blend([0, h, z1], fall, 0.78)
      block(g, p, s.type === 'fisher' ? 0.07 : 0.16)
      for (const k of [-0.07, 0, 0.07])
        cord(g, [p[0] + k, p[1], p[2]], [fall[0] + k, fall[1], fall[2]], 0.013, coir)
      block(g, fall, s.type === 'fisher' ? 0.06 : 0.14)
      block(g, [0, h - 0.1, z1], s.type === 'fisher' ? 0.06 : 0.15)
      // Two braces to swing the peak, and the tack to the stem.
      for (const k of [-1, 1])
        cord(g, y(0.93), rail(max(s.aft + 0.5, z0 - (m === s.masts[0] ? 5.2 : 2)), k), 0.012)
      if (m === s.masts[0]) cord(g, y(off), [0, s.railAt(1) + 0.25, s.stemAt(s.railAt(1)) + 0.2], 0.022, coir)
    }
    if (square) {
      const [w, y] = m.square
      const spar = (q, half) =>
        rod(g, wood('#7a4b2e', 0.8, 0.8, ''), [-half, q, z1 + 0.22], [half, q, z1 + 0.22], 0.085, 0.085, 7)
      spar(y, w * 1.12)
      spar(m.top[0], m.top[1] * 1.14)
      // The top, where the lower mast ends.
      cyl(g, wood('#6f4129', 1, 1, ''), 0, y + 0.45, on(y + 0.45)[2], 0.62, 0.44, 0.2, 12)
      const next = s.masts[s.masts.indexOf(m) - 1]
      cord(
        g,
        [0, h - 0.2, z1],
        next ? [0, next.head[0] * 0.62, next.head[1]] : [0, s.railAt(1) + 2, s.stemAt(s.railAt(1)) + 3.4],
        0.018,
      )
      for (const k of [-1, 1])
        cord(g, [k * w * 1.06, y, z1 + 0.22], [k * s.beam * 0.8, s.railY(z0 - 3), z0 - 3], 0.011)
    }
    if (m.junk) {
      const [q] = sailsOf(m),
        n = m.junk[4]
      for (let j = 0; j <= n; j++) {
        const r = j / n
        rod(
          g,
          j === 0 || j === n ? wood('#7a4b2e', 1, 1, '') : '#a67c42',
          blend(blend(q.a, q.b, -0.03), blend(q.d, q.c, -0.03), r),
          blend(blend(q.a, q.b, 1.04), blend(q.d, q.c, 1.04), r),
          j === 0 || j === n ? 0.075 : 0.036,
          0.04,
          6,
        )
        if (j)
          cord(
            g,
            blend(blend(q.a, q.b, 1.04), blend(q.d, q.c, 1.04), r),
            [
              0.4,
              s.railY(max(s.aft + 0.6, z1 - m.junk[3] - 1)) + 0.2,
              max(s.aft + 0.5, z1 - m.junk[3] - 1.4),
            ],
            0.01,
          )
      }
    }
  }
}

// ── A whole ship ──
// `paint` is the painted plank, `cloth` the sails and `band` their dyed widths.
// `open` leaves the hatch off, for the Cargo page.
export function buildShip(root, type, dressing = {}, coarse = false, gust = { value: 0 }, open = false) {
  const s = dressing.bare ? { ...shape(type), masts: [] } : shape(type),
    hole = open && s.hatch,
    frame = group(root),
    body = group(frame),
    fine = group(frame),
    coat = group(frame),
    sail = group(frame)
  const reef = { value: 0 }
  const look = looks[type]
  if (coarse) far(body, s, look, coat)
  else {
    hullSkin(body, fine, s, look, coat)
    if (s.poop) {
      const [from] = s.poop
      deck(body, s, from - 0.05, s.stemAt(s.deck) - 0.15, (z) => s.deckAt(z, true), hole)
      deck(body, s, s.sternAt(s.deckAt(s.aft + 0.4)) + 0.06, from + 0.06, (z) =>
        s.deckAt(min(z, from - 0.01)),
      )
      poop(body, fine, s, look, coat)
    } else deck(body, s, s.sternAt(s.deck) + 0.1, s.stemAt(s.deck) - 0.12, (z) => s.deckAt(z), hole)
    stem(body, s, coat)
    aft(body, fine, s, coat, look)
    fittings[type]?.(body, fine, s, open)
    rig(body, fine, s)
  }
  for (const g of [body, fine, coat]) bake(g)
  // Sails, and the sheet that holds each one down.
  const cloths = []
  for (const m of s.masts)
    for (const q of sailsOf(m)) {
      const geo = sailGeometry(q, dressing, coarse)
      const base = finish(q.battens ? 'cane' : 'canvas')
      const sheetOf = new T.Mesh(geo, sailcloth(base, gust, reef))
      sheetOf.castShadow = true
      sail.add(sheetOf)
      cloths.push({ geo, mat: q.battens })
      if (coarse || !m.yard) continue
      const z = max(s.aft + 0.45, q.c[2] - 0.5),
        end = [min(q.c[0], s.half(z, s.railY(z)) - 0.05), s.railY(z) + 0.05, z]
      sail.add(lead(q, end, gust, reef))
    }
  function wear(next) {
    Object.assign(dressing, next)
    const { paint = '#1b5550', cloth: plain = '#f6e7c8', band = '#a74829', patch } = dressing
    const c = new T.Color(paint)
    for (const m of coat.children) {
      const a = m.geometry.attributes.color
      for (let j = 0; j < a.count; j++) a.setXYZ(j, c.r, c.g, c.b)
      a.needsUpdate = true
    }
    for (const q of cloths) dress(q.geo, q.mat ? '#c9a263' : plain, q.mat && !patch ? '#b28a4e' : band, patch)
  }
  wear({})
  Object.assign(frame.userData, {
    gust,
    reef,
    sail,
    fine,
    wear,
    type,
    // For the foam round her, and for riding the waves.
    length: (s.water[1] - s.water[0]) * 0.86,
    beam: s.beam * 1.62,
    span: [s.length * 0.3, s.beam * 0.75],
  })
  return frame
}
// The sheet, from the rail to the corner of the sail, which a reef draws in.
function lead(q, end, gust, reef) {
  const g = new T.Group()
  const m = rod(g, coir, end, q.c, 0.022, 0.022, 4)
  m.updateMatrix()
  const geo = m.geometry.clone().applyMatrix4(m.matrix),
    n = geo.attributes.position.count,
    p = geo.attributes.position,
    mid = blend(q.a, q.b, 0.5),
    long = Math.hypot(...end.map((x, j) => x - q.c[j]))
  const furl = [],
    colour = [],
    c = new T.Color(coir)
  for (let j = 0; j < n; j++) {
    const k = min(1, Math.hypot(p.getX(j) - end[0], p.getY(j) - end[1], p.getZ(j) - end[2]) / long)
    furl.push(...mid.map((x, i) => (x - q.c[i]) * k))
    colour.push(c.r, c.g, c.b)
  }
  geo.setAttribute('furl', new T.Float32BufferAttribute(furl, 3))
  geo.setAttribute('cut', new T.Float32BufferAttribute(new Float32Array(n * 4), 4))
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  return new T.Mesh(geo, sailcloth(finish(''), gust, reef, true))
}
// From a distance: two bands of plank, the deck, the poop and the spars.
function far(g, s, look, coat) {
  const n = 8,
    us = range(n + 1, (j) => j / n)
  const line = (side, f) =>
    us.map((u) => {
      const y = f(u)
      return [side * s.at(u, y), y, mix(s.sternAt(y), s.stemAt(y), u)]
    })
  for (const side of [-1, 1]) {
    sheet(g, chunam[1], [line(side, () => -0.35), line(side, () => s.boot)])
    sheet(g, look.sides[1], [line(side, () => s.boot), line(side, (u) => mix(s.boot, s.railAt(u), 0.7))])
    sheet(coat, '#ffffff', [
      line(side, (u) => mix(s.boot, s.railAt(u), 0.7)),
      line(side, (u) => mix(s.boot, s.railAt(u), 0.8)),
    ])
    sheet(g, look.wale, [line(side, (u) => mix(s.boot, s.railAt(u), 0.8)), line(side, s.railAt)])
  }
  sheet(
    g,
    '#a87a52',
    [-1, 1].map((k) => line(k, (u) => mix(s.boot, s.railAt(u), 0.72))),
  )
  if (s.poop) {
    const [from] = s.poop,
      zs = [s.aft + 0.15, mix(s.aft, from, 0.5), from]
    const top = (z) => s.railY(min(z, from - 0.01))
    for (const k of [-1, 1])
      sheet(g, look.sides[0], [
        zs.map((z) => [k * s.half(z, s.rail), s.railAt(s.along(z, s.rail)), z]),
        zs.map((z) => [k * s.half(z, top(z)), top(z), z]),
      ])
    sheet(
      g,
      '#a87a52',
      [-1, 1].map((k) => zs.map((z) => [k * s.half(z, top(z)), top(z) - 0.4, z])),
    )
    for (const z of [zs[0], from])
      sheet(
        g,
        look.sides[2],
        [s.rail * 0.4, top(z)].map((y) => [-1, 1].map((k) => [k * s.half(z, y), y, z])),
      )
  }
  if (['junk', 'barge'].includes(s.type)) {
    const y = s.railAt(1)
    sheet(
      g,
      look.sides[2],
      [0, y].map((q) => [-1, 1].map((k) => [k * s.at(1, q), q, s.stemAt(q)])),
    )
  }
  for (const m of s.masts) {
    rod(g, '#6f4429', [0, 0.4, m.foot], [0, m.head[0], m.head[1]], 0.13, 0.08, 4)
    if (m.yard) rod(g, '#6f4429', m.yard[0], m.yard[1], 0.08, 0.06, 4)
  }
  if (s.type === 'barge') {
    const arch = (z) => range(6, (j) => [-1.6 * cos((j * PI) / 5), 0.8 + 1.7 * sin((j * PI) / 5), z])
    sheet(g, '#b48b50', [arch(-3.5), arch(2.3)])
  }
}
