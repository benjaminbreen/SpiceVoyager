// Rocks, cliffs, arches and walls as they are drawn. The view hands over the
// shapes a body could run into. The game asks whether a body at a point would
// touch one and how to push it clear, and what there is to stand on.
// Without a view, as in the unit tests, there are none and nothing changes.
const { floor, max, min, hypot, sqrt } = Math
const CELL = 2
// The body: three balls between the knee and the brow. A step lower than the
// knee is climbed, not bumped into.
export const BODY = [0.64, 1.02, 1.4]
export const GIRTH = 0.27
export const STEP = 0.42

export class Solids {
  constructor() {
    this.cells = new Map()
    this.tri = []
    this.tags = []
  }
  // One triangle, by its nine coordinates.
  face(ax, ay, az, bx, by, bz, cx, cy, cz, tag = 0) {
    const ux = bx - ax,
      uy = by - ay,
      uz = bz - az,
      vx = cx - ax,
      vy = cy - ay,
      vz = cz - az
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx
    const l = hypot(nx, ny, nz)
    if (l < 1e-6) return
    const id = this.tags.length
    this.tags.push(tag)
    this.tri.push(ax, ay, az, bx, by, bz, cx, cy, cz, nx / l, ny / l, nz / l)
    const x0 = floor((min(ax, bx, cx) - 0.4) / CELL),
      x1 = floor((max(ax, bx, cx) + 0.4) / CELL),
      z0 = floor((min(az, bz, cz) - 0.4) / CELL),
      z1 = floor((max(az, bz, cz) + 0.4) / CELL)
    for (let i = x0; i <= x1; i++)
      for (let j = z0; j <= z1; j++) {
        const key = i * 65536 + j
        const list = this.cells.get(key)
        if (list) list.push(id)
        else this.cells.set(key, [id])
      }
  }
  // The deepest touch of a body whose feet are at (x, y, z), or nothing.
  // Floors and ceilings do not count: only what stands in the way.
  touch(x, y, z, girth = GIRTH, body = BODY) {
    const list = this.cells.get(floor(x / CELL) * 65536 + floor(z / CELL))
    if (!list) return null
    let best = null
    const t = this.tri
    for (const id of list) {
      const k = id * 12
      if (t[k + 10] > 0.86 || t[k + 10] < -0.86) continue
      const top = max(t[k + 1], t[k + 4], t[k + 7]),
        low = min(t[k + 1], t[k + 4], t[k + 7])
      if (top < y + body[0] - girth || low > y + body[body.length - 1] + girth) continue
      for (const h of body) {
        nearest(t, k, x, y + h, z)
        const dx = x - near.x,
          dy = y + h - near.y,
          dz = z - near.z,
          d = sqrt(dx * dx + dy * dy + dz * dz)
        if (d >= girth) continue
        // Boards, rails and shutters have two usable sides. Only a closed
        // rock has consistent outward winding and can recover a trapped foot.
        const side = dx * t[k + 9] + dy * t[k + 10] + dz * t[k + 11]
        const flat = hypot(t[k + 9], t[k + 11])
        let ux = dx,
          uz = dz,
          l = hypot(dx, dz),
          deep = girth - d
        const buried = side < 0 && this.tags[id] === ROCK
        if (l < 1e-6 || buried) {
          ux = t[k + 9]
          uz = t[k + 11]
          l = flat
          if (buried) deep = girth + d
        }
        if (l < 0.02) continue
        if (!best || deep > best.deep)
          best = {
            deep,
            x: ux / l,
            z: uz / l,
            id,
            tag: this.tags[id],
            point: { x: near.x, y: near.y, z: near.z },
          }
      }
    }
    return best
  }
  // Probe the actual tool shaft against the same faces as the walker,
  // including the tops of counters and the undersides of beams. Clip
  // against each face's plane before testing its boundary. Cell lists
  // overlap by 40 cm, so only visit each traversed cell once.
  strike(x, y, z, dx, dy, dz, length, r = 0.055) {
    const t = this.tri,
      steps = Math.ceil(length / 0.26)
    let best = null,
      last,
      limit = length
    for (let i = 0; i <= steps; i++) {
      const u = (i * length) / steps
      if (u > limit + 0.4) break
      const key = floor((x + dx * u) / CELL) * 65536 + floor((z + dz * u) / CELL)
      if (key === last) continue
      last = key
      const list = this.cells.get(key)
      if (!list) continue
      for (const id of list) {
        const k = id * 12
        const ny = t[k + 10],
          nx = t[k + 9],
          nz = t[k + 11]
        const a = (x - t[k]) * nx + (y - t[k + 1]) * ny + (z - t[k + 2]) * nz
        const b = dx * nx + dy * ny + dz * nz
        if ((a > r && a + b * limit > r) || (a < -r && a + b * limit < -r)) continue
        const dir = b > 0 ? -1 : 1
        const lo = Math.abs(b) > 0.00001 ? max(0, (dir * r - a) / b) : 0
        const hi = Math.abs(b) > 0.00001 ? min(limit, (-dir * r - a) / b) : limit
        const count = max(1, Math.ceil((hi - lo) / (0.95 * r)))
        for (let j = 0; j <= count; j++) {
          const d = lo + ((hi - lo) * j) / count
          const px = x + d * dx,
            py = y + d * dy,
            pz = z + d * dz
          nearest(t, k, px, py, pz)
          if ((px - near.x) ** 2 + (py - near.y) ** 2 + (pz - near.z) ** 2 > r * r + 1e-8) continue
          limit = d
          const sign = a < 0 ? -1 : 1
          best = {
            x: near.x,
            y: near.y,
            z: near.z,
            nx: sign * nx,
            ny: sign * ny,
            nz: sign * nz,
            tag: this.tags[id],
            distance: d,
          }
          break
        }
      }
    }
    return best
  }
  // The highest face a foot could rest on, no more than a step above y.
  top(x, z, y, step = STEP) {
    const list = this.cells.get(floor(x / CELL) * 65536 + floor(z / CELL))
    if (!list) return -Infinity
    let best = -Infinity
    const t = this.tri
    for (const id of list) {
      const k = id * 12
      if (t[k + 10] < 0.55) continue
      const ax = t[k],
        az = t[k + 2],
        bx = t[k + 3],
        bz = t[k + 5],
        cx = t[k + 6],
        cz = t[k + 8]
      const e = (bx - ax) * (z - az) - (bz - az) * (x - ax),
        f = (cx - bx) * (z - bz) - (cz - bz) * (x - bx),
        g = (ax - cx) * (z - cz) - (az - cz) * (x - cx)
      if (!((e >= 0 && f >= 0 && g >= 0) || (e <= 0 && f <= 0 && g <= 0))) continue
      const h = t[k + 1] - (t[k + 9] * (x - ax) + t[k + 11] * (z - az)) / t[k + 10]
      if (h > best && h <= y + step) best = h
    }
    return best
  }
  // Is this point inside a closed shape? Count the faces straight above it.
  under(x, y, z) {
    const list = this.cells.get(floor(x / CELL) * 65536 + floor(z / CELL))
    if (!list) return false
    const t = this.tri
    let wind = 0
    for (const id of list) {
      const k = id * 12
      if (this.tags[id] !== ROCK || Math.abs(t[k + 10]) < 1e-3) continue
      const e = (t[k + 3] - t[k]) * (z - t[k + 2]) - (t[k + 5] - t[k + 2]) * (x - t[k]),
        f = (t[k + 6] - t[k + 3]) * (z - t[k + 5]) - (t[k + 8] - t[k + 5]) * (x - t[k + 3]),
        g = (t[k] - t[k + 6]) * (z - t[k + 8]) - (t[k + 2] - t[k + 8]) * (x - t[k + 6])
      if (!((e >= 0 && f >= 0 && g >= 0) || (e <= 0 && f <= 0 && g <= 0))) continue
      const h = t[k + 1] - (t[k + 9] * (x - t[k]) + t[k + 11] * (z - t[k + 2])) / t[k + 10]
      if (h > y + 0.5) wind += Math.sign(t[k + 10])
    }
    return wind > 0
  }
  // Move a body from one place to the next and slide it along what it meets.
  // Someone already caught inside a rock can always move out, never deeper.
  slide(x0, z0, x, z, y) {
    // A fast roll can cross both sides of a narrow rail in one long frame.
    const steps = Math.ceil(hypot(x - x0, z - z0) / 0.22)
    if (steps > 1 && steps <= 12) {
      let result = { x: x0, z: z0 },
        hit
      for (let j = 0; j < steps; j++) {
        const dx = (x - x0) / steps,
          dz = (z - z0) / steps
        result = this.slide(result.x, result.z, result.x + dx, result.z + dz, y)
        if (result.hit) hit = result.hit
      }
      return { ...result, hit: hit ?? null }
    }
    const was = this.touch(x0, y, z0)
    let hit = null
    for (let n = 0; n < 4; n++) {
      const c = this.touch(x, y, z)
      if (!c) return { x, z, hit }
      hit = c
      x += c.x * (c.deep + 0.002)
      z += c.z * (c.deep + 0.002)
    }
    const left = this.touch(x, y, z)
    if (left && left.deep > max(0.03, was?.deep ?? 0) + 1e-6) return { x: x0, z: z0, hit }
    return { x, z, hit }
  }
  // How far a ball can travel along a line before it touches something.
  // Only rock counts, unless asked: a post or a rope is no reason to move the eye.
  reach(ax, ay, az, ux, uy, uz, length, girth = 0.2, all = false) {
    for (let l = 0.3; l < length; l += 0.18) {
      const x = ax + ux * l,
        y = ay + uy * l,
        z = az + uz * l
      const list = this.cells.get(floor(x / CELL) * 65536 + floor(z / CELL))
      if (!list) continue
      for (const id of list) {
        if (!all && this.tags[id] !== ROCK) continue
        nearest(this.tri, id * 12, x, y, z)
        if ((x - near.x) ** 2 + (y - near.y) ** 2 + (z - near.z) ** 2 < girth * girth) return max(0, l - 0.18)
      }
    }
    return length
  }
}

// Nearest point of a triangle to a point (Ericson, Real-Time Collision Detection, 5.1.5).
const near = { x: 0, y: 0, z: 0 }
function nearest(t, k, px, py, pz) {
  const ax = t[k],
    ay = t[k + 1],
    az = t[k + 2],
    abx = t[k + 3] - ax,
    aby = t[k + 4] - ay,
    abz = t[k + 5] - az,
    acx = t[k + 6] - ax,
    acy = t[k + 7] - ay,
    acz = t[k + 8] - az
  const at = (v, w) => {
    near.x = ax + abx * v + acx * w
    near.y = ay + aby * v + acy * w
    near.z = az + abz * v + acz * w
  }
  const apx = px - ax,
    apy = py - ay,
    apz = pz - az
  const d1 = abx * apx + aby * apy + abz * apz,
    d2 = acx * apx + acy * apy + acz * apz
  if (d1 <= 0 && d2 <= 0) return at(0, 0)
  const bpx = apx - abx,
    bpy = apy - aby,
    bpz = apz - abz
  const d3 = abx * bpx + aby * bpy + abz * bpz,
    d4 = acx * bpx + acy * bpy + acz * bpz
  if (d3 >= 0 && d4 <= d3) return at(1, 0)
  const vc = d1 * d4 - d3 * d2
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0)
  const cpx = apx - acx,
    cpy = apy - acy,
    cpz = apz - acz
  const d5 = abx * cpx + aby * cpy + abz * cpz,
    d6 = acx * cpx + acy * cpy + acz * cpz
  if (d6 >= 0 && d5 <= d6) return at(0, 1)
  const vb = d5 * d2 - d1 * d6
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6))
  const va = d3 * d6 - d5 * d4
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6))
    return at(1 - w, w)
  }
  const n = 1 / (va + vb + vc)
  at(vb * n, vc * n)
}

// One set for the town and one for the country behind it.
const worlds = new Map()
const key = (port, country) => port + (country ? 'c' : '')
export const solidsAt = (s) => (s.port < 0 ? null : (worlds.get(key(s.port, s.country)) ?? null))
export const setSolids = (port, country, solids) =>
  solids ? worlds.set(key(port, country), solids) : worlds.delete(key(port, country))

// Scenery that stands still is marked where it is built.
export const stands = (root) => {
  root.userData.stands = true
  return root
}
const yielding = /ajrak|linen|madder|cane|leaves|grass/
export function substance(tag) {
  return typeof tag === 'string' ? tag : 'stone'
}
const REACH = 46
const PER_FRAME = 5000
export const ROCK = 1
// Take up the marked scenery round the walker a few thousand faces at a time,
// so that a landing never stalls while it is read.
export function surveyor() {
  let place = null,
    solids = null,
    wait = 0,
    known = new WeakSet(),
    queue = []
  const read = (job, budget) => {
    const { mesh } = job,
      g = mesh.geometry,
      pos = g.attributes.position,
      count = g.index ? g.index.count : pos.count
    const a = job.a,
      b = job.b,
      c = job.c
    while (job.copy < job.copies) {
      if (job.at === 0) {
        if (mesh.isInstancedMesh) {
          mesh.getMatrixAt(job.copy, job.m)
          job.m.premultiply(mesh.matrixWorld)
        } else job.m.copy(mesh.matrixWorld)
        job.flip = job.m.determinant() < 0
      }
      for (; job.at < count; job.at += 3) {
        const grove = mesh.userData.groves?.[job.grove ?? 0]
        if (grove?.from === job.at) {
          job.at = grove.end - 3
          job.grove = (job.grove ?? 0) + 1
          continue
        }
        if (budget-- <= 0) return 0
        const i = job.at
        const at = (v, k) => v.fromBufferAttribute(pos, g.index ? g.index.getX(k) : k).applyMatrix4(job.m)
        at(a, i)
        at(b, i + 1)
        at(c, i + 2)
        // Mouldings, pegs and carving are too small to stop anyone.
        const wide = max(a.distanceToSquared(b), b.distanceToSquared(c), c.distanceToSquared(a))
        if (wide < 0.03) continue
        const tag = mesh.userData.faceTags?.get(g.index.getX(i) & ~3) ?? job.tag
        if (tag === 'soft') continue
        if (job.flip) solids.face(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, tag)
        else solids.face(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, tag)
      }
      job.at = 0
      job.copy++
    }
    return budget
  }
  const survey = (scene, s) => {
    const id = s.port < 0 ? null : key(s.port, s.country)
    if (id !== place) {
      place = id
      known = new WeakSet()
      queue = []
      solids = id ? new Solids() : null
      if (id) worlds.set(key(s.port, s.country), solids)
      wait = 0
    }
    if (!solids) return
    if (wait-- <= 0) {
      wait = 20
      for (const root of scene.children) {
        if (!root.userData.stands || !root.visible) continue
        // It may have been shown only now, and not yet drawn.
        root.updateMatrixWorld(true)
        root.traverseVisible((mesh) => {
          if (!mesh.isMesh || known.has(mesh) || mesh.userData.soft) return
          const m = mesh.material
          if (m.transparent || m.alphaTest || m.isMeshBasicMaterial || m.isShaderMaterial)
            return known.add(mesh)
          const map = mesh.userData.finish || m.userData.cut?.name || m.map?.image?.src || ''
          if (yielding.test(map)) return known.add(mesh)
          // An instanced mesh finds its own bounds; the others share their shape's.
          if (mesh.isInstancedMesh && !mesh.boundingSphere) mesh.computeBoundingSphere()
          else if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
          const ball = (mesh.isInstancedMesh ? mesh.boundingSphere : mesh.geometry.boundingSphere)
            .clone()
            .applyMatrix4(mesh.matrixWorld)
          const d = hypot(ball.center.x - s.x, ball.center.z - s.z) - ball.radius
          if (d > REACH) return
          known.add(mesh)
          queue.push({
            mesh,
            d: hypot(ball.center.x - s.x, ball.center.z - s.z),
            tag: /rock|crag/.test(map)
              ? ROCK
              : /teak|timber|wood|lattice|panels|blinds/.test(map)
                ? 'wood'
                : map === 'brass'
                  ? 'metal'
                  : map === 'glaze'
                    ? 'jar'
                    : 0,
            copies: mesh.isInstancedMesh ? mesh.count : 1,
            copy: 0,
            at: 0,
            m: mesh.matrixWorld.clone(),
            a: ball.center.clone(),
            b: ball.center.clone(),
            c: ball.center.clone(),
          })
        })
      }
      queue.sort((a, b) => a.d - b.d)
    }
    let left = PER_FRAME
    while (queue.length && left > 0) {
      left = read(queue[0], left)
      if (queue[0].copy >= queue[0].copies) queue.shift()
    }
  }
  survey.idle = () => !queue.length && !!solids
  return survey
}
