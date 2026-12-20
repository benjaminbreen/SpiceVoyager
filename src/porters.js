import * as T from 'three'
import { bindWorker } from './workerSkin.js'
import { citizen } from './citizen.js'
import { reach } from './gesture.js'
import { clamp, TAU } from './world.js'
import { handheld, group, box, oval, cyl, ring, surface, bake } from './mesh.js'
import { clearance } from './caves.js'

const { sin, cos, PI, hypot } = Math
const clothing = ['#0f625e', '#a83e21', '#314878']

function carry(spine, port, type) {
  const load = group(spine, 0, 0.036, 0.389)
  const dye = clothing[port]
  if (type === 0) {
    cyl(load, surface('cane', '#f6c589', 1, 0.47), 0, 0.144, 0, 0.259, 0.186, 0.269, 12)
    for (const y of [0.032, 0.24, 0.277]) {
      ring(load, y < 0.26 ? dye : '#efc183', 0, y, 0, 0.188 + 0.26 * y, 0.015).rotation.x = PI / 2
    }
    for (let j = 0; j < 17; j++) {
      const r = Math.sqrt(j / 17) * 0.19
      oval(
        load,
        j % 2 ? '#db9e74' : '#fae7c3',
        r * cos(j * 2.4),
        0.343 - 0.29 * r,
        r * sin(j * 2.4),
        0.06,
        0.036,
        0.077,
        true,
      ).rotation.y = j
    }
  } else if (type === 1) {
    box(load, surface(port === 2 ? 'ajrak' : 'linen', '#ffdf9d', 0.76, 0.38), 0, 0.161, 0, 0.57, 0.321, 0.357)
    for (const s of [-1, 1]) {
      box(load, dye, s * 0.163, 0.162, 0, 0.043, 0.333, 0.365)
      box(load, '#f8d99c', s * 0.163, 0.162, 0, 0.012, 0.338, 0.37)
    }
    box(load, '#532a23', 0, 0.165, 0, 0.579, 0.029, 0.381)
  } else {
    const clay = surface('glaze', port === 1 ? '#c88557' : '#c06431')
    oval(load, clay, 0, 0.176, 0, 0.199, 0.221, 0.199)
    cyl(load, clay, 0, 0.395, 0, 0.081, 0.096, 0.134)
    for (const [h, r] of [
      [0.453, 0.093],
      [0.219, 0.197],
      [0.182, 0.203],
    ]) {
      ring(load, h === 0.219 ? dye : '#ffe7b9', 0, h, 0, r, 0.012).rotation.x = PI / 2
    }
  }
  bake(load)
}

// The arms brace the load in one pose. Bind it and the clothing to the
// walker's joints, so each fabric needs one draw instead of one per limb.
function bindCargo(worker, port, type) {
  const { actor, rig } = worker
  const { spine, hips, head, legs, arms } = rig
  worker.animate(0)
  carry(spine, port, type)
  for (const arm of arms) {
    const width = [0.231, 0.291, 0.196][type]
    reach(arm, new T.Vector3(arm.s * width, 0.126, 0.413), 1)
  }
  return bindWorker(worker, [spine, hips, head, ...legs.flatMap((leg) => [leg.thigh, leg.shin, leg.foot])])
}

// Walk along one shoulder of the path and fan out toward the stockpiles
// beside each station. The central strip stays open to the player.
function route(from, to, side) {
  const dx = to.x - from.x,
    dz = to.z - from.z,
    len = hypot(dx, dz)
  const point = (along, across) =>
    new T.Vector3(
      from.x + (along * dx - side * across * dz) / len,
      0,
      from.z + (along * dz + side * across * dx) / len,
    )
  return new T.CatmullRomCurve3([
    point(0.6, from.r * 0.68),
    point(2.65, from.r * 0.473),
    point(5.39, 2.28),
    point(from.r + 0.35, 1.05),
    point(len - to.r - 0.35, 1.05),
    point(len - 4.74, 2.17),
    point(len - 1.95, to.r * 0.562),
  ])
}

function porter(scene, layout, a, b, side, type, start, reverse) {
  const { rooms, port } = layout
  const path = route(rooms[a], rooms[b], side)
  const worker = citizen(scene, {
    port,
    key: port + '-porter-' + a + '-' + side,
    model: type === 2 ? 5 : 4,
    load: 'none',
  })
  const { actor, rig } = worker
  const dispose = bindCargo(worker, port, type)
  const length = path.getLength(),
    speed = 1.18 + 0.086 * type
  const travel = length / speed,
    rest = 1.7,
    leg = travel + rest
  let time = reverse ? leg + travel - start / speed : start / speed
  let stride = 0,
    offset = 0,
    sideStep = 1
  const point = new T.Vector3(),
    direction = new T.Vector3()
  return {
    dispose,
    update(t, dt, player) {
      time = (time + dt) % (2 * leg)
      const back = time >= leg,
        elapsed = time % leg
      const fraction = Math.min(1, elapsed / travel)
      const turn = clamp((elapsed - travel) / rest, 0, 1)
      path.getPointAt(back ? 1 - fraction : fraction, point)
      const dx = point.x - player.x,
        dz = point.z - player.z,
        d = hypot(dx, dz)
      actor.visible = d < (handheld ? 24 : 36)
      if (!actor.visible) return
      path.getTangentAt(back ? 1 - fraction : fraction, direction)
      if (d > 1.8 || Math.abs(offset) < 0.01) sideStep = Math.sign(dx * direction.z - dz * direction.x) || 1
      offset += (sideStep * clamp(1.87 - d, 0, 0.84) - offset) * (1 - Math.exp(-7 * dt))
      const x = point.x + direction.z * offset,
        z = point.z - direction.x * offset
      if (Math.abs(offset) > 0.002 && clearance(layout, x, z) > 1.79) point.set(x, 0, z)
      actor.position.copy(point)
      actor.position.y = port === 1 ? 0.028 : 0.01
      actor.rotation.y =
        Math.atan2(direction.x, direction.z) + (back ? PI : 0) + PI * turn * turn * (3 - 2 * turn)
      const moving = elapsed < travel
      if (moving) stride += TAU * speed * dt
      worker.animate(t, stride, moving ? 0.68 : 0)
      rig.spine.rotation.x *= 0.57
      rig.spine.rotation.y *= 0.55
      rig.head.rotation.x += 0.09 * sin(t * 1.7 + type)
    },
  }
}

export function porters(scene, layout) {
  // The fork can run either east or west. Fan north so the next porter
  // turns on the far side of the scales from the first two carriers.
  const north = layout.rooms[2].x > layout.rooms[1].x ? -1 : 1
  const crew = [
    porter(scene, layout, 0, 1, 1, layout.port === 0 ? 0 : 1, 3.35, false),
    porter(scene, layout, 0, 1, -1, 2, 4.53, true),
    porter(scene, layout, 1, 2, north, 1, 7.2, true),
    porter(scene, layout, 3, 4, -1, layout.port === 0 ? 0 : 2, 9.4, false),
  ]
  return {
    update(t, dt, player) {
      for (const p of crew) p.update(t, dt, player)
    },
    dispose() {
      for (const p of crew) p.dispose()
    },
  }
}
