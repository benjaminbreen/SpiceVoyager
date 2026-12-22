import { stands } from './solids.js'
import { citizen } from './citizen.js'
import { mouth } from './caves'
import { animal, pastures } from './wildlife.js'
import * as T from 'three'
import {
  handheld,
  group,
  mesh,
  rod,
  cyl,
  box,
  oval,
  ring,
  cloth,
  path,
  bake,
  wood,
  cream,
  dark,
  gold,
  surface,
} from './mesh'
import { ports, site, trail, camp, cave, height, inland, landHeight } from './coasts'
import { stage, location, thief, shells, lookout, rings } from './field'
import { dist, people, rng, wrap, squall } from './world'
import { traveller } from './people'
import { waveHeight } from './ocean'
import { contact } from './cargo'
const { sin, cos, abs, PI, max, min, hypot } = Math

function beast(root, pig, index) {
  const actor = group(root),
    body = group(actor),
    head = group(body, 0, pig ? 0.64 : 0.91, 0.46)
  const hide = pig
    ? ['#8e5545', '#b57657', '#493434'][index % 3]
    : ['#bd8352', '#976044', '#d3a87a'][index % 3]
  const legs = []
  const flesh = group(body)
  oval(flesh, hide, 0, pig ? 0.58 : 0.79, 0, pig ? 0.388 : 0.263, pig ? 0.37 : 0.31, 0.68)
  oval(flesh, pig ? '#8e5445' : '#ead0a3', 0, pig ? 0.46 : 0.66, 0, 0.26, 0.219, 0.56)
  oval(flesh, hide, 0, pig ? 0.59 : 0.8, -0.41, pig ? 0.35 : 0.28, 0.324, 0.31)
  oval(head, hide, 0, pig ? 0.03 : 0.345, 0.212, pig ? 0.293 : 0.184, 0.23, 0.28)
  if (!pig) rod(head, hide, [0, -0.2, -0.14], [0, 0.38, 0.16], 0.265, 0.16)
  oval(head, pig ? '#e6987a' : '#5b3930', 0, pig ? -0.04 : 0.253, 0.445, pig ? 0.156 : 0.102, 0.11, 0.115)
  for (const a of [-1, 1]) {
    oval(head, '#191522', a * (pig ? 0.22 : 0.162), pig ? 0.105 : 0.39, 0.341, 0.038)
    if (pig) oval(head, dark, 0.067 * a, -0.046, 0.55, 0.023, 0.037, 0.018)
    cyl(head, hide, a * 0.177, pig ? 0.224 : 0.466, 0.144, 0.008, 0.119, 0.244, 4).rotation.z = -a * 0.73
    if (!pig)
      path(
        head,
        '#342a2a',
        [
          [0.08 * a, 0.488, 0.19],
          [0.179 * a, 0.885, 0.115],
          [0.221 * a, 1.109, -0.24],
          [0.21 * a, 1.014, -0.53],
          [0.156 * a, 0.826, -0.641],
        ],
        0.039,
      )
    for (const z of [-0.362, 0.344]) {
      const hip = group(body, a * 0.165, pig ? 0.48 : 0.682, z),
        knee = group(hip, 0, pig ? -0.2 : -0.319, 0)
      rod(hip, hide, [0, 0.056, 0], [0, pig ? -0.239 : -0.35, 0], 0.11, 0.063)
      rod(knee, pig ? hide : '#734532', [0, 0.01, 0], [0, pig ? -0.241 : -0.309, 0.032], 0.052, 0.041)
      oval(knee, '#362223', 0, pig ? -0.234 : -0.319, 0.051, 0.068, 0.061, 0.099, true)
      legs.push({ hip, knee, k: a * Math.sign(z) })
    }
  }
  if (pig)
    path(
      flesh,
      '#a2614e',
      [
        [0, 0.66, -0.62],
        [0.1, 0.75, -0.81],
        [0, 0.841, -0.8],
        [-0.062, 0.75, -0.81],
        [0.05, 0.754, -0.86],
      ],
      0.023,
    )
  else oval(flesh, cream, 0, 0.94, -0.71, 0.091, 0.18, 0.083, true).rotation.x = -0.51
  bake(head)
  bake(flesh)
  const shade = contact(root, 0.64)
  actor.scale.setScalar((pig ? 0.95 : 0.98) - 0.075 * (index % 3))
  return (t, p, dir, jump, speed) => {
    actor.visible = shade.visible = p.health > 0
    if (!actor.visible) return
    body.rotation.z = 0.42 * Math.max(0, 1 - p.age * 4)
    actor.position.set(p.x, p.y + jump + 0.032, p.z)
    actor.rotation.y += wrap(dir - actor.rotation.y) * 0.26
    const f = t * (pig ? 9 : 7) + index * 7
    body.position.y = 0.04 * abs(sin(f)) * speed
    head.rotation.x = (pig ? 0.43 : 0.18) + 0.26 * sin(t * 2 + index) - 0.28 * jump
    for (const { hip, knee, k } of legs) {
      hip.rotation.x = k * sin(f) * 0.54 * speed - jump * 0.49
      knee.rotation.x = max(0, k * cos(f)) * 0.51 * speed + jump * 0.84
    }
    shade.position.set(p.x, p.y + 0.056, p.z)
    shade.material.opacity = 0.66 / (1 + jump * 2)
  }
}

function herds(scene, i) {
  const pig = i < 2
  const groups = pastures[i]
  return groups.map(([u, v], idx) => {
    const root = group(scene),
      centre = site(i, u, v)
    const herd = Array.from({ length: 3 }, (_, j) => beast(root, pig, j))
    return (s, t, states, combat) => {
      root.visible = dist(centre, s) < 43
      if (!root.visible) return
      herd.forEach((draw, j) => {
        const a = animal(s, i, idx, j, s.time, states)
        draw(t, a, a.dir, a.jump, a.speed)
      })
    }
  })
}

function fish(scene) {
  const school = group(scene)
  const shoal = Array.from({ length: 12 }, () => {
    const q = group(school)
    oval(q, '#377787', 0, 0, 0, 0.074, 0.09, 0.37)
    oval(q, '#bcf8ff', 0, -0.032, 0, 0.071, 0.079, 0.31)
    for (const a of [-1, 1]) {
      oval(q, '#132438', a * 0.054, 0.033, 0.226, 0.023)
      cloth(
        q,
        '#88cbd6',
        [
          [0, 0, 0.17],
          [0.54 * a, 0.078, -0.17],
          [0.28 * a, 0.06, -0.315],
          [0, 0, -0.19],
        ],
        [[0, 1, 2, 0, 2, 3]],
      )
      cloth(
        q,
        '#206674',
        [
          [0, 0.058, -0.28],
          [0, 0.18 * a, -0.52],
          [0, -0.051, -0.265],
        ],
        [[0, 1, 2]],
      )
    }
    bake(q)
    return q
  })
  let origin
  return (s, t) => {
    school.visible = s.port === -1
    if (!school.visible) {
      origin = null
      return
    }
    const clock = Math.floor(t / 4.4)
    if (origin?.clock !== clock) origin = { clock, x: s.x, z: s.z, h: s.heading }
    const { x, z, h } = origin
    shoal.forEach((q, j) => {
      const f = (t - clock * 4.4 - j * 0.086) / 1.81
      q.visible = f > 0 && f < 1
      if (!q.visible) return
      const a = (clock % 2 ? 1 : -1) * (f * 17 - 8.5) + sin(j * 8) * 2.1,
        b = 6 + f * 10 + cos(j) * 3.4
      const X = x + a * cos(h) + b * sin(h),
        Z = z + a * sin(h) - b * cos(h)
      if (ports.some((_, i) => landHeight(i, X, Z) > -0.1)) {
        q.visible = false
        return
      }
      q.position.set(X, waveHeight(X, Z, t, squall(s)) + 4 * f * (1 - f) * (1.6 + 0.61 * sin(j * 3)), Z)
      q.rotation.set(
        (f - 0.5) * 1.81,
        Math.PI - h + (clock % 2 ? -1 : 1) * 1.03,
        0.26 * sin(j + t * 16),
        'YXZ',
      )
    })
  }
}

function campfire(scene, i) {
  const [u, v] = camp[i],
    centre = location(i, [u, v]),
    g = group(scene, centre.x, centre.y, centre.z),
    base = group(g)
  g.rotation.y = i === 2 ? PI / 2 : 0
  const random = rng(i + 44)
  for (let j = 0; j < 14; j++)
    oval(base, '#635448', 0.82 * cos(j * 0.449), 0.092, 0.82 * sin(j * 0.449), 0.22, 0.173, 0.212, true)
  for (let j = 0; j < 7; j++)
    rod(base, '#542c21', [0.69 * sin(j), 0.113, 0.69 * cos(j)], [0, 0.449, 0], 0.086)
  for (let a of [-1, 1]) {
    rod(base, wood, [3, 0, a * 1.74], [3, 2.52, a * 1.74], 0.072)
    cloth(
      base,
      surface(i === 1 ? 'madder' : 'ajrak', '#edd6b4', 0.6, 0.7, 'xz'),
      [
        [3, 2.47, -1.84],
        [3, 2.47, 1.84],
        [3 + 1.64 * a, 0.042, 1.84],
        [3 + 1.64 * a, 0.042, -1.84],
      ],
      [[0, 1, 2, 0, 2, 3]],
    )
  }
  for (let j = 0; j < 4; j++)
    box(base, surface('cane', '#e1b586'), 2.22, 0.14 + j * 0.228, 0.51, 1.11, 0.216, 0.91)
  bake(base)
  const flame = []
  for (let j = 0; j < 11; j++) {
    const o = mesh(
      g,
      new T.ConeGeometry(0.201, 0.85, 6),
      new T.MeshBasicMaterial({ color: j % 2 ? 0xffda4a : 0xf04b19 }),
      random() * 0.72 - 0.36,
      0.53,
      random() * 0.72 - 0.36,
    )
    flame.push(o)
  }
  const smoke = new T.BufferGeometry()
  smoke.setAttribute('position', new T.BufferAttribute(new Float32Array(43 * 3), 3))
  const sparks = new T.Points(
    smoke,
    new T.PointsMaterial({ color: 0xffb04a, size: 0.066, transparent: true, opacity: 0.89 }),
  )
  sparks.frustumCulled = false
  g.add(sparks)
  const man = citizen(g, { port: i, key: i + '-herder', country: true, model: 6, load: 'gourd' })
  man.actor.position.z = 1.83
  return (s, t, fire) => {
    g.visible = dist(centre, s) < (handheld ? 36 : 53)
    if (!g.visible) return
    fire.position.set(centre.x, centre.y + 1.22, centre.z)
    fire.intensity = 9 + sin(t * 12) * 2
    flame.forEach((o, j) => {
      o.scale.y = 0.87 + 0.33 * sin(t * 14 + j * 44) + 0.27 * cos(t * 5 + j * 6)
      o.position.y = 0.376 + 0.24 * o.scale.y
      o.rotation.z = 0.25 * sin(t * 9 + j)
    })
    for (let j = 0; j < 43; j++) {
      const f = (t * 0.473 + j * 0.618) % 1
      smoke.attributes.position.setXYZ(j, 0.45 * sin(j + f * 3) + f * f, 0.36 + 3.35 * f, 0.36 * cos(j * 4))
    }
    smoke.attributes.position.needsUpdate = true
    man.actor.rotation.y =
      Math.atan2(s.x - centre.x - (i === 2 ? 1.83 : 0), s.z - centre.z - (i === 2 ? 0 : 1.83)) - g.rotation.y
    man.animate(t, 0, 0, false, 0, 0, false, false, { greet: dist(s, centre) < 4 })
  }
}

function finds(scene, i) {
  const g = group(scene),
    p = location(i, cave[i]),
    q = location(i, lookout[i])
  const cache = group(g, p.x, p.y, p.z)
  if (i === 2) cache.rotation.y = 0
  else cache.rotation.y = i ? PI / 2 : -PI / 2
  box(cache, surface('teak', '#f7c894'), 0, 0.36, 0, 1.31, 0.72, 0.74)
  for (const a of [-1, 1]) box(cache, gold, 0.441 * a, 0.398, 0, 0.083, 0.83, 0.79)
  box(cache, cream, 0, 0.48, 0.38, 0.185, 0.17, 0.045)
  bake(cache)
  // Port agents meet their crews under a striped cloth near the waterfront.
  const meet = mouth(i)
  const stall = group(
    g,
    meet.x - (i === 1 ? 0 : 0.69),
    landHeight(i, meet.x, meet.z),
    meet.z - (i === 1 ? 0.42 : 0),
  )
  stall.rotation.y = i === 1 ? 0 : Math.PI / 2
  const dye = ['#166e70', '#a4432a', '#32496d'][i]
  for (const x of [-1.33, 1.33]) {
    for (const z of [-0.62, 0.62]) {
      cyl(stall, wood, x, 1.09, z, 0.044, 0.073, 2.48)
      cyl(stall, cream, x, 2.17, z, 0.067, 0.067, 0.12)
    }
    rod(stall, wood, [x, 2.26, -0.83], [x, 2.24, 0.86], 0.055)
  }
  for (let j = 0; j < 11; j++) {
    const x = (j - 5) * 0.276,
      colour = j % 2 ? dye : cream
    box(stall, colour, x, 2.32, 0, 0.278, 0.049, 1.79)
    box(stall, colour, x, 2.22, 0.88, 0.278, 0.19, 0.045)
    oval(stall, colour, x, 2.13, 0.88, 0.138, 0.092, 0.027)
  }
  box(stall, wood, 0, 0.79, -0.26, 2.43, 0.13, 0.87)
  for (const x of [-0.98, 0.98]) for (const z of [-0.59, 0.06]) box(stall, dark, x, 0.37, z, 0.11, 0.81, 0.11)
  for (let j = 0; j < 5; j++)
    box(stall, j === 1 ? dye : cream, -0.51, 0.86 + j * 0.042, -0.16, 0.7, 0.038, 0.46, j * 0.12)
  cyl(stall, dark, 0.12, 0.946, -0.29, 0.062, 0.085, 0.17)
  rod(stall, cream, [0.12, 1, -0.29], [0.23, 1.37, -0.31], 0.013)
  for (const x of [0.57, 0.98]) {
    oval(stall, '#b15a39', x, 1.04, -0.26, 0.19, 0.217, 0.19)
    cyl(stall, wood, x, 1.24, -0.26, 0.1, 0.116, 0.088)
  }
  bake(stall)
  const flag = group(g, q.x, q.y, q.z)
  cyl(flag, wood, 0, 1.75, 0, 0.057, 0.095, 3.6)
  cloth(
    flag,
    '#cf3019',
    [
      [0, 3.56, 0],
      [1.88, 3.17, 0.42],
      [0, 2.66, 0],
    ],
    [[0, 1, 2]],
  )
  bake(flag)
  const drops = shells(i)
  const shell = new T.Group()
  for (let j = -4; j <= 4; j++) {
    const l = oval(
      shell,
      j % 2 ? '#ffe7b7' : '#fc9465',
      0.12 * sin(j * 0.23),
      0,
      0.12 * cos(j * 0.23),
      0.047,
      0.065,
      0.147,
      true,
    )
    l.rotation.y = j * 0.23
  }
  bake(shell)
  const m = new T.InstancedMesh(shell.children[0].geometry, shell.children[0].material, drops.length)
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.072),
    new T.MeshBasicMaterial({ color: 0xfff2be }),
    drops.length,
  )
  g.add(m, sparks)
  const obj = new T.Object3D()
  return (s, t) => {
    cache.visible = stage(s, i) < 4
    flag.rotation.y = 0.26 * sin(t * 3) + 0.39
    g.visible = s.port === i || s.port < 0
    if (!g.visible) return
    let n = 0
    drops.forEach((a, j) => {
      if (dist(a, s) > 35 || s.shells?.includes(i + '-' + j)) return
      obj.position.set(a.x, a.y + 0.068, a.z)
      obj.scale.setScalar(1.24)
      obj.rotation.set(0, j * 1.4, 0)
      obj.updateMatrix()
      m.setMatrixAt(n, obj.matrix)
      obj.position.y += 0.485 + 0.13 * sin(t * 4 + j)
      obj.scale.set(0.8, 1.52, 0.8)
      obj.rotation.y = t * 3
      obj.updateMatrix()
      sparks.setMatrixAt(n++, obj.matrix)
    })
    for (let a of [m, sparks]) {
      a.count = n
      a.instanceMatrix.needsUpdate = true
      a.frustumCulled = false
    }
  }
}
export function ranges(scene) {
  const herd = ports.flatMap((_, i) => herds(scene, i)),
    fires = ports.map((_, i) => campfire(scene, i)),
    objects = ports.map((_, i) => finds(scene, i))
  const villages = ports.flatMap((_, i) => [outskirts(scene, i), hookPosts(scene, i)])
  const light = new T.PointLight(0xff6829, 0, 7, 1.61)
  scene.add(light)
  const bandit = traveller(scene, people[0], 4, 75)
  const sack = group(bandit.actor, 0, 1.16, -0.26)
  oval(sack, surface('linen', '#f9e5bb'), 0, 0, 0, 0.271, 0.324, 0.22)
  ring(sack, wood, 0, 0.25, 0, 0.13, 0.024).rotation.x = PI / 2
  bake(sack)
  const flying = fish(scene),
    flamingos = lagoon(scene)
  return (s, t, states, combat) => {
    for (const f of villages) f(s)
    light.intensity = 0
    for (const f of herd) f(s, t, states)
    for (const f of fires) f(s, t, light)
    for (const f of objects) f(s, t)
    flying(s, t)
    flamingos(s, t)
    bandit.actor.visible = !combat && s.port >= 0 && stage(s) === 1
    if (bandit.actor.visible) {
      const a = thief(s.port, s.time),
        b = thief(s.port, s.time + 0.1)
      bandit.actor.position.set(a.x, a.y, a.z)
      bandit.actor.rotation.y = Math.atan2(b.x - a.x, b.z - a.z)
      bandit.animate(t, s.time * 10, 0.81)
    }
  }
}

function outskirts(scene, i) {
  const center = location(i, [31, -5]),
    g = stands(group(scene, center.x, center.y, center.z))
  // A covered drying platform set on long piles, with a winch and a hand cart.
  const rack = group(g)
  const teak = surface('teak', '#c58c61'),
    woven = surface('cane', '#f1d89d', 2, 2)
  const dye = surface(['madder', 'linen', 'ajrak'][i], '#ffedcd', 0.7, 0.8)
  const a = i === 2 ? Math.PI / 2 : 0
  rack.rotation.y = a
  const deck = 1.03
  for (let x of [-2.35, 0, 2.35])
    for (let z of [-1.6, 1.6]) {
      cyl(rack, teak, x, 1.09, z, 0.089, 0.13, 5.13)
      for (let j = 0; j < 4; j++) cyl(rack, j % 2 ? cream : dark, x, 3.31 + j * 0.066, z, 0.141, 0.14, 0.068)
    }
  for (let j = -7; j <= 7; j++) box(rack, teak, 0, deck, j * 0.239, 5.1, 0.16, 0.233)
  for (let s of [-1, 1]) {
    const roof = box(
      rack,
      i === 1 ? surface('tile', '#f9cbaa', 3, 1) : woven,
      0,
      4.04,
      s * 1.11,
      5.92,
      0.143,
      2.56,
    )
    roof.rotation.x = s * 0.448
    for (let j = -3; j <= 3; j++) rod(rack, wood, [j * 0.87, 4.44, 0], [j * 0.87, 3.32, s * 2.34], 0.067)
    box(rack, wood, 0, 3.38, s * 1.62, 5.56, 0.22, 0.16)
    for (let j = 0; j < 5; j++)
      box(rack, teak, 0, deck - 0.22 * j - 0.14, s * (1.88 + 0.26 * j), 1.61, 0.18, 0.28)
    for (let k of [-1, 1]) rod(rack, wood, [k * 0.71, -0.18, s * 2.98], [k * 0.71, 0.91, s * 1.68], 0.092)
  }
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 1.08
    box(rack, dye, x, 2.72, -1.64, 0.98, 1.37 + 0.23 * sin(j * 31), 0.036)
    for (let k = 0; k < 3; k++) {
      const z = k * 0.52 - 0.56
      cyl(rack, woven, x, 1.36, z, 0.359, 0.22, 0.53, 10)
      for (let l = 0; l < 8; l++)
        oval(
          rack,
          ['#a7733c', '#e19a3c', '#c1a787'][i],
          x + 0.19 * sin(l),
          1.64 + 0.11 * cos(l * 7),
          z + 0.18 * cos(l),
          0.129,
          0.112,
          0.126,
          true,
        )
    }
  }
  const q = location(i, [40, 13]),
    cart = group(g, q.x - center.x, q.y - center.y, q.z - center.z)
  cart.rotation.y = a
  for (let s of [-1, 1]) {
    ring(cart, wood, 0, 0.85, s * 1.1, 0.84, 0.086)
    ring(cart, '#c5a164', 0, 0.85, s * 1.1, 0.78, 0.032)
    for (let j = 0; j < 7; j++)
      rod(
        cart,
        teak,
        [0, 0.85, s * 1.1],
        [0.81 * sin(j * 0.898), 0.85 + 0.81 * cos(j * 0.898), s * 1.1],
        0.043,
      )
    rod(cart, teak, [1.5, 1, s * 0.59], [-3.25, 0.58, s * 0.59], 0.081)
    for (let j = 0; j < 4; j++) box(cart, wood, 0, 1.24 + j * 0.18, s * 0.95, 3, 0.14, 0.09)
  }
  box(cart, teak, 0, 1.05, 0, 3, 0.148, 2)
  for (let j = -1; j < 2; j++) oval(cart, surface('linen', '#efc892'), j * 0.85, 1.53, 0, 0.47, 0.53, 0.87)
  bake(g)
  return (s) => (g.visible = dist(s, center) < 77)
}
function hookPosts(scene, i) {
  const g = group(scene)
  for (let uv of rings[i]) {
    const q = location(i, uv),
      post = group(g, q.x, q.y, q.z)
    post.rotation.y = i === 0 ? -PI / 2 : i === 1 ? PI / 2 : 0
    for (let a of [-1, 1]) {
      cyl(post, wood, 1.04 * a, -0.67, 0, 0.079, 0.123, 8.42)
      for (let j = 0; j < 6; j++)
        cyl(post, j % 2 ? '#cf441d' : cream, 1.04 * a, 2.82 + j * 0.126, 0, 0.119, 0.126, 0.124)
      cloth(
        post,
        '#e14412',
        [
          [a * 0.77, 3.32, 0],
          [a * 0.35, 3.32, 0],
          [a * 0.69, 2.61, 0.14],
        ],
        [[0, 1, 2]],
      )
    }
    box(post, wood, 0, 3.34, 0, 2.78, 0.148, 0.17)
    for (const x of [-0.22, 0.22]) {
      rod(post, '#ac7642', [x, 3.34, 0], [x, 2.57, 0], 0.05)
      oval(post, wood, x, 2.56, 0, 0.12, 0.23, 0.12)
    }
    box(post, dark, 0, 2.52, 0, 0.71, 0.12, 0.12)
  }
  bake(g)
  return (s) => (g.visible = dist(s, site(i, 109, 0)) < 111)
}

function lagoon(scene) {
  const flock = group(scene),
    pink = '#ffb5a8',
    feathers = '#ffe4d9'
  const body = group(flock),
    neck = group(flock),
    wing = group(flock)
  oval(body, feathers, 0, 0.91, 0, 0.214, 0.211, 0.418)
  oval(body, pink, 0, 0.947, -0.205, 0.189, 0.127, 0.285)
  for (const a of [-1, 1]) {
    rod(body, '#e47260', [a * 0.057, 0.85, 0.0], [a * 0.073, 0.392, -0.067], 0.026)
    rod(body, '#dd7771', [a * 0.073, 0.41, -0.067], [a * 0.082, -0.27, 0.092], 0.022)
  }
  path(
    neck,
    feathers,
    [
      [0, 0, 0],
      [0, 0.29, 0.15],
      [0, 0.62, 0.051],
      [0, 0.84, 0.176],
      [0, 0.855, 0.317],
    ],
    0.051,
  )
  oval(neck, feathers, 0, 0.854, 0.309, 0.104, 0.108, 0.121)
  for (let a of [-1, 1]) oval(neck, dark, a * 0.092, 0.887, 0.355, 0.018)
  rod(neck, pink, [0, 0.843, 0.373], [0, 0.785, 0.491], 0.078, 0.061)
  rod(neck, '#20171d', [0, 0.785, 0.49], [0, 0.667, 0.535], 0.065, 0.029)
  oval(wing, '#f65446', 0.402, 0, -0.023, 0.498, 0.063, 0.29, true)
  for (let j = 0; j < 8; j++)
    oval(
      wing,
      '#362534',
      0.14 + 0.116 * j,
      0,
      -0.22 - 0.04 * sin(j * 0.93),
      0.115,
      0.037,
      0.238,
      true,
    ).rotation.y = -0.33
  function copies(model, n) {
    bake(model)
    const source = model.children[0]
    const m = new T.InstancedMesh(source.geometry, source.material, n)
    flock.remove(model)
    flock.add(m)
    m.frustumCulled = false
    m.castShadow = true
    return m
  }
  const count = 21,
    birds = copies(body, count),
    faces = copies(neck, count),
    wings = copies(wing, count * 2)
  const pos = new T.Object3D(),
    head = new T.Object3D(),
    arm = new T.Object3D()
  pos.add(head, arm)
  head.position.set(0, 1.01, 0.254)
  const sites = Array.from({ length: count }, (_, j) => {
    const u = 70 + j * 1.38
    let v = 30
    while (v < 45 && height(0, u, v) > -0.036) v += 0.1
    return { x: u, z: v + 0.16 + 1.61 * sin(j * 9) ** 2 }
  })
  let startled = -100
  return (s, t) => {
    const d = hypot(s.x - 84, s.z - 36)
    flock.visible = d < 65
    if (!flock.visible) return
    if (t - startled > 11 && sites.some((p) => dist(p, s) < 6.7)) startled = t
    sites.forEach(({ x, z }, j) => {
      const k = max(0, min(1, (t - startled - j * 0.036) / 9.2))
      const flight = sin(k * PI),
        angle = 2 * PI * k,
        turn = j * 0.087
      pos.position.set(
        x + 6 * (cos(angle) - 1) + sin(j) * 0.29,
        flight * (6.1 + sin(j * 5)) + 0.025,
        z + 5 * (1 - cos(angle)) + 4 * sin(angle),
      )
      pos.rotation.y =
        flight > 0
          ? Math.atan2(-6 * sin(angle), 5 * sin(angle) + 4 * cos(angle))
          : j * 2.39 + sin(t * 0.64 + j) * 0.46
      pos.scale.setScalar(0.91 + 0.11 * cos(j * 12))
      head.rotation.x = flight > 0.04 ? 1.04 : 0.24 + 1.97 * max(0, sin(t * 1.18 + turn * 65)) ** 2
      pos.updateMatrixWorld()
      birds.setMatrixAt(j, pos.matrixWorld)
      faces.setMatrixAt(j, head.matrixWorld)
      for (const sign of [-1, 1]) {
        const open = min(1, flight * 13)
        arm.position.set(0.106 * sign, 0.977, 0)
        arm.scale.set(0.19 + 0.81 * open, 1, 0.91)
        arm.rotation.set(
          0,
          sign === 1 ? 0 : PI,
          open * (0.18 + sin(t * 12 + turn * 14) * 0.88) - 0.88 * (1 - open),
          'YXZ',
        )
        arm.updateMatrixWorld()
        wings.setMatrixAt(2 * j + (sign === 1 ? 0 : 1), arm.matrixWorld)
      }
    })
    for (const m of [birds, faces, wings]) m.instanceMatrix.needsUpdate = true
  }
}
