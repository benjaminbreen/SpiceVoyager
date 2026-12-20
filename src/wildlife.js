import { site, height, inland } from './coasts.js'
import { dist, goat, has } from './world.js'
const { sin, cos, PI, atan2 } = Math
export const pastures = [
  [
    [42, 5],
    [72, 1],
    [124, 15],
  ],
  [
    [53, 6],
    [93, 21],
  ],
  [
    [55, 4],
    [71, -2],
    [79, -9],
    [146, 10],
  ],
]

// Physics and drawing sample the same paths, including the height of a jumping goat.
export function animal(s, i, index, j, t, herd, fear = 0) {
  const pig = i < 2,
    key = index < 0 ? 'tracked' : i + '-' + index + '-' + j
  const wound = herd?.[key]
  const age = wound ? s.time - wound.when : 100
  const hp = pig ? 3 : 2
  let p,
    dir,
    jump = 0,
    speed = 0.84
  if (index < 0) {
    p = { x: goat.x + sin((fear / 2.5) * PI) * 4, y: 1.33, z: goat.z }
    dir = 0.88
    jump = Math.abs(sin(fear * 9)) * 0.27
  } else {
    const [u, v] = pastures[i][index]
    let x, z
    if (pig) {
      const a = t * 0.49 + j * 2.094 + index
      x = u + 4.3 * sin(a)
      z = v + 2.44 * cos(a)
      dir = atan2(cos(a) * 4.3 * (i ? -1 : 1), -sin(a) * 2.44)
    } else {
      const phase = t * 0.68 + j * 0.33 + index,
        n = Math.floor(phase),
        k = Math.min(1, (phase - n) * 1.75)
      const point = (l) => [u + 4.8 * sin(l * 1.41 + j * 2.094), v + 2.1 * cos(l * 1.41 + j * 2.094)]
      const a = point(n),
        b = point(n + 1)
      x = a[0] + k * (b[0] - a[0])
      z = a[1] + k * (b[1] - a[1])
      jump =
        Math.max(0, height(i, ...a) * (1 - k) + height(i, ...b) * k - height(i, x, z)) +
        4 * k * (1 - k) * 1.22
      dir = atan2(b[1] - a[1], a[0] - b[0])
      speed = k < 1 ? 0.9 : 0
    }
    p = site(i, x, z)
    p.y = height(i, x, z)
  }
  if (wound && age < 3) {
    const drift = Math.sin(Math.PI * Math.pow(Math.max(0, age / 3), 0.55)) * 3.25
    p.x += wound.dx * drift
    p.z += wound.dz * drift
    const [u, v] = inland(i, p.x, p.z)
    if (index >= 0) p.y = height(i, u, v)
    dir = atan2(wound.dx, wound.dz) + (age > 1.15 ? PI : 0)
    jump += 0.34 * Math.max(0, 1 - age * 3)
    speed = 1.5
  }
  return { ...p, dir, jump, speed, key, pig, hp, health: age < 14 ? wound.health : hp, age }
}

export function nearby(g, visit) {
  const s = g.s,
    i = s.port
  if (i < 0 || i >= 3) return
  for (const [idx, [u, v]] of pastures[i].entries()) {
    if (dist(s, site(i, u, v)) > 11) continue
    for (let j = 0; j < 3; j++) visit(animal(s, i, idx, j, s.time, g.herd))
  }
  if (i === 2 && !has(s, 'bezoar') && dist(s, goat) < 10) visit(animal(s, i, -1, 0, s.time, g.herd, g.fear))
}
