import { group, box, rod, oval, cyl, bake, handheld } from './mesh.js'
import { bindWorker } from './workerSkin.js'
import { markWorker } from './peoplePoses.js'
import { consignments } from './consignments.js'
import { shapes } from './rigid.js'
import { skidSite, skidWatch } from './skids.js'
import { hourOf, shoreDay } from './daylight.js'

const { hypot, sin, cos, min, max, atan } = Math
const dark = '#4c2d22',
  fibre = '#e5b66d',
  ivory = '#fff0d1',
  iron = '#433833'
const ease = (t) => {
  const k = min(1, max(0, t))
  return k * k * (3 - 2 * k)
}

// Parallel runners with notched crosspieces, a head trestle and two braces.
// The decking narrows to two skids for a cask. The round fruit runs in a trough.
function timber(root, p) {
  const g = group(root)
  g.userData.street = true
  const { i, kind, length, slope } = p
  const { dye, trim } = consignments[i]
  const trough = kind === 'melon'
  const wood = ['#ad5e2d', '#89502b', '#bd7241', '#b36532', '#924024', '#a26539'][i % 6]
  const h = (d) => p.top - p.y - slope * d
  const pitch = atan(slope)
  const plank = (colour, x, start, end, w, b, up = 0) => {
    const d = (start + end) / 2
    box(g, colour, x, h(d) - b / 2 + up, d, w, b, (end - start) * hypot(1, slope)).rotation.x = pitch
  }
  for (const side of [-1, 1]) {
    const x = side * 0.492
    const post = (z, top) => {
      box(g, wood, x, top / 2, z, 0.128, top, 0.139)
      box(g, dark, x, 0.059, z, 0.218, 0.128, 0.228)
    }
    post(-0.45, h(-0.45) - 0.138)
    post(1.34, h(1.34) - 0.128)
    rod(g, dark, [x, 0.18, -0.444], [x, h(1.26) - 0.18, 1.26], 0.057, 0.056, 5)
    rod(g, wood, [x, 0.159, 1.335], [x, h(-0.42) - 0.185, -0.42], 0.042, 0.047, 5)
    for (const z of [-0.45, 1.34]) {
      box(g, fibre, x, h(z) - 0.219, z, 0.145, 0.067, 0.154)
      box(g, iron, x + side * 0.077, h(z) - 0.213, z, 0.017, 0.043, 0.041)
    }
    plank(wood, x, -0.62, length, 0.183, 0.137, trough ? 0.047 : 0)
    plank(dark, side * 0.302, -0.61, length - 0.047, 0.181, 0.095, -0.028)
    plank(wood, side * 0.105, -0.61, length, 0.198, 0.119)
    plank(fibre, side * 0.207, -0.55, length, 0.024, 0.024, 0.009)
    if (trough) plank(dye, side * 0.334, -0.62, length - 0.11, 0.076, 0.104, 0.097)
    box(g, dye, x, h(-0.45) - 0.44, -0.45, 0.149, 0.281, 0.162)
    box(g, trim, x, h(-0.45) - 0.37, -0.45, 0.154, 0.041, 0.168)
  }
  for (const d of [-0.47, 0.56, 1.355, 2.24, 2.94]) {
    box(g, dark, 0, h(d) - 0.153, d, 1.214, 0.118, 0.132).rotation.x = pitch
    if (!handheld)
      for (const side of [-1, 1])
        box(g, iron, side * 0.5, h(d) + 0.006, d, 0.047, 0.015, 0.048).rotation.x = pitch
  }
  box(g, dark, 0, h(-0.61), -0.615, 1.19, 0.207, 0.098)
  if (!handheld)
    for (let j = 0; j < 8; j++) {
      plank(
        j % 2 ? dark : wood,
        0.074 * sin(j * 52) + 0.406 * (j % 2 ? 1 : -1),
        0.34 * j,
        0.34 * j + 0.3,
        0.021,
        0.008,
        0.009,
      )
    }
  bake(g)
  return g
}

// The loading hand bears down on the stop bar. Skin the figure and bar to
// the same three joints so the grip stays closed for the whole pull.
function hand(root, p) {
  const actor = group(root)
  const { i, kind } = p,
    { dye, trim } = consignments[i]
  const brass = '#eba650',
    hair = '#251a1a'
  const skin =
    i === 3 || i === 4 ? '#773f2c' : i >= 9 ? '#b36b43' : i === 5 || i === 6 ? '#9f573a' : '#935238'
  const shirt = i % 3 ? ivory : dye,
    wrap = i % 3 ? dye : ivory
  const r = shapes[kind].r
  const offset = i === 4 ? 0.42 : 0
  const pivot = group(actor, -1.09, 0.895, r * 0.93 + offset),
    body = group(pivot),
    head = group(body, 0.073, 0.614, 0)
  actor.userData.street = pivot.userData.street = body.userData.street = head.userData.street = true
  const limb = (g, c, a, b, r0, r1) => rod(g, c, a, b, r0, r1, 6)
  const round = (g, c, x, y, z, w, h, d) => oval(g, c, x, y, z, w, h, d, handheld)
  for (const side of [-1, 1]) {
    const x = side * 0.093,
      z = 0.128 * side
    limb(pivot, skin, [x, -0.842, z], [x + 0.036, -0.415, z], 0.053, 0.079)
    round(pivot, skin, x + 0.047, -0.85, z, 0.148, 0.054, 0.066)
    if (i === 1 || i === 2 || i === 5 || i === 6 || i === 11)
      limb(pivot, wrap, [x + 0.046, -0.537, z], [0, -0.048, z * 0.69], 0.095, 0.131)
  }
  if (![1, 2, 5, 6, 11].includes(i)) {
    cyl(pivot, wrap, 0.017, -0.27, 0, 0.198, 0.219, 0.552, 9).scale.x = 0.72
    cyl(pivot, trim, 0.017, -0.479, 0, 0.224, 0.225, 0.039, 9).scale.x = 0.72
  }
  const barrel = kind === 'barrel'
  const grip = barrel ? 0.602 : 0.528
  cyl(body, shirt, 0, 0.167, 0, 0.193, 0.158, 0.55, 8).scale.x = 0.738
  cyl(body, trim, 0, 0.023, 0, 0.174, 0.184, 0.094, 8).scale.x = 0.73
  box(body, dye, 0.108, -0.088, 0.091, 0.043, 0.26, 0.078).rotation.z = 0.18
  limb(body, skin, [0, 0.399, 0], [0.063, 0.545, 0], 0.078, 0.075)
  round(head, skin, 0, 0, 0, 0.125, 0.154, 0.112)
  round(head, hair, -0.042, 0.052, 0, 0.116, 0.133, 0.125)
  const cap = i < 9 && i !== 1
  if (cap) {
    cyl(head, i === 4 ? dye : ivory, 0, 0.112, 0, 0.129, 0.154, 0.101, 9).rotation.z = 0.187
    cyl(head, trim, 0.001, 0.082, 0.005, 0.155, 0.151, 0.034, 9).rotation.z = 0.216
  } else {
    cyl(head, fibre, 0, 0.116, 0, 0.047, 0.261, 0.163, 10).rotation.z = -0.105
    cyl(head, dark, 0, 0.036, 0, 0.264, 0.267, 0.021, 10).rotation.z = -0.105
  }
  round(head, skin, 0.117, -0.018, 0, 0.043, 0.037, 0.028)
  box(head, hair, 0.113, -0.072, 0, 0.022, 0.014, 0.057)
  const stopY = p.top - p.y + r * 0.58 - 0.895
  for (const side of [-1, 1]) {
    round(head, skin, 0, -0.025, 0.105 * side, 0.029, 0.042, 0.022)
    box(head, hair, 0.112, 0.015, 0.044 * side, 0.013, 0.021, 0.031)
    const elbow = [0.184, 0.267, side * 0.228],
      wrist = [0.439, grip - 0.046, side * 0.092]
    limb(body, shirt, [0.007, 0.378, side * 0.154], elbow, 0.095, 0.071)
    limb(body, skin, elbow, wrist, 0.065, 0.042)
    round(body, skin, ...wrist, 0.063, 0.073, 0.054)
  }
  limb(body, dark, [0.433, grip - 0.05, -0.17], [0.433, grip - 0.05, 0.17], 0.035, 0.035)
  limb(body, brass, [0.427, grip - 0.05, 0], [0.753, stopY, -offset], 0.041, 0.047)
  limb(body, dark, [0.741, stopY, -offset], [1.267, stopY, -offset], 0.057, 0.052)
  limb(body, fibre, [0.781, stopY, -offset], [0.84, stopY, -offset], 0.061, 0.061)
  const dispose = bindWorker({ actor, rig: { body: actor } }, [pivot, body, head])
  actor.children.find((o) => o.isSkinnedMesh).boundingSphere.center.set(-0.85, 0.86, 0.35)
  return { actor, pivot, body, head, dispose }
}

function station(scene, p) {
  const root = group(scene, p.x, p.y, p.z)
  root.rotation.y = p.yaw
  if ([2, 3, 6, 7, 9, 10].includes(p.i)) root.scale.x = -1
  const skid = timber(root, p),
    worker = hand(root, p)
  const unmark = markWorker(scene, worker.pivot, worker.pivot.position.y)
  return {
    root,
    worker,
    dispose() {
      unmark()
      worker.dispose()
      for (const m of skid.children) m.geometry.dispose()
      root.removeFromParent()
    },
  }
}

export function skidArt(view, scene, game, light, wide, hidden) {
  const s = game.s
  if (s.port < 0) return
  const p = skidSite(s.port)
  // The farm cast is disposed when the player leaves this district.
  const entries = view.fields.cast
  let kit = entries.get(p)
  const active =
    !hidden &&
    !s.room &&
    !s.country &&
    !s.skiff &&
    !s.wild &&
    !game.atBench &&
    !game.dialog &&
    wide < 0.43 &&
    hypot(s.x - p.x, s.z - p.z) < (light ? 16.5 : 39)
  if (!active) {
    if (kit) kit.root.visible = false
    return
  }
  if (!kit) entries.set(p, (kit = station(scene, p)))
  const { root, worker } = kit
  root.visible = true
  const hour = hourOf(s)
  worker.actor.visible = hour >= 7.7 && hour < 19
  if (!worker.actor.visible) return
  const job = skidWatch(s, p.i)
  const t = s.time * 1.66 + p.i,
    age = job ? (s.ship.day - job.at) * shoreDay : 33
  const releasing = ease((age + 0.24) / 0.28) * (1 - ease((age - 1.06) / 0.81))
  worker.body.rotation.z = -0.017 + 0.021 * sin(t) - 0.512 * releasing
  worker.head.rotation.z = -0.218 + 0.086 * sin(1.42 * t) + 0.161 * releasing
  worker.head.rotation.y = -0.37 - 0.37 * cos(t * 0.77) - releasing * 0.62
}
