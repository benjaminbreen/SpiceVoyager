// The people and goods around a moment: the friend who calls you over, the bundle
// on your shoulder, the bargain at the stall and the porters who clear the sale.
import * as T from 'three'
import { group, bake, cyl, oval, rod, swatch, handheld } from './mesh.js'
import { passer } from './citizen.js'
import { passerby } from './appearance.js'
import { parcel } from './portGoods.js'
import { consignments } from './consignments.js'
import { goodsForSale } from './trade.js'
import { portPlan } from './portPlan.js'
import { allPorts as ports } from './coasts.js'
import { walkable } from './world.js'
import { caller, parcelOf, manner, taker } from './manners.js'
import { stage, buyerActs, heroActs } from './haggle.js'
const { sin, cos, PI, hypot, atan2, min, max, abs } = Math
const V = T.Vector3
const ease = T.MathUtils.smoothstep

// What a lot looks like when somebody has to carry it.
export function shapeOf(k) {
  const name = goodsForSale[k]?.[0].toLowerCase() ?? ''
  const blue = /blue|indigo|milwani/.test(name),
    form = /cloth|cotton|chintz|yarn|silk|calico|longcloth|muslin|sash/.test(name)
      ? 'bolt'
      : /pepper|coffee|rice|clove|nutmeg|date|cumin|sugar|mace|incense|gum|aloe|resin|myrrh/.test(name)
        ? 'sack'
        : /jar|cordial|oil|water|syrup/.test(name)
          ? 'jar'
          : /indigo cake/.test(name)
            ? 'cake'
            : /tin|copper|iron/.test(name)
              ? 'tin'
              : 'chest'
  return { form, dye: blue ? '#28406f' : ['#a5342a', '#1f6460', '#8a5a24'][k % 3], trim: '#f0c56b' }
}
function props(parent, c, size) {
  const g = group(parent)
  parcel(g, c, 0, 0, 0, size)
  bake(g)
  return g
}
const clear = (o) => {
  if (!o) return
  o.traverse((m) => m.isMesh && m.geometry?.dispose())
  o.removeFromParent()
}

// The bundle rides on the shoulder of whoever you are playing, indoors as well.
export function shoulderLoad(view, game, s) {
  const p = parcelOf(s),
    rig = view.people[s.id].rig
  const a = (view.load ??= {})
  if (!p || a.owner !== rig || a.port !== p.port) {
    clear(a.g)
    a.g = null
    if (!p) return
    const c = consignments[p.port]
    a.owner = rig
    a.port = p.port
    a.g = props(rig.spine, { form: 'bolt', dye: c.dye, trim: c.trim }, 0.74)
    a.g.position.set(-0.245, 0.47, -0.02)
    a.g.rotation.set(0.08, PI / 2 - 0.12, 0.05)
  }
  // Knocks show. The wrapping slips a little each time.
  a.g.rotation.z = 0.05 + (3 - p.sound) * 0.13
  a.g.position.y = 0.47 + (game.hit || 0) * 0.05
  a.g.visible = s.port >= 0 && !game.swimming
}
// Everything your character is acting out this frame.
export function heroPlay(game) {
  const s = game.s
  if (game.haggle) return heroActs(game.haggle)
  const list = []
  if (parcelOf(s) && !game.motion) list.push({ name: 'shoulder' })
  if (game.sitting) list.push({ name: 'sit' })
  else if (game.emotion && s.time < game.emotion.until && !game.motion && !game.swimming && !game.fight)
    list.push({ name: game.emotion.name })
  return list
}

// Porters step from the stall round to the store behind it.
function wayBack(i, side) {
  const q = stage(i),
    free = i < 3 ? (x, z) => walkable(i, x, z, 1.3) : (x, z) => portPlan(i).free(x, z)
  const dir = q.back.z > q.mid.z ? 1 : -1
  const at = (k) => q.mid.x + side * k
  const open = [0.3, 0.6, 1].every((f) => free(at(q.back.side), q.mid.z + (q.back.z - q.mid.z) * f))
  return {
    open,
    path: new T.CatmullRomCurve3([
      new V(at(1.5), q.y, q.mid.z - dir * 0.5),
      new V(at(q.back.side * 0.86), q.y, q.mid.z + dir * 0.3),
      new V(at(q.back.side), q.y, q.mid.z + dir * 2.2),
      new V(at(q.back.side), q.y, q.back.z - dir * 0.6),
      new V(at(q.back.side * 0.4), q.y, q.back.z),
    ]),
  }
}

const petalCount = handheld ? 46 : 90
function petals(scene) {
  const geo = new T.CircleGeometry(0.052, 5)
  geo.scale(1, 0.62, 1)
  const m = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide }), petalCount)
  m.frustumCulled = false
  const dye = ['#f2a51d', '#ee7a1f', '#fbe3b0', '#d23a35'].map((c) => new T.Color(c))
  for (let j = 0; j < petalCount; j++) m.setColorAt(j, dye[j % 4])
  scene.add(m)
  const o = new T.Object3D()
  return (party, time) => {
    const age = party ? time - party.at : 99
    m.visible = age < 3.6
    if (!m.visible) return
    for (let j = 0; j < petalCount; j++) {
      const a = j * 2.4,
        r = (0.5 + 0.09 * (j % 17)) * (0.35 + 0.65 * ease(age, 0, 0.8)),
        born = (j % 9) * 0.07,
        f = max(0, age - born)
      const y = 1.15 + 3.7 * f - 2.35 * f * f * (1 - 0.28 * sin(j))
      o.position.set(
        party.x + r * cos(a) + 0.12 * sin(age * 4 + j),
        party.y + max(0.02, y),
        party.z + r * sin(a) + 0.12 * cos(age * 3.4 + j),
      )
      o.rotation.set(age * 5 + j, j, y > 0.02 ? age * 4 : 0)
      o.scale.setScalar(f > 0 ? 1 - ease(age, 2.9, 3.6) : 0)
      o.updateMatrix()
      m.setMatrixAt(j, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }
}

function set(scene) {
  const g = group(scene)
  const cloth = group(g)
  // The cloth that hides the hands. It sags between them.
  const sheet = new T.PlaneGeometry(0.56, 0.46, 10, 8)
  sheet.rotateX(-PI / 2)
  const p = sheet.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      z = p.getZ(j)
    p.setY(j, -1.5 * max(0, abs(z) - 0.07) ** 1.35 - 0.55 * x * x + 0.008 * sin(x * 31))
  }
  sheet.computeVertexNormals()
  const m = new T.Mesh(
    sheet,
    new T.MeshStandardMaterial({
      map: swatch('madder'),
      color: '#c9a58c',
      roughness: 0.94,
      side: T.DoubleSide,
    }),
  )
  m.castShadow = true
  cloth.add(m)
  const coins = group(g)
  for (let j = 0; j < 7; j++) cyl(coins, '#e9e4d4', 0, 0, 0, 0.026, 0.026, 0.007, 10)
  const cup = group(g)
  const scale = balance(g)
  return { g, cloth, coins, cup, scale, porters: [], wares: null, petals: petals(scene) }
}
// A hand balance: a beam, two cords and two brass pans.
function balance(parent) {
  const g = group(parent),
    beam = group(g)
  rod(beam, '#5a3524', [-0.2, 0, 0], [0.2, 0, 0], 0.008)
  rod(g, '#c9a24a', [0, 0, 0], [0, 0.07, 0], 0.005)
  const pans = [-1, 1].map((k) => {
    const p = group(g)
    for (let j = 0; j < 3; j++) {
      const a = (j / 3) * PI * 2
      rod(p, '#e9d9ae', [0, 0, 0], [0.07 * cos(a), -0.21, 0.07 * sin(a)], 0.003, 0.003, 4)
    }
    cyl(p, '#d9a83e', 0, -0.215, 0, 0.078, 0.05, 0.02, 14)
    if (k > 0) oval(p, '#8d8a80', 0, -0.19, 0, 0.034, 0.026, 0.034)
    else
      for (const [x, z] of [
        [-0.02, 0.01],
        [0.02, -0.01],
        [0, 0.022],
      ])
        oval(p, '#7a4b2f', x, -0.192, z, 0.022, 0.018, 0.022)
    bake(p)
    p.userData.side = k
    return p
  })
  bake(beam)
  return { g, beam, pans }
}
function treatFor(parent, i) {
  const g = group(parent)
  if (i === 5 || i === 6) {
    cyl(g, '#f7ead0', 0, 0.028, 0, 0.041, 0.026, 0.056, 12)
    cyl(g, '#2f1710', 0, 0.054, 0, 0.035, 0.035, 0.004, 12)
    cyl(g, '#2f6a74', 0, 0.04, 0, 0.04, 0.038, 0.01, 12)
  } else {
    // A folded leaf pinned with a clove.
    for (const [x, r] of [
      [-0.03, 0.5],
      [0.03, -0.5],
      [0, 0],
    ])
      oval(g, x ? '#3f7d3a' : '#5b9a45', x, 0.012, 0, 0.055, 0.011, 0.042).rotation.z = r
    oval(g, '#5a2c1c', 0, 0.03, 0, 0.007, 0.018, 0.007)
  }
  bake(g)
  return g
}

export function townActs(view, scene, game, s, t, dt, { light, wide, hidden, hero, buyer, y }) {
  const all = (view.acts ??= new Map())
  if (!all.has(scene)) all.set(scene, set(scene))
  const a = all.get(scene)
  const h = game.haggle
  const quiet = hidden || s.port < 0 || !!s.country
  a.petals(quiet ? null : game.party, s.time)

  // One figure serves the friend who calls and the neighbour who receives.
  const left = game.received?.until > s.time && game.received.port === s.port && game.received
  const p = !quiet && !h && (left || parcelOf(s)),
    call = !quiet && !h && !p && caller(s)
  const role = call
    ? { key: 'call' + s.port + '.' + s.ship.trade.legs, look: call.look, x: call.x, z: call.z, y: call.y }
    : p
      ? {
          key: 'take' + p.port + p.name,
          look: taker(p),
          x: p.x,
          z: p.z,
          y: p.port < 3 ? y(p.x, p.z) : 1.36,
        }
      : null
  if (a.friendKey !== role?.key) {
    a.friend?.dispose()
    clear(a.gift)
    a.gift = null
    a.friend = role ? passer(scene, role.look) : null
    a.friendKey = role?.key
  }
  if (role) {
    const d = hypot(s.x - role.x, s.z - role.z),
      done = p && p.until
    const root = a.friend.root
    root.visible = d < (light ? 45 : 90) && wide < 0.5
    root.position.set(role.x, role.y, role.z)
    const face = atan2(s.x - role.x, s.z - role.z)
    root.rotation.y = d < 40 ? face : root.rotation.y
    if (done && !a.gift) {
      const c = consignments[p.port]
      a.gift = props(root, { form: 'bolt', dye: c.dye, trim: c.trim }, 0.74)
      a.gift.position.set(0, 0.9 * role.look.scale[1], 0.4)
      a.gift.rotation.y = PI / 2
    }
    const act = done
      ? [{ name: 'wares' }, { name: 'nod' }]
      : call
        ? [{ name: d < 2.6 ? 'nod' : 'beckon' }]
        : d < 3
          ? [{ name: 'nod' }]
          : d < 16
            ? [{ name: 'wave' }]
            : null
    if (root.visible)
      a.friend.move(t, 0, 0, wide < 0.28 && d < (light ? 11 : 24), 0, null, {
        act: !done && game.party && s.time < game.party.until ? [{ name: 'cheer' }] : act,
      })
  }

  // Porters clear what was sold once you step back from the scales.
  if (game.haul && (game.haul.port !== s.port || quiet)) game.haul = null
  const haul = !h && game.haul
  if (a.haul !== haul) {
    for (const w of a.porters) {
      w.man.dispose()
      clear(w.load)
    }
    a.porters = []
    a.haul = haul
    if (haul) {
      haul.at = s.time
      const ways = [1, -1].map((k) => wayBack(s.port, k))
      const good = ways.filter((w) => w.open)
      for (const [j, key] of haul.keys.slice(0, light ? 1 : 3).entries()) {
        const man = passer(scene, { ...passerby(s.port, 80 + j, false, s.seed, true), work: 'none' })
        man.root.userData.porter = true
        const load = props(man.root, shapeOf(key), 0.82)
        a.porters.push({
          man,
          load,
          way: (good.length ? good : ways)[j % (good.length || 2)].path,
          wait: j * 1.05,
        })
      }
    }
  }
  let walking = false
  for (const w of a.porters) {
    const age = s.time - haul.at - w.wait,
      len = w.way.getLength(),
      f = (max(0, age - 0.9) * 1.55) / len
    w.man.root.visible = f < 1
    if (f >= 1) continue
    walking = true
    const at = w.way.getPointAt(min(1, f)),
      dir = w.way.getTangentAt(min(0.999, f))
    w.man.root.position.copy(at)
    if (s.port < 3) w.man.root.position.y = y(at.x, at.z)
    w.man.root.rotation.y = atan2(dir.x, dir.z)
    const go = f > 0 ? 0.58 : 0,
      phase = f * len * 4.1
    const up = ease(age, 0.05, 0.85)
    const tall = w.man.look.scale[1]
    w.load.position.set(0, (0.66 + 1.17 * up) * tall + 0.02 * abs(sin(phase)) * go, 0.44 * (1 - up) + 0.02)
    w.load.rotation.y = 0.04 * sin(phase)
    // Goa's square already spends a phone's whole budget, so its porter stays plain.
    const full = light ? (s.port === 1 ? 0 : 10) : 20
    w.man.move(t, phase, go, hypot(at.x - s.x, at.z - s.z) < full, 0, null, {
      act: [{ name: up > 0.5 ? 'bale' : 'lift' }],
    })
  }
  // A phone draws the others a little plainer while these are close.
  view.guests =
    a.porters.filter((w) => w.man.root.visible).length + (role && a.friend.root.userData.detailed ? 1 : 0)
  if (haul && !walking && s.time - haul.at > 1) game.haul = null

  // The bargain itself.
  a.g.visible = !!h
  if (!h) {
    if (a.wares) {
      clear(a.wares)
      a.wares = null
    }
    return
  }
  const q = stage(s.port)
  if (!a.wares) {
    a.wares = props(a.g, shapeOf(h.keys[0]), 0.66)
    clear(a.treat)
    a.treat = treatFor(a.cup, s.port)
  }
  const spine = hero.rig.spine
  spine.updateWorldMatrix(true, false)
  const hands = (x, yy, z) => spine.localToWorld(new V(x, yy, z))
  const show = h.phase === 'answer' && h.last.move === 'show'
  const lift = show ? ease(h.t, 0, 0.35) * (1 - ease(h.t, 0.95, 1.35)) : 0
  const given = ['clasp', 'count', 'done'].includes(h.phase)
  // On the closing handshake the goods go down between you.
  a.down = T.MathUtils.damp(a.down ?? 0, given ? 1 : 0, 7, dt)
  const held = hands(0, -0.06 + 0.32 * lift, 0.47 + 0.06 * lift)
  const rest = new V(q.mid.x, q.y + 0.02, q.mid.z - q.out * 0.62)
  a.wares.position.lerpVectors(held, rest, a.down)
  a.wares.position.y += 0.34 * sin(PI * a.down)
  a.wares.rotation.set(-0.55 * lift, q.hero.yaw + PI / 2, 0)
  a.cup.visible = h.phase === 'answer' && h.last.move === 'treat'
  if (a.cup.visible) a.cup.position.copy(hands(0.08, 0.26, 0.61))
  const weighing = h.phase === 'greet' && !h.woven && h.t > 1.1 && buyer
  a.scale.g.visible = !!weighing
  if (weighing) {
    const sp = buyer.rig.spine
    sp.updateWorldMatrix(true, false)
    a.scale.g.position.copy(sp.localToWorld(new V(0.1, 0.42, 0.45)))
    a.scale.g.position.z += 0.1 * q.out
    a.scale.g.scale.setScalar(1.35)
    // It swings and settles.
    const tip = 0.34 * Math.exp(-1.7 * (h.t - 1.1)) * cos(8 * (h.t - 1.1))
    a.scale.beam.rotation.z = tip
    for (const p of a.scale.pans)
      p.position.set(0.2 * p.userData.side * cos(tip), 0.2 * p.userData.side * sin(tip), 0)
  }
  const mid = new V(q.mid.x, q.y + 1.02, q.mid.z)
  const cover = h.phase === 'clasp' ? ease(h.t, 0.12, 0.45) * (1 - ease(h.t, 1.35, 1.68)) : 0
  a.cloth.visible = cover > 0.01
  a.cloth.position.copy(mid)
  a.cloth.position.y += 0.05 + 0.5 * (1 - cover)
  a.cloth.rotation.z = 0.5 * (1 - cover)
  a.cloth.scale.setScalar(0.5 + 0.5 * cover)
  a.coins.visible = h.phase === 'count'
  for (const [j, c] of a.coins.children.entries()) {
    const f = (h.t * 2.4 + j * 0.37) % 1
    c.position.set(mid.x + 0.03 * sin(j * 2.1), mid.y + 0.02 + 0.2 * (1 - f * f), mid.z + 0.03 * cos(j * 2.1))
    c.rotation.set(f * 6 + j, 0, f * 4)
  }
}
export const buyerPlay = (game) => (game.haggle ? buyerActs(game.haggle) : null)
export { manner, stage }

// Side on, waist up, with the stall behind and room for the page below.
export function stageView(view, cam, game, dt) {
  const h = game.haggle
  if (!h) {
    view.staging = 0
    return
  }
  view.staging = (view.staging || 0) + dt
  const q = stage(game.s.port),
    k = ease(view.staging, 0, 0.75),
    tall = cam.aspect < 0.9
  const close = h.phase === 'clasp' || h.phase === 'count' ? 0.86 : 1
  view.press = T.MathUtils.damp(view.press ?? 1, close, 4, dt)
  // Lahari Bandar's awning has a post close behind the camera.
  const range = (tall ? 4.95 : game.s.port === 2 ? 2.8 : 3.05) * view.press
  const rise = (1 - view.press) * 0.5
  const drift = 0.13 * sin(h.clock * 0.35)
  const eye = new V(q.mid.x + drift + 0.24, q.y + 1.55 + rise, q.mid.z + q.out * range)
  const look = new V(q.mid.x, q.y + 1.08 + rise, q.mid.z)
  if (view.staging <= dt * 1.5) view.stageFrom = cam.position.clone()
  cam.position.lerpVectors(view.stageFrom ?? eye, eye, k)
  cam.lookAt(look)
  cam.fov = tall ? 44 : 41
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    0,
    innerHeight * (tall ? 0.16 : 0.13) * k,
    innerWidth,
    innerHeight,
  )
  cam.updateProjectionMatrix()
}
