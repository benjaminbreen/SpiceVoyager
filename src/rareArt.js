// The things a ship seldom meets, drawn in the sea scene: ambergris and the net,
// the lead line and the water-snakes, an awning full of rain, a hulk, a pilgrim
// ship, a great storm and a reef at night.
import * as T from 'three'
import { shape } from './hulls.js'
import { bake, box, cloth, cyl, group, handheld, mesh, oval, rod, surface } from './mesh.js'
import { floatHull } from './vessels.js'
import { buildShip } from './shipModel.js'
import { makeShip } from './roadsteadArt.js'
import { consignments } from './consignments.js'
import { parcel } from './portGoods.js'
import { launch } from './boatArt.js'
import { passer } from './citizen.js'
import { appearance } from './appearance.js'
import { lookOf } from './crewArt.js'
import { reach } from './gesture.js'
import { droplets } from './spray.js'
import { greatSea } from './tide.js'
import { rng } from './world.js'
import { drift } from './seaFinds.js'
import { gapHalf, reefLines } from './seaPerils.js'
const { sin, cos, min, max, exp, abs, floor, PI } = Math
const { smoothstep: ease, lerp } = T.MathUtils
const V = T.Vector3
const damp = (k, dt) => 1 - exp(-k * dt)

const sweep = (root, people = []) => {
  for (const p of people) p.dispose()
  root.traverse((m) => {
    m.geometry?.dispose()
    for (const mat of [m.material].flat()) if (mat && !mat.userData?.shared && !mat.isShared) mat.dispose()
  })
}
// A rod that is moved from one pair of points to another each frame.
const up = new V(0, 1, 0),
  way = new V()
function stretch(m, a, b) {
  m.position.copy(a).lerp(b, 0.5)
  way.subVectors(b, a)
  m.scale.y = way.length()
  m.quaternion.setFromUnitVectors(up, way.normalize())
}
const stick = (g, colour, r) => mesh(g, new T.CylinderGeometry(r, r, 1, 7), colour)

// The player at the lee rail, facing the water, with both hands on something.
function atRail(ctx, v) {
  const { ship, actor: hero } = ctx,
    { hull } = ship.userData,
    [[, a], [, b]] = hull.crew,
    z = (v.spot = (a + (b ?? a + 2)) / 2),
    side = hull.half(z, hull.railY(z))
  ship.localToWorld(hero.actor.position.set(-(side - 0.4), hull.deckAt(z) + 0.02, z))
  hero.actor.quaternion.copy(ship.quaternion)
  hero.actor.rotateY(-PI / 2)
  hero.actor.updateMatrixWorld(true)
  return { side, z, hull }
}
const wrist = new V()
function grasp(hero, ...points) {
  const { spine, arms } = hero.rig
  spine.updateWorldMatrix(true, false)
  points.forEach((p, j) => {
    const arm = arms[j]
    reach(arm, spine.worldToLocal(wrist.copy(p)), 1)
    arm.pose?.(0, 1, 0, 1 / 60)
  })
}

// ── Ambergris ──
function tern(root) {
  const g = group(root)
  oval(g, '#f7f5ee', 0, 0, 0, 0.055, 0.05, 0.15)
  oval(g, '#f7f5ee', 0, 0.045, 0.13, 0.036, 0.036, 0.045)
  oval(g, '#1d2024', 0, 0.063, 0.128, 0.034, 0.026, 0.043)
  rod(g, '#e0782e', [0, 0.042, 0.165], [0, 0.034, 0.225], 0.009, 0.002, 5)
  cloth(
    g,
    '#e7e9e6',
    [
      [0, 0.01, -0.1],
      [-0.05, 0.02, -0.27],
      [0, 0.01, -0.19],
      [0.05, 0.02, -0.27],
    ],
    [
      [0, 1, 2],
      [0, 2, 3],
    ],
  )
  bake(g)
  const wings = [-1, 1].map((k) => {
    const w = group(g, k * 0.04, 0.03, 0.04)
    cloth(
      w,
      '#c9d0d4',
      [
        [0, 0, 0.05],
        [k * 0.2, 0.03, 0.04],
        [k * 0.44, 0.01, -0.09],
        [k * 0.18, 0.02, -0.07],
        [0, 0, -0.08],
      ],
      [
        [0, 1, 4],
        [1, 3, 4],
        [1, 2, 3],
      ],
    )
    return { w, k }
  })
  return {
    g,
    // Folded on the back when it sits, and beating when it flies.
    set(open, beat) {
      for (const { w, k } of wings) {
        w.rotation.set(0, k * lerp(1.15, 0, open), k * lerp(0.12, 0.75 * sin(beat), open))
        w.scale.set(lerp(0.62, 1, open), 1, 1)
      }
    },
  }
}
// A waxy grey stone, paler where it is worn, with dark specks in it.
function ambergris(root, size) {
  const geo = new T.IcosahedronGeometry(1, handheld ? 4 : 6),
    p = geo.attributes.position,
    paint = [],
    c = new T.Color(),
    dark = new T.Color('#3d352d'),
    grey = new T.Color('#a39a8b'),
    pale = new T.Color('#e4dcca')
  const n = (x, y, z) =>
    sin(x * 3.1 + 1.7 * sin(y * 2.3 + 0.7)) * 0.5 +
    sin(y * 4.3 + 1.3 * sin(z * 3.7)) * 0.3 +
    sin(z * 5.9 + x * 2.1) * 0.2
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
      broad = n(x, y, z),
      small = n(x * 3.3 + 2, y * 3.3, z * 3.3)
    const r = 1 + 0.17 * broad + 0.055 * small
    p.setXYZ(i, x * r * 1.16, y * r * 0.74, z * r * 0.92)
    c.copy(grey).lerp(pale, ease(broad + 0.3 * y, -0.1, 0.75))
    c.lerp(dark, 0.75 * ease(n(x * 7 + 1, y * 7, z * 7), 0.42, 0.7) + 0.35 * ease(-broad, 0.25, 0.7))
    paint.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(paint, 3))
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }))
  m.castShadow = m.receiveShadow = true
  m.scale.setScalar(size)
  root.add(m)
  return m
}
function netting() {
  const n = 64,
    data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = abs((((x + y) % 32) + 32) % 32) < 5,
        b = abs((((x - y) % 32) + 32) % 32) < 5
      data.set([206, 178, 122, a || b ? 255 : 0], (x + y * n) * 4)
    }
  const map = new T.DataTexture(data, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(7, 3)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshStandardMaterial({ map, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.9 })
}
function amber(v) {
  const root = new T.Group(),
    lump = ambergris(root, 0.24 + 0.006 * v.pounds),
    wet = droplets(70),
    birds = Array.from({ length: 5 }, () => tern(root))
  root.add(wet.mesh)
  const pole = stick(root, '#a97b4b', 0.022),
    net = group(root)
  pole.material = surface('teak', '#c99a68', 1, 6, '')
  mesh(net, new T.TorusGeometry(0.33, 0.017, 7, 26), '#8a6038').rotation.x = PI / 2
  const bag = new T.Mesh(new T.SphereGeometry(0.33, 20, 9, 0, PI * 2, PI / 2, PI / 2), netting())
  bag.scale.y = 1.25
  bag.castShadow = true
  net.add(bag)
  const head = new V(),
    goal = new V(),
    a = new V(),
    b = new V(),
    grip = new V(),
    tail = new V(),
    dir = new V()
  let set = false
  return {
    root,
    dispose: () => sweep(root),
    draw(v, ctx) {
      const { ship, at, sea, dt, t, actor } = ctx,
        { side, z, hull } = atRail(ctx, v)
      const come = 1 - ease(v.t, 0, 2.4),
        caught = v.last === 'in',
        gone = v.grade === 'gone' ? v.over : 0
      // The lump, wallowing in the swell.
      at(side + drift(v) + 3.5 * come, 0, z + 0.15 + 7 * come - 4.5 * gone, lump.position)
      lump.position.y = sea(lump.position.x, lump.position.z) - 0.05
      lump.rotation.set(0.2 * sin(v.t * 1.3), 0.4 * sin(v.t * 0.4), 0.16 * sin(v.t * 1.7 + 1))
      // The net hangs over the water, drops, and comes up.
      const down = v.dipped ? ease(v.dipped, 0, 0.3) * (1 - ease(v.dipped, 0.42, 1.05)) : 0
      at(side + max(0.55, v.reach), 0, z + 0.15, goal)
      goal.y = lerp(max(0.95, sea(goal.x, goal.z) + 0.95), sea(goal.x, goal.z) - 0.02, down)
      if (v.grade === 'taken') {
        const home = ease(v.over, 0.1, 1.3)
        at(side - 0.1, hull.railY(z) + 0.72, z + 0.75, a)
        goal.lerp(a, home)
      }
      if (!set) head.copy(goal)
      set = true
      head.lerp(goal, damp(v.dipped ? 22 : 9, dt))
      net.position.copy(head)
      net.rotation.y = -ctx.s.heading
      if (v.dipped > 0.24 && !v.wet) {
        v.wet = true
        wet.splash(b.copy(head).setY(sea(head.x, head.z)), 34, 1.25)
      }
      if (!v.dipped) v.wet = false
      if (caught && v.t > 1 && (v.dipped > 0.3 || v.grade)) {
        lump.position.copy(head)
        lump.position.y -= 0.2
        if (Math.random() < dt * 24) wet.splash(b.copy(lump.position), 1, 0.25)
      }
      // The pole runs from the net through both hands and out behind.
      ship.localToWorld(grip.set(-(side - 0.06), hull.deckAt(z) + 1.0, z + 0.2))
      dir.subVectors(head, grip).normalize()
      tail.copy(grip).addScaledVector(dir, -max(0.45, 4.9 - head.distanceTo(grip)))
      stretch(pole, tail, b.copy(head).addScaledVector(dir, -0.3))
      grasp(actor, a.copy(grip).addScaledVector(dir, 0.12), b.copy(grip).addScaledVector(dir, -0.26))
      birds.forEach(({ g, set }, j) => {
        const sits = j < 2 && !v.tries && !v.dipped && come < 0.2,
          turn = t * (1.1 + 0.13 * j) + j * 1.7
        g.userData.up ??= sits ? 0 : 1
        g.userData.up += ((sits ? 0 : 1) - g.userData.up) * damp(2.6, dt)
        const k = g.userData.up,
          r = 0.8 + 0.32 * j
        a.copy(lump.position)
        a.y += 0.27 * lump.scale.y * 3 + 0.02
        a.x += (j ? 0.1 : -0.12) * 1
        // They circle out beyond it, clear of the ship.
        at(side + drift(v) + 1.5 + r * cos(turn), 0, z + 3 + 1.2 * r * sin(turn), b)
        b.y = 1.2 + 0.36 * j + 0.25 * sin(t * 1.3 + j)
        g.position.copy(a).lerp(b, k)
        g.rotation.set(0.1 * k * sin(t + j), k > 0.35 ? turn - ctx.s.heading + PI : j * 2 + 0.6, -0.35 * k)
        g.scale.setScalar(1.15)
        set(k, t * (12 + j) + j)
      })
      wet.step(dt)
    },
  }
}

// ── The lead ──
const rags = ['#f4ead2', '#b0301f', '#6b4a30', '#f4ead2', '#b0301f']
function lead(v) {
  const root = new T.Group(),
    wet = droplets(50),
    weight = group(root),
    N = 14
  root.add(wet.mesh)
  cyl(weight, '#5b6067', 0, 0, 0, 0.034, 0.06, 0.34, 12)
  mesh(weight, new T.TorusGeometry(0.03, 0.009, 6, 12), '#5b6067', 0, 0.19, 0)
  const tallow = oval(weight, '#efe3bd', 0, -0.172, 0, 0.052, 0.014, 0.052),
    ground = { grey: '#77705f', fine: '#efe6cd', coarse: '#a98f66', soft: '#5f6f4c' }[v.ground.split(' ')[0]]
  const line = Array.from({ length: N }, () => stick(root, '#c9b27e', 0.011)),
    marks = rags.map((c) => {
      const g = group(root)
      box(g, c, 0.055, -0.03, 0, 0.1, 0.075, 0.012)
      box(g, c, 0.05, -0.05, 0.02, 0.08, 0.09, 0.01, 0.5)
      return g
    })
  // Snakes, each a chain of beads banded yellow and black.
  const LINKS = 34,
    COUNT = 4,
    snakes = new T.InstancedMesh(
      new T.SphereGeometry(1, 8, 6),
      new T.MeshStandardMaterial({ roughness: 0.35 }),
      LINKS * COUNT,
    )
  snakes.frustumCulled = false
  snakes.castShadow = true
  const yellow = new T.Color('#e8cf4d'),
    black = new T.Color('#20242a')
  for (let j = 0; j < LINKS * COUNT; j++) snakes.setColorAt(j, (j % LINKS) % 5 < 2 ? black : yellow)
  root.add(snakes)
  const o = new T.Object3D(),
    grip = new V(),
    end = new V(),
    p = new V(),
    q = new V(),
    b = new V()
  let shown = 0
  return {
    root,
    dispose: () => sweep(root),
    draw(v, ctx) {
      const { ship, at, sea, dt, t, actor } = ctx,
        { side, z, hull } = atRail(ctx, v)
      ship.localToWorld(grip.set(-(side + 0.02), hull.deckAt(z) + 1.12, z + 0.16))
      // It swings from the hand until it is let go, and comes up again to be read.
      const falling = v.held ? min(1, v.out / 3.2) : 0,
        read = v.last && v.last !== 'short' && v.rest > 0
      at(side + 0.62, 0, z + 0.62, end)
      const level = sea(end.x, end.z)
      shown += ((v.rest || v.grade ? 1 : 0) - shown) * damp(4, dt)
      const drop = v.held || (v.rest && shown < 0.6)
      end.y = v.held
        ? lerp(grip.y - 0.55, level - 0.4, falling)
        : lerp(level - 0.4, grip.y - 0.42, v.rest || v.grade ? shown : 1)
      if (!v.held && !v.rest && !v.grade) {
        end.x += 0.12 * sin(t * 1.9)
        end.z += 0.09 * cos(t * 1.6)
      }
      weight.visible = end.y > level - 0.3
      weight.position.copy(end)
      weight.rotation.set(read || (v.grade && v.best) ? 0.9 * shown : 0, 0, 0.1 * sin(t * 2))
      tallow.material = tallowOf(read || (v.grade && v.best) ? ground : '#efe3bd')
      if (v.held && falling === 1 && !v.wet) {
        v.wet = true
        wet.splash(p.copy(end).setY(level), 26, 1.3)
      }
      if (!v.held) v.wet = false
      // Taut while the lead falls. It bellies out along the water once it is down.
      const loose = v.held ? min(1, (v.slack ?? 0) / 3) : 0,
        top = b.copy(end).setY(end.y + 0.2)
      const point = (k, out) => {
        out.lerpVectors(grip, top, k)
        const bow = loose * sin(PI * k)
        out.x += cos(ctx.s.heading) * 0.55 * bow + 0.03 * loose * sin(t * 5 + k * 9)
        out.z += sin(ctx.s.heading) * 0.55 * bow
        out.y += 0.12 * bow
        return out
      }
      line.forEach((m, j) => stretch(m, point(j / N, p), point((j + 1) / N, q)))
      marks.forEach((m, j) => {
        const k = (((v.out * 0.55 + j * 1.15) % (1.15 * rags.length)) + 0) / 2.2
        m.visible = !!drop && v.held && falling === 1 && k < 1
        if (m.visible) point(k, m.position)
        m.rotation.y = t * 3 + j
      })
      grasp(actor, p.copy(grip).add(q.set(0, 0.02, 0)), point(0.12, q).add(b.set(0, 0.05, 0)))
      for (let k = 0; k < COUNT; k++) {
        const pace = 0.34 + 0.07 * k,
          run = ((v.t * pace + k * 2.7) % 9) - 3.4
        for (let j = 0; j < LINKS; j++) {
          const u = j / (LINKS - 1),
            along = run - u * 1.25,
            wag = 0.115 * sin(u * 11 - v.t * 5.2 + k * 2) * (0.35 + u)
          at(
            side + 1.55 + 0.72 * k + 0.35 * sin(along * 0.7 + k * 2) + wag,
            0,
            z + 0.4 + along * (k % 2 ? 1 : -1),
            o.position,
          )
          o.position.y =
            sea(o.position.x, o.position.z) + 0.012 + (j < 3 ? 0.035 * (1 - j / 3) : 0) - 0.03 * u
          const r =
            (j < 3 ? 0.038 : 0.043) * (1 - 0.55 * max(0, u - 0.72) * 3.2) * (0.92 + 0.08 * sin(u * PI))
          o.scale.set(r * 1.1, r, r * 1.35)
          o.updateMatrix()
          snakes.setMatrixAt(k * LINKS + j, o.matrix)
        }
      }
      snakes.instanceMatrix.needsUpdate = true
      wet.step(dt)
    },
  }
}
const tallows = new Map()
const tallowOf = (c) => {
  if (!tallows.has(c)) {
    const m = new T.MeshStandardMaterial({ color: c, roughness: 0.6 })
    m.userData.shared = true
    tallows.set(c, m)
  }
  return tallows.get(c)
}

// ── Rain ──
function rain(v, ctx) {
  const root = new T.Group(),
    nx = 18,
    nz = 16,
    w = 2.5,
    l = 2.3,
    { hull } = ctx.ship.userData,
    z0 = (v.spot = hull.helm[1] + 2.05),
    deck = hull.deckAt(z0),
    wet = droplets(110, 0.55)
  const frame = group(ctx.ship)
  root.add(wet.mesh)
  const geo = new T.PlaneGeometry(w, l, nx, nz).rotateX(-PI / 2),
    sheet = new T.Mesh(geo, surface('canvas', '#f4e4c2', 2, 2))
  sheet.castShadow = sheet.receiveShadow = true
  frame.add(sheet)
  // The camera stands on the deck, and rolls with it.
  v.ride = (side, up, ahead) => ctx.ship.localToWorld(new V(-side, up, ahead))
  frame.position.set(0, deck, z0)
  // Lines from its corners to the rigging and the rail.
  for (const [x, z, X, Y, Z] of [
    [-1, -1, -1.6, 2.15, -1.7],
    [1, -1, 1.5, 2.2, -1.7],
    [-1, 1, -1.5, 2.4, 1.7],
    [1, 1, 1.4, 2.5, 1.7],
  ])
    rod(frame, '#c3a468', [(x * w) / 2, 1.5, (z * l) / 2], [X, Y, Z], 0.012, 0.012, 5)
  // A wide cask under the lip.
  const cask = group(frame, 1.02, 0, -1.42)
  const side = new T.Mesh(
    new T.CylinderGeometry(0.4, 0.35, 0.62, 26, 1, true),
    surface('teak', '#b98254', 5, 1, ''),
  )
  side.material.side = T.DoubleSide
  side.position.y = 0.33
  side.castShadow = side.receiveShadow = true
  cask.add(side)
  for (const y of [0.12, 0.52])
    mesh(cask, new T.TorusGeometry(0.372 + 0.05 * y, 0.013, 6, 28), '#5c4630', 0, y, 0).rotation.x = PI / 2
  mesh(cask, new T.CircleGeometry(0.35, 24), '#5a3b26', 0, 0.05, 0).rotation.x = -PI / 2
  const wateriness = () =>
    new T.MeshStandardMaterial({ color: '#9fd0d6', roughness: 0.06, transparent: true, opacity: 0.82 })
  const fill = new T.Mesh(new T.CircleGeometry(0.385, 26), wateriness())
  fill.rotation.x = -PI / 2
  cask.add(fill)
  const pool = new T.Mesh(new T.CircleGeometry(1, 40), wateriness())
  pool.rotation.x = -PI / 2
  frame.add(pool)
  const stream = new T.Mesh(new T.TubeGeometry(new T.LineCurve3(new V(), new V(0, 1, 0)), 1, 1), wateriness())
  stream.material.opacity = 0.7
  frame.add(stream)
  const murky = new T.Color('#8b7a50'),
    clear = new T.Color('#a5dbe2'),
    lip = [0.78, -l / 2],
    p = new V()
  let open = 0
  return {
    root,
    dispose() {
      frame.removeFromParent()
      sweep(frame)
      sweep(root)
    },
    draw(v, ctx) {
      const { dt, t, ship, actor } = ctx,
        split = v.grade === 'split' ? ease(v.over, 0, 0.35) : 0,
        belly = v.belly * (1 - split)
      open += ((v.held && !v.over ? 1 : 0) - open) * damp(9, dt)
      const sag = 0.2 + 0.72 * belly,
        cx = 0.22,
        cz = -0.2
      const height = (x, z) => {
        const u = (2 * x) / w,
          e = (2 * z) / l,
          bowl = max(0, 1 - (u - 0.35 * cx) ** 2) * max(0, 1 - (e - 0.35 * cz) ** 2)
        // The aft edge is dished towards the cask, and pulled down to pour.
        const dish = exp(-(((x - lip[0]) / 0.3) ** 2)) * ease(-e, 0.2, 1)
        return (
          1.5 -
          sag * bowl ** 0.8 -
          dish * (0.13 + 0.3 * open + 0.2 * belly) +
          0.012 * sin(t * 7 + x * 5) * (1 - belly)
        )
      }
      const at = geo.attributes.position
      for (let i = 0; i < at.count; i++) {
        const x = at.getX(i),
          z = at.getZ(i)
        at.setY(i, height(x, z) - split * 0.7 * exp(-(((x + 0.2) / 0.22) ** 2)))
      }
      at.needsUpdate = true
      geo.computeVertexNormals()
      const low = height(cx * 0.35 * (w / 2), cz * 0.35 * (l / 2))
      pool.visible = belly > 0.03
      const size = 0.16 + 0.8 * belly ** 0.55
      pool.scale.set(size * (w / 2) * 0.92, size * (l / 2) * 0.92, 1)
      pool.position.set(cx * 0.4, low + sag * (0.1 + 0.42 * belly), cz * 0.4)
      pool.material.color.copy(murky).lerp(clear, v.clean)
      pool.material.opacity = lerp(0.93, 0.66, v.clean)
      fill.visible = v.cask > 0
      fill.position.y = 0.07 + 0.5 * v.cask
      fill.material.color.copy(clear).lerp(murky, min(1, v.foul * 3.4))
      // It leaves the lip in an arc and lands in the cask.
      const runs = open > 0.4 && v.belly > 0.01 && !v.over
      stream.visible = runs
      if (runs) {
        const y0 = height(...lip) + 0.03,
          pts = [0, 0.33, 0.66, 1].map(
            (k) => new V(lerp(lip[0], 1.02, k), y0 - (y0 - fill.position.y) * k * k, lip[1] - 0.28 * k),
          )
        stream.geometry.dispose()
        stream.geometry = new T.TubeGeometry(
          new T.CatmullRomCurve3(pts),
          12,
          0.035 + 0.02 * min(1, v.belly * 3) + 0.004 * sin(t * 31),
          9,
        )
        stream.material.color.copy(pool.material.color)
        if (Math.random() < dt * 40)
          wet.splash(frame.localToWorld(p.set(1.02, fill.position.y, -1.42)), 1, 0.55)
      }
      if (split && !v.burst) {
        v.burst = true
        // It tears down the middle, from one seam nearly to the other.
        const rip = nx / 2 - 2,
          all = [...geo.index.array]
        geo.setIndex(
          all.filter((_, i) => {
            const cell = floor(i / 6)
            return (
              cell % nx !== rip + (floor(cell / nx) % 3 === 1 ? 1 : 0) ||
              floor(cell / nx) < 2 ||
              floor(cell / nx) > nz - 3
            )
          }),
        )
        wet.splash(frame.localToWorld(p.set(0, 0.8, 0)), 80, 1.4)
      }
      // Drops land on the cloth and on the deck.
      if (v.left > 0 && Math.random() < dt * 45)
        wet.splash(
          frame.localToWorld(p.set((Math.random() - 0.5) * w, 1.5 - sag * 0.6, (Math.random() - 0.5) * l)),
          1,
          0.35,
        )
      ship.localToWorld(actor.actor.position.set(0.05, deck + 0.02, z0 - l / 2 - 0.62))
      actor.actor.quaternion.copy(ship.quaternion)
      actor.actor.rotateY(0.15)
      actor.actor.updateMatrixWorld(true)
      const pull = height(lip[0] - 0.3, lip[1])
      grasp(
        actor,
        frame.localToWorld(p.set(0.5, pull, lip[1] - 0.03)),
        frame.localToWorld(new V(0.1, pull + 0.03, lip[1] - 0.03)),
      )
      wet.step(dt)
    },
  }
}

// ── Another hull ──
function beside(ctx, hull, kind, gap, v) {
  const { at, ship, s, time, storm, coast } = ctx,
    come = 1 - (1 - min(1, v.t / 2.6)) ** 3
  const off = v.over ? ease(v.over, 1.4, 4) : 0,
    clear = ship.userData.hull.beam + shape(kind).beam + gap
  at(clear + 2 * (1 - come), 0, 2.2 + 20 * (1 - come) - 9 * off, hull.position)
  return { clear, yaw: -s.heading, float: (yaw, heel) => floatHull(hull, time, yaw, heel, storm, coast) }
}
function hulk(v) {
  const root = new T.Group(),
    kind = 'dhow',
    h = shape(kind),
    hull = group(root),
    people = []
  hull.userData.gust = { value: 0 }
  buildShip(hull, kind, { bare: true, paint: '#5d5145' })
  // What is left of her mast, and the rest of it over the side with the sail.
  const top = group(hull),
    m = h.masts[0],
    y = h.deckAt(m.foot)
  rod(top, '#8a6547', [0, y - 0.2, m.foot], [0.06, y + 1.5, m.foot + 0.05], 0.15, 0.12, 9)
  for (let j = 0; j < 7; j++)
    rod(
      top,
      '#c9a273',
      [0.06 + 0.07 * cos(j), y + 1.4, m.foot + 0.05 + 0.07 * sin(j)],
      [0.06 + 0.1 * cos(j), y + 1.62 + 0.24 * abs(sin(j * 2.3)), m.foot + 0.05 + 0.1 * sin(j)],
      0.035,
      0.004,
      5,
    )
  const fallen = [
    [-0.7, y + 0.75, m.foot + 0.9],
    [h.beam + 3.2, -0.2, m.foot + 3.2],
  ]
  rod(top, '#8a6547', ...fallen, 0.12, 0.07, 9)
  const pts = [],
    faces = []
  for (let j = 0; j <= 8; j++)
    for (let k = 0; k <= 4; k++) {
      const u = 0.25 + 0.09 * j
      const at = fallen[0].map((x, i) => lerp(x, fallen[1][i], u))
      pts.push([
        at[0] + 0.15 * k,
        at[1] - 0.24 * k - 0.05 * sin(j * 2 + k),
        at[2] + 0.32 * k * (0.7 + 0.3 * sin(j * 1.7)),
      ])
      if (j && k) {
        const i = pts.length - 1
        faces.push([i, i - 1, i - 6], [i, i - 6, i - 5])
      }
    }
  cloth(top, surface('canvas', '#d8c39a', 2, 2), pts, faces)
  for (const k of [-1, 1])
    rod(
      top,
      '#b1905c',
      [0.06, y + 1.45, m.foot],
      [k * h.beam * 0.95, h.railY(m.foot - 1) - 0.1, m.foot - 1],
      0.02,
      0.02,
      5,
    )
  bake(top)
  const boat = launch(root, 'yawl')
  boat.post.visible = boat.lineMesh.visible = false
  boat.blade.position.set(0.5, 0.3, -0.4)
  boat.blade.rotation.z = 1.2
  const aboard = (parent, key, look = {}) => {
    const p = passer(parent, { ...appearance({ port: v.from, key, model: 4, load: 'none' }), ...look })
    people.push(p)
    return p
  }
  const rower = aboard(boat.frame, 'salvor-0'),
    climber = aboard(hull, 'salvor-1'),
    loads = [],
    foam = droplets(150, 1, 60)
  root.add(foam.mesh)
  let low = 1
  const p = new V()
  return {
    root,
    dispose: () => sweep(root, people),
    draw(v, ctx) {
      const { t, dt, at, sea, time, storm, coast, s } = ctx,
        place = beside(ctx, hull, kind, 4.6, v)
      low += (v.left - low) * damp(1.5, dt)
      const sunk = v.grade === 'lost' ? ease(v.over, 0, 2.6) : 0,
        roll = 0.17 + 0.2 * (1 - low) + 1.15 * sunk
      place.float(-s.heading + 0.42, roll + 0.03 * sin(t * 0.7))
      hull.position.y -= 0.72 + 0.6 * (1 - low) + 5.2 * sunk
      if (sunk > 0 && sunk < 1 && Math.random() < dt * 40)
        foam.splash(
          at(place.clear + 3 * (Math.random() - 0.5), 0.1, 2.2 + 8 * (Math.random() - 0.5), p),
          6,
          2.1,
        )
      // The boat lies against her side, and pulls back to us with what it has.
      const safe = v.grade && v.grade !== 'lost' && v.grade !== 'left' ? ease(v.over, 0.2, 3.2) : 0,
        out = v.boat.length || v.going || v.grade === 'lost' ? 1 : 0
      boat.at = (boat.at ?? 0) + (out - safe * 0.9 - (boat.at ?? 0)) * damp(2.4, dt)
      const near = ctx.ship.userData.hull.beam + 1.5
      at(
        lerp(near, place.clear - h.beam - 1.15, max(0, boat.at)),
        0,
        1.6 + 1.2 * boat.at,
        boat.frame.position,
      )
      const drown = v.grade === 'lost' ? ease(v.over, 0.6, 1.6) : 0
      floatHull(boat.frame, time, PI - s.heading + 0.12, 0.9 * drown, storm, coast)
      boat.frame.position.y -= 1.3 * drown
      boat.frame.visible = drown < 1
      rower.root.position.set(0, 0.15, -1)
      rower.root.visible = !drown
      rower.move(t, 0, 0, true, 0, (r) => {
        r.spine.rotation.x += 0.2 + 0.2 * sin(t * 2.2) * (boat.at > 0.05 && boat.at < 0.95 ? 1 : 0.1)
        for (const a of r.arms) a.upper.rotation.x -= 0.9
      })
      // One of them goes from the rail to the hatch and below.
      const g = v.going ? v.going / 1.7 : 0,
        walk = g < 0.5 ? ease(g, 0, 0.35) : 1 - ease(g, 0.65, 1),
        below = g > 0.3 && g < 0.7
      climber.root.visible = out && !below && !v.grade
      climber.root.position.set(...h.on(lerp(h.beam * 0.6, 0.1, walk), lerp(-1.4, -0.8, walk), 0.02))
      climber.root.rotation.y = g > 0.5 ? PI / 2 : -PI / 2
      climber.move(t, g * 22, g && !below ? 1.4 : 0, true, 0)
      while (loads.length < v.boat.length) {
        const j = loads.length,
          o = v.boat[j],
          g = group(
            boat.frame,
            (j % 2 ? 0.26 : -0.26) * (j < 3 ? 1 : 0),
            0.17 + (j > 2 ? 0.4 : 0),
            0.35 + 0.62 * floor(j / 2),
          )
        if (o.man) {
          const man = aboard(g, 'saved-' + v.from)
          man.root.position.y = -0.1
          loads.push({ g, man })
          continue
        }
        if (o.silver || o.piece) {
          const [a, b, c] = o.chest ? [0.62, 0.36, 0.4] : [0.34, 0.2, 0.24]
          box(g, surface('teak', '#7c4f30', 1, 1), 0, b / 2, 0, a, b, c)
          for (const x of [-0.36, 0.36]) box(g, '#3b3330', x * a, b / 2, 0, 0.05, b + 0.02, c + 0.02)
          box(g, '#c99b45', 0, b * 0.6, c / 2 + 0.01, 0.08, 0.09, 0.02)
        } else parcel(g, consignments[o.key % consignments.length], 0, 0, 0, 0.8)
        bake(g)
        loads.push({ g })
      }
      for (const { g, man } of loads) {
        g.visible = !drown
        man?.move(t, 0, 0, true, 0.2 * sin(t))
      }
      foam.step(dt)
    },
  }
}
function pilgrims(v) {
  const root = new T.Group(),
    kind = 'dhow',
    h = shape(kind),
    { who } = v
  const model = makeShip(root, {
    id: 'pilgrims',
    home: 7,
    shape: kind,
    crew: 3,
    cloth: 0,
    cargo: 2,
    hold: 0,
    alert: 0,
    flash: 0,
    look: lookOf(who),
  })
  const r = rng(77),
    people = Array.from({ length: handheld ? 6 : 13 }, (_, j) => {
      const look = appearance({
        port: j % 3 ? 5 : 7,
        key: 'pilgrim-' + j,
        model: j % 4 === 1 ? 5 : 4,
        load: 'none',
      })
      const white = ['#fbf6e8', '#f3ead6', '#efe9dc'][j % 3]
      const p = passer(model.parent, { ...look, coat: white, shirt: white, dye: white })
      const z = lerp(h.fore * 0.52, h.aft * 0.42, (j + 0.5) / (handheld ? 6 : 13))
      // They crowd the side that faces us.
      p.root.position.set(...h.on(h.half(z, h.railY(z)) * (j % 3 === 2 ? 0.1 : 0.66), z + 0.2 * r(), 0.02))
      p.root.rotation.y = PI / 2 + 0.5 * (r() - 0.5)
      return p
    })
  // The casks go over on a line.
  const casks = [0, 1, 2].map(() => {
    const g = group(root)
    cyl(g, surface('teak', '#a8734a', 4, 1, ''), 0, 0, 0, 0.21, 0.21, 0.56, 14)
    for (const y of [-0.18, 0.18]) cyl(g, '#4d3b2b', 0, y, 0, 0.217, 0.217, 0.03, 14)
    bake(g)
    return g
  })
  const a = new V()
  return {
    root,
    dispose() {
      model.dispose()
      sweep(root, people)
    },
    draw(v, ctx) {
      const { t, at, s, view, ship } = ctx,
        place = beside(ctx, model.parent, kind, 4.4, v),
        glad = v.grade === 'give'
      place.float(-s.heading + 0.1, 0.02)
      model.show(9, view.r.shadowMap.enabled === false, t, 0)
      model.hail(t)
      people.forEach((p, j) =>
        p.move(t + j * 1.7, 0, 0, j < (handheld ? 3 : 9), 0.12 * sin(t + j), (r) => {
          const lift = glad ? 2.5 : j % 3 === 0 ? 1.9 : 0.35
          r.arms[j % 2].upper.rotation.x -= lift + 0.25 * sin(t * 3 + j)
          if (glad) r.arms[1 - (j % 2)].upper.rotation.x -= 2.3 + 0.2 * sin(t * 3.4 + j)
        }),
      )
      casks.forEach((c, j) => {
        const k = v.grade === 'give' || v.grade === 'sell' ? ease(v.over, 0.1 + 0.55 * j, 1.5 + 0.55 * j) : 0
        c.visible = k > 0 && k < 1
        if (!c.visible) return
        at(lerp(ship.userData.hull.beam, place.clear - h.beam + 0.3, k), 0, lerp(0.4, 1.4, k), a)
        c.position.copy(a).setY(lerp(1.7, h.railY(0) + 0.3, k) + 0.9 * sin(PI * k))
        c.rotation.set(0, -s.heading, PI / 2)
      })
    },
  }
}

// ── The great storm ──
const RUN = 11.5
// Move the ship up or down, and the player with her.
function heave({ ship, actor }, by) {
  ship.position.y += by
  actor.actor.position.y += by
  ship.updateMatrixWorld()
}
function rides(v, ship, dt) {
  // The yard is lowered and the sail gathered in.
  ship.userData.reef.value = 1
  // The eye stands on the deck, and looks up and down a little less than she does.
  v.ride ??= (side, up, ahead) => ship.localToWorld(new V(-side, up, ahead))
  v.pitch = lerp(v.pitch ?? 0, -ship.rotation.x, damp(5, dt))
  v.roll = lerp(v.roll ?? 0, ship.rotation.z, damp(4, dt))
}
function storm(v) {
  const root = new T.Group(),
    foam = droplets(300, 0.95, 110)
  foam.tint.set('#aab6c0')
  root.add(foam.mesh)
  let bale
  const p = new V()
  return {
    root,
    dispose() {
      greatSea.high = 0
      sweep(root)
    },
    draw(v, ctx) {
      const { s, at, sea, dt, ship } = ctx,
        course = s.heading - v.head,
        { hull } = ship.userData
      // The next sea to come, or the one that has just gone under her.
      const next = v.waves.find((w) => v.since < w.at + 1.15) ?? v.waves.at(-1),
        left = next.at - v.since,
        dist = left * RUN,
        from = course + next.angle
      greatSea.way.x = -sin(from)
      greatSea.way.z = cos(from)
      greatSea.at.x = s.x + sin(from) * dist
      greatSea.at.z = s.z - cos(from) * dist
      greatSea.high =
        v.asking || v.lost ? 0 : next.high * (1 - ease(left, 1.9, 3)) * (1 - ease(-left, 0.45, 1.15))
      rides(v, ship, dt)
      const met = v.last
      if (met && met !== v.shown) {
        v.shown = met
        v.jolt = met.met === 'clean' ? v.jolt : v.t
        const n = { clean: 40, green: 110, broad: 230 }[met.met],
          power = { clean: 2.2, green: 3.4, broad: 4.6 }[met.met],
          side = met.met === 'clean' ? 0 : Math.sign(met.angle - v.head) * hull.beam
        for (let j = 0; j < 8; j++) {
          at(
            side * (0.5 + 0.5 * Math.random()),
            0,
            hull.fore * (met.met === 'broad' ? 1 - 0.22 * j : 1 - 0.05 * j),
            p,
          )
          foam.splash(p.setY(max(sea(p.x, p.z), hull.railAt(1) * 0.6)), n / 8, power, 1.1)
        }
      }
      // What was thrown over floats away astern.
      if (v.tossed != null) {
        if (!bale) {
          bale = group(root)
          parcel(bale, consignments[v.spare.key % consignments.length], 0, 0, 0, 1)
          bake(bale)
        }
        const k = v.t - v.tossed,
          fall = min(1, k / 0.8)
        at(hull.beam * (0.5 + 1.7 * fall) + 0.3 * k, 0, 1.5 - max(0, k - 0.8) * 4.5, bale.position)
        bale.position.y = lerp(
          1.9 + 1.2 * sin(PI * fall),
          sea(bale.position.x, bale.position.z) - 0.15,
          fall ** 3,
        )
        bale.rotation.set(k * 1.4, k * 0.6, 0)
        bale.visible = k < 7
        if (fall === 1 && !v.sploshed) {
          v.sploshed = true
          foam.splash(bale.position, 40, 1.9)
        }
      }
      if (v.lost) {
        const k = ease(v.t - v.lostAt, 0, 6)
        v.list = 0.5 * k
        heave(ctx, -1.5 * k)
      } else {
        // Only a sea that was badly met comes over the rail.
        const wet = met && met.met !== 'clean' ? 0.5 * exp(-3 * (v.since - met.at)) : 0
        let under = 0
        for (const z of [0.62, 0.4, 0.2, 0, -0.2, -0.4, -0.6, -0.8])
          for (const x of [-0.85, 0, 0.85]) {
            const along = (z > 0 ? hull.fore : -hull.aft) * z
            ship.localToWorld(p.set(x * hull.half(along, hull.railY(along)), hull.deckAt(along), along))
            under = max(under, sea(p.x, p.z) + 0.2 - p.y)
          }
        v.dry = lerp(v.dry ?? 0, max(0, under - wet), damp(under > (v.dry ?? 0) ? 30 : 5, dt))
        heave(ctx, v.dry)
      }
      foam.step(dt)
    },
  }
}

// ── The reef ──
const breakerShader = {
  vertexShader: `attribute float lift;varying vec2 at;varying float rise;uniform float t;
  void main(){at=uv;rise=lift;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 at;varying float rise;uniform float t,seed,glow;uniform vec2 gap;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  void main(){
    float x=at.x,y=at.y;
    float open=smoothstep(gap.y,gap.y+2.6,abs(x-gap.x)+1.4*(n(vec2(x*.3,seed))-.5));
    #ifdef CURTAIN
    // Water flung up off the crest, ragged at the top.
    float torn=.5*n(vec2(x*.9,y*1.6-t*1.5+seed))+.32*n(vec2(x*2.7,y*3.4-t*2.6))+.18*n(vec2(x*7.,y*8.-t*3.8));
    float a=smoothstep(.0,.3,torn-y*.72-.04)*smoothstep(.12,.5,rise)*open*(1.-.55*y);
    vec3 c=mix(vec3(.3,.38,.56),vec3(.9,.95,1.),smoothstep(.25,.8,torn+.35*y))*glow;
    #else
    // Foam in streaks, thrown shoreward and draining back between the seas.
    vec2 p=vec2(x,y*9.+seed);
    float big=n(p*vec2(.21,.35)-vec2(0.,t*.8)),streak=n(p*vec2(1.5,.42)+vec2(3.,-t*1.3)),fine=n(p*vec2(4.6,2.6)+vec2(t*.6,-t*2.2)),
      grain=n(p*vec2(11.,8.)-vec2(0.,t*2.));
    float body=.34*big+.34*streak+.2*fine+.12*grain;
    float across=smoothstep(0.,.3,y)*(1.-smoothstep(.62,1.,y));
    float a=smoothstep(.66-.3*across-.24*rise,.8-.24*across-.2*rise,body)*open*smoothstep(0.,.12,across+.25*rise);
    float lit=clamp(.9*rise+2.1*(.5*streak+.3*fine+.2*grain-.42),0.,1.);
    vec3 c=mix(vec3(.17,.23,.38),vec3(.86,.92,1.),lit)*glow;
    #endif
    gl_FragColor=vec4(c,a*.96);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
}
function breakers(root, gap, seed) {
  const nx = handheld ? 70 : 120,
    nz = 8,
    width = 110,
    deep = 11,
    geo = new T.PlaneGeometry(width, deep, nx, nz).rotateX(-PI / 2),
    at = geo.attributes.position,
    uv = geo.attributes.uv
  geo.setAttribute('lift', new T.BufferAttribute(new Float32Array(at.count), 1))
  for (let i = 0; i < at.count; i++) uv.setX(i, at.getX(i))
  const m = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      ...breakerShader,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        t: { value: 0 },
        seed: { value: seed * 7.3 },
        glow: { value: 1 },
        gap: { value: new T.Vector2(gap, gapHalf - 0.6) },
      },
    }),
  )
  m.frustumCulled = false
  const spray = new T.Mesh(
    new T.PlaneGeometry(width, 1, nx, 1),
    new T.ShaderMaterial({
      ...breakerShader,
      defines: { CURTAIN: 1 },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: m.material.uniforms,
    }),
  )
  const high = spray.geometry.attributes
  spray.geometry.setAttribute('lift', new T.BufferAttribute(new Float32Array(high.position.count), 1))
  for (let i = 0; i < high.uv.count; i++) high.uv.setX(i, high.position.getX(i))
  spray.frustumCulled = false
  spray.renderOrder = 1
  const g = group(root)
  g.add(m, spray)
  // Heads of coral that show between one sea and the next.
  const heads = group(g),
    r = rng(300 + floor(seed * 50))
  for (let j = 0; j < 26; j++) {
    const x = (r() - 0.5) * 80
    if (abs(x - gap) < gapHalf + 1) continue
    oval(
      heads,
      '#2a2f35',
      x,
      -0.05 + 0.2 * r(),
      (r() - 0.4) * 5,
      0.5 + 0.9 * r(),
      0.25 + 0.4 * r(),
      0.4 + 0.7 * r(),
      true,
    )
  }
  bake(heads)
  return { g, m, spray, nx, gap, seed }
}
function reef(v) {
  const root = new T.Group(),
    lines = v.gaps.map((gap, j) => breakers(root, gap, j + 1)),
    foam = droplets(handheld ? 160 : 320, 0.9, handheld ? 60 : 130),
    p = new V()
  foam.tint.set('#c3cfe6')
  root.add(foam.mesh)
  return {
    root,
    dispose: () => sweep(root),
    draw(v, ctx) {
      const { s, sea, dt, t, ship } = ctx,
        course = s.heading - v.head,
        c = cos(course),
        n = sin(course)
      // Placed from the course she was on, whichever way she now points.
      const place = (x, ahead, out) =>
        out.set(s.x + c * (x - v.x) + n * (ahead - v.run), 0, s.z + n * (x - v.x) - c * (ahead - v.run))
      const come = ease(v.t, 0, 2.2)
      lines.forEach(({ g, m, spray, nx, gap, seed }, j) => {
        place(0, reefLines[j], g.position)
        g.rotation.y = -course
        const { position: at, lift } = m.geometry.attributes
        // The height of the sea is worked out at every second column of three rows,
        // and the rest is drawn between them.
        const row = nx + 1,
          rows = at.count / row,
          level = [0, (rows - 1) / 2, rows - 1].map((r) =>
            Array.from({ length: nx / 2 + 1 }, (_, c2) => {
              const k = Math.round(r) * row + 2 * c2,
                x = at.getX(k),
                z = at.getZ(k)
              return sea(g.position.x + c * x - n * z, g.position.z + n * x + c * z)
            }),
          )
        for (let i = 0; i < at.count; i++) {
          const x = at.getX(i),
            z = at.getZ(i),
            k = 1 - abs(z + 0.6) / 5.5,
            shut = ease(abs(x - gap), gapHalf - 0.4, gapHalf + 3)
          // Each stretch heaves up, topples and falls away in its own time.
          const beat = sin(x * 0.19 + seed * 2.1 + 1.6 * sin(x * 0.07 + seed)) * 2.4 - t * 1.15,
            heave = max(0, sin(beat)) ** 2.2,
            l = shut * max(0, k) * heave
          const down = floor(i / row) / ((rows - 1) / 2),
            part = min(1, floor(down)),
            across = (i % row) / 2,
            near = floor(across),
            next = min(nx / 2, near + 1)
          const high = (r) => lerp(level[r][near], level[r][next], across - near)
          lift.setX(i, l)
          at.setY(i, lerp(high(part), high(part + 1), down - part) + 0.1 + 1.75 * l)
        }
        at.needsUpdate = lift.needsUpdate = true
        // The flung water stands on the crest of it.
        const flung = spray.geometry.attributes,
          crest = 4 * (nx + 1)
        for (let i = 0; i <= nx; i++) {
          const l = lift.getX(crest + i),
            foot = at.getY(crest + i) - 0.25
          for (const [k, y] of [
            [i, foot + 0.4 + 2.3 * l],
            [i + nx + 1, foot],
          ]) {
            flung.position.setXYZ(k, at.getX(crest + i), y, at.getZ(crest + i))
            flung.lift.setX(k, l)
          }
        }
        flung.position.needsUpdate = flung.lift.needsUpdate = true
        m.material.uniforms.t.value = t
        m.material.uniforms.glow.value = 0.72 * come
        if (Math.random() < dt * 16) {
          const x = v.x + (Math.random() - 0.5) * 46
          if (abs(x - gap) > gapHalf + 1.4 && abs(reefLines[j] - v.run) < 75)
            foam.splash(
              place(x, reefLines[j] + 1.5 * (Math.random() - 0.5), p).setY(0.9),
              9,
              2.2 + 1.4 * Math.random(),
              0.5,
            )
        }
      })
      rides(v, ship, dt)
      const hit = v.lost ? v.lostAt : v.scraped
      if (hit != null && v.shown !== hit) {
        v.shown = hit
        v.jolt = v.t
        const { hull } = ship.userData
        ctx.at(hull.beam * 0.8, 0.6, hull.fore * 0.7, p)
        foam.splash(p, 90, 3.4)
      }
      if (v.lost) {
        // She lies over on the coral and each sea lifts her and lets her down.
        const k = ease(v.t - v.lostAt, 0, 0.9),
          thump = max(0, sin(t * 1.7)) ** 3
        v.list = k * (0.22 + 0.05 * thump)
        heave(ctx, k * (0.35 + 0.28 * thump))
        ship.rotation.x -= 0.09 * k
        if (thump > 0.8 && Math.random() < dt * 20)
          foam.splash(ctx.at(2.4, 0.4, 3 * Math.random(), p), 14, 2.6)
      }
      foam.step(dt)
    },
  }
}

export const rareArt = { amber, lead, rain, hulk, pilgrims, storm, reef }
