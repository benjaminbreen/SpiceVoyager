import * as T from 'three'
import { sweep } from './action.js'
import { nearby } from './wildlife.js'
import { handheld } from './mesh.js'
import { dustArt } from './dustArt.js'
import { specialArt } from './specialArt.js'
import { floor } from './world.js'
import { toolOf } from './tools.js'

// Batch all nearby chips, clay fragments, grit and flashes in one draw.
export function impactArt(scene) {
  const max = handheld ? 94 : 205
  const bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial(), max)
  bits.frustumCulled = false
  bits.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const o = new T.Object3D(),
    color = new T.Color()
  const strip = new T.BufferGeometry(),
    coords = new T.BufferAttribute(new Float32Array(21 * 6), 3)
  const indices = []
  for (let i = 0; i < 40; i += 2) indices.push(i, i + 1, i + 2, i + 1, i + 2, i + 3)
  strip.setAttribute('position', coords)
  strip.setIndex(indices)
  const trail = new T.Mesh(
    strip,
    new T.MeshBasicMaterial({ color: 0xfff0d1, transparent: true, depthWrite: false, side: T.DoubleSide }),
  )
  trail.frustumCulled = false
  const health = new T.Group()
  for (let i = 0; i < 3; i++) {
    const pip = new T.Mesh(new T.OctahedronGeometry(0.082), new T.MeshBasicMaterial())
    pip.position.x = 0.2 * (i - 1)
    health.add(pip)
  }
  scene.add(trail, bits, health)
  const dust = dustArt(scene),
    moves = (scene.userData.moves = specialArt(scene))
  const rand = (n) => {
    const a = Math.sin(n * 819.91) * 7121.57
    return a - Math.floor(a)
  }
  return (g, s, cam) => {
    dust(g, s, cam)
    moves(g, cam, scene.userData.weapons)
    const a = g.attack
    const stopped = a?.aim?.rebound
    const fade = stopped ? Math.max(0, 1 - (a.phase - stopped) / 0.075) : 1
    trail.visible = !!(a && g.swing && fade && !a.special && a.phase > 0.25 && a.phase < 0.86)
    if (trail.visible) {
      trail.position.set(s.x, s.y, s.z)
      trail.rotation.y = Math.PI - s.heading
      trail.material.opacity = Math.sin((Math.PI * (a.phase - 0.25)) / 0.61) * (g.fight ? 0.68 : 0.38) * fade
      trail.material.color.set(
        a.counter ? 0x8fffe2 : a.aim?.zone === 'low' ? 0xb0eeef : a.strong ? 0xff915c : 0xfff2d1,
      )
      for (let j = 0; j <= 20; j++) {
        const k = j / 20
        const q = sweep(
          a.n,
          Math.max(0.22, (stopped || a.phase) - 0.24 * (1 - k)),
          a.aim,
          a.tool ?? toolOf(s),
        )
        const w = Math.sin(k * Math.PI) * (a.counter ? 0.373 : a.strong ? 0.265 : 0.184)
        coords.setXYZ(2 * j, q.tx, q.ty, q.tz)
        coords.setXYZ(2 * j + 1, q.tx - q.dx * w, q.ty - q.dy * w + 0.42 * w, q.tz - q.dz * w)
      }
      coords.needsUpdate = true
    }
    health.visible = false
    if (g.lastBeast?.until > s.time && s.port >= 0)
      nearby(g, (p) => {
        if (p.key !== g.lastBeast.id || !p.health) return
        health.visible = true
        health.position.set(p.x, p.y + p.jump + 2.08, p.z)
        health.quaternion.copy(cam.quaternion)
        health.children.forEach((pip, i) => {
          pip.visible = i < p.hp
          pip.position.x = 0.2 * (i - (p.hp - 1) / 2)
          pip.material.color.set(i < p.health ? 0xff6549 : 0x411d22)
        })
      })
    let count = 0
    for (const hit of g.impacts) {
      if (hit.port !== s.port || s.port < 0) continue
      const age = Math.max(0, s.time - hit.t),
        grit = hit.kind === 'dust' || hit.kind === 'spill',
        parry = hit.kind === 'deflect',
        spark = parry || hit.kind === 'spark' || hit.kind === 'powder'
      const f = age / (grit ? 0.38 : parry ? 0.3 : spark ? 0.17 : 1.14)
      if (f >= 1) continue
      const ground = grit || spark ? hit.y : floor(s.port, hit.x, hit.z)
      const total = grit ? 5 : parry ? 21 : spark ? 9 : 21
      for (let j = 0; j < total && count < max; j++) {
        const n = j + Math.floor(hit.t * 971),
          a = rand(n) * 6.28,
          b = rand(n + 37)
        const rad = spark ? f * (parry ? 1.26 : 0.58) : (grit ? 0.22 : 0) + age * (0.51 + 1.78 * b)
        const x = hit.x + rad * Math.cos(a) + age * hit.dx,
          z = hit.z + rad * Math.sin(a) + age * hit.dz
        const h = hit.y + age * (1 + rand(n + 15) * 3.9 - 8.7 * age)
        const y = grit
          ? hit.y + 0.31 * f * b
          : spark
            ? hit.y + 0.55 * f * Math.sin(n * 12)
            : Math.max(ground + 0.035, h)
        const size = (1 - f ** 3) * (0.058 + 0.098 * b)
        o.position.set(x, y, z)
        if (spark) {
          color.set(parry ? (j % 3 ? 0x75ffdb : 0xeaffff) : j % 3 ? 0xffe788 : 0xfffaf0)
          o.scale.set(0.024, 0.024, 0.21 * (1 - f))
          o.rotation.set(0, -a + 1.57, 0)
        } else {
          color.set(
            hit.kind === 'spill'
              ? hit.c
              : grit
                ? j % 2
                  ? 0xdcba83
                  : 0xffdbab
                : hit.kind === 'jar'
                  ? j % 2
                    ? 0xd77045
                    : 0xffd098
                  : j % 2
                    ? 0x884020
                    : 0xd59353,
          )
          if (grit) o.scale.setScalar(size * 0.24 * (1 - f))
          else o.scale.set(size * 0.46, size * 0.23, size * 1.57)
          o.rotation.set(13 * Math.min(age, 0.58) + n, a, age * 7)
        }
        o.updateMatrix()
        bits.setMatrixAt(count, o.matrix)
        bits.setColorAt(count++, color)
      }
    }
    bits.visible = count > 0
    bits.count = count
    if (count) bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true
  }
}
