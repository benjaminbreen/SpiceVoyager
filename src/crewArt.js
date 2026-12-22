import { Vector3 } from 'three'
import { group, oval, rod, ring, box, bake, path } from './mesh.js'
import { appearance } from './appearance.js'
import { passer } from './citizen.js'
import { actors } from './factors.js'
import { women } from './company.js'
const { sin, cos, PI } = Math
const dark = '#301d22',
  cream = '#ffdfa4',
  glint = '#fffce5'
function eye(g, x, y, z, r) {
  oval(g, '#99562e', x, y, z, r, r, r * 0.76)
  oval(g, '#1f161b', x, y, z + 0.36 * r, r * 0.87, r * 0.99, r * 0.73)
  oval(g, glint, x - r * 0.26, y + r * 0.39, z + r * 0.96, r * 0.23)
}
function macaque(root, variant) {
  const fur = ['#935338', '#734331', '#ad7041'][variant % 3],
    pale = '#e0a868',
    face = '#de8862'
  const trunk = group(root, 0, 0.1),
    head = group(root, 0, 0.58, 0.065)
  oval(trunk, fur, 0, 0.19, 0, 0.183, 0.264, 0.165)
  oval(trunk, cream, 0, 0.19, 0.089, 0.139, 0.236, 0.102)
  oval(head, fur, 0, 0.02, 0, 0.211, 0.2, 0.19)
  oval(head, pale, 0, -0.035, 0.081, 0.192, 0.152, 0.138)
  oval(head, face, 0, -0.061, 0.139, 0.156, 0.129, 0.104)
  oval(head, '#eda276', 0, -0.091, 0.195, 0.107, 0.077, 0.073)
  for (const side of [-1, 1]) {
    oval(head, fur, side * 0.204, 0.008, 0, 0.082, 0.087, 0.044)
    oval(head, face, side * 0.211, 0.006, 0.031, 0.058, 0.065, 0.025)
    oval(head, cream, 0.077 * side, 0.026, 0.169, 0.099, 0.073, 0.045)
    eye(head, 0.076 * side, 0.019, 0.201, 0.039)
    oval(head, dark, 0.022 * side, -0.069, 0.263, 0.011, 0.007, 0.006)
    for (let k = 0; k < 4; k++)
      rod(
        head,
        k % 2 ? fur : pale,
        [0.166 * side, 0.036 - k * 0.026, 0.079],
        [(0.235 - k * 0.014) * side, -0.036 - k * 0.034, 0.115],
        0.035,
        0.003,
      )
    oval(trunk, fur, side * 0.151, 0.042, 0.042, 0.094, 0.125, 0.108)
    oval(trunk, dark, side * 0.151, -0.065, 0.14, 0.062, 0.033, 0.108)
  }
  path(
    head,
    dark,
    [
      [-0.054, -0.118, 0.248],
      [0, -0.129, 0.256],
      [0.054, -0.118, 0.248],
    ],
    0.005,
  )
  for (let n = -3; n <= 3; n++)
    rod(head, fur, [n * 0.029, 0.17, 0], [n * 0.037, 0.279 - 0.016 * Math.abs(n), -0.063], 0.043, 0.002)
  bake(trunk)
  bake(head)
  const tail = group(root, 0, 0.12, -0.14)
  path(
    tail,
    fur,
    [
      [0, 0, 0],
      [0.07, 0.07, -0.19],
      [0.24, 0.06, -0.25],
      [0.39, -0.03, -0.22],
      [0.5, -0.15, -0.17],
      [0.58, -0.27, -0.12],
      [0.68, -0.32, -0.05],
      [0.75, -0.26, -0.018],
    ],
    0.028,
  )
  bake(tail)
  const arms = [-1, 1].map((side) => {
    const a = group(root, side * 0.143, 0.427, 0.07)
    rod(a, fur, [0, 0, 0], [side * 0.07, -0.168, 0.051], 0.069, 0.051)
    rod(a, fur, [side * 0.07, -0.168, 0.051], [side * -0.087, -0.19, 0.187], 0.05, 0.031)
    oval(a, '#573124', side * -0.096, -0.185, 0.193, 0.048, 0.04, 0.031)
    for (let j = 0; j < 3; j++)
      rod(a, dark, [side * -0.1, -0.17 - j * 0.013, 0.209], [side * -0.142, -0.165 - j * 0.016, 0.214], 0.008)
    bake(a)
    return a
  })
  return (t) => {
    head.rotation.set(
      0.13 * sin(2 * t) - 0.13 * Math.max(0, sin(t * 4)),
      0.53 * sin(t * 1.6) + 0.1 * sin(t * 4),
      0.095 * sin(t * 3),
    )
    head.position.y = 0.58 + 0.015 * sin(t * 4)
    tail.rotation.set(0.1 * cos(t * 2), 0.32 * sin(t * 1.7), 0.19 * sin(t * 2.1))
    for (let j = 0; j < 2; j++) arms[j].rotation.x = -0.21 - 0.53 * Math.max(0, sin(2 * t + j * 0.46)) ** 4
  }
}
function parakeet(root, variant) {
  const lime = ['#94c942', '#7ebc50', '#add653'][variant % 3],
    turq = '#1a867e',
    leaf = '#338942'
  const chest = group(root, 0, 0.105),
    head = group(root, 0, 0.481, 0.06)
  oval(chest, lime, 0, 0.167, 0, 0.146, 0.23, 0.156).rotation.x = 0.28
  oval(chest, '#d2d959', 0, 0.142, 0.068, 0.113, 0.184, 0.09).rotation.x = 0.23
  for (let j = -3; j <= 3; j++) {
    const m = oval(
      chest,
      j % 2 ? turq : leaf,
      j * 0.024,
      -0.035,
      -0.237,
      0.033,
      0.319 - 0.035 * Math.abs(j),
      0.037,
    )
    m.rotation.x = 0.64
  }
  oval(head, lime, 0, 0.019, 0.006, 0.165, 0.164, 0.169)
  oval(head, '#b0de53', 0, 0.042, 0.067, 0.141, 0.129, 0.122)
  oval(head, '#d73e24', 0, -0.014, 0.177, 0.072, 0.064, 0.078)
  rod(head, '#972729', [0, -0.023, 0.22], [0, -0.103, 0.207], 0.043, 0.005)
  oval(head, dark, 0, -0.067, 0.172, 0.048, 0.032, 0.048)
  for (const side of [-1, 1]) {
    oval(head, cream, 0.096 * side, 0.039, 0.144, 0.044, 0.045, 0.028)
    eye(head, 0.097 * side, 0.041, 0.158, 0.027)
    path(
      head,
      dark,
      [
        [0, -0.052, 0.16],
        [0.099 * side, -0.104, 0.098],
        [0.142 * side, -0.092, -0.025],
      ],
      0.009,
    )
    rod(chest, '#82603c', [0.059 * side, 0.055, 0], [0.059 * side, -0.075, 0.024], 0.018)
    for (let j = -1; j <= 1; j++)
      rod(chest, dark, [0.059 * side, -0.067, 0], [0.059 * side + 0.027 * j, -0.085, 0.093], 0.012, 0.004)
  }
  ring(chest, '#d47452', 0, 0.26, 0.017, 0.139, 0.014).rotation.x = 1.63
  bake(chest)
  bake(head)
  const wings = [-1, 1].map((side) => {
    const a = group(root, side * 0.101, 0.374, -0.011)
    for (let j = 0; j < 8; j++) {
      const m = oval(
        a,
        [turq, '#204860', leaf, '#64aa38'][j % 4],
        0.038 * side,
        -0.132,
        0.049 - j * 0.019,
        0.042,
        0.17 + j * 0.01,
        0.034,
      )
      m.rotation.x = 0.36 + j * 0.07
    }
    oval(a, leaf, 0.048 * side, -0.052, -0.01, 0.052, 0.123, 0.11)
    bake(a)
    return a
  })
  return (t) => {
    head.rotation.set(0.1 + 0.28 * sin(t * 3), Math.tanh(3 * sin(1.61 * t)) * 0.67, 0.31 * sin(t * 2.2))
    const flap = Math.max(0, sin(t * 1.12)) ** 12
    wings.forEach((a, j) => (a.rotation.z = (j ? 1 : -1) * (0.085 + flap * (1.08 + 0.59 * sin(t * 31)))))
    root.position.y += 0.06 * flap
  }
}
// How someone in the crew looks, on deck and in a portrait.
export const lookOf = (p) =>
  p.look ??
  appearance(actors[p.key] ?? { ...p, model: women.has(p.name) ? 5 : p.port % 2 ? 4 : 6, load: 'none' })
export const beast = (root, p) => (p.role === 'monkey' ? macaque : parakeet)(root, p.port)
function friend(ship, p) {
  const key = p.key,
    animal = ['monkey', 'parrot'].includes(p.role)
  if (!animal) {
    const a = passer(ship, lookOf(p))
    let met
    return {
      root: a.root,
      dispose: a.dispose,
      key,
      move: (t, near, wave) =>
        a.move(
          t,
          0,
          0,
          near,
          0.23 * sin(t * 1.65),
          (r) => {
            r.spine.rotation.z += 0.045 * sin(t * 1.85)
            r.arms[0].upper.rotation.x -= 0.35 + 0.16 * sin(2.17 * t)
          },
          wave && t - (met ??= t) < 2.4 ? { greet: true } : null,
        ),
    }
  }
  const root = group(ship)
  const move = beast(root, p)
  return {
    root,
    move,
    key,
    dispose() {
      root.traverse((m) => m.geometry?.dispose())
      root.removeFromParent()
    },
  }
}
export function aboardView(ship) {
  const hands = []
  const fittings = group(ship)
  for (const side of [-1, 1]) {
    const z = side > 0 ? -1.73 : -0.88
    rod(fittings, '#532719', [side * 0.83, 0.63, z], [side * 0.83, 1.27, z], 0.065)
    rod(fittings, '#a8653e', [side * 0.83, 1.26, z - 0.15], [side * 0.83, 1.26, z + 0.15], 0.06)
    ring(fittings, '#d79643', side * 0.83, 1.12, z, 0.07, 0.014).rotation.x = PI * 0.5
  }
  bake(fittings)
  const locker = group(ship)
  box(locker, '#4b3222', 0.672, 0.89, -2.05, 0.49, 0.46, 0.98)
  for (const z of [-2.46, -1.64]) box(locker, '#b8844b', 0.672, 0.89, z, 0.505, 0.49, 0.067)
  for (let j = 0; j < 4; j++) oval(locker, '#469588', 0.672, 1.16, -2.38 + j * 0.21, 0.069, 0.11, 0.069)
  bake(locker)
  const gun = group(ship)
  rod(gun, '#633024', [0.86, 0.67, 1.02], [0.86, 1.05, 1.02], 0.06)
  rod(gun, '#433738', [0.86, 1.08, 1.02], [1.52, 1.14, 1.02], 0.084, 0.062)
  rod(gun, '#b48a57', [1.43, 1.13, 1.02], [1.52, 1.14, 1.02], 0.09, 0.09)
  bake(gun)
  return (game, s, cam, hero, t, dt) => {
    const deck = game.onDeck
    ship.userData.sail.visible = !deck
    ship.scale.x =
      s.ship.trade?.hullType === 'trader' ? 1.13 : s.ship.trade?.hullType === 'coaster' ? 0.94 : 1
    const crew = s.company?.crew ?? []
    const kit = s.ship.trade?.furniture
    fittings.visible = !!s.company
    gun.visible = kit === 'gun'
    locker.visible = kit === 'cabinet'
    for (let j = 0; j < 2; j++) {
      const p = deck?.guest
        ? j === 0
          ? deck.guest
          : null
        : (crew[j] ?? deck?.visitors?.[j - Math.min(j, crew.length)])
      if (hands[j]?.key !== p?.key) {
        hands[j]?.dispose()
        hands[j] = p ? friend(ship, p) : null
      }
      const a = hands[j]
      if (!a) continue
      const side = j === 0 ? 1 : -1
      const far = s.port >= 0 && Math.hypot(s.x - ship.position.x, s.z - ship.position.z) > 24
      a.root.visible =
        !!deck || s.port < 0 || (!far && (p.role === 'monkey' || p.role === 'parrot' || p.port !== s.port))
      if (!a.root.visible) continue
      const pet = p.role === 'monkey' || p.role === 'parrot'
      if (pet) a.root.position.set(0.83 * side, 1.31, side > 0 ? -1.73 : -0.88)
      else
        a.root.position.set(
          deck?.guest ? 0.77 : 0.57 * side,
          0.67,
          deck?.guest ? 0.025 : side > 0 ? -1.92 : -0.76,
        )
      a.root.rotation.y = pet ? 1.82 * side : 2.41 * side
      if (deck) a.root.rotation.y = deck.guest ? 1.25 : side > 0 ? 0.98 : 1.52
      a.root.scale.setScalar(pet ? 1 : 0.93)
      a.move(
        t + j * 2.34,
        !!deck || s.port < 0 || Math.hypot(s.x - ship.position.x, s.z - ship.position.z) < 13,
        !!deck?.visitors,
      )
    }
    if (!deck) return
    const close = !!deck.guest
    const pet = close && ['monkey', 'parrot'].includes(deck.guest.role)
    const portrait = cam.aspect < 1.1
    const step = deck.step || 0
    const last = deck.z
    deck.z = Math.max(
      -2.07,
      Math.min(
        0.56,
        last + Math.sign(step) * Math.min(dt * 2.25, deck.goal != null ? Math.abs(deck.goal - last) : 10),
      ),
    )
    deck.stride += Math.abs(last - deck.z) * 3.5
    if (step) deck.face = step > 0 ? 0 : PI
    hero.actor.visible = !close
    if (!close) {
      hero.actor.position.set(-0.14, 0.656, deck.z).applyQuaternion(ship.quaternion).add(ship.position)
      hero.actor.quaternion.copy(ship.quaternion)
      hero.actor.rotateY(deck.face)
      hero.animate(t, deck.stride, Math.abs(last - deck.z) > 0.0001 ? 0.54 : 0)
    }
    const aim = new Vector3(
      close ? 0.8 : 0,
      pet ? 1.66 : 1.55,
      pet ? -1.73 : close ? 0 : -0.76 + deck.z * 0.24,
    )
    const range = pet ? 1.85 : close ? 4.0 : 6.25
    const eye = aim.clone().add(new Vector3(range, range * 0.32, range * (close ? 0.35 : 0.51)))
    eye.applyQuaternion(ship.quaternion).add(ship.position)
    aim.applyQuaternion(ship.quaternion).add(ship.position)
    cam.position.copy(eye)
    cam.lookAt(aim)
    cam.fov = portrait ? 54 : 40
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      portrait ? 0 : innerWidth * 0.19,
      portrait ? innerHeight * 0.19 : 0,
      innerWidth,
      innerHeight,
    )
    cam.updateProjectionMatrix()
  }
}
