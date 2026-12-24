import { passer } from './citizen.js'
import { appearance } from './appearance.js'
import { pennant } from './vessels.js'
import { draft, occupied } from './hold.js'
import { Color, Vector3, Mesh, CylinderGeometry, MeshBasicMaterial } from 'three'
import { group, box, cyl, ring, rod, cloth, bake } from './mesh.js'
import { dyes } from './passage.js'
import { waveHeight } from './ocean.js'
import { squall } from './world.js'
import { turnBy } from './character.js'
import { parts } from './shipPage.js'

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
const ease = { near: 0, y: 0, z: 0, dip: 0 },
  eye = new Vector3(),
  spot = new Vector3()
export function studyShip(yard, ship, cam, az, dt) {
  turnBy(yard, dt)
  const wide = cam.aspect > 1.28,
    [, y, z] = parts[yard.tab]?.[1] ?? [0, 2.4, 0],
    close =
      { deck: 0.4, stern: 0.4, furniture: 0.52, hullType: 0.14, paint: 0.1 }[
        Math.cos(yard.want ?? yard.turn) < -0.85 && yard.tab === 'deck' ? 'log' : yard.tab
      ] ?? 0,
    k = yard.marks ? 1 - Math.exp(-4.4 * dt) : 1
  ease.near += (close - ease.near) * k
  ease.y += (y - ease.y) * k
  ease.z += (z - ease.z) * k
  if (yard.knock) {
    ease.dip = 1
    yard.knock = 0
  }
  ease.dip *= Math.exp(-2.4 * dt)
  ship.position.y -= 0.34 * ease.dip * Math.sin(ease.dip * 9)
  ship.updateMatrixWorld()
  const n = ease.near,
    range = (wide ? Math.max(18.6, 30.5 / cam.aspect) : Math.max(24, 15.2 / cam.aspect)) * (1 - 0.62 * n),
    p = ship.position
  spot
    .set(0, 0, ease.z)
    .applyQuaternion(ship.quaternion)
    .multiplyScalar(n * 1.5)
  const cx = p.x + spot.x,
    cz = p.z + spot.z,
    cy = 3.1 + (ease.y - 3.1) * n * 1.3
  cam.position.set(cx + Math.sin(az) * range, cy + 0.2 * range, cz + Math.cos(az) * range)
  cam.lookAt(cx, cy, cz)
  cam.fov = 38
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    wide ? innerWidth * 0.235 : 0,
    wide ? 0 : innerHeight * 0.29,
    innerWidth,
    innerHeight,
  )
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  // A part with two sides is marked on the one that faces you.
  const side = Math.tanh(-5 * Math.sin(yard.turn))
  yard.marks ??= {}
  for (const key in parts) {
    const [u, v, w] = parts[key][1]
    eye
      .set(u * side, v, w)
      .applyMatrix4(ship.matrixWorld)
      .project(cam)
    yard.marks[key] = [((eye.x + 1) * innerWidth) / 2, ((1 - eye.y) * innerHeight) / 2]
  }
}
export function rigging(scene, ship) {
  const tender = launch(scene)
  const lightBoat = launch(scene, true)
  const lighters = [lightBoat, ...Array.from({ length: 4 }, () => lightBoat.clone())]
  const pilots = []
  scene.add(...lighters.slice(1))
  const chest = group(ship)
  box(chest, '#633022', 0, 1.04, 2.11, 1.1, 0.72, 0.69)
  for (const x of [-0.43, 0.43]) box(chest, '#deb675', x, 1.04, 2.11, 0.08, 0.77, 0.73)
  bake(chest)
  const bales = Array.from({ length: 5 }, (_, j) => {
    const b = group(ship),
      x = j === 4 ? 0 : j % 2 ? 0.59 : -0.59,
      z = j === 4 ? -2.63 : j < 2 ? 1.2 : 1.94
    box(b, j ? '#294c6f' : '#a44827', x, 0.97, z, 0.75, 0.48, 0.62)
    for (const side of [-1, 1]) box(b, '#e2c293', x + 0.21 * side, 0.97, z, 0.045, 0.51, 0.64)
    bake(b)
    return b
  })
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
  const sail = ship.userData.sail
  const gear = {}
  for (const key of ['net', 'tank', 'helm', 'ribs', 'sail']) gear[key] = group(ship)
  for (const a of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const x = a * 0.73,
        z = -0.82 + j * 0.44
      cyl(gear.tank, '#be663b', x, 0.91, z, 0.16, 0.225, 0.52)
      cyl(gear.tank, '#563020', x, 1.22, z, 0.091, 0.144, 0.11)
      ring(gear.tank, '#deab65', x, 1.08, z, 0.196, 0.023).rotation.x = 1.57
    }
    for (let j = 0; j < 3; j++)
      rod(gear.ribs, '#b87a45', [a * 1.19, 0.43 + j * 0.1, -1.5], [a * 1.36, 0.43 + j * 0.1, 0.5], 0.049)
    rod(gear.helm, '#efd08a', [0, 1.43, -4.12], [a * 0.58, 1.32, -2.33], 0.044)
    rod(gear.net, '#745543', [a * 0.65, 1.21, -3.3], [a * 0.96, 1.5, -4.86], 0.037)
    for (let j = 0; j <= 11; j++) {
      const x = a * j * 0.08
      rod(gear.net, '#c9ae78', [x, 1.48, -4.87], [x * 0.64, 0.64, -4.34], 0.017)
      rod(
        gear.net,
        '#bd936a',
        [-0.94 + 0.029 * j, 1.48 - 0.076 * j, -4.87 + 0.049 * j],
        [0.94 - 0.029 * j, 1.48 - 0.076 * j, -4.87 + 0.049 * j],
        0.013,
      )
    }
  }
  cloth(
    gear.sail,
    '#d78245',
    [
      [-0.21, 1.51, 4.21],
      [-0.05, 5.15, 1.55],
      [-0.85, 1.68, 1.6],
    ],
    [[0, 1, 2]],
  )
  for (const g of Object.values(gear)) bake(g)
  const pennants = [0, 1, 2].map((n) => {
    const g = group(ship)
    for (let j = 0; j <= n; j++) {
      const y = 6.15 - 0.38 * j
      pennant(
        g,
        j === 1 ? '#ffe6b8' : '#bd2c1a',
        [0.04, y, 0.87],
        [-1.93, y - 0.19, -1.47],
        0.41,
        ship.userData.gust,
      )
    }
    return g
  })
  // Only this ship owns these color buffers. Leave the other hulls and canvas untouched.
  const swatches = []
  for (const g of [sail, ship.children[0]]) {
    for (const m of g.children) {
      if (!m.geometry) continue
      const c = m.geometry.attributes.color
      const from = new Color(g === sail ? '#a74829' : '#1b5550')
      const mask = []
      for (let j = 0; j < c.count; j++)
        if (
          Math.abs(c.getX(j) - from.r) + Math.abs(c.getY(j) - from.g) + Math.abs(c.getZ(j) - from.b) <
          0.002
        )
          mask.push(j)
      if (mask.length) swatches.push({ c, mask, part: g === sail ? 1 : 3 })
    }
  }
  let dye = -1
  // `moored` is set while the ship page is open, where the boat she tows lies astern.
  return (s, t, speed, moored = false) => {
    const h = s.ship
    if (!h) return
    const book = h.trade
    if (dye !== h.dye) {
      dye = h.dye
      for (const { c, mask, part } of swatches) {
        const col = new Color(dyes[dye][part])
        for (const j of mask) c.setXYZ(j, col.r, col.g, col.b)
        c.needsUpdate = true
      }
      for (const m of sail.children) if (m.material.map) m.material.color.set(dyes[dye][2])
    }
    for (const key in gear) gear[key].visible = !!(key === 'sail' ? s.upgrade : h.gear[key])
    pennants.forEach((f, n) => {
      f.visible = h.burgee === n
      f.rotation.y = 0.13 * Math.sin(t * 4.1 + n)
    })
    const reef = h.mode === 1
    const furl = ship.userData.reef
    furl.value +=
      ((reef ? 0.55 : book?.rig === 'handy' ? 0.15 : 0) - furl.value) *
      (1 - Math.exp(-9 * Math.abs(t - when)))
    when = t
    if (ship.parent && cord.parent !== ship.parent) ship.parent.add(cord, tender, ...lighters)
    tender.visible = cord.visible = false
    const a = book?.approach,
      sea = s.port < 0 && !s.skiff && !s.life?.wreck
    chest.visible = book?.deck === 'chest'
    const count = occupied(s) - (a?.off?.length || 0)
    bales.forEach((b, n) => {
      b.visible = n < count && !(chest.visible && (n === 2 || n === 3))
    })
    if (ship.visible) ship.position.y -= Math.max(0, draft(s, a?.off?.length || 0) - 2) * 0.033
    if ((sea || moored) && book?.deck === 'tow' && !a?.off?.length) {
      const yaw = moored ? Math.PI - ship.rotation.y : s.heading
      const x = ship.position.x - 8 * Math.sin(yaw),
        z = ship.position.z + 8 * Math.cos(yaw)
      tender.visible = true
      tender.position.set(x, waveHeight(x, z, t, squall(s)), z)
      tender.rotation.set(0.08 * Math.cos(t * 2), Math.PI - yaw, 0.11 * Math.sin(t))
      p0.set(0, 1, -4).applyQuaternion(ship.quaternion).add(ship.position)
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
      b.position.set(x, waveHeight(x, z, t, squall(s)), z)
      b.rotation.set(0.09 * Math.sin(t * 1.87 + j), 0.12 * Math.cos(f * 6.28), 0.09 * Math.cos(t * 2.46))
    }
    const cast = a?.cast,
      age = cast ? s.time - cast.at : 4
    if (sea && age >= 0 && age < 1.95) {
      const f = Math.min(1, age * 1.9, (1.95 - age) * 1.7)
      p0.set(1.13, 1.83, 0.17).applyQuaternion(ship.quaternion).add(ship.position)
      p1.set(cast.x, -0.1, cast.z).lerp(p0, 1 - f)
      p1.y += age < 0.53 ? Math.sin(Math.PI * f) * 3 : 0
      span()
    }
  }
}
