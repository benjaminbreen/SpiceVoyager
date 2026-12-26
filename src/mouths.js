// Where the cave near each port opens, and in what rock. Each is out in the
// country, by an empty shore or in a hill, with a path to it. What the caves
// are like inside is in caves.js.
import { site, cave } from './coasts.js'
import { intoCrag } from './crag.js'

const { atan2, abs } = Math
const rocks = [
  // By the bay south of the road, where the reef was lifted out of the sea.
  { stone: 'coral', wide: 22, high: 7, deep: 14, seed: 4, notch: 0.9 },
  { stone: 'laterite', wide: 27, high: 11, deep: 18, seed: 2 },
  { stone: 'sandstone', wide: 30, high: 14, deep: 20, seed: 5, arid: true },
  { stone: 'granite', wide: 26, high: 12, deep: 19, seed: 3 },
  { stone: 'coral', wide: 21, high: 7.5, deep: 14, seed: 13, notch: 0.7 },
  { stone: 'sandstone', wide: 46, high: 30, deep: 34, seed: 5, steep: 1.7, arid: true },
  { stone: 'limestone', wide: 46, high: 34, deep: 34, seed: 6, steep: 1.6, arid: true },
  { stone: 'basalt', wide: 33, high: 17, deep: 22, seed: 7, steep: 3 },
  { stone: 'granite', wide: 32, high: 17, deep: 24, seed: 8 },
  { stone: 'limestone', wide: 29, high: 15, deep: 22, seed: 9, notch: 1 },
  { stone: 'limestone', wide: 28, high: 31, deep: 24, seed: 10, steep: 3 },
  { stone: 'basalt', wide: 40, high: 20, deep: 24, seed: 11, steep: 3 },
]
// In the country of the newer ports: the way in, and which way it opens.
const places = [
  [-96, -2, 0.94, 0.34],
  [38, 112, -1, -0.2],
  [90, 118, -1, -0.2],
  [-90, 102, 1, 0],
  [-100, 18, 1, 0.1],
  [112, 6, -1, 0.1],
  [-104, -2, 1, 0],
  [-112, 28, 1, 0],
  [-52, 226, 0, -1],
]
const leafy = [0, 1, 4, 9, 10, 11]
const known = []
function make(i) {
  const rock = rocks[i],
    more = { i, rock, wide: rock.wide, deep: rock.deep, creepers: leafy.includes(i), falls: i === 11 }
  if (i > 2) {
    const [x, z, a, b] = places[i - 3]
    return { ...more, x, z, y: 1.34, yaw: atan2(a, b) }
  }
  const [u, v, du, dv, y] = cave[i],
    p = site(i, u, v),
    q = site(i, u + du, v + dv)
  return { ...more, ...p, y, yaw: atan2(q.x - p.x, q.z - p.z) }
}
export const mouthOf = (i) => (known[i] ??= make(i))
// Is this within so far of the rock, or on the open ground before it?
export function nearMouth(m, x, z, pad = 0) {
  const [u, v] = intoCrag(m, x, z)
  return abs(u) < m.wide / 2 + 1 + pad && v < 7 + pad && v > -m.deep * 1.25 - pad
}
// Its place on an empty island is the same on all of them: the north end.
export const islandMouth = (id, stone, arid) => ({
  x: 0,
  z: -17.5,
  yaw: 0,
  wide: 31,
  deep: 17,
  rock: { stone, wide: 31, high: 12, deep: 17, seed: 21 + id, notch: 0.6, arid },
  creepers: !arid,
})
