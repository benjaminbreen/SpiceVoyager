// Clothes that behave like cloth. `shell` cuts a garment to a body, with folds, a
// turned edge and a pattern of true size. `draped` keeps a skirt, a pair of
// breeches or the tails of a coat clear of the legs. `hung` lets a loose end
// swing. Both work on whatever was drawn, just before the picture is taken, so
// they follow every movement the figure has.
import * as T from 'three'
import { bake, cloth, group, handheld, surface } from './mesh.js'
import { smooth } from './gait.js'
import { clamp } from './world.js'
const { sin, cos, PI, abs, max, min, hypot, sign } = Math
const V = T.Vector3
export const THIGH = 0.403,
  SHIN = 0.395,
  HIP = 0.096

// The first and last points round a closed garment are the same place.
function closeSeam(geo, n, rows) {
  const v = geo.attributes.normal
  for (let j = 0; j < rows; j++) {
    const a = j * (n + 1),
      b = a + n
    const x = v.getX(a) + v.getX(b),
      y = v.getY(a) + v.getY(b),
      z = v.getZ(a) + v.getZ(b),
      l = hypot(x, y, z) || 1
    v.setXYZ(a, x / l, y / l, z / l)
    v.setXYZ(b, x / l, y / l, z / l)
  }
}
// Rows run from the bottom up: [height, half width, half depth, forward, aside].
// `fold` swells the cloth by a share of its width at an angle and a height; the
// front is 0. `fall` raises the cloth at a tuck or pinned corner.
// `lip` is how thick the edges look, and `ends` which are turned in.
export function shell(parent, stuff, rows, o = {}) {
  // A phone gets every other row of a long garment.
  if (handheld && rows.length > 8 && o.n !== 2)
    rows = rows.filter((_, i) => i % 2 === 0 || i === rows.length - 1)
  const { from = -PI, to = PI, power = 0.93, fold, fall, lip = 0.009, ends = 'low' } = o
  const n = Math.max(2, Math.round((o.n ?? 48) * (handheld ? 0.4 : 1)))
  const list = rows.map((r) => [r[0], r[1], r[2], r[3] ?? 0, r[4] ?? 0, 0])
  const inner = ([y, a, b, z, x], up) => [y + up, a - lip, b - lip, z, x, 1]
  if (ends === 'low' || ends === 'both')
    list.unshift(
      inner(rows[0].concat([0, 0]).slice(0, 5), 0.03),
      inner(rows[0].concat([0, 0]).slice(0, 5), 0),
    )
  if (ends === 'high' || ends === 'both') {
    const last = rows.at(-1).concat([0, 0]).slice(0, 5)
    list.push(inner(last, 0), inner(last, -0.03))
  }
  const points = [],
    uv = [],
    tri = []
  const p = (v) => sign(v) * abs(v) ** power
  // Keep the warp straight. Recomputing the repeat at each radius makes
  // checks and stripes fan out diagonally across the whole back of a coat.
  const width = rows.reduce((sum, r) => sum + r[1] + r[2], 0) / (2 * rows.length)
  const step = width * abs((to - from) / n)
  let up = 0
  list.forEach(([y, a, b, z = 0, x = 0], j) => {
    if (j) up += hypot(y - list[j - 1][0], (a - list[j - 1][1]) * 0.8)
    for (let i = 0; i <= n; i++) {
      const t = from + ((to - from) * i) / n,
        k = 1 + (fold ? fold(t, y) : 0)
      points.push([x + a * k * p(sin(t)), y + (fall ? fall(t, y) : 0), z + b * k * p(cos(t))])
      uv.push(i * step, up)
      const q = j * (n + 1) + i
      if (i && j) tri.push([q - n - 2, q - n - 1, q, q - n - 2, q, q - 1])
    }
  })
  const m = cloth(parent, stuff, points, tri)
  m.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (abs(to - from - 2 * PI) < 1e-6) closeSeam(m.geometry, n, list.length)
  return m
}
// Each change of yarn begins at the marked row. Neighbouring sections
// share the same cut, so a narrow binding always follows the folds.
export function bands(g, rows, shape = {}) {
  let start = 0
  for (let i = 1; i < rows.length; i++) {
    if (!rows[i][3] && i < rows.length - 1) continue
    const section = rows.slice(start, i + 1).map((r) => r.slice(0, 3))
    shell(g, rows[start][3], section, { ends: '', ...shape })
    start = i
  }
}
// A valley in a fold receives less light from the sky. Estimate it once in
// the rest pose from the two neighbouring stitches, before cloth starts to move.
export function shadeFolds(g) {
  const point = new V(),
    normal = new V(),
    a = new V(),
    b = new V()
  for (const o of g.children) {
    const { position: p, normal: n, color: c } = o.geometry.attributes
    for (let i = 1; i < p.count - 1; i++) {
      point.fromBufferAttribute(p, i)
      normal.fromBufferAttribute(n, i)
      a.fromBufferAttribute(p, i - 1)
        .sub(point)
        .normalize()
      b.fromBufferAttribute(p, i + 1)
        .sub(point)
        .normalize()
      // Skip the jump from the end of one row to the start of the next.
      if (a.dot(b) > -0.24) continue
      const k = 1 - clamp(a.add(b).dot(normal) * 0.46, 0, 0.3)
      c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k)
    }
  }
}
// A length of cloth laid over the body. Every point is [x, y, z] with half its
// width as another arrow, and the cloth bellies out between its edges.
export function swathe(
  parent,
  stuff,
  points,
  { pleats = 0, deep = 0.006, belly = 0.01, steps = 28, across = 14, border } = {},
) {
  const line = new T.CatmullRomCurve3(
    points.map((p) => new V(p[0], p[1], p[2])),
    false,
    'centripetal',
  )
  const width = new T.CatmullRomCurve3(
    points.map((p) => new V(p[3], p[4], p[5])),
    false,
    'centripetal',
  )
  const n = handheld ? Math.round(steps * 0.45) : steps,
    m = handheld ? Math.round(across * 0.45) : across
  const trim = [],
    edge = [],
    out = [],
    uv = [],
    tri = []
  let along = 0,
    before = null
  for (let j = 0; j <= n; j++) {
    const f = j / n,
      c = line.getPoint(f),
      w = width.getPoint(f)
    const face = line.getTangent(f).cross(w).normalize()
    if (before) along += c.distanceTo(before)
    before = c
    for (let i = 0; i <= m; i++) {
      const v = (2 * i) / m - 1
      const lift =
        belly * (1 - v * v) + (pleats ? deep * (abs(sin(pleats * v * PI * 0.5 + 0.7 * sin(5 * f))) - 0.4) : 0)
      out.push(c.clone().addScaledVector(w, v).addScaledVector(face, lift).toArray())
      if (border && (i === 0 || i === m)) {
        const at = new V(...out.at(-1))
        trim.push(at.toArray(), at.addScaledVector(w, 0.105 * v).toArray())
        const a = trim.length - 2
        if (j) edge.push([a - 4, a - 3, a, a - 3, a + 1, a])
      }
      uv.push(v * w.length(), along)
      const q = j * (m + 1) + i
      if (i && j) tri.push([q - m - 2, q - m - 1, q, q - m - 2, q, q - 1])
    }
  }
  const o = cloth(parent, stuff, out, tri)
  if (border) cloth(parent, border, trim, edge)
  o.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return o
}

// Points that stand in one place share one normal, so no seam shows when moved.
function pairs(p) {
  const at = new Map(),
    twins = []
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 5000)).join()
    if (at.has(key)) twins.push([at.get(key), i])
    else at.set(key, i)
  }
  return twins
}
function movable(g) {
  bake(g)
  return g.children.map((o) => {
    o.frustumCulled = false
    const { position } = o.geometry.attributes
    position.setUsage(T.DynamicDrawUsage)
    return { geo: o.geometry, rest: position.array.slice(), twins: pairs(position) }
  })
}
function relight({ geo, twins }) {
  geo.computeVertexNormals()
  const n = geo.attributes.normal
  for (const [a, b] of twins) {
    const x = n.getX(a) + n.getX(b),
      y = n.getY(a) + n.getY(b),
      z = n.getZ(a) + n.getZ(b),
      l = hypot(x, y, z)
    if (l < 0.4) continue
    n.setXYZ(a, x / l, y / l, z / l)
    n.setXYZ(b, x / l, y / l, z / l)
  }
  geo.attributes.position.needsUpdate = n.needsUpdate = true
}
// Runs `solve` as part of placing the group for a picture, when all the limbs are set.
function lately(g, solve) {
  const place = g.updateMatrixWorld
  g.updateMatrixWorld = function (force) {
    place.call(this, force)
    solve()
  }
}

const h = new V(),
  bent = new T.Quaternion(),
  p1 = new V(),
  p2 = new V(),
  home = new V()
// `build` draws the garment standing at rest, hung from the hips. With `legs` it
// is breeches, and each side belongs to one leg. Otherwise the cloth spans both.
export function draped(rig, build, { long, legs = false, open = 0 } = {}) {
  const g = group(rig.hips)
  build(g)
  const parts = movable(g)
  shadeFolds(g)
  const lag = { x: 0, z: 0, vx: 0, vz: 0, clock: null, at: new V() }
  let was = ''
  lately(g, () => {
    const both = rig.legs.map(({ s, thigh, shin }) => {
      bent.copy(thigh.quaternion).multiply(shin.quaternion)
      const knee = h.set(0, -THIGH, 0).applyQuaternion(thigh.quaternion).add(thigh.position).clone()
      const ankle = h.set(0, -SHIN, 0).applyQuaternion(bent).add(knee)
      return {
        s,
        q1: thigh.quaternion,
        q2: bent.clone(),
        knee,
        x: knee.x - s * HIP,
        y: knee.y + THIGH,
        z: knee.z,
        az: ankle.z,
        low: max(0.16, -ankle.y),
        turn: Math.atan2(knee.z, -knee.y),
      }
    })
    // The hem trails behind a step or a turn, and settles.
    const dt = clamp((rig.clock ?? 0) - (lag.clock ?? rig.clock ?? 0), 0, 0.05)
    lag.clock = rig.clock ?? 0
    home.setFromMatrixPosition(g.matrixWorld)
    if (dt) {
      p1.copy(home).sub(lag.at)
      if (p1.length() > 0.7) p1.set(0, 0, 0)
      p1.divideScalar(dt).applyQuaternion(g.getWorldQuaternion(bent).invert())
      const tx = clamp(-p1.x * 0.03, -0.1, 0.1) + 0.006 * sin(2.3 * lag.clock),
        tz = clamp(-p1.z * 0.026, -0.12, 0.1) + 0.008 * sin(1.7 * lag.clock + 1)
      lag.vx += ((tx - lag.x) * 90 - lag.vx * 11) * dt
      lag.vz += ((tz - lag.z) * 90 - lag.vz * 11) * dt
      lag.x += lag.vx * dt
      lag.z += lag.vz * dt
    }
    lag.at.copy(home)
    const key = [...both.flatMap((l) => [...l.q1.toArray(), ...l.q2.toArray()]), lag.x, lag.z]
      .map((v) => v.toFixed(4))
      .join()
    if (key === was) return
    was = key
    for (const part of parts) {
      const { rest, geo } = part,
        to = geo.attributes.position
      for (let i = 0; i < rest.length; i += 3) {
        const x = rest[i],
          y = rest[i + 1],
          z = rest[i + 2],
          d = max(0, -y)
        if (legs) {
          const l = both[x < 0 ? 0 : 1],
            low = smooth(THIGH - 0.09, THIGH + 0.08, d)
          p1.set(x - l.s * HIP, y, z).applyQuaternion(l.q1)
          p1.x += l.s * HIP
          p2.set(x - l.s * HIP, y + THIGH, z)
            .applyQuaternion(l.q2)
            .add(l.knee)
          p1.lerp(p2, low)
          const hold =
            smooth(-0.01, 0.1, d) * (1 - 0.65 * (1 - smooth(0, 0.07, abs(x))) * (1 - smooth(0.1, 0.26, d)))
          to.setXYZ(i / 3, x + (p1.x - x) * hold, y + (p1.y - y) * hold, z + (p1.z - z) * hold)
          continue
        }
        // Each leg carries the cloth on the side it moves to. Cloth lies along the
        // thigh, turns over the knee and hangs from there.
        const front = clamp(z / 0.1, -1, 1),
          f = min(1, d / THIGH),
          past = max(0, d - THIGH)
        const [a, b] = both.map((l) => {
          const lead = l.z * front > 0
          let far = l.z * f
          // Behind, the cloth runs from the hips to the heel and falls from there,
          // so a foot kicked up pushes it out and never comes through.
          if (front < 0) far = min(far * 0.8, l.az * min(1, d / l.low))
          else if (past) {
            const down = min(1, past / SHIN)
            far = max(l.z * (1 - 0.25 * down), l.z + (l.az - l.z) * down)
          }
          const turn = lead ? l.turn * smooth(0, 0.12, d) * (1 - smooth(0.9 * THIGH, 1.32 * THIGH, d)) : 0
          return {
            z: far + z * (cos(turn) - 1),
            y: (lead ? l.y * f : 0.3 * l.y * f) + z * sin(turn),
            x: l.x * f,
            up: max(0, sin(l.turn) * front),
          }
        })
        const k = smooth(-0.075, 0.075, x),
          mix = (u, v) => u + (v - u) * k
        const own = mix(a.z, b.z),
          hull = front > 0 ? max(a.z, b.z) : min(a.z, b.z)
        // An open front parts for the leg, and the panel is pushed aside.
        const middle = 1 - smooth(0.05, 0.2, abs(x)),
          part = open * max(0, front)
        const dz = (own + (hull - own) * abs(front) * (0.35 + 0.5 * middle)) * (1 - 0.55 * part),
          dy = mix(a.y, b.y) * (1 - 0.6 * part)
        // A raised thigh fills out the cloth over the hip.
        const hip =
          mix(a.up, b.up) * smooth(-0.02, 0.05, -y) * (1 - smooth(0.15 + 0.17 * open, 0.36 + 0.2 * open, d))
        const hang = smooth(0, 0.16, d),
          t = (d / long) ** 1.6
        to.setXYZ(
          i / 3,
          x +
            (mix(a.x, b.x) * 0.9 + lag.x * t + sign(x) * 0.34 * part * max(0, own)) * hang +
            (0.26 + 0.3 * open) * x * hip,
          y + dy * hang,
          z + (dz + lag.z * t) * hang + (0.052 + 0.06 * open) * hip,
        )
      }
      relight(part)
    }
  })
  return g
}

const down = new V(0, -1, 0),
  across = new V(),
  way = new V(),
  face = new V(),
  spot = new V(),
  inside = new T.Matrix4()
// `build` draws something hanging straight down from the origin. It is then bent
// along a short chain that falls, swings and lies against the body.
export function hung(
  rig,
  parent,
  at,
  long,
  build,
  { links = 6, weight = 1, clear = 0, behind = false } = {},
) {
  const g = group(parent, ...at)
  if (behind) g.rotation.y = PI
  build(g)
  const parts = movable(g),
    seg = long / links
  const now = Array.from({ length: links + 1 }, () => new V()),
    old = now.map(() => new V()),
    local = now.map((_, i) => new V(0, -i * seg, 0))
  let clock = null
  const seat = () =>
    now.forEach((p, i) => {
      p.copy(local[i]).applyMatrix4(g.matrixWorld)
      old[i].copy(p)
    })
  lately(g, () => {
    const t = rig.clock ?? 0,
      dt = clock === null ? 0 : clamp(t - clock, 0, 0.04)
    spot.setFromMatrixPosition(g.matrixWorld)
    if (!dt || spot.distanceTo(now[0]) > 0.7) seat()
    else {
      const drag = Math.exp(-(2.6 / weight) * dt)
      for (let i = 1; i <= links; i++) {
        const p = now[i]
        way.copy(p).sub(old[i]).multiplyScalar(drag).clampLength(0, 0.16)
        old[i].copy(p)
        p.add(way)
        p.y -= 9.8 * dt * dt
        p.x += (0.16 / weight) * sin(1.9 * t + 0.6 * i) * dt * dt
        p.z += (0.16 / weight) * sin(1.4 * t + 1.7 + 0.5 * i) * dt * dt
      }
    }
    now[0].copy(spot)
    if (clear) rig.hips.updateWorldMatrix(true, false)
    for (let i = 1; i <= links; i++) {
      if (clear) {
        // Keep off the body and whichever leg is forward.
        inside.copy(rig.hips.matrixWorld).invert()
        spot.copy(now[i]).applyMatrix4(inside)
        const lead =
          spot.y < 0 && spot.z > 0
            ? max(0, ...rig.legs.map((l) => -THIGH * sin(l.thigh.rotation.x))) * smooth(0, 0.35, -spot.y)
            : 0
        const rx = 0.2 + clear,
          rz = 0.145 + clear + lead
        const e = hypot(spot.x / rx, spot.z / rz)
        if (e < 1 && spot.y < 0.42 && spot.y > -0.8) {
          spot.x /= max(e, 0.2)
          spot.z /= max(e, 0.2)
          now[i].copy(spot.applyMatrix4(rig.hips.matrixWorld))
        }
      }
      way.copy(now[i]).sub(now[i - 1])
      if (way.lengthSq() < 1e-8) way.copy(down)
      now[i].copy(now[i - 1]).add(way.setLength(seg * rig.actor.scale.y))
    }
    clock = t
    inside.copy(g.matrixWorld).invert()
    now.forEach((p, i) => local[i].copy(p).applyMatrix4(inside))
    for (const part of parts) {
      const { rest, geo } = part,
        to = geo.attributes.position
      for (let i = 0; i < rest.length; i += 3) {
        const d = clamp(-rest[i + 1] / seg, 0, links - 0.001),
          k = Math.floor(d),
          f = d - k
        way
          .copy(local[k + 1])
          .sub(local[k])
          .normalize()
        if (k + 2 <= links && f > 0.5)
          way.lerp(
            face
              .copy(local[k + 2])
              .sub(local[k + 1])
              .normalize(),
            f - 0.5,
          )
        if (k && f < 0.5)
          way.lerp(
            face
              .copy(local[k])
              .sub(local[k - 1])
              .normalize(),
            0.5 - f,
          )
        way.normalize()
        across.set(1, 0, 0).addScaledVector(way, -way.x).normalize()
        face.crossVectors(across, way)
        spot.copy(local[k]).lerp(local[k + 1], f)
        spot.addScaledVector(across, rest[i]).addScaledVector(face, rest[i + 2])
        if (rest[i + 1] > 0) spot.y += rest[i + 1]
        to.setXYZ(i / 3, spot.x, spot.y, spot.z)
      }
      relight(part)
    }
  })
  return g
}
// The loose end of a sash or a scarf, with its fringe, to be hung.
export const looseEnd =
  (stuff, thread, wide, long, { top = 0.62, flare = 1.15, fringe = 0.05, folds = 3 } = {}) =>
  (g) => {
    const n = 14,
      m = 10,
      points = [],
      uv = [],
      tri = []
    const body = long - fringe
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) {
        const f = j / n,
          v = (2 * i) / m - 1,
          w = (wide / 2) * (top + (flare - top) * smooth(0, 0.7, f))
        points.push([w * v, -body * f, 0.011 * sin(folds * PI * v) * (0.4 + 0.6 * f)])
        uv.push(w * v, -body * f)
        const q = j * (m + 1) + i
        if (i && j) tri.push([q - m - 2, q, q - m - 1, q - m - 2, q - 1, q])
      }
    cloth(g, stuff, points, tri).geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    if (!fringe) return
    const { name, u, v } = stuff.userData?.cut ?? {}
    const yarn = name ? surface(name, thread, u, v) : thread
    const w = (wide / 2) * flare,
      k = handheld ? 9 : 17
    for (let i = 0; i < k; i++) {
      const v = (2 * i) / (k - 1) - 1,
        x = w * v,
        z = 0.011 * sin(folds * PI * v)
      const r = (w / k) * 0.55
      cloth(
        g,
        yarn,
        [
          [x - r, -body, z],
          [x + r, -body, z],
          [x + r * 0.7, -long + 0.006 * (i % 3), z + 0.003],
          [x - r * 0.7, -long + 0.006 * (i % 3), z + 0.003],
        ],
        [[0, 1, 2, 0, 2, 3]],
      )
    }
  }
