// Numbers that look random and are the same every time. Nothing is imported
// here, so any file may use it.
const { floor } = Math
export function rng(seed) {
  let a = seed
  return () => {
    a = (Math.imul(1664525, a) + 1013904223) >>> 0
    return a / 4294967296
  }
}

// Smooth noise from a fixed block of numbers. It repeats every 32 units.
const N = 32,
  block = (() => {
    const r = rng(90210),
      out = new Float32Array(N * N * N)
    for (let k = 0; k < out.length; k++) out[k] = r()
    return out
  })()
export function noise(x, y, z) {
  const i = floor(x),
    j = floor(y),
    k = floor(z)
  let u = x - i,
    v = y - j,
    w = z - k
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  w *= w * (3 - 2 * w)
  const i0 = i & 31,
    i1 = (i + 1) & 31,
    j0 = (j & 31) * N,
    j1 = ((j + 1) & 31) * N,
    k0 = (k & 31) * N * N,
    k1 = ((k + 1) & 31) * N * N
  const a = block[i0 + j0 + k0] * (1 - u) + block[i1 + j0 + k0] * u,
    b = block[i0 + j1 + k0] * (1 - u) + block[i1 + j1 + k0] * u,
    c = block[i0 + j0 + k1] * (1 - u) + block[i1 + j0 + k1] * u,
    d = block[i0 + j1 + k1] * (1 - u) + block[i1 + j1 + k1] * u
  return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w
}
