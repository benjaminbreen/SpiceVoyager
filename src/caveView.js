// A cave as it is seen on foot: the rock, the old pictures on it, the men who
// use it and what they have hidden. The shape and the contents come from
// caves.js, and the stone, the water and the glow from caveRock.js.
import * as T from 'three'
import { group, box, cyl, oval, rod, cloth, bake, mesh, surface, handheld } from './mesh.js'
import { caveRock, patchOn, onWall } from './caveRock.js'
import { caveOf } from './caves.js'
import { clearance, floorAt, hollow, roofOf, waterDepth } from './caveShape.js'
import { wallPicture } from './rockArt.js'
import { relicModel } from './relicArt.js'
import { relics } from './relics.js'
import { citizen } from './citizen.js'
import { contact } from './cargo.js'
import { parcel } from './portGoods.js'
import { fightArt } from './fightArt.js'
import { clamp, rng } from './world.js'

const { sin, cos, PI, max, min, hypot, atan2, exp } = Math

// A sea chest with iron straps. lift: how far the lid is up, from 0 to 1.
export function chest(parent, x, y, z, turn, size = 1) {
  const g = group(parent, x, y, z)
  g.rotation.y = turn
  g.scale.setScalar(size)
  const wood = surface('teak', '#b98a5c'),
    iron = '#3a3634',
    low = group(g)
  box(low, wood, 0, 0.27, 0, 1.06, 0.5, 0.62)
  for (const s of [-1, 1]) {
    box(low, iron, s * 0.38, 0.27, 0, 0.06, 0.52, 0.65)
    box(low, '#a98d61', s * 0.55, 0.32, 0, 0.03, 0.05, 0.24)
  }
  box(low, '#120d0a', 0, 0.515, 0, 0.98, 0.012, 0.54)
  bake(low)
  const lid = group(g, 0, 0.53, -0.31)
  box(lid, wood, 0, 0.055, 0.31, 1.08, 0.1, 0.64)
  for (const s of [-1, 1]) box(lid, iron, s * 0.38, 0.06, 0.31, 0.06, 0.12, 0.66)
  box(lid, '#8d7347', 0, 0.02, 0.635, 0.1, 0.14, 0.03)
  bake(lid)
  return { g, lift: (k) => (lid.rotation.x = -1.9 * k) }
}
export const goods = [
  { form: 'jar', dye: '#7b3c28', trim: '#5d4433' },
  { form: 'sack', dye: '#8a4a2c', trim: '#2f4a55' },
  { form: 'print', dye: '#8f2f2a', trim: '#d9c08c' },
  { form: 'bolt', dye: '#27436b', trim: '#c7a35a' },
]
// What the smugglers have hidden, under matting until it is searched.
function hoard(scene, at, y, seed) {
  const g = group(scene, at.x, y, at.z),
    r = rng(seed)
  r()
  g.rotation.y = r() * 6.28
  contact(g, 1.7).position.y = 0.05
  const box1 = chest(g, 0, 0.02, 0, 0.1, 1),
    box2 = chest(g, -0.18, 0.62, 0.02, -0.16, 0.62)
  const pile = group(g)
  parcel(pile, goods[0], 0.92, 0, 0.2, 1.05)
  parcel(pile, goods[0], 1.06, 0, -0.42, 0.9)
  parcel(pile, goods[1], -0.96, 0, 0.1, 1)
  parcel(pile, goods[1], -0.8, 0, -0.54, 0.92)
  parcel(pile, goods[2], 0.1, 0, 0.74, 0.86)
  parcel(pile, goods[3], 0.42, 0.56, 0, 0.72)
  // The mat hangs in folds over the pile.
  const pts = [],
    faces = [],
    n = 9
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * 3,
        v = (j / n - 0.5) * 2.5
      const d = hypot(u / 1.5, v / 1.25)
      const h =
        1.06 * (1 - clamp((d - 0.42) / 0.62, 0, 1) ** 1.4) + 0.07 * sin(u * 5 + v * 3) * min(1, d * 1.4)
      pts.push([u * (0.94 - 0.12 * d), max(0.05, h), v * (0.94 - 0.12 * d)])
      if (i && j) {
        const a = j * (n + 1) + i
        faces.push([a, a - 1, a - n - 2, a, a - n - 2, a - n - 1])
      }
    }
  const mat = group(g)
  cloth(mat, surface('cane', '#b79a68', 3, 3, 'xz'), pts, faces)
  // The mat thrown off beside it.
  const off = group(g, 1.5, 0.05, 1.2)
  off.rotation.y = 0.7
  const roll = cyl(off, surface('cane', '#b79a68', 3, 1, 'xz'), 0, 0.13, 0, 0.13, 0.13, 1.7, 16)
  roll.rotation.z = PI / 2
  box(off, surface('cane', '#b79a68', 3, 1, 'xz'), 0, 0.015, 0.3, 1.7, 0.02, 0.62)
  let shown = 0
  return (searched, dt) => {
    shown = searched ? min(1, shown + dt * 1.8) : 0
    mat.visible = !searched
    off.visible = searched
    pile.visible = box2.g.visible = searched
    box1.lift(shown)
    box2.lift(shown * 0.8)
  }
}

// The watchmen's fire, with a pot over it and two of them beside it.
// done: the mark in the save that they have been driven off.
export function watch(scene, w, at, ground, done) {
  const y = ground(at.x, at.z)
  const g = group(scene, at.x, y, at.z),
    low = group(g)
  for (let j = 0; j < 9; j++)
    oval(low, '#4f4a45', 0.42 * cos(j * 0.698), 0.05, 0.42 * sin(j * 0.698), 0.13, 0.1, 0.12, true)
  for (let j = 0; j < 6; j++)
    rod(low, '#33211a', [0.36 * sin(j * 1.05), 0.05, 0.36 * cos(j * 1.05)], [0.02, 0.22, 0], 0.04)
  for (const a of [0, 2.1, 4.2]) rod(low, '#4c3a2b', [0.52 * sin(a), 0, 0.52 * cos(a)], [0, 1.02, 0], 0.018)
  cyl(low, '#26221f', 0, 0.52, 0, 0.17, 0.12, 0.18, 14)
  bake(low)
  const hot = new T.MeshBasicMaterial({
    color: '#ff8a2a',
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const flames = Array.from({ length: 7 }, (_, j) => {
    const m = mesh(g, new T.ConeGeometry(0.09, 0.42, 7), hot, 0.12 * sin(j * 2.4), 0.2, 0.12 * cos(j * 2.4))
    return m
  })
  const men = [0, 1].map((k) => {
    const a = 0.6 + k * 2.3
    const man = citizen(scene, {
      port: w.fromPort,
      key: 'cave-' + w.key + '-' + k,
      country: true,
      model: 4 + k * 2,
      load: 'gourd',
    })
    const x = at.x + 1.7 * sin(a),
      z = at.z + 1.7 * cos(a)
    man.actor.position.set(x, ground(x, z) + 0.03, z)
    const shade = contact(scene, 0.55)
    shade.position.set(x, man.actor.position.y + 0.03, z)
    return { man, x, z, shade }
  })
  return {
    at: new T.Vector3(at.x, y + 0.55, at.z),
    update(game, t) {
      const here = !game.s.wild?.[done] && !game.fight
      flames.forEach((m, j) => {
        m.scale.set(1, 0.8 + 0.4 * sin(t * 13 + j * 4), 1)
        m.position.y = 0.17 + 0.16 * m.scale.y
        m.rotation.z = 0.25 * sin(t * 8 + j * 2)
      })
      for (const [k, q] of men.entries()) {
        q.man.actor.visible = q.shade.visible = here
        if (!here) continue
        // They watch the fire until they hear someone.
        const d = hypot(game.s.x - q.x, game.s.z - q.z),
          to = d < 11 ? { x: game.s.x, z: game.s.z } : at
        const want = atan2(to.x - q.x, to.z - q.z)
        const turn = want - q.man.actor.rotation.y
        q.man.actor.rotation.y += atan2(sin(turn), cos(turn)) * 0.06
        q.man.animate(t + k * 7, 0, 0, false, 0, 0, false, {})
      }
      return here || game.fight ? 1 : 0.55
    },
  }
}

// A wreck's timber washed in and rotting, with small pale mushrooms that shine
// in the dark. Rumphius saw such a kind on Ambon and called it the fiery fungus.
function driftwood(scene, c, seed) {
  const pool = c.pools[0],
    r = rng(seed * 31 + 7)
  r()
  let at = null
  for (let k = 0; k < 60 && !at; k++) {
    const a = r() * 6.28,
      x = pool.x + cos(a) * (pool.r + 0.9),
      z = pool.z + sin(a) * (pool.r + 0.9),
      free = clearance(c, x, z)
    if (free > 0.35 && free < 1.7) at = { x, z, a }
  }
  if (!at) return () => {}
  const y = floorAt(c, at.x, at.z),
    g = group(scene, at.x, y, at.z),
    low = group(g)
  g.rotation.y = -at.a + PI / 2 + 0.3
  const wood = surface('teak', '#6d5a48')
  rod(low, wood, [-1.3, 0.1, 0], [1.2, 0.2, 0.1], 0.17, 0.13, 9)
  rod(low, wood, [-0.5, 0.2, 0.05], [-0.9, 0.7, -0.2], 0.07, 0.04, 7)
  bake(low)
  const caps = new T.MeshBasicMaterial({ color: '#8dffb0' }),
    dome = new T.SphereGeometry(1, 10, 6, 0, PI * 2, 0, PI * 0.5),
    n = handheld ? 14 : 30
  const list = new T.InstancedMesh(dome, caps, n),
    stems = new T.InstancedMesh(
      new T.CylinderGeometry(0.2, 0.26, 1, 6),
      new T.MeshBasicMaterial({ color: '#3f8f6a' }),
      n,
    )
  const o = new T.Object3D(),
    tint = new T.Color()
  for (let k = 0; k < n; k++) {
    const u = -1.2 + 2.3 * r(),
      side = (r() - 0.5) * 1.8,
      s = 0.022 + 0.034 * r() ** 2,
      h = 0.03 + r() * 0.05
    const x = u,
      z = 0.05 + 0.14 * sin(side),
      yy = 0.14 + 0.04 * u + 0.14 * cos(side)
    o.position.set(x, yy + h, z)
    o.rotation.set(side * 0.5, 0, (r() - 0.5) * 0.4)
    o.scale.set(s, s * 0.62, s)
    o.updateMatrix()
    list.setMatrixAt(k, o.matrix)
    list.setColorAt(k, tint.setScalar(0.55 + 0.6 * r()))
    o.position.y = yy + h * 0.5
    o.scale.set(s * 0.6, h, s * 0.6)
    o.updateMatrix()
    stems.setMatrixAt(k, o.matrix)
  }
  g.add(list, stems)
  return (dark, t) => {
    const f = 0.35 + 0.65 * dark
    caps.color.setRGB(0.3 * f, 1.05 * f * (0.94 + 0.06 * sin(t * 0.9)), 0.52 * f)
  }
}

// Bats under the roof of the tall chamber. They are up and about while you are near.
function bats(scene, c) {
  const room = c.room.hall,
    n = handheld ? 5 : 11,
    wing = new T.BufferGeometry()
  wing.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0.07, 0, 0, -0.07, 0.2, 0, -0.1, 0.17, 0, 0.09, 0.36, 0, -0.03], 3),
  )
  wing.setIndex([0, 2, 1, 0, 3, 2, 3, 4, 2])
  wing.computeVertexNormals()
  const skin = new T.MeshLambertMaterial({ color: '#4a3830', side: T.DoubleSide })
  const list = Array.from({ length: n }, (_, k) => {
    const g = group(scene),
      l = new T.Mesh(wing, skin),
      r = new T.Mesh(wing, skin)
    r.scale.x = -1
    g.add(l, r)
    oval(g, skin, 0, -0.01, 0, 0.035, 0.035, 0.075)
    return { g, l, r, k }
  })
  const y0 = min(roofOf(c), room.h) * 0.62
  return (t) => {
    for (const { g, l, r, k } of list) {
      const p = k * 2.1,
        a = t * (0.7 + (k % 4) * 0.13) * (k % 2 ? 1 : -1) + p,
        d = room.r * (0.3 + 0.24 * sin(t * 0.31 + p))
      const x = room.x + cos(a) * d,
        z = room.z + sin(a * 1.13) * d
      const nx = x - g.position.x,
        nz = z - g.position.z
      if (nx || nz) g.rotation.y = atan2(-nx, -nz)
      g.position.set(x, y0 + 1.1 * sin(t * 0.9 + p) + 0.35 * sin(t * 3.7 + p), z)
      const f = sin(t * 17 + p) * 0.95
      l.rotation.z = f
      r.rotation.z = -f
    }
  }
}

const HEAD = 1.35
export function buildCave(w) {
  const cave = caveOf(w),
    c = cave.shape,
    scene = new T.Scene()
  scene.background = new T.Color('#010203')
  scene.fog = new T.FogExp2('#04080b', 0.02)
  const rock = caveRock(scene, c, { ...cave.look, panels: cave.walls }),
    u = rock.uniforms

  // The rock has its own light. These are for the people and the things.
  const sky = new T.HemisphereLight('#4b7f88', '#1d1712', 0.75),
    lamp = new T.PointLight('#ffb871', 0, 17, 1.5),
    flame = new T.PointLight('#ff8436', 0, 14, 1.5),
    door = new T.PointLight('#cfe6ff', 16, 15, 1.4)
  door.position.set(0, 2.6, 11)
  // What the rock throws back on to the walker's back, so that a figure
  // between the eye and the lantern is not a black shape.
  const back = new T.PointLight('#8fc4cf', 5, 9, 1.2)
  scene.add(sky, lamp, flame, door, back)
  if (c.sky) {
    const sun = new T.SpotLight('#ffe9c4', 90, 24, 0.34, 0.7, 1.1)
    sun.position.set(c.sky.x, roofOf(c), c.sky.z)
    sun.target.position.set(
      c.sky.x - (u.ray.value.x / u.ray.value.y) * 9,
      0,
      c.sky.z - (u.ray.value.z / u.ray.value.y) * 9,
    )
    scene.add(sun, sun.target)
  }

  for (const q of cave.walls) {
    const map = wallPicture({ ...q, seed: q.id + c.seed })
    onWall(rock, patchOn(c, q, q.wide, q.high), map, { cut: q.cut ?? 0 })
  }

  const { at } = cave
  const stash = hoard(scene, at.stash, floorAt(c, at.stash.x, at.stash.z), w.id + 3)
  const case_ = chest(scene, at.cache.x, floorAt(c, at.cache.x, at.cache.z), at.cache.z, w.id * 1.7, 0.92)
  contact(case_.g, 0.85).position.y = 0.05
  const men = watch(scene, w, at.guard, (x, z) => floorAt(c, x, z), 'caveFought')
  const wood = cave.look.living > 0.3 ? driftwood(scene, c, w.id + 5) : () => {}
  const flock = bats(scene, c)

  // The old thing in the silt, and the glint that gives it away.
  let relic = null
  if (w.relic) {
    const q = relics[w.relic],
      y = floorAt(c, at.find.x, at.find.z)
    relic = group(scene, at.find.x, y, at.find.z)
    const model = relicModel(w.relic),
      size = max(0.17, q.wide * 0.5 * 1.35)
    model.scale.setScalar(size)
    model.position.y = size * (q.shape === 'bell' ? 0.42 : 0.36)
    model.rotation.set(q.shape === 'bell' ? 1.05 : 0.12, at.find.x * 3, q.shape === 'bell' ? 0.3 : 0.2)
    relic.add(model)
    const silt = new T.MeshStandardMaterial({ color: '#6b5d4b', roughness: 1 })
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7
      oval(
        relic,
        silt,
        cos(a) * size * 1.05,
        0,
        sin(a) * size * 1.05,
        size * 0.42,
        size * 0.2,
        size * 0.36,
        true,
      )
    }
    const spark = new T.Sprite(
      new T.SpriteMaterial({
        map: star(),
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    )
    spark.position.set(size * 0.25, size * 0.95, size * 0.3)
    relic.add(spark)
    relic.userData.spark = spark
  }
  const flare = new T.Sprite(
    new T.SpriteMaterial({
      map: star(true),
      color: '#ffc27a',
      transparent: true,
      opacity: 0.5,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  )
  scene.add(flare)

  const rivals = fightArt(scene)
  const light = new T.Vector3(0, 1.2, 5),
    want = new T.Vector3()
  let last = 0,
    power = 1,
    step = 0
  return {
    key: 'cave-' + w.key,
    scene,
    rivals,
    rock,
    cave,
    lampAt: light,
    // hand: where the lantern hangs. art: the wall being looked at, if any.
    update(game, t, hand, art) {
      const dt = clamp(t - last, 0, 0.1),
        s = game.s
      last = t
      want.copy(hand)
      if (art) {
        // Held up to one side of the picture and moved slowly along it, so
        // that the light comes across the cuts.
        const along = 0.34 * art.wide * sin(t * 0.33 - 1)
        want.set(
          art.x - sin(art.yaw) * 1.9 - cos(art.yaw) * along,
          art.y + 0.55,
          art.z - cos(art.yaw) * 1.9 + sin(art.yaw) * along,
        )
      }
      light.lerp(want, 1 - exp(-dt * (art ? 2.6 : 26)))
      if (light.distanceTo(want) > 5) light.copy(want)
      const near = men.update(game, t)
      const flicker = 1 + 0.09 * sin(t * 13) + 0.06 * sin(t * 23.7)
      u.fire.value.set(men.at.x, men.at.y, men.at.z, 0.85 * near * flicker)
      flame.position.copy(men.at).setY(men.at.y + 0.3)
      flame.intensity = 15 * near * flicker
      u.walker.value.set(s.x, s.y + HEAD, s.z)
      power += ((art ? 0.72 : 1) - power) * (1 - exp(-dt * 3))
      rock.update(t, light, power)
      lamp.position.copy(light)
      lamp.intensity = 9 * u.power.value
      back.position.set(s.x - 2.6 * sin(s.yaw), s.y + 2.5, s.z + 2.6 * cos(s.yaw))
      flare.position.copy(light)
      flare.scale.setScalar(0.62 + 0.03 * sin(t * 17))
      flare.visible = !art
      // Wading stirs the water, and each step sends out a ring.
      const deep = waterDepth(c, s.x, s.z)
      if (deep > 0.03 && s.y < 0.3 && game.speed > 0.4) {
        rock.stir(s.x, s.z, dt * 5, 1.25)
        step += dt * game.speed
        if (step > 1.5) {
          step = 0
          rock.splash(s.x, s.z, t)
        }
      }
      stash(!!s.wild?.stash, dt)
      case_.lift(s.wild?.caveLooted?.includes('alcove') ? 0.9 : 0)
      wood(clamp(hypot(light.x - c.pools[0].x, light.z - c.pools[0].z) / 9, 0, 1), t)
      flock(t)
      if (relic) {
        relic.visible = !!s.wild?.relic
        const { spark } = relic.userData,
          d = hypot(light.x - at.find.x, light.z - at.find.z)
        const wink = max(0, sin(t * 1.9)) ** 14
        spark.material.opacity = wink * clamp(1.4 - d / 9, 0, 1)
        spark.scale.setScalar(0.16 + 0.3 * wink)
      }
      rivals(game, t)
    },
    dispose() {
      rock.dispose()
    },
  }
}
const stars = {}
function star(soft) {
  if (stars[!!soft]) return stars[!!soft]
  const cv = document.createElement('canvas')
  cv.width = cv.height = 64
  const g = cv.getContext('2d'),
    grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [k, a] of soft
    ? [
        [0, 0.8],
        [0.2, 0.3],
        [0.55, 0.07],
        [1, 0],
      ]
    : [
        [0, 1],
        [0.08, 0.6],
        [0.3, 0.06],
        [1, 0],
      ])
    grad.addColorStop(k, `rgba(255,255,255,${a})`)
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  if (!soft)
    for (const a of [0, PI / 2]) {
      g.save()
      g.translate(32, 32)
      g.rotate(a)
      const l = g.createLinearGradient(-30, 0, 30, 0)
      l.addColorStop(0, '#fff0')
      l.addColorStop(0.5, '#fff')
      l.addColorStop(1, '#fff0')
      g.fillStyle = l
      g.fillRect(-30, -1, 60, 2)
      g.restore()
    }
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  return (stars[!!soft] = map)
}

// Where the eye can stand: as far back from the walker as the rock allows.
const eye = new T.Vector3()
export function caveEye(c, s, fx, fz, pitch, reach) {
  const hx = s.x,
    hy = s.y + 1.62,
    hz = s.z
  const rise = clamp(0.1 + pitch * 0.72, -0.12, 0.8)
  const l = hypot(1, rise)
  let arm = 0.7
  for (let d = 0.7; d <= reach; d += 0.15) {
    const x = hx - (fx * d) / l,
      y = hy + (rise * d) / l,
      z = hz - (fz * d) / l
    if (hollow(c, x, y, z) < 0.34 || y < max(0, floorAt(c, x, z)) + 0.3) break
    arm = d
  }
  return eye.set(hx - (fx * arm) / l, hy + (rise * arm) / l, hz - (fz * arm) / l)
}

// Square on to a wall and far enough back to see all of it. to: the point to
// look at, off to the side so that the card does not cover the picture.
const stand = new T.Vector3(),
  look = new T.Vector3()
export function wallEye(c, q, cam) {
  const nx = -sin(q.yaw),
    nz = -cos(q.yaw),
    half = Math.tan((cam.fov * PI) / 360),
    broad = cam.aspect > 1
  const need = max((q.high * 0.8) / half, (q.wide * (broad ? 1 : 0.58)) / (half * cam.aspect))
  let d = 0.8
  while (d < need && hollow(c, q.x + nx * (d + 0.5), q.y + 0.1, q.z + nz * (d + 0.5)) > 0.2) d += 0.1
  stand.set(q.x + nx * d, max(q.y + 0.1, 0.5), q.z + nz * d)
  const side = broad ? 0.42 * half * cam.aspect * d : 0,
    drop = (broad ? 0.16 : 0.34) * half * d
  look.set(q.x + cos(q.yaw) * side, q.y - drop, q.z - sin(q.yaw) * side)
  stand.x += cos(q.yaw) * side
  stand.z -= sin(q.yaw) * side
  return { eye: stand, to: look }
}
