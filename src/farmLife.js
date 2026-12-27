import { passing } from './citizen.js'
import { group, rod, oval, box, cyl, lathe, path, cloth } from './mesh.js'
import { portPlan } from './portPlan.js'
import { fieldJobs } from './countryWork.js'
import { smooth } from './coasts.js'
import { bindWorker } from './workerSkin.js'
import { worker } from './streetHands.js'
import { contact } from './cargo.js'
import { wayside } from './wayside.js'
import { skidArt } from './skidArt.js'
import { flock } from './flock.js'
import { fieldPosition } from './farmRoutes.js'
import { load, carry } from './farmLoads.js'

const { sin, cos, hypot, max, min } = Math
const wood = '#80432a',
  straw = '#d6a451',
  iron = '#4c514e',
  lightIron = '#bec7b0',
  white = '#fff3cc'
const sides = [-1, 1]
function crook({ joint, root }) {
  const staff = joint(root)
  rod(staff, wood, [0, 0, 0], [0, 1.63, 0], 0.026, 0.019)
  path(
    staff,
    wood,
    [
      [0, 1.61, 0],
      [0, 1.68, 0.04],
      [0, 1.69, 0.105],
      [0, 1.64, 0.16],
      [0, 1.57, 0.14],
    ],
    0.019,
  )
  for (let j = 0; j < 5; j++)
    cyl(staff, j % 2 ? '#9b642f' : straw, 0, 1.28 + 0.026 * j, 0, 0.027, 0.027, 0.026)
  return (t, p) => {
    const swing = p.pace * sin(p.phase),
      chase = p.chase || 0
    const age = p.signal ?? -1
    const signal = age >= 0 && age < 1.83 ? sin((Math.PI * age) / 1.83) : 0
    const call = age >= 0 && age < 0.95 ? sin((Math.PI * age) / 0.95) ** 2 : 0
    const wave = age >= 0.65 && age < 1.83 ? sin((Math.PI * (age - 0.65)) / 1.18) ** 2 : 0
    const a = 0.115 + 0.153 * sin(t * 0.77) - 0.23 * swing + chase * 0.37
    const lift = 0.1 * p.pace + 0.042 * swing + 0.22 * chase + 0.14 * signal
    staff.position.set(0.32, lift, 0.29)
    staff.rotation.x = a
    const scan = sin(t * 0.816)
    return {
      hands: [
        [
          -0.238 - chase * 0.21 + 0.15 * call - 0.275 * wave,
          0.917 + chase * (0.41 + 0.19 * sin(t * 7)) + 0.55 * call + 0.39 * wave,
          0.177 + 0.223 * swing * (1 - signal) + chase * 0.19 + 0.21 * wave,
        ],
        [0.32, lift + 1.12 * cos(a), 0.29 + 1.12 * sin(a)],
      ],
      turn: scan * (0.85 - 0.55 * chase) * (1 - signal) + signal * (p.signalSide ?? 0) * 1.04,
      bend: 0.235 * chase,
      nod: 0.239 - 0.176 * cos(t * 0.92) - 0.36 * call,
    }
  }
}
function dig({ joint, root }, kind) {
  const salt = kind === 'salt'
  const tool = joint(root)
  rod(tool, wood, [0, 0, -0.29], [0, 0, 1.01], 0.023, 0.021)
  if (salt) {
    box(tool, '#ba8153', 0, -0.034, 1.018, 0.71, 0.096, 0.048)
    for (const s of sides) rod(tool, wood, [0, 0, 0.67], [s * 0.245, 0, 1], 0.016)
    for (let j = 0; j < 12; j++)
      oval(
        root,
        j % 2 ? white : '#fae6df',
        -0.32 + 0.056 * j,
        0.034,
        0.94 + 0.102 * cos(j),
        0.088,
        0.081,
        0.146,
        true,
      )
  } else {
    box(tool, iron, 0, -0.062, 1, 0.155, 0.191, 0.035).rotation.x = -0.47
    box(tool, lightIron, 0, -0.145, 1.042, 0.156, 0.034, 0.039).rotation.x = -0.47
  }
  return (t) => {
    const a = t * (salt ? 2.37 : 2.96),
      f = (1 + sin(a)) * 0.5
    const reach = 0.24 + 0.195 * f
    const bend = 0.33 + 0.296 * f
    const h = 0.876 - 0.177 * f
    const lift = (salt ? 0.152 : 0.58) * max(0, cos(a))
    const pitch = Math.asin(h - (salt ? 0.052 : 0.131)) - lift
    tool.position.set(0.079, h, reach)
    tool.rotation.set(pitch, -0.318, 0, 'YXZ')
    const grip = (d) => [
      0.079 - sin(0.318) * d * cos(pitch),
      h - d * sin(pitch),
      reach + cos(0.318) * d * cos(pitch),
    ]
    return { hands: [grip(0.253), grip(-0.119)], bend, turn: -0.15, nod: 0.164 - 0.15 * f, drop: 0.094 * f }
  }
}
function gather({ root, joint }, fruit) {
  const basket = group(root, -0.317, 0, 0.26)
  lathe(
    basket,
    '#a5682f',
    0,
    0,
    0,
    [
      [0, 0],
      [0.168, 0.01],
      [0.264, 0.4],
      [0.237, 0.4],
      [0.16, 0.06],
    ],
    12,
  )
  for (let j = 0; j < 8; j++) {
    const r = 0.176 + j * 0.013
    cyl(basket, j % 2 ? straw : '#e5bb71', 0, 0.056 + j * 0.049, 0, r + 0.003, r, 0.018)
  }
  const produce = (g, x, y, z, n) => {
    oval(g, fruit ? (n % 2 ? '#f78b1e' : '#ffb12c') : white, x, y, z, 0.064, 0.066, 0.063)
    if (fruit) oval(g, '#528a36', x + 0.025, y + 0.068, z, 0.043, 0.013, 0.02)
    else oval(g, '#fff9e8', x + 0.045, y + 0.012, z + 0.031, 0.042)
  }
  for (let j = 0; j < 12; j++)
    produce(basket, 0.176 * sin(j * 2.4), 0.384 + 0.046 * cos(j), 0.173 * cos(j * 2.4), j)
  produce(basket, 0, 0.396, 0, 1)
  const pick = joint(root)
  produce(pick, 0, 0, 0, 0)
  if (fruit) {
    rod(root, wood, [0.83, 0, 0.8], [0.71, 1.77, 0.68], 0.079, 0.038)
    rod(root, wood, [0.71, 1.56, 0.68], [0.217, 1.29, 0.536], 0.038, 0.013)
  }
  for (let j = 0; j < 6; j++) {
    const x = 0.438 + 0.19 * cos(j * 2.39),
      y = (fruit ? 1.56 : 0.633) + 0.154 * sin(j * 2.39)
    if (!fruit) rod(root, '#698438', [0.418, 0, 0.68], [x, y, 0.69], 0.02, 0.008)
    oval(root, j % 2 ? '#47742b' : '#659134', x, y, 0.683, 0.143, 0.056, 0.084).rotation.z = j
    produce(root, x, y - 0.03, 0.563, j)
  }
  return (t) => {
    const phase = t * 2.42,
      f = 0.5 - 0.5 * cos(phase)
    const carry = sin(phase) > 0
    const high = fruit ? 1.32 : 0.566
    const h = high * (1 - f) + 0.565 * f + 0.225 * absSin(phase)
    const x = 0.231 - 0.479 * f,
      z = 0.455 - 0.167 * f
    pick.position.set(x, h - 0.045, z + 0.038)
    pick.scale.setScalar(carry ? 1 : 0.001)
    return {
      hands: [
        [-0.29, 0.541, 0.268],
        [x, h, z],
      ],
      bend: fruit ? 0.18 + 0.47 * f : 0.671,
      drop: fruit ? 0.19 * f : 0.18,
      turn: 0.49 - 0.97 * f,
      nod: fruit ? -0.167 + 0.29 * f : 0.254,
    }
  }
}
const absSin = (t) => sin(t) ** 2
function plant({ root, joint }) {
  const bunch = joint(root),
    sprig = joint(root)
  for (const g of [bunch, sprig]) {
    const n = g === bunch ? 23 : 6
    for (let k = 0; k < n; k++) {
      const dx = k * 0.002
      rod(
        g,
        k % 2 ? '#92ad31' : '#479336',
        [dx, -0.059, 0],
        [0.101 * sin(k), 0.207 + 0.11 * cos(4 * k), 0.119 * cos(k)],
        0.011,
        0.002,
        4,
      )
      rod(g, '#e2c588', [dx, 0, 0], [dx, -0.132, 0.027 * cos(k)], 0.008, 0.002, 4)
    }
    cyl(g, straw, 0, 0.022, 0, 0.059, 0.049, 0.049)
  }
  return (t) => {
    const f = 0.5 - 0.5 * cos(2.97 * t)
    const y = 0.634 - 0.461 * f,
      x = -0.08 + 0.294 * f,
      z = 0.393 + 0.124 * f
    bunch.position.set(-0.169, 0.574, 0.365)
    sprig.position.set(x, y, z)
    sprig.scale.setScalar(sin(2.97 * t) > 0 ? 1 : 0.001)
    bunch.rotation.z = 0.81
    return {
      hands: [
        [-0.166, 0.612, 0.35],
        [x, y + 0.033, z],
      ],
      bend: 0.709 + 0.47 * f,
      drop: 0.217 + 0.209 * f,
      nod: 0.09 - 0.285 * f,
      turn: 0.37 * f - 0.187,
    }
  }
}
function cut({ root, joint }, cane) {
  const blade = joint(root)
  rod(blade, wood, [0, 0, -0.107], [0, 0, 0.116], 0.024)
  if (cane) {
    box(blade, iron, 0, 0, 0.342, 0.032, 0.086, 0.491)
    box(blade, lightIron, -0.011, -0.04, 0.35, 0.02, 0.018, 0.48)
  } else {
    path(
      blade,
      iron,
      [
        [0, 0, 0.084],
        [0, 0.037, 0.235],
        [0, 0.012, 0.312],
        [0, -0.104, 0.372],
        [0, -0.213, 0.292],
      ],
      0.024,
    )
  }
  const reeds = joint(root, -0.076, 0, 0.646)
  for (let j = 0; j < 6; j++) {
    const x = 0.056 * cos(j * 2.4),
      z = 0.061 * sin(j * 2.4),
      h = (cane ? 2.06 : 0.953) + 0.123 * cos(j)
    const tint = cane ? (j % 2 ? '#89a535' : '#b88e38') : straw
    rod(reeds, tint, [x, 0, z], [x * 1.65, h, z * 2.1], cane ? 0.026 : 0.009, cane ? 0.021 : 0.005, 6)
    if (cane)
      for (let k = 0; k < 5; k++)
        cyl(reeds, '#635122', x * (1 + 0.12 * k), 0.36 * k, z * (1 + 0.19 * k), 0.029, 0.029, 0.024, 6)
    else oval(reeds, '#dfac43', x * 1.65, h, z * 2.1, 0.03, 0.105, 0.029)
    rod(
      root,
      tint,
      [-0.445, 0.019 + j * 0.014, -0.414],
      [-0.624, 0.039 + j * 0.014, cane ? 1.261 : 0.674],
      0.025,
    )
  }
  return (t) => {
    const f = (1 + sin(t * 3.45)) * 0.5
    const x = 0.358 - 0.226 * f,
      y = 0.755 - 0.384 * f,
      z = 0.228 + 0.145 * f
    blade.position.set(x, y, z)
    blade.rotation.set(-0.176 + 0.72 * f, 0.682 - 1.46 * f, 0, 'YXZ')
    reeds.rotation.x = -0.122 - 0.138 * f
    reeds.rotation.z = 0.09 + 0.118 * f
    return {
      hands: [
        [-0.163, 0.724, 0.474],
        [x, y, z],
      ],
      bend: 0.48 + 0.523 * f,
      drop: 0.142 + 0.121 * f,
      nod: 0.124 - 0.194 * f,
    }
  }
}
function wash({ root, joint }) {
  oval(root, '#876552', 0, 0.064, 0.548, 0.568, 0.182, 0.36, true)
  const sheet = joint(root)
  for (let k = 0; k < 10; k++) {
    const point = (n, j) => [(n - 5) * 0.053, j * 0.51 + 0.023 * cos(n * 1.759), 0.03 * sin(n * 2.3)]
    for (const [a, b, c] of [
      [0, 0.794, white],
      [0.794, 0.862, '#a7432b'],
      [0.862, 1, '#eac087'],
    ])
      cloth(
        sheet,
        c,
        [point(k, a), point(k + 1, a), point(k + 1, b), point(k, b)],
        [
          [0, 1, 2],
          [0, 2, 3],
        ],
      )
  }
  return (t) => {
    const f = (0.5 + 0.5 * sin(3.738 * t)) ** 1.5,
      y = 0.347 + 0.876 * f,
      z = 0.439 - 0.127 * f
    sheet.position.set(0, y, z)
    sheet.rotation.x = 1.67 + 1.59 * f
    return {
      hands: sides.map((s) => [s * 0.225, y, z]),
      drop: 0.25 * (1 - f),
      bend: 0.991 - 0.954 * f,
      nod: 0.189 * f - 0.117,
    }
  }
}
function draw({ root, joint }) {
  const jar = joint(root)
  lathe(
    jar,
    '#b94f28',
    0,
    0,
    0,
    [
      [0.059, -0.281],
      [0.195, -0.173],
      [0.174, -0.01],
      [0.085, 0.073],
      [0.122, 0.096],
      [0.122, 0.122],
      [0.073, 0.115],
      [0.072, 0.039],
    ],
    14,
  )
  for (const y of [-0.143, -0.095]) cyl(jar, straw, 0, y, 0, 0.195, 0.197, 0.021)
  return (t) => {
    const f = (1 + sin(t * 2.12)) * 0.5
    const y = 0.635 + 0.621 * f,
      z = 0.319 + 0.083 * f
    jar.position.set(0, y, z)
    jar.rotation.x = 0.456 * f
    return {
      hands: sides.map((s) => [s * 0.171, y - 0.018, z]),
      bend: 0.604 - 0.517 * f,
      drop: 0.073 * (1 - f),
      nod: 0.185,
    }
  }
}
function work(stage, kind) {
  switch (kind) {
    case 'goat':
    case 'sheep':
      return crook(stage)
    case 'cotton':
    case 'orange':
      return gather(stage, kind === 'orange')
    case 'rice':
      return plant(stage)
    case 'cane':
    case 'grain':
      return cut(stage, kind === 'cane')
    case 'well':
      return draw(stage)
    case 'wash':
      return wash(stage)
    default:
      return dig(stage, kind)
  }
}
function recoverLoad(t, a) {
  const age = t - a.at
  const jolt = Math.max(0, sin(Math.PI * Math.min(1, age / 0.77))) ** 0.7
  const down = a.bend
  const scan = sin(2.7 * age) * (1 - down)
  const full = a.basket != null || a.recovered > 0
  const reach = down > 0.001 || jolt > 0.001
  const settle = full && a.ready != null ? smooth(0, 0.7, t - a.ready) : 0
  return {
    bend: 0.13 + 0.94 * down - 0.39 * jolt,
    drop: 0.34 * down + 0.11 * jolt,
    turn: 0.37 * scan,
    nod: 0.3 - 0.42 * jolt - 0.18 * down,
    kick: 0.54 * jolt,
    hands: [
      full
        ? [-0.307 + 0.081 * settle, 0.97 - 0.37 * down, 0.337 + 0.05 * settle]
        : reach && [-0.27 - 0.31 * jolt, 0.91 + 0.47 * jolt - 0.36 * down, 0.16 + 0.14 * down + 0.11 * jolt],
      settle
        ? [0.26, 0.76 + 0.21 * settle, 0.13 + 0.26 * settle]
        : reach && [
            0.24 + 0.36 * jolt - 0.15 * down,
            0.81 + 0.51 * jolt - 0.71 * down,
            0.27 + 0.28 * down + 0.11 * jolt,
          ],
    ],
  }
}

function build(scene, q, moving) {
  const root = group(scene)
  passing.add(root)
  root.name = q.craft
  root.userData.street = true
  root.userData.fieldWorker = q.worker
  const joints = [root]
  const stage = {
    root,
    joints,
    country: true,
    joint(...args) {
      const o = group(...args)
      joints.push(o)
      return o
    },
  }
  const pose = worker(stage, q.i, q.name, q.model)
  const animate = moving ? null : work(stage, q.kind)
  const body = group(root)
  const release = bindWorker({ actor: root, rig: { body } }, joints)
  for (const o of body.children) o.boundingSphere.radius = 2.6
  const shadow = contact(root, 0.653)
  shadow.position.y = 0.029

  const animals = q.herd ? flock(scene, q) : []
  return {
    moving,
    show(t, s, visible, light, p, parcel) {
      root.visible = visible
      for (const [n, a] of animals.entries()) {
        // One animal remains with the provisioner after the sale.
        a.root.visible =
          visible &&
          (p.mode === 'roundup' ? n < p.animals.length : !p.run || n < 3 - Number(p.mode === 'return'))
        if (a.root.visible) a.step(t, s, light, p)
      }
      if (!visible) return
      root.position.set(p.x, p.y, p.z)
      root.rotation.y = p.yaw
      const action = p.spill
        ? recoverLoad(t, p.spill)
        : moving
          ? p.run.loss === 2
            ? {}
            : carry(parcel, p, p.stall, t)
          : animate(t + q.x * 0.031, p)
      root.userData.handsFull = !!p.spill || (moving && !!action.hands) || p.mode === 'roundup'
      root.rotation.z = 0
      if (p.brush) {
        const lean = p.brush
        root.rotation.z = -0.084 * lean
        root.position.x += cos(p.yaw) * 0.127 * lean
        root.position.z -= sin(p.yaw) * 0.127 * lean
        parcel.position.x += cos(p.yaw) * 0.2 * lean
        parcel.position.z -= sin(p.yaw) * 0.2 * lean
        parcel.position.y += 0.061 * Math.abs(lean)
        parcel.rotation.z -= lean * 0.195
        action.turn = -0.58 * lean
        action.nod = 0.16
      }
      pose(t, p.phase, p.pace, action)
    },
    dispose() {
      passing.delete(root)
      release()
      shadow.geometry.dispose()
      shadow.material.dispose()
      for (const a of animals) a.dispose()
    },
  }
}
export function farmLife(view, scene, game, light, wide, hidden) {
  const s = game.s
  const i = s.port
  if (view.fields?.i !== i || view.fields.scene !== scene) {
    view.fields?.cast.forEach((w) => w.dispose())
    view.fields?.loads.forEach((g) => {
      g.removeFromParent()
      for (const m of g.children) m.geometry.dispose()
    })
    view.fields = { i, scene, cast: new Map(), loads: new Map() }
  }
  wayside(view, scene, game, light, wide, hidden)
  if (i < 0) return
  skidArt(view, scene, game, light, wide, hidden)
  const { cast, loads } = view.fields
  const active = !hidden && !game.dialog && !game.yard && !s.wild && !s.room && !s.skiff
  for (const q of fieldJobs(i)) {
    const p = active && fieldPosition(q, s)
    const here = p && p.country === !!s.country
    const watching = game.atBench === q
    const nearby = (at) => wide < 0.68 && hypot(at.x - s.x, at.z - s.z) < (light ? 23 : 54)
    const visible = !!here && (watching || nearby(p))
    const moving = !!p?.run && !q.herd
    let g = loads.get(q)
    const delivered =
      moving && !s.country && p.mode === 'return' && p.lane.length - p.d < 22 && nearby(p.stall) && !p.country
    const carrying = moving && !p.spill && p.run.loss !== 2
    if (carrying && (visible || delivered) && (!g || g.userData.partial !== !!p.run.loss)) {
      if (g) {
        g.removeFromParent()
        for (const m of g.children) m.geometry.dispose()
      }
      loads.set(q, (g = load(scene, p.run.cargo, !!p.run.loss)))
    }
    const brush = game.brush
    if (
      carrying &&
      visible &&
      p.mode === 'outbound' &&
      brush?.port === i &&
      brush.worker === q.worker &&
      s.time - brush.at < 0.78
    )
      p.brush = brush.side * sin((Math.PI * (s.time - brush.at)) / 0.78)
    if (g) {
      g.visible = !!(carrying && (delivered || (visible && p.mode !== 'return')))
      if (carrying && delivered && !visible) carry(g, p, p.stall, s.time)
    }
    if (visible && cast.get(q)?.moving !== moving) {
      cast.get(q)?.dispose()
      cast.set(q, build(scene, q, moving))
    }
    const call = visible && q.herd && !p.animals && game.herdCalls?.get(q)
    if (call && s.time - call.at < 1.83) {
      p.signal = s.time - call.at
      p.signalSide = call.side
    }
    cast.get(q)?.show(s.time, s, visible, light, p, g)
  }
}

// In narrow streets pull the eye around towards the line of travel before
// the side view would pass through a wall. A little extra height keeps the
// flock in sight behind its shepherd.
function roadView(q, p, x, z, angle, r, last, t) {
  const plan = portPlan(q.i, p.country)
  const clear = (a, reach) => {
    const dx = sin(a),
      dz = cos(a)
    for (let d = reach; d > 0.52; d -= 0.36) {
      const u = x + d * dx,
        v = z + d * dz
      if ((!plan.free(u, v) || plan.veiled?.(u, v)) && plan.distance(u, v) > 1.15) return false
    }
    return true
  }
  const side = angle - p.yaw
  for (const reach of [r, r * 0.8, r * 0.62]) {
    for (const k of [1, 0.78, 0.56, 0.34, 0.12, 0, -0.34, -0.65, -1]) {
      const a = p.yaw + side * k
      if (!clear(a, reach)) continue
      const eye = { q, t, a, r: reach, rise: (1 - Math.abs(k)) * (q.herd ? 1.05 : 0.6) }
      if (last?.q === q && t >= last.t && t - last.t < 0.15) {
        const amt = Math.exp(-9 * (t - last.t))
        const turn = last.a - a
        const mix = a + amt * Math.atan2(sin(turn), cos(turn))
        const range = reach + amt * (last.r - reach)
        if (clear(mix, range)) {
          eye.a = mix
          eye.r = range
          eye.rise += amt * (last.rise - eye.rise)
        }
      }
      return eye
    }
  }
  return { a: angle, r: r * 0.58, rise: 0.8 }
}

export function fieldView(cam, game) {
  const q = game.atBench
  const p = fieldPosition(q, game.s)
  if (p && p.mode !== 'work' && p.country === !!game.s.country) {
    cam.userData.fieldFocus = p
    const remaining = p.lane && !p.country ? p.lane.length - p.d : Infinity
    const market = 1 - smooth(0, 3.6, remaining)
    const atStall = q.i === 1 ? -0.77 : q.i >= 3 ? -1.11 : 1.39
    // Sight along the street past the tower at Lahari Bandar and under
    // the overhanging roofs on Mombasa's waterfront.
    const narrow =
      q.i === 2 ? 1 - smooth(13, 22, remaining) : q.i === 4 && !p.country ? 1 - smooth(-9, -5, p.x) : 0
    const side = q.herd ? (p.run ? -0.95 : 1.13) : 0.78
    const angle = side * (1 - narrow) + 0.2 * narrow
    let a = p.yaw + angle * (1 - market) + atStall * market + 0.088 * sin(0.84 * game.s.time)
    let r = (q.herd ? 5.19 - (p.run ? 0.97 : 0) : 3.34) * max(1, 0.95 / cam.aspect)
    const step = q.herd ? -1.09 : 0.176
    const x = p.x + step * sin(p.yaw),
      z = p.z + step * cos(p.yaw)
    let rise = narrow
    if (q.i >= 3 && p.run) {
      const eye = roadView(q, p, x, z, a, r, cam.userData.roadEye, game.s.time)
      cam.userData.roadEye = eye
      a = eye.a
      r = eye.r
      rise = max(narrow * 0.63, eye.rise)
    }
    cam.position.set(x + r * sin(a), p.y + (q.herd ? 1.935 : 1.345) + 0.42 * market + rise, z + r * cos(a))
    cam.lookAt(x, p.y + (q.herd ? 0.675 : 0.89), z)
    cam.fov = 47
    cam.far = game.s.port === 1 ? 39 : 74
    cam.updateProjectionMatrix()
    return
  }
  const offset = q.herd
    ? q.i === 4 || q.i === 10
      ? -0.39
      : 0.165
    : {
        salt: 0.99,
        rice: q.i === 1 ? 1.14 : -1.04,
        cane: -0.919,
        grain: 0.94,
        well: 1.895,
        wash: -1.08,
        banana: 0.92,
        millet: 0.914,
        orange: -0.659,
        cotton: 0.693,
        falaj: -1.06,
      }[q.kind]
  const a = q.yaw + offset + 0.143 * sin(0.69 * game.s.time)
  const size = max(1, 0.88 / cam.aspect)
  const r = (q.herd ? 5.1 : q.kind === 'rice' ? 2.39 : 3.02) * size
  const x = q.x + (q.herd ? (q.herd.x - q.x) * 0.49 : 0.218 * sin(q.yaw)),
    z = q.z + (q.herd ? (q.herd.z - q.z) * 0.49 : 0.218 * cos(q.yaw))
  cam.position.set(x + r * sin(a), q.y + (q.herd ? 1.61 : q.kind === 'rice' ? 1.05 : 1.26), z + r * cos(a))
  cam.lookAt(x, q.y + (q.kind === 'rice' ? 0.66 : q.herd ? 0.776 : 0.827), z)
  cam.fov = 47
  cam.far = game.s.port === 1 ? 39 : 88
  cam.updateProjectionMatrix()
}
