import * as T from 'three'
import { group, oval, cyl, ring, box, surface, bake } from './mesh.js'
import { traveller } from './people.js'
import { people, clamp } from './world.js'
import { ground } from './combat.js'
import { contact } from './cargo.js'
import { reach } from './gesture.js'
import { specialArt } from './specialArt.js'
import { fists, tools } from './tools.js'
import { appearance } from './appearance.js'

const dyes = ['#ad3626', '#157066', '#68233d']
const bright = ['#ffba72', '#a5ecbf', '#f9977e']
// Lay each mark on the hill. A flat disc cuts into the path on switchbacks.
function onTrail(o, s, e, angle, size) {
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
    pos.setXYZ(i, x, ground(s, e.x + x, e.z + z) - e.y + 0.058, z)
  }
  pos.needsUpdate = true
  o.frustumCulled = false
  o.position.set(e.x, e.y, e.z)
}
// The watch wear what people of the town wear, with one sash and one shield among
// them, and carry spears. Their captain has a sword.
const arms = ['spear', 'spear', 'sabre']
function rival(parent, type, watch, port) {
  const r = traveller(
    parent,
    watch
      ? {
          ...appearance({ port, key: port + '-harbour-watch' + (type || ''), model: 6, load: 'none' }),
          tool: arms[type],
        }
      : people[0],
    4 + type,
    75 + type,
    true,
  )
  r.actor.scale.setScalar([0.96, 1.12, 1.055][type])
  if (watch) livery(r.rig, type)
  else robber(r.rig, type)
  if (type === 1) shield(r.rig)
  return { r, ...marks(parent, r.rig) }
}
function livery({ spine }, type) {
  const belt = group(spine)
  box(belt, surface('madder', '#d8613f', 1, 1), 0, 0.23, 0.16, 0.1, 0.565, 0.057).rotation.z = 0.76
  oval(belt, '#b23a25', 0, 0.045, 0, 0.243, 0.075, 0.206)
  if (type === 2) for (let j = 0; j < 3; j++) oval(belt, '#ecb562', -0.09 + 0.085 * j, 0.051, 0.2, 0.029)
  bake(belt)
}
function shield({ arms }) {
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
function robber({ head, spine }, type) {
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
}
// What shows under him and at his hand: whose turn it is, and when the blow comes.
function marks(parent, { arms }) {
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
  // Tapered 3D 4-point star glint attached to the rival's weapon hand for parry/dodge telegraphing.
  const starGeo = new T.BufferGeometry()
  starGeo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        // Elongated horizontal diamond ray
        -0.78, 0, 0, 0, 0.11, 0, 0.78, 0, 0, -0.78, 0, 0, 0.78, 0, 0, 0, -0.11, 0,
        // Elongated vertical diamond ray
        0, -0.78, 0, 0.11, 0, 0, 0, 0.78, 0, 0, -0.78, 0, 0, 0.78, 0, -0.11, 0, 0,
      ],
      3,
    ),
  )
  const starMat = new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    fog: false,
    side: T.DoubleSide,
  })
  const parryStar = group(arms[1].hand, 0, -0.06, 0.24)
  parryStar.renderOrder = 20
  for (const ry of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const spike = new T.Mesh(starGeo, starMat)
    spike.rotation.y = ry
    spike.renderOrder = 20
    parryStar.add(spike)
  }
  const core = new T.Mesh(new T.SphereGeometry(0.11, 8, 6), starMat)
  core.renderOrder = 20
  parryStar.add(core)
  parryStar.visible = false
  const proxy = { s: {}, sprint: 0, roll: 0, vertical: 0, hitSide: 1, landing: 0 }
  return { shade, glint, guide, parryStar, starMat, proxy }
}

// How far over he is, in radians about the ankles, and how high off the ground.
// On his back, on his face, or turning in the air on the way there.
const over = { pitch: 0, roll: 0, up: 0, back: 0 }
function tumble(e, f) {
  Object.assign(over, { pitch: 0, roll: 0, up: 0, back: 0 })
  if (e.mode === 'aloft') {
    const { turns, high } = e.over
    over.pitch = turns > 1 ? (PI * 2 - 1.5) * f : -1.5 * f
    // He turns about his belt, and ends with his heels toward the way he came.
    const belt = 0.9 + (0.21 - 0.9) * f + 4 * high * f * (1 - f)
    over.up = belt - 0.9 * Math.cos(over.pitch)
    over.back = -0.898 * f - 0.9 * Math.sin(over.pitch)
  } else if (e.mode === 'floored' || e.mode === 'tripped') {
    const drop = clamp((f * e.duration) / (e.landed ? 0.001 : 0.26), 0, 1),
      rise = clamp((f - 0.7) / 0.3, 0, 1)
    const k = drop * drop * (1 - rise * rise * (3 - 2 * rise))
    over.pitch = (e.mode === 'tripped' ? 1.46 : -1.5) * k
    over.roll = 0.1 * k
    over.up = 0.15 * k + (e.landed ? 0.22 : 0.34) * Math.sin(PI * clamp((f * e.duration - 0.2) / 0.3, 0, 1))
  }
  return over
}
// A hand to the eyes, and a sneeze now and then.
const eyes = new T.Vector3()
function groping(r, e, clock) {
  const { arms, head, spine } = r.rig
  reach(arms[0], eyes.set(-0.05 + 0.02 * Math.sin(clock * 19), 0.53, 0.25), 1)
  head.rotation.y += 0.3 * Math.sin(clock * 11)
  head.rotation.x += 0.16
  if (e.sneeze === undefined) return
  const k = ((clock - e.sneeze) % 1.15) / 1.15,
    jerk = k > 0.55 ? Math.sin(PI * ((k - 0.55) / 0.45)) ** 3 : -0.35 * Math.sin((PI * k) / 0.55)
  spine.rotation.x += 0.75 * jerk
  head.rotation.x += 0.35 * jerk
}
// Bent double, gathering coins with both hands.
const floorAt = new T.Vector3()
function stooping(r, f, clock) {
  const { arms, hips, spine, head, legs } = r.rig,
    k = clamp(f * 7, 0, 1) * clamp((1 - f) * 6, 0, 1)
  hips.position.y -= 0.34 * k
  hips.position.z -= 0.1 * k
  spine.rotation.x += 1.12 * k
  head.rotation.x -= 0.25 * k
  for (const { thigh, shin, foot } of legs) {
    thigh.rotation.x -= 1.05 * k
    shin.rotation.x += 1.5 * k
    foot.rotation.x -= 0.45 * k
  }
  for (const [j, arm] of arms.entries()) {
    const grab = 0.5 + 0.5 * Math.sin(clock * 9 + j * PI)
    // Down to the ground, then in to the chest.
    reach(arm, floorAt.set((j ? 1 : -1) * 0.13, 0.12 + 0.2 * grab, 0.52 - 0.26 * grab), k)
  }
  r.rig.pole.visible &&= k < 0.5
}
const { PI } = Math

export function fightArt(scene) {
  const root = group(scene),
    cast = new Map()
  // The caves have no other drawing of blows, so they get it from here.
  let moves = scene.userData.moves,
    eye = null,
    who = ''
  if (!moves) {
    moves = specialArt(scene)
    scene.onBeforeRender = (renderer, of, camera) => (eye = camera)
  } else moves = null
  scene.userData.weapons = (type) => cast.get(who + type)?.r.rig.pole.clone()
  return (g, t) => {
    moves?.(g, eye, scene.userData.weapons)
    const c = g.fight
    root.visible = !!c
    if (!c) return
    const watch = c.kind === 'watch'
    who = watch ? 'watch' + g.s.port + '-' : ''
    for (const { r, shade, glint, guide, parryStar } of cast.values())
      r.actor.visible = shade.visible = glint.visible = guide.visible = parryStar.visible = false
    for (const e of c.foes) {
      if (!e.hp && !e.timer) continue
      const id = who + e.type
      if (!cast.has(id)) cast.set(id, rival(root, e.type, watch, g.s.port))
      const { r, shade, glint, guide, parryStar, starMat, proxy } = cast.get(id)
      const down = e.mode === 'down' ? 1 - e.timer / e.duration : 0
      const f = 1 - e.timer / e.duration,
        away = e.mode === 'flee' ? clamp(e.timer * 3, 0, 1) : 1
      const scale = [0.96, 1.12, 1.055][e.type] * clamp((1 - down) * 5, 0, 1) * away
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
      r.actor.rotation.set(-1.39 * (e.landed ? 1 : clamp(down * 2, 0, 1)), PI - e.heading, down * 0.35)
      const { pitch, roll, up, back } = tumble(e, f)
      if (pitch || up) {
        r.actor.rotation.x = pitch
        r.actor.rotation.z = roll
        r.actor.position.y += up * scale
        r.actor.position.x += Math.sin(e.heading) * back * scale
        r.actor.position.z -= Math.cos(e.heading) * back * scale
      }
      shade.position.set(e.x, e.y + 0.055, e.z)
      const wind = e.mode === 'wind',
        cut = e.mode === 'strike'
      const flail = e.mode === 'blind' ? 1 - e.flail / 0.95 : 0
      proxy.s = e
      proxy.hit = e.hit
      proxy.hitSide = e.sway || 1
      proxy.sprint = clamp((e.speed - 2) / 3, 0, 1)
      proxy.attack =
        wind || cut
          ? { n: e.n, strong: e.heavy, phase: wind ? 0.21 * f : 0.21 + f * 0.79 }
          : flail
            ? {
                n: e.index % 2 ? 1 : 2,
                strong: true,
                phase: flail < 0.68 ? 0.3 * flail : 0.2 + (flail - 0.68) * 2.5,
              }
            : null
      if (proxy.attack && watch) proxy.attack.tool = tools[arms[e.type]]
      if (proxy.attack && e.unarmed) proxy.attack.tool = fists
      proxy.swing = proxy.attack ? 0.4 : 0
      proxy.duel = {
        stumble: (e.stumble || 0) / 0.38,
        down,
        block: e.block,
        wind: wind ? f : 0,
        heavy: e.heavy,
        rest:
          e.mode === 'rest' || e.mode === 'stagger'
            ? Math.sin(f * PI)
            : pitch && e.mode !== 'aloft'
              ? 0.9 * Math.sin(PI * clamp((f - 0.62) / 0.38, 0, 1))
              : 0,
        braced: e.brace,
      }
      const flying = e.mode === 'aloft'
      proxy.duel = e.mode === 'flee' ? null : proxy.duel
      r.animate(t + e.type * 9, e.stride, Math.min(1, e.speed / 5.5), flying, proxy.swing, 0, false, {
        game: proxy,
      })
      if (flail) groping(r, e, g.s.time)
      if (e.mode === 'stoop') stooping(r, f, g.s.time)
      if (e.unarmed) r.rig.pole.visible = false
      glint.visible = !!(c.lock && c.target === e && e.hp)
      if (glint.visible) onTrail(glint, g.s, e, 0, 1)
      glint.material.opacity = 0.8
      glint.material.color.set(wind ? (e.heavy ? 0xff462e : 0xffcc86) : 0xffffda)
      guide.visible = wind
      if (wind) {
        onTrail(guide, g.s, e, e.heading, 0.39 + f * 0.83)
        guide.material.color.set(e.heavy ? 0xff2d0d : 0xffb34c)
        guide.material.opacity = 0.12 + 0.32 * f
      }
      const startFlash = e.heavy ? 0.34 : 0.38
      parryStar.visible = !!(wind && e.hp && f > startFlash)
      if (parryStar.visible) {
        const u = clamp((f - startFlash) / (1 - startFlash), 0, 1)
        const pulse = Math.sin(u * Math.PI)
        // Bright cyan-gold sweet spot for parryable strikes; blazing crimson for unblockable heavies.
        starMat.color.set(e.heavy ? 0xff3814 : u > 0.42 ? 0x9efcff : 0xffe680)
        starMat.opacity = clamp(0.35 + pulse * 0.95, 0, 1)
        parryStar.scale.setScalar(0.42 + pulse * (e.heavy ? 1.35 : 1.12))
        parryStar.rotation.set(t * 5.2, t * 4.1, t * 6.5)
      }
    }
  }
}
