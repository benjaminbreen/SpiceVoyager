import * as T from 'three'
import { handheld } from './mesh.js'
import { soil } from './streetArt.js'
import { surfaceAt } from './parkour.js'
import { floor, rng, wetness } from './world.js'

// Dust off the ground: soft puffs that take the colour of the earth they came from.
const earth = { 0: '#e2c795', 1: '#c98d62', 2: '#d7a266' }
const tints = new Map()
export function dustTint(s, hit) {
  const roof = hit.y > 3 && surfaceAt(s.port, hit.x, hit.z, s.country)
  const key = roof ? 'roof' : s.port
  if (!tints.has(key))
    tints.set(
      key,
      new T.Color(roof ? '#c9a58c' : (earth[s.port] ?? soil[s.port]?.[0] ?? '#d2b083')).lerp(
        new T.Color('#fff4e2'),
        0.24,
      ),
    )
  return tints.get(key)
}
// Soft round sheets that always face the eye, or lie flat on the water. One draw call.
// Each puff: t, life, x, y, z, vx, vz, size, seed, c, and either lift (dust, slowed by
// the air) or up (thrown water, pulled back down).
export function softPuffs(scene, name, max) {
  const geo = new T.PlaneGeometry(1, 1)
  const fade = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('puff', fade)
  const mat = new T.MeshLambertMaterial({ transparent: true, depthWrite: false })
  mat.onBeforeCompile = (p) => {
    p.vertexShader = p.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 puff;varying vec2 vPuff,vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPuff=puff;vAt=position.xy*2.;')
      // Lit from above however the sheet is turned.
      .replace(
        '#include <defaultnormal_vertex>',
        'vec3 transformedNormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);',
      )
    p.fragmentShader = p.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPuff,vAt;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float turn=atan(vAt.y,vAt.x);
        float lobes=.76+.09*sin(turn*3.+vPuff.y*40.)+.07*sin(turn*5.-vPuff.y*71.)+.04*sin(turn*9.+vPuff.y*23.);
        float body=1.-smoothstep(.12,1.,length(vAt)/lobes);
        diffuseColor.a*=body*vPuff.x;
        diffuseColor.rgb*=.86+.2*vAt.y;`,
      )
  }
  mat.customProgramCacheKey = () => 'puffs'
  const sheet = new T.InstancedMesh(geo, mat, max)
  sheet.setColorAt(0, new T.Color())
  sheet.instanceMatrix.setUsage(T.DynamicDrawUsage)
  sheet.frustumCulled = false
  sheet.name = name
  sheet.renderOrder = 2
  sheet.count = 0
  sheet.visible = false
  scene.add(sheet)
  const o = new T.Object3D(),
    roll = new T.Quaternion(),
    front = new T.Vector3(0, 0, 1),
    list = []
  return {
    clear: () => (list.length = 0),
    add(p) {
      if (list.length >= max) list.shift()
      list.push(p)
    },
    draw(s, cam, level) {
      let n = 0
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i],
          age = s.time - p.t,
          f = age / p.life
        if (f >= 1 || age < -0.2) {
          list.splice(i, 1)
          continue
        }
        if (age < 0) continue
        const out = p.up ? age : (1 - Math.exp(-3.4 * age)) / 3.4,
          size = p.size * (p.up ? 0.7 + 0.6 * Math.sqrt(f) : 0.45 + 1.5 * Math.sqrt(f))
        const x = p.x + p.vx * out,
          z = p.z + p.vz * out
        const base = level(p, x, z)
        const y = p.flat
          ? base + 0.16
          : p.up
            ? p.y + p.up * age - 11 * age * age
            : base + size * 0.33 + p.lift * out
        if (p.up && y < base - size * 0.3) continue
        o.position.set(x, y, z)
        if (p.flat) o.rotation.set(-Math.PI / 2, 0, p.seed * 6.28)
        else
          o.quaternion
            .copy(cam.quaternion)
            .multiply(roll.setFromAxisAngle(front, Math.sin(p.seed * 6.28) * 0.5))
        o.scale.set(size * (p.flat ? 1 : 1.25), size, 1)
        o.updateMatrix()
        sheet.setMatrixAt(n, o.matrix)
        sheet.setColorAt(n, p.c)
        fade.setXY(n++, (p.thick ?? 0.62) * Math.min(1, age * 22 + 0.3) * (1 - f) ** 1.5, p.seed)
      }
      sheet.count = n
      sheet.visible = n > 0
      if (n) sheet.instanceMatrix.needsUpdate = sheet.instanceColor.needsUpdate = fade.needsUpdate = true
    },
  }
}
const LIFE = 0.95
const smoke = new T.Color('#e6e1d6')
export function dustArt(scene) {
  const puffs = softPuffs(scene, 'Dust', handheld ? 60 : 150)
  const R = rng(4417)
  let foot = 0
  function raise(s, hit, n, size, push, lift) {
    const c = hit.kind === 'spill' ? new T.Color(hit.c) : hit.kind === 'powder' ? smoke : dustTint(s, hit)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + R() * 1.3,
        k = push * (0.5 + R() * 0.8)
      puffs.add({
        t: s.time - R() * 0.04,
        x: hit.x + Math.cos(a) * 0.07,
        y: hit.y,
        z: hit.z + Math.sin(a) * 0.07,
        vx: Math.cos(a) * k + (hit.dx || 0) * 0.9,
        vz: Math.sin(a) * k + (hit.dz || 0) * 0.9,
        lift: lift * (0.4 + R()),
        size: size * (0.65 + R() * 0.7),
        life: LIFE * (0.6 + R() * 0.55),
        seed: R(),
        c,
      })
    }
  }
  return (g, s, cam) => {
    const ashore = s.port >= 0
    if (!ashore) puffs.clear()
    else {
      for (const hit of g.impacts)
        if (['dust', 'powder', 'spill'].includes(hit.kind) && !hit.raised && hit.port === s.port) {
          hit.raised = true
          if (s.time - hit.t < 0.3) raise(s, hit, handheld ? 4 : 6, 0.44, 1, 0.55)
        }
      // A little from every running step.
      const step = Math.floor((g.stride || 0) / Math.PI)
      if (step !== foot) {
        foot = step
        if (
          g.speed > 4.4 &&
          !g.jumpCount &&
          !g.motion &&
          !g.swimming &&
          !g.wading &&
          !s.room &&
          wetness(s) < 0.3
        )
          raise(
            s,
            { x: s.x - Math.sin(s.heading) * 0.15, y: s.y + 0.02, z: s.z + Math.cos(s.heading) * 0.15 },
            handheld ? 1 : 2,
            0.15 + 0.022 * Math.min(10, g.speed),
            0.35,
            0.3,
          )
      }
    }
    puffs.draw(s, cam, (p, x, z) => Math.max(p.y, floor(s.port, x, z)))
  }
}
