// Dust lifts off the surface that was touched. Loose chips travel further,
// spin and bounce once. Both batches are allocated on the first contact.
import * as T from 'three'
import { handheld } from './mesh.js'
import { rng } from './world.js'
import { softPuffs, dustTint } from './dustArt.js'
import { onStage, contactStage } from './contact.js'

const { cos, sin, min, max, sqrt, exp } = Math
const animations = new WeakMap()
const palette = {
  wood: ['#eac58b', '#9f6435', '#ffd399'],
  jar: ['#f3b28e', '#a95136', '#facf9d'],
  cloth: ['#efe2c3', '#d3b895', '#ffefda'],
  stone: ['#ede0cd', '#95867b', '#e7d4bf'],
  metal: ['#c1ad88', '#ffe290', '#fffacf'],
  leaf: ['#bec069', '#557a31', '#a2bd52'],
  water: ['#b9e2de', '#b0f1ed', '#fcffff'],
  dust: ['#e4c99b', '#be8857', '#fde5b7'],
}
const shades = Object.fromEntries(
  Object.entries(palette).map(([name, colors]) => [name, colors.map((c) => new T.Color(c))]),
)

function build(scene) {
  const limit = handheld ? 42 : 84
  const motes = softPuffs(scene, 'Contact dust', handheld ? 30 : 54)
  const grit = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial(), limit)
  grit.name = 'Loose chips'
  grit.frustumCulled = false
  grit.instanceMatrix.setUsage(T.DynamicDrawUsage)
  grit.setColorAt(0, shades.wood[0])
  scene.add(grit)
  const tmp = new T.Object3D(),
    random = rng(20411)
  let prior
  function raise(s, h) {
    const { strength: f, material: k, nx, nz } = h
    const wet = k === 'water',
      leaf = k === 'leaf',
      soft = leaf || k === 'cloth'
    const count = leaf ? 1 : Math.ceil(2 + f * (handheld ? 3 : 6))
    const c = k === 'dust' && !s.room && !s.wild ? dustTint(s, h) : (shades[k] ?? shades.dust)[0]
    for (let i = 0; i < count; i++) {
      const angle = (i / count + random() * 0.19) * Math.PI * 2
      const sideways = sin(angle) * (0.37 + f * 1.24),
        out = (0.26 + 0.73 * random() + 0.37 * cos(angle)) * f
      const lead = 0.035 + 0.072 * random()
      motes.add({
        t: h.t - 0.017 * random(),
        x: h.x + nx * lead,
        y: h.y - 0.043,
        z: h.z + nz * lead,
        vx: nx * out + nz * sideways,
        vz: nz * out - nx * sideways,
        life: (0.47 + 0.32 * random()) * (soft ? 0.76 : 1),
        lift: (0.34 + random() * 0.86) * (0.42 + f),
        thick: (leaf ? 0.19 : soft ? 0.42 : k === 'metal' ? 0.39 : 0.67) * (0.38 + f),
        size: (0.21 + f * 0.36) * (0.68 + 0.66 * random()),
        up: wet ? 0.8 + random() * 2 : 0,
        seed: random(),
        c,
      })
    }
  }
  return (game, cam, hits) => {
    const s = game.s
    if (prior?.s !== s || !onStage(s, prior)) {
      motes.clear()
      prior = { s, ...contactStage(s) }
    }
    let n = 0
    for (let j = hits.length - 1; j >= 0; j--) {
      const h = hits[j],
        age = s.time - h.t
      if (age > 1.13 || !onStage(s, h)) continue
      if (!h.drawn) {
        h.drawn = true
        if (age < 0.24) raise(s, h)
      }
      const k = h.material,
        f = h.strength
      if (k === 'cloth' || (k === 'dust' && f < 0.52)) continue
      const leaf = k === 'leaf',
        spark = k === 'metal',
        wet = k === 'water'
      const total = Math.ceil((leaf ? 5 : 8) * f)
      for (let i = 0; i < total && n < limit; i++) {
        const seed = 63.3 * h.t + 17 * i
        const a = sin(seed + 1.67) * 0.5 + 0.5,
          b = cos(seed * 5.52) * 0.5 + 0.5
        const u = age / (leaf ? 0.74 + a * 0.37 : spark ? 0.18 + 0.14 * a : 0.46 + 0.33 * a)
        if (u >= 1) continue
        const spread = (sin(seed * 4.67) * 1.54 + sin(seed * 1.19) * 0.42) * (0.46 + f)
        const travel = (0.55 + 1.8 * b) * f
        const out = (1 - exp(-2 * age)) * 0.5
        const side = out * spread + (leaf ? 0.096 * sin(age * 13 + i) : 0)
        const up = (1.2 + 2.12 * a) * (0.5 + f * 0.59),
          gravity = leaf ? 5.1 : 10.4
        const fall = (up + sqrt(up * up + 4 * gravity * max(0, h.y - h.floor))) / (2 * gravity)
        const land = age - fall
        const y =
          land <= 0
            ? h.y + age * (up - gravity * age)
            : h.floor + max(0, land * ((2 * gravity * fall - up) * (leaf ? 0.09 : 0.31) - gravity * land))
        if (wet && land > 0) continue
        tmp.position.set(
          h.x + h.nx * (0.045 + travel * out) + h.nz * side,
          y + 0.013,
          h.z + h.nz * (0.045 + travel * out) - h.nx * side,
        )
        tmp.rotation.set(i + min(age, fall) * (16 + 19 * b), seed + age * 7, age * 21)
        const r = (1 - u ** 3) * (0.62 + 0.46 * f)
        if (leaf) tmp.scale.set(0.052, 0.008, 0.105)
        else if (spark) tmp.scale.set(0.012, 0.012, 0.092)
        else if (k === 'wood') tmp.scale.set(0.013, 0.019, 0.035 + 0.047 * b)
        else tmp.scale.set(0.018 + 0.02 * b, 0.022, 0.032)
        tmp.scale.multiplyScalar(r)
        tmp.updateMatrix()
        grit.setMatrixAt(n, tmp.matrix)
        grit.setColorAt(n++, (shades[k] ?? shades.dust)[1 + (i % 2)])
      }
    }
    grit.visible = n > 0
    grit.count = n
    if (n) grit.instanceMatrix.needsUpdate = grit.instanceColor.needsUpdate = true
    motes.draw(s, cam, (p) => p.y)
  }
}

export function drawContacts(scene, game, cam) {
  const list = game.contacts
  let draw = animations.get(scene)
  if (!list?.length && !draw) return
  if (!draw) animations.set(scene, (draw = build(scene)))
  draw(game, cam, list ?? [])
}
