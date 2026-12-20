import * as T from 'three'
import { group, rod, oval, cyl, ring, box, surface, bake, cloth } from './mesh'
import { traveller } from './people'
import { people, clamp, floor } from './world'
import { contact } from './cargo'

const dyes = ['#ad3626', '#157066', '#68233d']
const bright = ['#ffba72', '#a5ecbf', '#f9977e']
// Lay each mark on the hill. A flat disc cuts into the path on switchbacks.
function onTrail(o, port, e, angle, size) {
  const geo = o.geometry,
    pos = geo.attributes.position
  const xy = (geo.userData.xy ??= pos.array.slice())
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  for (let i = 0; i < pos.count; i++) {
    const a = xy[3 * i] * size,
      b = xy[3 * i + 1] * size
    const x = a * dx + b * dz,
      z = a * dz - b * dx
    pos.setXYZ(i, x, floor(port, e.x + x, e.z + z) - e.y + 0.058, z)
  }
  pos.needsUpdate = true
  o.frustumCulled = false
  o.position.set(e.x, e.y, e.z)
}
function rival(parent, type) {
  const r = traveller(parent, people[0], 4 + type, 75 + type, true)
  const { head, hips, spine, arms } = r.rig
  r.actor.scale.setScalar([0.96, 1.12, 1.055][type])
  const wrap = group(head)
  for (let j = 0; j < 4; j++) {
    const band = oval(
      wrap,
      j === 2 ? bright[type] : dyes[type],
      0,
      0.193 + j * 0.045,
      -0.022,
      0.242 - 0.01 * j,
      0.078,
      0.244 - 0.006 * j,
    )
    band.rotation.z = 0.16 * Math.sin(2 * j)
  }
  oval(wrap, dyes[type], 0, -0.067, 0.133, 0.174, 0.078, 0.103)
  bake(wrap)
  const belt = group(spine)
  const dye = surface(type === 2 ? 'ajrak' : 'madder', bright[type], 1, 1)
  for (let side of type === 2 ? [-1, 1] : [1]) {
    box(belt, dye, 0, 0.23, 0.158, 0.111, 0.565, 0.057).rotation.z = side * 0.76
  }
  oval(belt, dyes[type], 0, 0.045, 0, 0.235, 0.081, 0.198)
  for (let j = 0; j < 3; j++) oval(belt, '#ecb562', -0.09 + 0.085 * j, 0.051, 0.19, 0.029)
  if (type === 0) {
    oval(belt, surface('linen', '#c5a179'), 0, 0.21, -0.221, 0.216, 0.288, 0.141)
    ring(belt, '#70412a', 0, 0.477, -0.245, 0.082, 0.018).rotation.x = Math.PI / 2
  }
  bake(belt)
  if (type === 1) {
    const shield = group(arms[0].lower, 0, -0.166, 0.068)
    shield.rotation.x = 1.38
    cyl(shield, '#492a25', 0, 0, 0, 0.405, 0.396, 0.084, 24)
    ring(shield, '#c88d4b', 0, 0.04, 0, 0.388, 0.024).rotation.x = 1.57
    ring(shield, '#e2a761', 0, 0.049, 0, 0.288, 0.011).rotation.x = 1.57
    oval(shield, '#b67d44', 0, 0.052, 0, 0.109, 0.07, 0.109)
    for (let j = 0; j < 8; j++)
      oval(shield, '#f4c98c', Math.sin(j * 0.785) * 0.209, 0.054, Math.cos(j * 0.785) * 0.209, 0.025)
    bake(shield)
  }
  const shade = contact(parent, 0.82)
  const glint = new T.Mesh(
    new T.RingGeometry(0.67, 0.717, 48),
    new T.MeshBasicMaterial({ color: 0xfffdcf, transparent: true, depthWrite: false, side: T.DoubleSide }),
  )
  parent.add(glint)
  const guide = new T.Mesh(
    new T.RingGeometry(0.13, 1.9, 16, 5, Math.PI / 2 - 0.81, 1.62),
    new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false }),
  )
  parent.add(guide)
  const proxy = { s: {}, sprint: 0, roll: 0, vertical: 0, hitSide: 1, landing: 0 }
  return { r, shade, glint, guide, proxy }
}

export function fightArt(scene) {
  const root = group(scene),
    cast = new Map()
  const posts = group(root)
  for (let j = 0; j < 14; j++) {
    const a = (j * Math.PI) / 7
    const o = group(posts, 6.03 * Math.cos(a), 0, 6.03 * Math.sin(a))
    rod(o, '#733920', [0, -0.26, 0], [0, 0.79, 0], 0.041)
    for (let k = 0; k < 2; k++)
      cloth(
        o,
        k ? '#f5e5b9' : '#b73622',
        [
          [0, 0.78 - k * 0.155, 0],
          [0.41, 0.68 - k * 0.155, 0.08],
          [0, 0.58 - k * 0.155, 0],
        ],
        [[0, 1, 2]],
      )
    o.rotation.y = a * 0.82
    bake(o)
  }
  let current
  return (g, t) => {
    const c = g.fight
    root.visible = !!c
    if (!c) return
    if (c !== current) {
      current = c
      posts.position.set(c.center.x, 0, c.center.z)
      for (const o of posts.children)
        o.position.y = floor(g.s.port, c.center.x + o.position.x, c.center.z + o.position.z)
    }
    for (const { r, shade, glint, guide } of cast.values())
      r.actor.visible = shade.visible = glint.visible = guide.visible = false
    for (const e of c.foes) {
      if (!e.hp && !e.timer) continue
      if (!cast.has(e.type)) cast.set(e.type, rival(root, e.type))
      const { r, shade, glint, guide, proxy } = cast.get(e.type)
      const down = e.mode === 'down' ? 1 - e.timer / e.duration : 0
      const scale = [0.96, 1.12, 1.055][e.type] * clamp((1 - down) * 5, 0, 1)
      r.actor.visible = shade.visible = true
      r.actor.scale.setScalar(scale)
      r.actor.position.set(
        e.x,
        e.y +
          0.03 +
          (down ? 0.26 * Math.min(1, down * 4) + 0.3 * Math.max(0, Math.sin(down * Math.PI * 1.68)) : 0),
        e.z,
      )
      r.actor.rotation.order = 'YXZ'
      r.actor.rotation.set(-1.39 * clamp(down * 2, 0, 1), Math.PI - e.heading, down * 0.35)
      shade.position.set(e.x, e.y + 0.055, e.z)
      const wind = e.mode === 'wind',
        cut = e.mode === 'strike'
      const f = 1 - e.timer / e.duration
      proxy.s = e
      proxy.hit = e.hit
      proxy.hitSide = e.sway || 1
      proxy.sprint = clamp((e.speed - 2) / 3, 0, 1)
      proxy.attack =
        wind || cut ? { n: e.n, strong: e.heavy, phase: wind ? 0.21 * f : 0.21 + f * 0.79 } : null
      proxy.swing = proxy.attack ? 0.4 : 0
      proxy.duel = {
        stumble: (e.stumble || 0) / 0.38,
        down,
        block: e.block,
        wind: wind ? f : 0,
        heavy: e.heavy,
        rest: e.mode === 'rest' || e.mode === 'stagger' ? Math.sin(f * Math.PI) : 0,
        braced: e.brace,
      }
      r.animate(t + e.type * 9, e.stride, Math.min(1, e.speed / 5.5), false, proxy.swing, 0, false, false, {
        game: proxy,
      })
      glint.visible = !!(c.lock && c.target === e && e.hp)
      if (glint.visible) onTrail(glint, g.s.port, e, 0, 1)
      glint.material.opacity = 0.8
      glint.material.color.set(wind ? (e.heavy ? 0xff462e : 0xffcc86) : 0xffffda)
      guide.visible = wind
      if (wind) {
        onTrail(guide, g.s.port, e, e.heading, 0.39 + f * 0.83)
        guide.material.color.set(e.heavy ? 0xff2d0d : 0xffb34c)
        guide.material.opacity = 0.12 + 0.32 * f
      }
    }
  }
}
