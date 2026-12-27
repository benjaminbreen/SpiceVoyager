// Everything loose that can be shoved, knocked over, stacked or broken, as solid
// bodies. The record in the save is what counts: { kind, x, y, z, vx, vy, vz }
// with a turn `q` once a thing has tipped and a spin `w` while it moves. A body
// is made when something wakes and dropped when all near it lies still.
import {
  World,
  Body,
  Box,
  Sphere,
  Cylinder,
  Plane,
  Vec3,
  Quaternion,
  Material,
  ContactMaterial,
  Broadphase,
} from 'cannon-es'

const { abs, sin, cos, hypot, max, min, sqrt, sign } = Math
export const GRAVITY = 15
const STEP = 1 / 120

// half    half its size along each of its own axes, in metres
// r       how far it keeps from a wall or a hand
// form    ball, box, drum (a cask on its side), pot (a belly on a foot), tub
// mass    kg, as it stands filled
// grip    against the ground. roll: what slows it as it rolls
// fragile the speed of a knock that breaks it. breaks: what is left, how many
// still   lies where it fell, underfoot
export const shapes = {
  barrel: { form: 'drum', half: [0.56, 0.48, 0.48], r: 0.48, mass: 88, grip: 0.45, bounce: 0.24, roll: 0.5 },
  keg: { form: 'drum', half: [0.36, 0.31, 0.31], r: 0.31, mass: 21, grip: 0.45, bounce: 0.24, roll: 0.5 },
  rock: { form: 'ball', half: [0.55, 0.55, 0.55], r: 0.55, mass: 106, grip: 0.6, bounce: 0.17, roll: 0.5 },
  stone: { form: 'ball', half: [0.229, 0.229, 0.229], r: 0.229, mass: 9, grip: 0.6, bounce: 0.26, roll: 0.6 },
  coconut: {
    form: 'ball',
    half: [0.175, 0.175, 0.175],
    r: 0.175,
    mass: 2.3,
    grip: 0.5,
    bounce: 0.46,
    roll: 0.9,
  },
  jar: { form: 'pot', half: [0.285, 0.29, 0.285], r: 0.29, mass: 11, grip: 0.5, bounce: 0.12, roll: 2 },
  pot: { form: 'pot', half: [0.48, 0.5, 0.48], r: 0.48, mass: 46, grip: 0.55, bounce: 0.1, roll: 1.8 },
  sack: {
    form: 'tub',
    half: [0.45, 0.48, 0.45],
    r: 0.45,
    mass: 52,
    grip: 0.8,
    bounce: 0.02,
    roll: 3.4,
    foot: 0.92,
  },
  basket: {
    form: 'tub',
    half: [0.32, 0.3, 0.32],
    r: 0.32,
    mass: 13,
    grip: 0.6,
    bounce: 0.1,
    roll: 1.6,
    foot: 0.74,
  },
  coil: { form: 'tub', half: [0.28, 0.115, 0.28], r: 0.28, mass: 9, grip: 0.8, bounce: 0.02, roll: 1.8 },
  heap: {
    form: 'tub',
    half: [0.33, 0.17, 0.33],
    r: 0.33,
    mass: 15,
    grip: 0.6,
    bounce: 0.05,
    roll: 2.4,
    foot: 0.74,
  },
  tray: {
    form: 'tub',
    half: [0.33, 0.12, 0.33],
    r: 0.33,
    mass: 1.6,
    grip: 0.5,
    bounce: 0.2,
    roll: 1.2,
    foot: 0.74,
  },
  melon: { form: 'ball', half: [0.24, 0.24, 0.24], r: 0.24, mass: 5, grip: 0.6, bounce: 0.22, roll: 0.9 },
  crate: {
    form: 'box',
    outside: [0.43, 0.4575, 0.4575],
    half: [0.43, 0.43, 0.43],
    r: 0.43,
    mass: 54,
    grip: 0.5,
    bounce: 0.12,
  },
  bale: {
    form: 'box',
    corner: 0.098,
    half: [0.72, 0.315, 0.57],
    r: 0.64,
    mass: 84,
    grip: 0.65,
    bounce: 0.02,
  },
  cloth: { form: 'box', half: [0.245, 0.085, 0.445], r: 0.33, mass: 5, grip: 0.75, bounce: 0.01 },
  // The grower's load comes apart into individual pieces. Its empty basket
  // tips more readily than a full store basket, and the cloth settles flat.
  farmBasket: {
    form: 'tub',
    half: [0.263, 0.132, 0.263],
    r: 0.263,
    mass: 0.62,
    grip: 0.61,
    bounce: 0.22,
    roll: 1.8,
    foot: 0.67,
    float: true,
  },
  orange: {
    form: 'ball',
    half: [0.085, 0.085, 0.085],
    r: 0.085,
    mass: 0.245,
    grip: 0.57,
    bounce: 0.39,
    roll: 1.56,
    float: true,
  },
  dateBunch: {
    form: 'ball',
    half: [0.082, 0.082, 0.082],
    r: 0.082,
    mass: 0.19,
    grip: 0.61,
    bounce: 0.17,
    roll: 2.55,
  },
  cottonBoll: {
    form: 'ball',
    half: [0.094, 0.094, 0.094],
    r: 0.094,
    mass: 0.043,
    grip: 0.85,
    bounce: 0.03,
    roll: 4,
    float: true,
    drag: 0.73,
  },
  banana: {
    form: 'box',
    half: [0.139, 0.054, 0.05],
    r: 0.102,
    mass: 0.2,
    grip: 0.65,
    bounce: 0.14,
    float: true,
  },
  saltChunk: { form: 'box', half: [0.077, 0.051, 0.069], r: 0.074, mass: 0.65, grip: 0.69, bounce: 0.21 },
  grain: {
    form: 'box',
    half: [0.109, 0.024, 0.092],
    r: 0.093,
    mass: 0.71,
    grip: 0.93,
    bounce: 0.025,
    drag: 0.51,
    still: true,
  },
  stalk: {
    form: 'drum',
    half: [0.569, 0.037, 0.037],
    r: 0.048,
    mass: 0.71,
    grip: 0.58,
    bounce: 0.19,
    roll: 1.7,
    float: true,
    shaft: true,
  },
  fold: {
    form: 'box',
    half: [0.242, 0.034, 0.168],
    r: 0.212,
    mass: 0.88,
    grip: 0.78,
    bounce: 0.019,
    drag: 0.46,
  },
  waterJar: {
    form: 'pot',
    half: [0.194, 0.234, 0.194],
    r: 0.194,
    mass: 8.6,
    grip: 0.54,
    bounce: 0.15,
    roll: 2.4,
    fragile: 7.3,
    breaks: ['sherd', 7],
  },
  sherd: { form: 'box', half: [0.13, 0.022, 0.1], r: 0.1, mass: 0.6, grip: 0.7, bounce: 0.2, litter: true },
  spill: {
    form: 'box',
    half: [0.36, 0.03, 0.36],
    r: 0.2,
    mass: 9,
    grip: 1.6,
    bounce: 0,
    litter: true,
    still: true,
  },
  board: { form: 'box', half: [0.4, 0.02, 0.07], r: 0.12, mass: 1.5, grip: 0.6, bounce: 0.15, litter: true },
}
for (const [kind, more] of Object.entries({
  barrel: { float: true },
  keg: { float: true, carry: true },
  stone: { carry: true },
  coconut: { float: true, carry: true },
  jar: { carry: true, fragile: 4, breaks: ['sherd', 6] },
  pot: { fragile: 4.4, breaks: ['sherd', 11] },
  crate: { float: true, fragile: 10.2, breaks: ['board', 6] },
  basket: { float: true },
  bale: { float: true },
  tray: { float: true },
  melon: { float: true, fragile: 6.4, breaks: ['sherd', 5] },
  cloth: { float: true },
  sherd: { float: false },
  board: { float: true },
}))
  Object.assign(shapes[kind], more)

export const massOf = (o) => shapes[o.kind].mass * (o.k ?? 1) ** 3
const axisOf = (form) => (form === 'drum' ? 0 : 1)

// Exterior radius and height from the foot. The art uses these same points
// and adds the overhanging rim or folds inside the mouth.
export const profile = {
  pot: [
    [0.24, 0],
    [0.33, 0.14],
    [0.44, 0.36],
    [0.48, 0.56],
    [0.44, 0.71],
    [0.33, 0.83],
    [0.23, 0.89],
    [0.235, 0.94],
    [0.28, 0.985],
    [0.27, 1],
  ],
  jar: [
    [0.13, 0.0],
    [0.207, 0.08],
    [0.285, 0.302],
    [0.249, 0.438],
    [0.115, 0.505],
    [0.108, 0.566],
    [0.129, 0.596],
  ],
  sack: [
    [0.34, 0],
    [0.42, 0.07],
    [0.45, 0.34],
    [0.44, 0.64],
    [0.35, 0.84],
    [0.15, 0.93],
    [0.13, 0.96],
    [0.22, 1.08],
  ],
  waterJar: [
    [0.089, 0],
    [0.194, 0.152],
    [0.19, 0.28],
    [0.085, 0.394],
    [0.086, 0.431],
    [0.108, 0.444],
    [0.108, 0.467],
  ],
  basket: [
    [0.23, 0],
    [0.32, 0.55],
    [0.335, 0.6],
    [0.17, 0.63],
    [0, 0.67],
  ],
  farmBasket: [
    [0.178, 0],
    [0.263, 0.25],
    [0.252, 0.264],
  ],
}
for (const [kind, shape] of Object.entries(shapes)) {
  const { form, half, shaft, foot = 1 } = shape
  if (form === 'ball' || form === 'box') continue
  const r = half[2],
    h = half[axisOf(form)]
  shape.outline =
    profile[kind]?.map(([r, y]) => [r, y - h]) ??
    (form === 'drum' && !shaft
      ? [
          [0.82 * r, -h],
          [r, 0],
          [0.82 * r, h],
        ]
      : [
          [foot * r, -h],
          [r, h],
        ])
}

// How it lies: as [x, y, z, w]. Until it tips, only the way it faces is kept.
export const turnOf = (o) => o.q ?? [0, sin((o.axis ?? 0) / 2), 0, cos((o.axis ?? 0) / 2)]
export const onEnd = [0, 0, sin(Math.PI / 4), cos(Math.PI / 4)]
// Where one of its own axes points in the world.
function along([x, y, z, w], n) {
  if (n === 0) return [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)]
  if (n === 1) return [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)]
  return [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]
}
// Half its height and half its breadth as it lies now.
export function extent(o) {
  const { form, half } = shapes[o.kind],
    k = o.k ?? 1
  if (form === 'ball') return { r: half[0] * k, h: half[0] * k }
  const q = turnOf(o)
  let h
  if (form === 'box') h = half.reduce((sum, d, n) => sum + abs(along(q, n)[1]) * d, 0)
  else {
    const n = axisOf(form),
      up = abs(along(q, n)[1])
    h = up * half[n] + sqrt(max(0, 1 - up * up)) * half[2]
  }
  return { r: ((half[0] + half[1] + half[2] - h) / 2) * k, h: h * k }
}
// On its foot or its head, and not on its side.
export const stands = (o) => abs(along(turnOf(o), axisOf(shapes[o.kind].form))[1]) > 0.8
// The nearest part of the actual turned surface, including a narrow neck
// and a cask's tapered ends. Work in a section through the axis and point.
function nearest(radius, height, line) {
  let [r, h] = line[0],
    nx = min(radius, r),
    ny = h,
    best = (nx - radius) ** 2 + (ny - height) ** 2
  for (let j = 1; j < line.length; j++) {
    const [x, y] = line[j],
      dx = x - r,
      dy = y - h
    if (height >= h && height <= y && (radius - r) * dy <= (height - h) * dx) return [radius, height]
    const t = max(0, min(1, ((radius - r) * dx + (height - h) * dy) / (dx * dx + dy * dy)))
    const u = r + t * dx,
      v = h + t * dy,
      d = (u - radius) ** 2 + (v - height) ** 2
    if (d < best) {
      nx = u
      ny = v
      best = d
    }
    r = x
    h = y
  }
  if (max(0, radius - r) ** 2 + (height - h) ** 2 < best) return [min(radius, r), h]
  return [nx, ny]
}
export function gap(o, x, y, z) {
  const { form, half, outside = half, corner = 0, outline } = shapes[o.kind],
    k = o.k ?? 1,
    dx = x - o.x,
    dy = y - o.y,
    dz = z - o.z
  if (form === 'ball') {
    const length = hypot(dx, dy, dz),
      d = max(0, length - half[0] * k),
      f = d / (length || 1)
    return { x: x - f * dx, y: y - f * dy, z: z - f * dz, d }
  }
  const q = turnOf(o)
  if (form === 'box') {
    let a = 0,
      b = 0,
      c = 0
    for (let j = 0; j < 3; j++) {
      const [u, v, w] = along(q, j),
        h = (outside[j] - corner) * k,
        t = dx * u + dy * v + dz * w,
        off = t - max(-h, min(h, t))
      a += off * u
      b += off * v
      c += off * w
    }
    const length = hypot(a, b, c),
      d = max(0, length - corner * k),
      f = d / (length || 1)
    return { x: x - f * a, y: y - f * b, z: z - f * c, d }
  }
  const [u, v, w] = along(q, axisOf(form)),
    h = dx * u + dy * v + dz * w,
    a = dx - h * u,
    b = dy - h * v,
    c = dz - h * w,
    r = hypot(a, b, c),
    [rad, height] = nearest(r / k, h / k, outline),
    dr = r - rad * k,
    dh = h - height * k,
    f = dr / (r || 1)
  return { x: x - dh * u - f * a, y: y - dh * v - f * b, z: z - dh * w - f * c, d: hypot(dr, dh) }
}

// Horizontal distance to the leading edge in the direction of travel.
function reach(shape, q, n, dir) {
  const { form, half, outside = half, corner = 0, outline } = shape
  if (form === 'ball') return half[0]
  if (form === 'box') {
    let r = corner
    for (let j = 0; j < 3; j++) r += abs(along(q, j)[n]) * (outside[j] - corner)
    return r
  }
  const axial = along(q, axisOf(form))[n] * dir,
    radial = sqrt(max(0, 1 - axial * axial))
  let d = 0
  for (const [r, h] of outline) d = max(d, r * radial + h * axial)
  return d
}
const inertiaOf = (o) => 0.22 * massOf(o) * (o.k ?? 1) ** 2 * hypot(...shapes[o.kind].half) ** 2
// How far above the middle to push a round thing so that it rolls off at once.
export const rolls = (o) => inertiaOf(o) / massOf(o) / extent(o).h
// A push at one point of it: it moves off, and turns if the push is off centre.
export function shove(o, jx, jy, jz, px = o.x, py = o.y, pz = o.z) {
  const m = massOf(o),
    inertia = inertiaOf(o),
    rx = px - o.x,
    ry = py - o.y,
    rz = pz - o.z
  o.vx += jx / m
  o.vy += jy / m
  o.vz += jz / m
  const w = (o.w ??= [0, 0, 0])
  w[0] += (ry * jz - rz * jy) / inertia
  w[1] += (rz * jx - rx * jz) / inertia
  w[2] += (rx * jy - ry * jx) / inertia
  const l = hypot(...w)
  if (l > 16) for (let n = 0; n < 3; n++) w[n] *= 16 / l
  o.sleep = false
}
// What leaned or lay on a thing falls when it goes.
export function unsettle(items, o) {
  for (const q of items)
    if (q !== o && q.sleep && !q.gone && !q.stem && q.y > o.y - 0.1 && hypot(q.x - o.x, q.z - o.z) < 1.5)
      q.sleep = false
}

const Z = new Vec3(0, 0, 1)
const build = {
  ball: (b, [r]) => b.addShape(new Sphere(r)),
  box: (b, half) => b.addShape(new Box(new Vec3(...half))),
  // A cask rolls on its belly and stands on its heads.
  drum(b, [l, r], shape) {
    if (shape.shaft) {
      b.addShape(new Cylinder(r, r, 2 * l, 8), new Vec3(), new Quaternion().setFromAxisAngle(Z, Math.PI / 2))
      return
    }
    b.addShape(new Sphere(r))
    for (const k of [-1, 1])
      b.addShape(
        new Cylinder(0.82 * r, 0.97 * r, l, 12),
        new Vec3((k * l) / 2, 0, 0),
        new Quaternion().setFromAxisAngle(Z, (-k * Math.PI) / 2),
      )
  },
  // A narrow foot under a wide belly. It leans over a short way and then lies on its side.
  pot(b, [r, h]) {
    b.addShape(new Cylinder(0.92 * r, 0.5 * r, h, 12), new Vec3(0, -h / 2, 0))
    b.addShape(new Sphere(0.93 * r), new Vec3(0, 0.08 * h, 0))
    b.addShape(new Cylinder(0.56 * r, 0.6 * r, 0.24 * h, 10), new Vec3(0, 0.88 * h, 0))
  },
  tub: (b, [r, h], { foot = 1 }) => b.addShape(new Cylinder(r, foot * r, 2 * h, 12)),
}
// What rubs and bounces against what. Of two things that touch, the smoother and
// the softer one decides. The ground takes each as it is.
const earth = new Material(),
  matter = Object.fromEntries(Object.keys(shapes).map((kind) => [kind, new Material()])),
  pairs = Object.entries(shapes).flatMap(([a, { grip, bounce }], n, all) => [
    new ContactMaterial(matter[a], earth, { friction: grip, restitution: bounce }),
    ...all.slice(n).map(
      ([b, q]) =>
        new ContactMaterial(matter[a], matter[b], {
          friction: min(grip, q.grip),
          restitution: min(bounce, q.bounce),
        }),
    ),
  ])

// Each thing meets its own piece of ground, laid level with what is under it,
// and any other that its own size could reach. Litter does not meet litter.
class Near extends Broadphase {
  constructor() {
    super()
    this.list = []
  }
  collisionPairs(_, a, b) {
    const { list } = this
    for (let i = 0; i < list.length; i++) {
      const p = list[i]
      if (p.body.sleepState !== Body.SLEEPING) {
        a.push(p.body)
        b.push(p.ground)
      }
      for (let j = i + 1; j < list.length; j++) {
        const q = list[j]
        if (p.body.sleepState === Body.SLEEPING && q.body.sleepState === Body.SLEEPING) continue
        if (p.litter && q.litter) continue
        if (p.body.position.distanceSquared(q.body.position) > (p.reach + q.reach) ** 2) continue
        a.push(p.body)
        b.push(q.body)
      }
    }
  }
}

const speedAt = new Vec3(),
  other = new Vec3(),
  normal = new Vec3()
// `land` answers for the place: height(o, x, z), blocked(o, x, z), and what
// follows from a knock: hit(o, speed) on the ground or a wall, met(a, b, speed).
export class Heap {
  constructor() {
    const world = (this.world = new World({ gravity: new Vec3(0, -GRAVITY, 0), allowSleep: true }))
    world.broadphase = new Near()
    world.solver.iterations = 14
    // Cannon takes the most that friction may do as a push for each step, not for
    // each second, and once for every corner that touches. Give it one step's
    // worth, once, or a bale would stop dead where it was struck.
    world.frictionGravity = new Vec3(0, -GRAVITY * STEP, 0)
    world.narrowphase.enableFrictionReduction = true
    for (const pair of pairs) world.addContactMaterial(pair)
    this.held = new Map()
  }
  take(o) {
    let e = this.held.get(o)
    if (!e) {
      const shape = shapes[o.kind],
        half = shape.half.map((v) => v * (o.k ?? 1))
      const body = new Body({
        mass: massOf(o),
        material: matter[o.kind],
        linearDamping: shape.drag ?? 0.02,
        angularDamping: { ball: 0.1, drum: 0.12, pot: 0.35, tub: 0.45, box: 0.3 }[shape.form],
        sleepSpeedLimit: 0.2,
        sleepTimeLimit: 0.3,
      })
      build[shape.form](body, half, shape)
      const ground = new Body({ mass: 0, material: earth, shape: new Plane() })
      e = { o, body, ground, shape, litter: !!shape.litter, reach: hypot(...half) + 0.04 }
      this.world.addBody(body)
      this.world.addBody(ground)
      this.world.broadphase.list.push(e)
      this.held.set(o, e)
    }
    const { body } = e
    if (o.sleep && body.sleepState !== Body.SLEEPING) body.sleep()
    else if (!o.sleep && body.sleepState === Body.SLEEPING) body.wakeUp()
    body.position.set(o.x, o.y, o.z)
    body.quaternion.set(...turnOf(o))
    body.velocity.set(o.vx, o.vy, o.vz)
    body.angularVelocity.set(...(o.w ?? [0, 0, 0]))
    body.aabbNeedsUpdate = true
    return e
  }
  give(e) {
    const { o, body } = e,
      { position: p, velocity: v, angularVelocity: w, quaternion: q } = body
    o.sleep = body.sleepState === Body.SLEEPING
    o.x = p.x
    o.y = p.y
    o.z = p.z
    if (o.sleep) {
      o.vx = o.vy = o.vz = 0
      delete o.w
      // Upright again, it only needs the way it faces.
      if (hypot(q.x, q.z) < 0.004) {
        o.axis = 2 * Math.atan2(q.y, q.w)
        delete o.q
      } else o.q = [q.x, q.y, q.z, q.w].map((n) => Math.round(n * 1e4) / 1e4)
      return
    }
    o.vx = v.x
    o.vy = v.y
    o.vz = v.z
    this.lie(e)
    o.w = [w.x, w.y, w.z]
  }
  drop(o) {
    const e = this.held.get(o)
    if (!e) return
    this.world.removeBody(e.body)
    this.world.removeBody(e.ground)
    const { list } = this.world.broadphase
    list.splice(list.indexOf(e), 1)
    this.held.delete(o)
  }
  step(items, dt, land) {
    const here = (o) => !o.gone && !o.held && !o.stem && o !== land.carried,
      awake = items.filter((o) => !o.sleep && here(o))
    const near = new Set(awake)
    if (awake.length)
      for (const o of items)
        if (o.sleep && here(o) && awake.some((a) => abs(a.x - o.x) < 2.4 && abs(a.z - o.z) < 2.4)) near.add(o)
    for (const o of [...this.held.keys()]) if (!near.has(o)) this.drop(o)
    if (!awake.length) return awake
    const list = [...near].map((o) => this.take(o))
    const n = max(1, Math.ceil(dt / STEP - 0.01))
    for (let k = 0; k < n; k++) this.part(list, dt / n, land)
    for (const e of list) if (this.held.has(e.o)) this.give(e)
    return list.filter((e) => !e.o.sleep && !e.o.gone).map((e) => e.o)
  }
  part(list, h, land) {
    for (const e of list) {
      const { o, body, ground } = e,
        { x, z } = body.position
      e.x = x
      e.z = z
      ;(e.v ??= new Vec3()).copy(body.velocity)
      ;(e.w ??= new Vec3()).copy(body.angularVelocity)
      e.knock = 0
      if (o.gone || body.sleepState === Body.SLEEPING) continue
      o.y = body.position.y
      const y = (e.y = land.height(o, x, z)),
        slope = (a, b) => (abs(a - b) > 0.65 ? 0 : (a - b) / 0.24)
      normal
        .set(
          -slope(land.height(o, x + 0.12, z), land.height(o, x - 0.12, z)),
          1,
          -slope(land.height(o, x, z + 0.12), land.height(o, x, z - 0.12)),
        )
        .normalize()
      e.steep = 1 - normal.y
      ground.position.set(x, y, z)
      ground.quaternion.setFromVectors(Z, normal)
    }
    this.world.frictionGravity.y = -GRAVITY * h
    this.world.step(h)
    const meet = []
    for (const c of this.world.contacts) {
      const a = list.find((e) => e.body === c.bi || e.ground === c.bi),
        b = list.find((e) => e.body === c.bj || e.ground === c.bj)
      const point = (e, body, r, into) => {
        if (e.ground === body) return into.set(0, 0, 0)
        e.w.cross(r, into)
        into.vadd(e.v, into)
        return into
      }
      const speed = abs(point(a, c.bi, c.ri, speedAt).dot(c.ni) - point(b, c.bj, c.rj, other).dot(c.ni))
      if (a === b) a.knock = max(a.knock, speed)
      else {
        const pair = meet.find((m) => m[0] === a && m[1] === b)
        if (pair) pair[2] = max(pair[2], speed)
        else meet.push([a, b, speed])
      }
    }
    for (const [a, b, speed] of meet) if (!a.o.gone && !b.o.gone) land.met(a.o, b.o, speed, a.v, b.v)
    for (const e of list) {
      const { o, body, shape } = e,
        { position: p, velocity: v, angularVelocity: w } = body
      if (o.gone) {
        this.drop(o)
        continue
      }
      if (body.sleepState === Body.SLEEPING) continue
      this.walls(e, land)
      const touching = e.knock > 0
      if (touching) {
        // Loose kernels spread flat on impact.
        if (o.kind === 'grain') {
          const a = (o.axis ?? 0) / 2
          p.y = e.y + shape.half[1] * (o.k ?? 1)
          body.quaternion.set(0, sin(a), 0, cos(a))
          body.sleep()
        }
        // A thin piece does not stay on its edge.
        if (e.litter && w.lengthSquared() < 1 && !stands(this.lie(e))) {
          const n = along(o.q, 1)
          w.x -= 2 * n[2]
          w.z += 2 * n[0]
        }
        // Rolling costs a little all the time, or a cask would never stop on the flat.
        const speed = hypot(v.x, v.z)
        if (shape.roll && speed > 0.01 && e.steep < 0.03) {
          const f = max(0, 1 - (shape.roll * h) / speed)
          v.x *= f
          v.z *= f
          w.scale(f, w)
        }
        // And turning on the spot rubs. The one point of contact above cannot tell.
        w.y -= sign(w.y) * min(abs(w.y), (shape.form === 'ball' ? 3 : 14) * shape.grip * h)
      }
      Object.assign(o, { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z })
      if (e.knock > 1) land.hit(o, e.knock)
      if (o.gone) this.drop(o)
    }
  }
  lie({ o, body: { quaternion: q } }) {
    o.q = [q.x, q.y, q.z, q.w]
    return o
  }
  // Houses, posts and banks are known only as ground that is taken. A thing that
  // runs into one goes back a step and bounces off.
  walls(e, land) {
    const { o, body, shape } = e,
      { position: p, velocity: v, angularVelocity: w } = body
    if (land.blocked(o, e.x, e.z)) return
    const q = body.quaternion.toArray()
    for (const [k, side] of [
      ['x', 'z'],
      ['z', 'x'],
    ]) {
      if (abs(v[k]) < 0.001) continue
      const x = p.x,
        z = k === 'x' ? e.z : p.z,
        dir = sign(v[k]),
        span = reach(shape, q, k === 'x' ? 0 : 2, dir) * (o.k ?? 1),
        edge = dir * max(span * 0.36, span - (land.padding ?? 0))
      const y = land.height(o, x, z)
      if (
        !(y - e.y > 0.59 && p.y < y) &&
        !land.blocked(o, k === 'x' ? x + edge : x, k === 'z' ? z + edge : z)
      )
        continue
      if (land.wall && abs(v[k]) > 1.6)
        land.wall(
          o,
          k === 'x' ? x + dir * span : x,
          p.y,
          k === 'z' ? z + dir * span : z,
          v.x,
          v.z,
          k === 'x' ? -dir : 0,
          k === 'z' ? -dir : 0,
        )
      p[k] = e[k]
      e.knock = max(e.knock, abs(v[k]))
      v[k] *= -max(0.1, shape.bounce)
      v[side] *= 0.9
      w.scale(0.7, w)
    }
  }
}
