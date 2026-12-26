// A hand modelled as one skin. Bones with a thickness are run together where they
// meet, and the surface is found where that thickness ends, so that the web of the
// thumb and the knuckles come out round and without a seam. Lengths in centimetres.
import * as T from 'three'
const { min, max, abs, floor, sqrt, hypot } = Math

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
// The nearer of two surfaces, with the hollow between them filled to a width of k.
const blend = (a, b, k) => {
  const h = max(0, k - abs(a - b)) / k
  return min(a, b) - h * h * k * 0.25
}
// A bone from a to b, r thick at one end and s at the other. `flat` thins it
// along one direction, as a wrist is thinner than it is wide.
export function bone(a, b, r, s = r, flat = null, by = 1) {
  const ab = b.map((v, i) => v - a[i]),
    len = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2
  return (x, y, z) => {
    let px = x - a[0],
      py = y - a[1],
      pz = z - a[2]
    const h = clamp01((px * ab[0] + py * ab[1] + pz * ab[2]) / len)
    px -= h * ab[0]
    py -= h * ab[1]
    pz -= h * ab[2]
    let q = px * px + py * py + pz * pz
    if (flat) {
      const d = px * flat[0] + py * flat[1] + pz * flat[2]
      q += d * d * (by * by - 1)
    }
    return sqrt(q) - (r + (s - r) * h)
  }
}
export const joined = (parts, k) => (x, y, z) => {
  let d = parts[0](x, y, z)
  for (let i = 1; i < parts.length; i++) d = blend(d, parts[i](x, y, z), k)
  return d
}
const slope = (f, x, y, z, e = 0.05) => {
  const n = [
    f(x + e, y, z) - f(x - e, y, z),
    f(x, y + e, z) - f(x, y - e, z),
    f(x, y, z + e) - f(x, y, z - e),
  ]
  const l = hypot(...n) || 1
  return n.map((v) => v / l)
}
// The surface of f inside a box, in cells of a given size. Blocks of cells that
// lie well clear of the surface are passed over. It stops between slices, so that
// the work can be spread over many frames.
export function* skinOf(f, low, high, cell, colour) {
  const n = low.map((v, i) => Math.ceil((high[i] - v) / cell) + 1),
    [nx, ny, nz] = n
  const field = new Float32Array(nx * ny * nz).fill(9),
    B = 6,
    reach = cell * B * 0.9 + 0.9
  const at = (i, j, k) => i + nx * (j + ny * k)
  for (let k = 0; k < nz; k += B)
    for (let j = 0; j < ny; j += B) {
      yield
      for (let i = 0; i < nx; i += B) {
        const mid = f(low[0] + (i + B / 2) * cell, low[1] + (j + B / 2) * cell, low[2] + (k + B / 2) * cell)
        if (abs(mid) > reach) {
          if (mid < 0)
            for (let c = k; c < min(nz, k + B); c++)
              for (let b = j; b < min(ny, j + B); b++)
                for (let a = i; a < min(nx, i + B); a++) field[at(a, b, c)] = -9
          continue
        }
        for (let c = k; c < min(nz, k + B); c++)
          for (let b = j; b < min(ny, j + B); b++)
            for (let a = i; a < min(nx, i + B); a++)
              field[at(a, b, c)] = f(low[0] + a * cell, low[1] + b * cell, low[2] + c * cell)
      }
    }
  const own = new Int32Array(nx * ny * nz).fill(-1),
    pos = [],
    normal = [],
    rgb = [],
    tri = []
  const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1]
  const edges = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ]
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++) {
      if (!(j & 7)) yield
      for (let i = 0; i < nx - 1; i++) {
        const o = at(i, j, k)
        let inside = 0
        for (const c of corner) if (field[o + c] < 0) inside++
        if (!inside || inside === 8) continue
        let x = 0,
          y = 0,
          z = 0,
          m = 0
        for (const [a, b] of edges) {
          const u = field[o + corner[a]],
            w = field[o + corner[b]]
          if (u < 0 === w < 0) continue
          const h = u / (u - w)
          x += (a & 1) + h * ((b & 1) - (a & 1))
          y += ((a >> 1) & 1) + h * (((b >> 1) & 1) - ((a >> 1) & 1))
          z += (a >> 2) + h * ((b >> 2) - (a >> 2))
          m++
        }
        x = low[0] + (i + x / m) * cell
        y = low[1] + (j + y / m) * cell
        z = low[2] + (k + z / m) * cell
        // One step along the slope puts it on the true surface.
        const g = slope(f, x, y, z),
          d = f(x, y, z)
        x -= g[0] * d
        y -= g[1] * d
        z -= g[2] * d
        own[o] = pos.length / 3
        pos.push(x, y, z)
        normal.push(...g)
        rgb.push(...colour(x, y, z, g))
      }
    }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) tri.push(a, c, b, b, c, d)
    else tri.push(a, b, c, b, d, c)
  }
  for (let k = 1; k < nz - 1; k++) {
    if (!(k & 7)) yield
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = at(i, j, k),
          s = field[o] < 0
        if (s !== field[o + 1] < 0) quad(own[o - nx - nx * ny], own[o - nx * ny], own[o - nx], own[o], !s)
        if (s !== field[o + nx] < 0) quad(own[o - 1 - nx * ny], own[o - nx * ny], own[o - 1], own[o], s)
        if (s !== field[o + nx * ny] < 0) quad(own[o - 1 - nx], own[o - nx], own[o - 1], own[o], !s)
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(tri)
  return geo
}
// How open the air is above a point, from 0 in a crease to 1 in the clear.
export const open = (f, x, y, z, n) => {
  let o = 1
  for (const [d, w] of [
    [0.35, 0.5],
    [0.9, 0.34],
    [2, 0.24],
  ])
    o -= w * max(0, 1 - f(x + n[0] * d, y + n[1] * d, z + n[2] * d) / d)
  return clamp01(o)
}
// Where a line from p in the direction n first meets the surface.
export function meets(f, p, n) {
  const q = [...p]
  for (let i = 0; i < 40; i++) {
    const d = f(...q)
    if (d < 0.002) break
    for (let k = 0; k < 3; k++) q[k] += n[k] * d * 0.8
  }
  return q
}
export { blend, slope }
