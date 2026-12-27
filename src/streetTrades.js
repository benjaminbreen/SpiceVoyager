import { localHour } from './daily.js'
import { passing } from './citizen.js'
import * as T from 'three'
import { group, box, cyl, oval, rod, ring, cloth, handheld } from './mesh.js'
import { bindWorker } from './workerSkin.js'
import { contact } from './cargo.js'
import { worker } from './streetHands.js'
import { train } from './packTrain.js'
import { floor } from './world.js'
const { sin, cos, PI, min, max, hypot, abs } = Math
const tau = 2 * PI,
  wood = '#824422',
  gold = '#fdbe48',
  blue = '#173a72',
  ivory = '#fff0bf',
  red = '#a72520',
  twine = '#da9e56',
  ink = '#372126'
const both = [-1, 1]

// Positions on the town plan. Each name is invented. Workers with no walk
// keep to the side of the street, outside the direct line from quay to market.
export const streetWork = [
  ['Anton', 'Diving stones and shell nets', -4, 2, 3.2],
  ['Miguel and Luís', 'Carrying a palanquin', -49.5, 944, 2.88],
  ['Rahim', 'Taking cotton to the landing', -12.5, -1124, 3.02],
  ['Mateus', 'Dressing coral stone', -4, 6, 0],
  ['Omar', 'Stitching planks with coir', -3.5, 6, 0],
  ['Hassan', 'Coffee caravan', -2.25, 4, 3.17],
  ['Salim', 'Bringing well water to the ships', -2.26, 3, 3.6],
  ['Nathu', 'Carting cotton to the river', -1.5, 4, 3.1],
  ['Lakshmi', 'Preparing a cotton warp', -4.3, 5.1, 0],
  ['Hasan and Ali', 'Carrying court insignia', -2.5, 4, 3.27],
  ['Mei', 'Carrying blue and white porcelain', -4, 4, 3.25],
  ['Simon and Joas', 'Keeping a rattan ball in the air', -4, 5, 0],
].map(([name, work, x, z, run], i) => ({ name, work, x, z, run, across: i === 10 }))

function litter(stage) {
  const { joint, root } = stage
  const carry = [worker(stage, 1, 'Luís', 4, -0.235, -1.39), worker(stage, 1, 'Miguel', 6, -0.235, 1.39)]
  const bed = joint(root, 0, 1.355, 0)
  rod(bed, wood, [0, 0, -1.85], [0, 0, 1.85], 0.047, 0.047, 10)
  for (const s of both) {
    oval(bed, gold, 0, 0, s * 1.85, 0.067)
    box(bed, red, 0, -0.314, s * 0.766, 0.784, 0.627, 0.043)
    for (const a of both) {
      rod(bed, gold, [0, 0, s * 0.81], [a * 0.365, -0.606, s * 0.8], 0.029)
      cyl(bed, wood, s * 0.364, -0.022, a * 0.755, 0.034, 0.036, 1.196, 7)
      oval(bed, gold, s * 0.364, 0.524, a * 0.755, 0.061)
      const curtain = group(bed, s * 0.372, 0, a * 0.587)
      box(curtain, red, 0, -0.073, 0, 0.043, 1.018, 0.328)
      for (const k of [-1, 0, 1])
        box(curtain, k ? '#d03924' : gold, s * 0.023, -0.073, k * 0.114, 0.024, 1.03, 0.023)
      box(curtain, gold, 0, -0.115, 0, 0.102, 0.093, 0.395)
    }
    box(bed, wood, s * 0.365, -0.42, 0, 0.052, 0.162, 1.563)
    box(bed, gold, s * 0.366, -0.332, 0, 0.068, 0.046, 1.566)
    const roof = box(bed, red, s * 0.243, 0.545, 0, 0.526, 0.071, 1.89)
    roof.rotation.z = -s * 0.294
    box(bed, gold, s * 0.491, 0.429, 0, 0.044, 0.128, 1.88)
    for (let j = -5; j <= 5; j++)
      cyl(bed, gold, s * 0.495, 0.326, j * 0.17, 0.011, 0.029, 0.139, handheld ? 4 : 7)
  }
  box(bed, wood, 0, -0.62, 0, 0.82, 0.112, 1.636)
  box(bed, ivory, 0, -0.475, 0, 0.704, 0.17, 1.458)
  box(bed, blue, 0, 0.027, 0, 0.031, 0.965, 1.433)
  box(bed, gold, 0, 0.619, 0, 0.075, 0.071, 1.945)
  return (t, f, v) => {
    bed.position.y = 1.363 + 0.015 * cos(f * 2)
    bed.rotation.z = 0.037 * sin(f)
    carry.forEach((move, j) =>
      move(t + j, f, v, { hands: [null, [0.24, bed.position.y, 0.253]], turn: 0.13 }),
    )
  }
}
function insignia(stage) {
  const { joint, root } = stage
  const march = [worker(stage, 9, 'Hasan', 6, 0, 0.73), worker(stage, 9, 'Ali', 4, 0, -0.96)]
  const pole = joint(root, -0.146, 1.233, 1.049),
    staff = joint(root, 0.142, 1.234, -0.654)
  for (const g of [pole, staff]) {
    cyl(g, wood, 0, 0.384, 0, 0.025, 0.031, 2.306, 8)
    oval(g, gold, 0, 1.582, 0, 0.061, 0.137, 0.061)
    for (const y of [0.239, 1.46, -0.632]) cyl(g, gold, 0, y, 0, 0.045, 0.043, 0.087, 8)
  }
  for (let j = 0; j < 16; j++) {
    const a = (tau * j) / 16,
      b = a + tau / 16
    const at = (d, r, h) => [r * sin(d), h, r * cos(d)]
    const top = [0, 1.392, 0],
      l = at(a, 0.917, 1.082),
      r = at(b, 0.917, 1.082)
    cloth(
      pole,
      j % 2 ? '#f09221' : '#ffcd3a',
      [top, l, r, at(b, 0.928, 0.948), at(a, 0.928, 0.948)],
      [[0, 1, 2, 1, 4, 3, 1, 3, 2]],
    )
    rod(pole, '#cf4731', l, r, 0.031)
    oval(pole, red, l[0], 0.908, l[2], 0.027, 0.096, 0.027)
  }
  const flag = joint(staff, 0, 1.365, 0)
  box(flag, red, 0, -0.424, -0.42, 0.031, 0.848, 0.84)
  for (const s of both) box(flag, gold, 0, -0.424 + s * 0.367, -0.42, 0.046, 0.061, 0.84)
  ring(flag, gold, 0, -0.42, -0.42, 0.201, 0.026).rotation.y = PI / 2
  return (t, f, v) => {
    pole.rotation.z = 0.052 * sin(f)
    flag.rotation.y = 0.35 * sin(t * 2.6)
    staff.rotation.x = -0.104 + 0.052 * sin(f - 1.4)
    march[0](t, f, v, {
      hands: [
        [-0.139, 1.281, 0.318],
        [-0.117, 1.092, 0.305],
      ],
    })
    march[1](t + 1, f - 1.4, v, { hands: [null, [0.14, 1.274, 0.31]] })
  }
}
function loads(stage, i, name) {
  const { joint, root } = stage
  const move = worker(stage, i, name, i === 10 ? 5 : 4)
  const load = joint(root)
  if (i === 0) {
    load.position.set(0.251, 1.177, 0.334)
    for (let j = 0; j < 5; j++) ring(load, twine, 0, -0.135, -0.056 + j * 0.022, 0.192, 0.014)
    for (const s of both) rod(load, twine, [0, 0, 0], [s * 0.112, -0.671, 0], 0.011)
    oval(load, '#746158', 0, -0.707, 0, 0.188, 0.127, 0.136, true)
    const basket = group(load, -0.614, -0.359, -0.105)
    cyl(basket, '#8b5936', 0, 0, 0, 0.204, 0.119, 0.361, 10)
    ring(basket, twine, 0, 0.18, 0, 0.198, 0.021).rotation.x = PI / 2
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10
      rod(
        basket,
        twine,
        [0.204 * sin(a), 0.161, 0.204 * cos(a)],
        [0.124 * sin(a + 0.48), -0.169, 0.124 * cos(a + 0.48)],
        0.012,
      )
      oval(
        basket,
        j % 2 ? '#ac9591' : '#e2b696',
        0.116 * sin(a),
        0.182,
        0.116 * cos(a),
        0.073,
        0.057,
        0.049,
        true,
      )
    }
    for (const z of [-0.154, 0.154]) rod(basket, twine, [0, 0.16, z], [0, 0.38, 0], 0.013)
  } else if (i === 6) {
    load.position.set(0.218, 1.367, 0)
    rod(load, wood, [0, 0, -0.814], [0, 0, 0.814], 0.032)
    for (const s of both) {
      const jar = group(load, 0, -0.737, s * 0.731)
      for (const k of both) rod(jar, twine, [0, 0.735, 0], [k * 0.219, -0.124, 0], 0.014)
      oval(jar, '#ae512c', 0, 0, 0, 0.227, 0.312, 0.227)
      cyl(jar, '#bf5d31', 0, 0.268, 0, 0.095, 0.136, 0.191, 12)
      for (const y of [0.045, 0.095, 0.346])
        cyl(jar, ivory, 0, y, 0, y > 0.2 ? 0.116 : 0.228, y > 0.2 ? 0.116 : 0.234, 0.029, 14)
      for (const a of both) ring(jar, wood, a * 0.146, 0.209, 0, 0.078, 0.018)
    }
  } else {
    load.position.set(0, 1.026, 0.391)
    cyl(load, twine, 0, 0, 0, 0.311, 0.234, 0.152, 14)
    for (let j = 0; j < 5; j++) {
      const y = 0.109 + j * 0.062
      cyl(load, ivory, 0, y, 0, 0.241, 0.153, 0.103, 16)
      cyl(load, blue, 0, y + 0.037, 0, 0.245, 0.237, 0.024, 16)
    }
    // Nest the bowls with a little loose straw around the foot.
    for (let j = 0; j < 20; j++) {
      const a = (j * tau) / 20
      box(load, j % 2 ? gold : twine, 0.25 * sin(a), 0.103, 0.25 * cos(a), 0.062, 0.022, 0.088, a)
      oval(load, blue, 0.211 * sin(a), 0.355, 0.211 * cos(a), 0.018, 0.021, 0.018)
    }
  }
  const y = load.position.y
  return (t, f, v) => {
    load.position.y = y + 0.021 * cos(2 * f)
    load.rotation.x = (i === 10 ? 0.024 : 0.059) * sin(f)
    const hands =
      i === 0
        ? [
            [-0.351, 1.206, 0.229],
            [0.248, 1.201, 0.325],
          ]
        : i === 6
          ? [null, [0.223, 1.384, 0.251]]
          : both.map((s) => [s * 0.239, 1.072, 0.361])
    move(t, f, v, { hands, turn: i === 10 ? -0.23 : 0.04 })
  }
}

function crafts(stage, i, name) {
  const { joint, root } = stage
  const move = worker(stage, i, name, i === 8 ? 5 : 4)
  const tool = joint(root, 0, 1.072, 0.473)
  const frame = group(root, 0, 0, 0.561)
  if (i === 3) {
    for (let j = 0; j < 3; j++)
      for (const s of both)
        box(frame, j === 2 ? '#f4deb2' : '#d2b184', s * 0.29, j * 0.263 + 0.13, 0, 0.567, 0.253, 0.548)
    for (let j = 0; j < 13; j++)
      oval(
        frame,
        '#e8d2ac',
        0.44 + 0.23 * sin(j * 2.4),
        0.046,
        0.449 + 0.159 * cos(j * 1.36),
        0.103,
        0.054,
        0.059,
        true,
      )
    box(frame, ivory, 0, 0.872, 0, 0.65, 0.192, 0.458)
    rod(frame, ink, [-0.108, 1.207, -0.16], [0.045, 0.968, -0.121], 0.017)
    rod(tool, wood, [0.206, -0.081, -0.018], [0, 0, 0], 0.028)
    box(tool, '#504048', 0, 0, 0, 0.14, 0.143, 0.091)
    tool.position.set(-0.107, 1.272, 0.403)
  } else if (i === 4) {
    for (const x of [-0.88, 0.88]) {
      for (const s of both) rod(frame, wood, [x, 0, s * 0.334], [x, 0.807, -s * 0.087], 0.057)
      box(frame, twine, x, 0.651, 0, 0.132, 0.126, 0.54)
    }
    for (let j = 0; j < 2; j++) {
      const y = 0.85 + j * 0.286
      box(frame, j ? '#b06738' : '#864727', 0, y, 0, 2.48, 0.273, 0.106)
      for (const s of both)
        box(frame, wood, s * 1.475, y + 0.071, 0, 0.55, 0.276, 0.106).rotation.z = s * 0.27
    }
    for (let j = -10; j <= 10; j++)
      for (const z of [-0.065, 0.065])
        rod(frame, twine, [j * 0.104, 0.89, z], [j * 0.104 + 0.061, 1.11, z], 0.018)
    cyl(tool, twine, 0, 0, 0, 0.021, 0.021, 1, 6)
  } else {
    for (const s of both) {
      box(frame, wood, s * 1.641, 0.066, 0, 0.286, 0.129, 0.968)
      for (const k of [-1, 1]) cyl(frame, wood, s * 1.641, 0.622, k * 0.236, 0.048, 0.064, 1.244, 7)
      rod(frame, gold, [s * 1.641, 1.048, -0.33], [s * 1.641, 1.048, 0.33], 0.062)
    }
    for (let j = 0; j < 23; j++)
      rod(
        frame,
        [blue, red, ivory, red, gold][j % 5],
        [-1.65, 1.072, j * 0.022 - 0.244],
        [1.65, 1.072, j * 0.022 - 0.244],
        0.011,
        0.011,
        4,
      )
    box(tool, wood, 0, 0, 0, 0.104, 0.071, 0.413)
    box(tool, twine, 0, -0.052, 0, 0.104, 0.058, 0.413)
    tool.position.y = 1.157
  }
  return (t) => {
    const f = sin(t * (i === 3 ? 5.1 : 2.79))
    let hands
    if (i === 3) {
      const lift = 0.153 * (1 + f)
      tool.position.y = 1.281 + lift
      tool.rotation.z = -0.36 * lift
      hands = [
        [-0.124, 1.164, 0.374],
        [0.108, 1.248 + lift, 0.362],
      ]
    } else if (i === 4) {
      const y = 0.279 + 0.166 * f
      tool.position.set(0.106, 1.034 + y * 0.5, 0.372)
      tool.scale.y = hypot(0.124, 0.221, y)
      tool.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(0.124, y, -0.221).normalize())
      hands = [
        [-0.145, 1.154, 0.44],
        [0.166, 1.056 + y, 0.259],
      ]
    } else {
      tool.position.x = 0.349 * f
      hands = [
        [-0.243, 1.158, 0.353],
        [0.118 + 0.242 * f, 1.211, 0.39],
      ]
    }
    move(t, 0, 0, { hands, bend: 0.173 - 0.054 * f, nod: 0.198, turn: f * 0.28 })
  }
}
// The rattan ball travels on a parabola from one instep to the other.
function ballGame(stage) {
  const players = both.map((s, j) => worker(stage, 11, j ? 'Joas' : 'Simon', 4, 0, s * 1.628, j ? PI : 0))
  const ball = stage.joint(stage.root)
  for (let j = 0; j < 6; j++) {
    const hoop = ring(ball, j % 2 ? twine : gold, 0, 0, 0, 0.133, 0.016)
    hoop.rotation.set(j * 1.17, j * 2.36, 0)
  }
  return (t) => {
    const time = t / 1.038,
      f = time % 1,
      s = Math.floor(time) % 2 ? 1 : -1
    ball.position.set(-0.098 * s * (1 - 2 * f), 0.441 + 5.283 * f * (1 - f), 1.054 * s * (1 - 2 * f))
    ball.rotation.set(6 * t, 2 * t, t)
    for (const [j, play] of players.entries()) {
      const u = abs(((time + 3 - j) % 2) - 1)
      play(t + j, 0, 0, {
        kick: Math.exp(-49 * u * u),
        nod: 0.166 - 0.401 * sin(PI * f),
        turn: 0.09 * cos(PI * time),
      })
    }
  }
}

function build(scene, i) {
  const q = streetWork[i],
    root = group(scene)
  passing.add(root)
  root.name = q.work
  root.userData.street = true
  const joints = [root]
  function joint(...args) {
    const bone = group(...args)
    joints.push(bone)
    return bone
  }
  const stage = { root, joints, joint }
  const run =
    i === 1
      ? litter(stage)
      : [2, 5, 7].includes(i)
        ? train(stage, i, q.name)
        : i === 9
          ? insignia(stage)
          : i === 11
            ? ballGame(stage)
            : q.run
              ? loads(stage, i, q.name)
              : crafts(stage, i, q.name)
  // Bone transforms drive the tools as well as the workers. The room for a
  // cart or a long pole is wider than the usual culling sphere of one actor.
  const body = group(root)
  const release = bindWorker({ actor: root, rig: { body } }, joints)
  for (const o of body.children) o.boundingSphere.radius = 3.9
  const shadow = contact(root, q.run ? 0.706 : 0.834)
  shadow.scale.y = [1, 2, 5, 7, 9, 11].includes(i) ? 3 : 1
  shadow.position.y = 0.018
  return {
    i,
    root,
    run,
    dispose() {
      passing.delete(root)
      release()
      shadow.geometry.dispose()
      shadow.material.dispose()
    },
  }
}

// First and second spells of work. Stonemasons and weavers break for
// the heat. The ball players come back when the afternoon work is done.
const shifts = [
  [5.25, 10.5, 14.25, 17],
  [6.5, 12.5, 14, 20.5],
  [5.5, 11, 14.5, 18],
  [6, 11.5, 14.5, 17.25],
  [5.75, 12.25, 14.5, 18],
  [5, 10.75, 14, 18.75],
  [5.25, 11.25, 15.25, 20],
  [6.25, 12, 13.5, 18.25],
  [6, 11.75, 14, 18],
  [7.5, 10, 16.25, 18.75],
  [7, 13, 14, 19],
  [7.5, 9, 16, 19.5],
]
function onDuty(i, h) {
  const [start, pause, back, end] = shifts[i]
  return (h >= start && h < pause) || (h >= back && h < end)
}
export function streetTrades(state, scene, s, t, off, light) {
  const i = s.port,
    q = streetWork[i],
    a = state.work
  if (a && a.i !== i) {
    a.dispose()
    state.work = null
  }
  const visible = !off && q && onDuty(i, localHour(s)) && hypot(s.x - q.x, s.z - q.z) < (light ? 18 : 39)
  if (!visible) {
    if (state.work) state.work.root.visible = false
    return
  }
  const { root, run } = (state.work ??= build(scene, i))
  root.visible = true
  let x = q.x,
    z = q.z,
    yaw = i === 11 ? 0 : PI / 2,
    distance = 0,
    pace = 0
  if (q.run) {
    const radius = [1, 2, 5, 7].includes(i) ? 1.11 : 0.77
    const half = q.run * 2 + PI * radius
    distance = t * (i === 1 ? 0.93 : i === 5 ? 1.017 : 1.16)
    const d = distance % half
    const side = Math.floor(distance / half) % 2 ? -1 : 1
    const angle = max(0, (d - 2 * q.run) / radius)
    const u = -radius * cos(angle) * side
    const v = side * (min(d, 2 * q.run) - q.run + radius * sin(angle))
    x += q.across ? v : u
    z += q.across ? -u : v
    yaw = angle + (side < 0 ? PI : 0) + (q.across ? PI / 2 : 0)
    pace = 1
  }
  root.position.set(x, floor(i, x, z) + 0.015, z)
  root.rotation.y = yaw
  run(t, (distance * PI) / 0.467, pace, distance)
}
