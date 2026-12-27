import { group, box, cyl, oval, rod, ring, bake, surface, cloth } from './mesh.js'
import { packet } from './holdArt.js'
import { contact } from './cargo.js'
import { clamp } from './world.js'
import { fromCase, width, depth, rim, lidHeight, hinge, lidAngle, openedFor } from './seaChest.js'

const { sin, cos, PI } = Math
const iron = '#382d26',
  stud = '#d29d50',
  brass = '#b77c35',
  lining = '#372321'
const smooth = (t) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}

function joinery(g) {
  const low = group(g),
    lid = group(g, 0, rim, hinge)
  const wood = surface('teak', '#a5663f', 0.68, 0.56),
    light = surface('teak', '#cc915e', 0.68, 0.62)
  const dark = surface('teak', '#693e29', 0.54, 0.6)
  low.userData.street = lid.userData.street = true
  // A rebated floor, four walls and iron straps that turn under the feet.
  box(low, dark, 0, 0.083, 0, 1.05, 0.064, 0.61)
  box(low, lining, 0, 0.116, 0, 0.96, 0.007, 0.54)
  for (let i = 0; i < 4; i++)
    box(low, i % 2 ? dark : '#563023', 0, 0.121, -0.184 + i * 0.123, 0.914, 0.008, 0.118)
  for (const s of [-1, 1]) {
    box(low, iron, 0.39 * s, 0.041, 0, 0.082, 0.068, 0.62)
    box(low, wood, 0, 0.298, 0.28 * s, 1.056, 0.454, 0.06)
    box(low, dark, 0, 0.304, 0.249 * s, 0.96, 0.405, 0.009)
    box(low, wood, 0.498 * s, 0.298, 0, 0.06, 0.454, 0.51)
    box(low, dark, 0.468 * s, 0.304, 0, 0.009, 0.405, 0.506)
    box(low, light, 0, 0.516, 0.28 * s, 1.06, 0.028, 0.063)
    box(low, light, s * 0.499, 0.516, 0, 0.063, 0.028, 0.5)
    box(low, iron, 0.534 * s, 0.315, 0, 0.018, 0.082, 0.263)
    for (const j of [-1, 1]) {
      box(low, iron, 0.38 * j, 0.296, 0.313 * s, 0.059, 0.474, 0.018)
      for (const h of [0.11, 0.28, 0.474]) oval(low, stud, 0.38 * j, h, 0.325 * s, 0.012, 0.012, 0.008)
      box(low, brass, s * 0.548, 0.316, 0.097 * j, 0.032, 0.048, 0.04)
      rod(low, iron, [s * 0.557, 0.319, 0.096 * j], [s * 0.588, 0.213, 0.086 * j], 0.016)
    }
    rod(low, brass, [s * 0.588, 0.213, -0.09], [s * 0.588, 0.213, 0.09], 0.018)
    rod(low, brass, [s * 0.38 - 0.052, rim, hinge], [s * 0.38 + 0.052, rim, hinge], 0.022)
  }
  box(low, iron, 0, 0.405, 0.318, 0.135, 0.17, 0.017)
  ring(low, brass, 0, 0.393, 0.341, 0.035, 0.009)
  box(low, brass, 0, 0.389, 0.343, 0.04, 0.018, 0.032)
  // Folds of the wrapper stay behind after the packet is lifted out.
  const folds = [],
    faces = []
  for (let i = 0; i <= 14; i++) {
    const x = -0.439 + i * 0.061
    for (let j = 0; j <= 6; j++) {
      folds.push([
        x,
        0.133 + 0.022 * (1 + sin(2.65 * i + 0.8 * j)) + 0.086 * (i / 14) ** 4 + 0.038 * (j / 6) ** 5,
        -0.235 + j * 0.063 + 0.02 * sin(i + j * 0.67),
      ])
      const k = i * 7 + j
      if (i && j) faces.push([k - 8, k - 7, k, k - 8, k, k - 1])
    }
  }
  cloth(low, '#513946', folds, faces)
  for (let i = 0; i < 3; i++) {
    const x = 0.23 + i * 0.075,
      y = 0.226 + 0.025 * sin(7 * i)
    rod(low, i === 1 ? '#894532' : '#ab7340', [x - 0.06, y, -0.22], [x, y - 0.04, 0.05], 0.042, 0.039)
    rod(low, '#d09863', [x - 0.034, y - 0.019, -0.09], [x - 0.03, y - 0.022, -0.074], 0.044)
  }
  bake(low)

  box(lid, wood, 0, lidHeight / 2, -hinge, width, lidHeight, depth)
  for (let i = 0; i < 3; i++) {
    box(lid, i === 1 ? wood : light, 0, -0.003, 0.112 + i * 0.198, 1.012, 0.012, 0.193)
  }
  for (const s of [-1, 1]) {
    box(lid, dark, 0.405 * s, -0.016, -hinge, 0.062, 0.028, 0.485)
    box(lid, iron, 0.38 * s, 0.115, -hinge, 0.062, 0.018, 0.65)
    for (const z of [-0.009, 0.629]) {
      box(lid, iron, 0.38 * s, 0.055, z, 0.062, 0.12, 0.017)
      oval(lid, stud, 0.38 * s, 0.06, z + (z < 0 ? -0.011 : 0.011), 0.012, 0.012, 0.01)
    }
    for (const z of [0.05, 0.325, 0.57]) oval(lid, stud, 0.38 * s, 0.125, z, 0.013, 0.008, 0.013)
    box(lid, brass, s * 0.514, 0.114, 0.313, 0.021, 0.011, 0.616)
    box(lid, brass, 0, 0.114, 0.313 + s * 0.294, 1.02, 0.011, 0.02)
  }
  bake(lid)
  const clasp = group(lid, 0, 0.052, 0.642)
  box(clasp, brass, 0, -0.069, 0, 0.071, 0.151, 0.02)
  oval(clasp, iron, 0, -0.112, 0.01, 0.017, 0.025, 0.003)
  rod(clasp, stud, [-0.06, 0, 0], [0.06, 0, 0], 0.018)
  bake(clasp)
  return { lid, clasp }
}

function contents(root, key, silver) {
  const pack = group(root)
  pack.userData.street = true
  box(pack, '#8c3d28', 0, -0.084, 0, 0.643, 0.154, 0.45)
  box(pack, '#321c26', 0, -0.008, 0, 0.61, 0.016, 0.41)
  for (const s of [-1, 1]) {
    box(pack, '#f3bd68', 0, 0.001, s * 0.218, 0.65, 0.035, 0.019)
    box(pack, '#f3bd68', s * 0.315, 0.001, 0, 0.019, 0.035, 0.426)
    box(pack, '#d4945d', s * 0.169, -0.085, 0.226, 0.025, 0.147, 0.008)
  }
  if (silver) {
    for (let j = 0; j < 15; j++) {
      const x = ((j % 5) - 2) * 0.118,
        z = (Math.floor(j / 5) - 1) * 0.127
      const n = 1 + ((j * 7) % 5)
      for (let i = 0; i < n; i++)
        cyl(
          pack,
          i % 2 ? '#dad2bc' : '#fff2d1',
          x + 0.01 * sin(i + j),
          0.009 + i * 0.018,
          z,
          0.056,
          0.056,
          0.016,
          10,
        )
    }
  } else packet(pack, key)
  bake(pack)
  return pack
}

function lifted(time) {
  const raise = smooth((time - 0.54) / 0.59),
    take = smooth((time - 1.19) / 0.43)
  return { y: 0.344 + raise * 0.435 + 0.125 * take, z: 0.176 * raise, raise, take }
}

// First catch the lid, then put a palm beneath the rising packet.
export function searchPose(game, b) {
  const { s } = game
  if (
    game.openCase?.box !== b ||
    game.attack ||
    game.roll ||
    game.jumpCount ||
    game.fight ||
    game.speed > 0.25
  )
    return
  const age = openedFor(game, b)
  if (age < 0 || age >= 1.87) return
  const x = b.x - s.x,
    z = b.z - s.z,
    dist = Math.hypot(x, z)
  if (dist > 1.55 || dist < 0.51) return
  const weight = smooth(age / 0.22) * smooth((1.87 - age) / 0.42)
  const lid = -lidAngle(game, b)
  const corner = clamp((-x * b.c + z * b.s) * 0.47 - 0.1, -0.39, 0.39)
  const edge = fromCase(b, corner, rim + 0.075 + 0.61 * sin(lid), hinge + 0.62 * cos(lid))
  const packet = lifted(age)
  const palm = fromCase(b, 0, packet.y - 0.104, packet.z)
  const follow = smooth((age - 0.38) / 0.44)
  const draw = smooth((age - 1.17) / 0.43)
  const aimX = (1 - follow) * edge.x + follow * palm.x - s.x,
    aimZ = (1 - follow) * edge.z + follow * palm.z - s.z
  const c = cos(s.heading),
    d = sin(s.heading)
  return {
    weight,
    x: -(c * aimX + d * aimZ) * (1 - draw) + 0.26 * draw,
    y: ((1 - follow) * edge.y + follow * palm.y - s.y) * (1 - draw) + 0.9 * draw,
    z: (d * aimX - c * aimZ) * (1 - draw) + 0.32 * draw,
    lean: clamp((dist - 0.5) * 1.5, 0.36, 1) * (1 - draw),
  }
}

export function seaChest(scene, b, key) {
  const g = group(scene, b.x, b.y, b.z)
  g.name = 'Sea chest · ' + b.id
  g.rotation.y = b.turn
  g.scale.setScalar(b.size)
  contact(g, 0.84).position.y = 0.042
  const { lid, clasp } = joinery(g)
  const chips = group(g)
  for (let j = 0; j < 9; j++)
    box(chips, j % 2 ? '#cb8d49' : '#ffd48c', 0, 0, 0, 0.012, 0.013, 0.021 + j * 0.004)
  let pack
  const stash = b.id === 'stash' || b.id === 'strongbox'
  return (game) => {
    const age = openedFor(game, b)
    const hit = game.caseHit
    const elapsed = hit?.box === b ? game.s.time - hit.at : 1
    lid.rotation.x = lidAngle(game, b)
    clasp.rotation.x =
      -1.83 * smooth(age / 0.17) +
      0.86 * smooth((age - 0.3) / 0.68) -
      (elapsed < 0.58 ? 0.97 * Math.exp(-elapsed * 6) * Math.abs(sin(elapsed * 31)) : 0)
    // Closed and already emptied chests need no draw calls for the cargo.
    const time = age - (stash ? 0.33 : 0)
    const show = time > 0.18 && time < 1.64
    if (show) {
      pack ??= contents(g, key, stash || game.openCase?.silver)
      const { y, z, raise, take } = lifted(time)
      const dx = game.s.x - b.x,
        dz = game.s.z - b.z
      const pull = stash ? 0 : (Math.min(0.73, 0.51 / Math.max(0.3, Math.hypot(dx, dz))) * take) / b.size
      pack.position.set((dx * b.c - dz * b.s) * pull, y, z + (dx * b.s + dz * b.c) * pull)
      pack.rotation.x = 0.22 * raise
      pack.scale.setScalar(0.96 * (1 - take))
    }
    if (pack) pack.visible = show
    chips.visible = elapsed >= 0 && elapsed < 0.38
    if (!chips.visible) return
    const { x, y, z } = hit.point,
      dx = x - b.x,
      dz = z - b.z
    chips.position.set((b.c * dx - b.s * dz) / b.size, (y - b.y) / b.size, (b.s * dx + b.c * dz) / b.size)
    chips.children.forEach((m, j) => {
      const k = elapsed,
        r = k * (0.45 + 0.12 * j)
      m.position.set(r * cos(j * 2.4), k * (1.3 + 0.18 * j - 5.7 * k), r * sin(j * 2.4))
      m.rotation.set(k * (16 + j), j + k * 22, j)
      m.scale.set(0.014, 0.014, 0.046).multiplyScalar(1 - smooth((k - 0.16) / 0.22))
    })
  }
}
