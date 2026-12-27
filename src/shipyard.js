import { passer } from './citizen.js'
import { appearance } from './appearance.js'
import { pennant } from './vessels.js'
import { draft, occupied } from './hold.js'
import { Vector3, Mesh, CylinderGeometry, MeshBasicMaterial } from 'three'
import { group, box, cyl, rod, cloth, bake } from './mesh.js'
import { yardGear } from './shipModel.js'
import { dyes } from './passage.js'
import { waveHeight } from './ocean.js'
import { seaState } from './world.js'
import { turnBy } from './character.js'
import { parts } from './shipPage.js'
import { reachOf } from './shipPlan.js'

function launch(scene, freight = false) {
  const g = group(scene)
  const hull = (a, side, high) => [
    side * (0.17 + 0.76 * Math.sin(a * Math.PI)) * (high ? 1 : 0.53),
    high ? 0.63 + Math.pow(2 * a - 1, 4) * 0.56 : -0.28,
    6 * a - 3,
  ]
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 18; j++) {
      const a = j / 18,
        b = (j + 1) / 18
      const near = hull(a, sign, true),
        far = hull(b, sign, true)
      cloth(
        g,
        j % 2 ? '#773820' : '#93472c',
        [near, far, hull(b, sign, false), hull(a, sign, false)],
        [[0, 1, 2, 0, 2, 3]],
      )
      rod(g, '#f6c281', near, far, 0.064)
    }
    if (sign === 1) for (let j = 0; j < 4; j++) box(g, '#a4643e', 0, 0.54, j - 1.5, 1.34, 0.085, 0.37)
    if (freight) {
      for (const z of [-1.1, -0.3, 0.5]) {
        box(g, '#294771', sign * 0.37, 0.84, z, 0.72, 0.56, 0.74)
        for (const n of [-1, 1]) box(g, '#d8bc7f', sign * 0.37, 0.84, z + 0.22 * n, 0.732, 0.573, 0.04)
      }
    } else
      for (const z of [-1, 0, 1]) {
        cyl(g, '#be623d', sign * 0.36, 0.88, z, 0.25, 0.29, 0.65)
        cyl(g, '#543020', sign * 0.36, 1.24, z, 0.12, 0.22, 0.13)
      }
  }
  cyl(g, '#703724', 0, 1.86, 2, 0.04, 0.07, 3.4)
  cloth(
    g,
    '#f0b864',
    [
      [0, 3.52, 2],
      [0.49, 3.31, 0.44],
      [0, 2.83, 2],
    ],
    [[0, 1, 2]],
  )
  rod(g, '#ac7547', [-1.26, 0.34, -2.52], [1.27, 1.02, 0.14], 0.046)
  bake(g)
  return g
}
// The ship page. `az` is the direction from the ship to the camera, and the
// ship's own turn is measured from it, so she looks the same in every port.
const ease = { near: 0, y: 0, z: 0, up: 0.16, dip: 0 },
  eye = new Vector3(),
  spot = new Vector3()
const slope = Math.tan((19 * Math.PI) / 180)
export function studyShip(yard, ship, cam, az, dt) {
  turnBy(yard, dt)
  const { hull, type } = ship.userData,
    [cx, cy, w, h] = yard.frame ?? [0.29, 0.5, 0.58, 1],
    [, where, close, up] = parts[yard.tab] ?? parts.rig,
    // From astern the towed boat is wanted in the picture too.
    near = yard.tab === 'deck' && Math.cos(yard.want ?? yard.turn) < -0.85 ? 0 : close,
    [fore, aft, top] = reachOf(type),
    [, y, z] = where(hull),
    k = yard.marks ? 1 - Math.exp(-4.4 * dt) : 1
  const to = { near, y: near ? y : 0, z: near ? z : 0, up: near ? up : 0.16 }
  for (const key in to) ease[key] += (to[key] - ease[key]) * k
  if (yard.knock) {
    ease.dip = 1
    yard.knock = 0
  }
  ease.dip *= Math.exp(-2.4 * dt)
  ship.position.y -= 0.34 * ease.dip * Math.sin(ease.dip * 9)
  ship.updateMatrixWorld()
  // Far enough off for all of her, from the yard to the water, in the room there is.
  const tall = top + 1.2,
    whole = Math.max(tall / (0.86 * h), (fore - aft) / (0.8 * w * cam.aspect)) / (2 * slope),
    range = whole * (1 - 0.8 * ease.near),
    n = Math.min(1, ease.near * 1.75)
  spot
    .set(0, 0, ease.z * n + ((fore + aft) / 2) * (1 - n))
    .applyQuaternion(ship.quaternion)
    .add(ship.position)
  spot.y = (tall / 2 - 0.9) * (1 - n) + ease.y * n
  const out = Math.cos(ease.up)
  cam.position.set(
    spot.x + Math.sin(az) * range * out,
    spot.y + Math.sin(ease.up) * range,
    spot.z + Math.cos(az) * range * out,
  )
  cam.lookAt(spot)
  cam.fov = 38
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    innerWidth * (0.5 - cx),
    innerHeight * (0.5 - cy),
    innerWidth,
    innerHeight,
  )
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  // A part with two sides is marked on the one that faces you.
  const side = Math.tanh(-5 * Math.sin(yard.turn))
  yard.marks ??= {}
  for (const key in parts) {
    const [u, v, q] = parts[key][1](hull)
    eye
      .set(u * side, v, q)
      .applyMatrix4(ship.matrixWorld)
      .project(cam)
    yard.marks[key] = [((eye.x + 1) * innerWidth) / 2, ((1 - eye.y) * innerHeight) / 2]
  }
}
// Shows what a yard has fitted to her.
export function fitGear(gear, h) {
  for (const key of ['net', 'tank', 'helm', 'ribs']) gear[key].visible = !!h.gear[key]
  gear.chest.visible = h.trade?.deck === 'chest'
  gear.gun.visible = h.trade?.furniture === 'gun'
  gear.cabinet.visible = h.trade?.furniture === 'cabinet'
}
// Every foot she draws puts some of the white bottom under water.
export const sunk = (feet, hull) => Math.max(0, feet - 2) * hull.boot * 0.085
export function rigging(scene, ship, finish) {
  const tender = launch(scene)
  const lightBoat = launch(scene, true)
  const lighters = [lightBoat, ...Array.from({ length: 4 }, () => lightBoat.clone())]
  const pilots = []
  scene.add(...lighters.slice(1))
  const cord = new Mesh(new CylinderGeometry(0.024, 0.021, 1, 5), new MeshBasicMaterial({ color: 0xeac183 }))
  const up = new Vector3(0, 1, 0),
    p0 = new Vector3(),
    p1 = new Vector3(),
    gap = new Vector3()
  scene.add(cord)
  function span() {
    gap.subVectors(p1, p0)
    cord.position.lerpVectors(p0, p1, 0.5)
    cord.scale.y = gap.length()
    cord.quaternion.setFromUnitVectors(up, gap.normalize())
    cord.visible = true
  }
  let when = 0
  // What is fitted is drawn to suit each hull, the first time she has that hull.
  const sets = {}
  function setOf() {
    const { type, model, hull, gust } = ship.userData
    if (sets[type]) return sets[type]
    const gear = yardGear(model),
      [h, z] = hull.masts[0].head
    gear.pennants = [0, 1, 2].map((n) => {
      const g = group(model, 0, 0, z)
      for (let j = 0; j <= n; j++) {
        const y = h - 0.05 - 0.52 * j
        pennant(g, j === 1 ? '#ffe6b8' : '#bd2c1a', [0.04, y, 0], [-2.6, y - 0.25, -3.1], 0.56, gust)
      }
      return g
    })
    for (const o of Object.values(gear).flat()) if (o?.isObject3D) finish(o)
    return (sets[type] = gear)
  }
  let dyed
  // `moored` is the part shown while the ship page is open. The boat she tows lies
  // astern then, and the sail is gathered up when it would hide the deck.
  return (s, t, speed, moored) => {
    const h = s.ship
    if (!h) return
    const book = h.trade
    const { hull, model, type, reef: furl } = ship.userData,
      gear = setOf(),
      { pennants, bales } = gear
    if (dyed !== type + h.dye) {
      dyed = type + h.dye
      const [, band, cloth, paint] = dyes[h.dye]
      model.userData.wear({ band, cloth, paint })
    }
    fitGear(gear, h)
    gear.sail.visible = !!s.upgrade && model.userData.sail.visible && furl.value < 0.7
    pennants.forEach((f, n) => {
      f.visible = h.burgee === n
      f.rotation.y = 0.13 * Math.sin(t * 4.1 + n)
    })
    const reef = h.mode === 1
    const clear = ['deck', 'furniture'].includes(moored)
    furl.value +=
      ((clear ? 0.9 : reef ? 0.55 : book?.rig === 'handy' ? 0.15 : 0) - furl.value) *
      (1 - Math.exp(-9 * Math.abs(t - when)))
    when = t
    if (ship.parent && cord.parent !== ship.parent) ship.parent.add(cord, tender, ...lighters)
    tender.visible = cord.visible = false
    const a = book?.approach,
      sea = s.port < 0 && !s.skiff && !s.life?.wreck
    const count = occupied(s) - (a?.off?.length || 0)
    bales.forEach((b, n) => (b.visible = n < count))
    if (ship.visible) ship.position.y -= sunk(draft(s, a?.off?.length || 0), hull)
    if ((sea || moored) && book?.deck === 'tow' && !a?.off?.length) {
      const yaw = moored ? Math.PI - ship.rotation.y : s.heading
      const astern = 5.5 - hull.aft
      const x = ship.position.x - astern * Math.sin(yaw),
        z = ship.position.z + astern * Math.cos(yaw)
      tender.visible = true
      tender.position.set(x, waveHeight(x, z, t, seaState(s)), z)
      tender.rotation.set(0.08 * Math.cos(t * 2), Math.PI - yaw, 0.11 * Math.sin(t))
      p0.set(0, hull.railAt(0), hull.aft - 0.1)
        .applyQuaternion(ship.quaternion)
        .add(ship.position)
      p1.set(0, 0.84, 2.6).applyQuaternion(tender.quaternion).add(tender.position)
      span()
    }
    for (const [j, b] of lighters.entries()) {
      const start = a?.transfer
      b.visible = !!(sea && start && a.off.length > j)
      if (!b.visible) continue
      const pilot = (pilots[j] ??= passer(
        b,
        appearance({ port: 9, key: 'river-pilot-' + j, model: 4, load: 'none' }),
      ))
      pilot.root.position.set(0, 0.55, -1.97)
      pilot.move(
        t + j,
        0,
        0,
        Math.hypot(s.x - b.position.x, s.z - b.position.z) < 24,
        0.15 * Math.sin(t + j),
        (rig) => {
          rig.spine.rotation.x += 0.12
          rig.arms[1].upper.rotation.x -= 0.83
        },
      )
      const f = Math.min(1, (s.time - start.at) / (9 + j * 1.75))
      const x =
        start.x +
        (a.cut - start.x) * Math.min(1, f * 3.5) +
        (j % 2 ? 1 : -1) * (5.3 + 3.4 * Math.floor(j / 2) + 8 * Math.max(0, f - 0.61))
      const z = start.z + (-34 - start.z) * f
      b.position.set(x, waveHeight(x, z, t, seaState(s)), z)
      b.rotation.set(0.09 * Math.sin(t * 1.87 + j), 0.12 * Math.cos(f * 6.28), 0.09 * Math.cos(t * 2.46))
    }
    const cast = a?.cast,
      age = cast ? s.time - cast.at : 4
    if (sea && age >= 0 && age < 1.95) {
      const f = Math.min(1, age * 1.9, (1.95 - age) * 1.7)
      p0.set(hull.half(0.2, hull.rail) + 0.1, hull.rail + 0.75, 0.2)
        .applyQuaternion(ship.quaternion)
        .add(ship.position)
      p1.set(cast.x, -0.1, cast.z).lerp(p0, 1 - f)
      p1.y += age < 0.53 ? Math.sin(Math.PI * f) * 3 : 0
      span()
    }
  }
}
