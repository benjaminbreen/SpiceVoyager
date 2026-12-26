// The skin of a solid that is given as numbers in a box of small cubes: above
// zero in the open, below zero in the rock. The method is called surface nets:
// one point in each cube the surface passes through, joined to its neighbours.
const { hypot, min, max } = Math
const corners = (nx, ny) => [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1]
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
// each: told of every point, with its normal, which points into the open.
export function net(D, [nx, ny, nz], [x0, y0, z0], cell, each) {
  const sy = nx,
    sz = nx * ny,
    at = (i, j, k) => i + nx * (j + ny * k),
    fit = (v, n) => min(n - 1.001, max(0, v))
  const read = (x, y, z) => {
    const u = fit((x - x0) / cell, nx),
      v = fit((y - y0) / cell, ny),
      w = fit((z - z0) / cell, nz)
    const i = u | 0,
      j = v | 0,
      k = w | 0,
      a = u - i,
      b = v - j,
      e = w - k,
      n = at(i, j, k)
    const f = (m) => D[m] * (1 - a) + D[m + 1] * a
    return (f(n) * (1 - b) + f(n + sy) * b) * (1 - e) + (f(n + sz) * (1 - b) + f(n + sy + sz) * b) * e
  }
  const slot = new Int32Array(nx * ny * nz).fill(-1),
    ring = corners(nx, ny),
    pos = [],
    nor = [],
    idx = []
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const n = at(i, j, k)
        let inside = 0
        for (const o of ring) if (D[n + o] > 0) inside++
        if (!inside || inside === 8) continue
        let px = 0,
          py = 0,
          pz = 0,
          m = 0
        for (const [p, q] of edges) {
          const a = D[n + ring[p]],
            b = D[n + ring[q]]
          if (a > 0 === b > 0) continue
          const t = a / (a - b)
          px += (p & 1) + ((q & 1) - (p & 1)) * t
          py += ((p >> 1) & 1) + (((q >> 1) & 1) - ((p >> 1) & 1)) * t
          pz += ((p >> 2) & 1) + (((q >> 2) & 1) - ((p >> 2) & 1)) * t
          m++
        }
        const x = x0 + (i + px / m) * cell,
          y = y0 + (j + py / m) * cell,
          z = z0 + (k + pz / m) * cell
        slot[n] = pos.length / 3
        pos.push(x, y, z)
        const e = cell * 0.75
        const gx = read(x + e, y, z) - read(x - e, y, z),
          gy = read(x, y + e, z) - read(x, y - e, z),
          gz = read(x, y, z + e) - read(x, y, z - e),
          l = hypot(gx, gy, gz) || 1
        nor.push(gx / l, gy / l, gz / l)
        each(x, y, z, gx / l, gy / l, gz / l, read)
      }
  const quad = (a, b, d, e, flip) => {
    if (a < 0 || b < 0 || d < 0 || e < 0) return
    if (flip) idx.push(a, d, b, a, e, d)
    else idx.push(a, b, d, a, d, e)
  }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const n = at(i, j, k),
          s = D[n] > 0
        if (D[n + 1] > 0 !== s) quad(slot[n], slot[n - sy], slot[n - sy - sz], slot[n - sz], s)
        if (D[n + sy] > 0 !== s) quad(slot[n], slot[n - sz], slot[n - 1 - sz], slot[n - 1], s)
        if (D[n + sz] > 0 !== s) quad(slot[n], slot[n - 1], slot[n - 1 - sy], slot[n - sy], s)
      }
  return { pos, nor, idx }
}
