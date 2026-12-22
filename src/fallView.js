import * as T from 'three'
import { surfaceAt } from './parkour.js'
import { solidsAt } from './solids.js'
import { floor } from './world.js'
import { waterAt } from './drop.js'

// A long fall is watched from the side, where the cliff behind cannot crowd the view
// and the shape of the dive or the landing can be seen.
const V = T.Vector3
const { min, max, sin, cos, abs } = Math
const TALL = 4.5,
  RANGE = 7.4
// Ground, or the surface of the water.
const level = (s, x, z) => (waterAt(s, x, z) ? 0 : max(0, floor(s.port, x, z)))
// How far the eye can stand off in one direction before ground, wall or rock is in the way.
function clear(s, from, dir, length, gap = 0.9) {
  for (let d = 0.8; d < length; d += 0.45) {
    const x = from.x + dir.x * d,
      y = from.y + dir.y * d,
      z = from.z + dir.z * d
    if (y < level(s, x, z) + min(gap, 0.1 + d * 0.25)) return d - 0.45
    const roof = surfaceAt(s.port, x, z, s.country)
    if (roof && y < roof.y + 0.3) return d - 0.45
  }
  return solidsAt(s)?.reach(from.x, from.y, from.z, dir.x, dir.y, dir.z, length, 0.3, true) ?? length
}
const wrap = (a) => Math.atan2(sin(a), cos(a))
const boom = (yaw, pitch) => new V(-sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
// Whether someone lying on the ground there could be seen, head to foot, from that eye.
function lying(s, spot, eye) {
  return [0, 0.85, -0.85].every((k) => {
    const from = new V(spot.x + sin(s.heading) * k, spot.y + 0.45, spot.z - cos(s.heading) * k)
    const dir = eye.clone().sub(from),
      length = dir.length()
    return clear(s, from, dir.normalize(), length, 0.12) >= length - 0.5
  })
}
// Look for room both where the body is and where it will come down.
export function sideOf(s, spot) {
  let best = { yaw: s.yaw, pitch: 0.9 },
    most = -9
  const here = new V(s.x, s.y + 1, s.z),
    there = new V(spot.x, spot.y + 1, spot.z)
  for (const pitch of [0.28, 0.62, 1.02])
    for (const off of [0.75, -0.75, 1.15, -1.15, 1.6, -1.6, 0.35, -0.35, 2, -2, 2.4, -2.4, 2.8, -2.8]) {
      const dir = boom(s.yaw + off, pitch)
      const open = min(clear(s, here, dir, RANGE), clear(s, there, dir, RANGE))
      let room = open - 0.45 * abs(abs(off) - 0.9) - 2 * (pitch - 0.28)
      if (!spot.water && !lying(s, spot, there.clone().addScaledVector(dir, open))) room -= 4
      if (room > most + 0.05) {
        most = room
        best = { yaw: s.yaw + off, pitch }
      }
    }
  return best
}
export function fallView(view, game, s, cam, dt) {
  const d = (view.fall ??= { k: 0, on: false }),
    a = game.air
  const falling = a && game.jumpCount && game.vertical < 1 && a.drop > TALL && a.eta < 6
  const down =
    game.fallen ||
    s.life?.over ||
    game.landed?.dur > 1 ||
    (game.plunged && game.plunged.h > TALL && s.time - game.plunged.t < 1.3 && s.time >= game.plunged.t)
  const on = !!(falling || (d.on && down)) && !s.room && !game.dialog
  if (on && !d.on) {
    Object.assign(d, sideOf(s, a.seen ?? s))
    d.range = d.aim = null
  }
  d.on = on
  // Lying behind a boulder, or under a tree: go round to where there is a view.
  d.wait = (d.wait ?? 0) - dt
  if (on && down && !game.swimming && d.wait < 0) {
    d.wait = 0.6
    if (d.range < 4.2 || !lying(s, s, cam.position)) d.aim = sideOf(s, s)
  }
  if (d.aim) {
    const q = 1 - Math.exp(-dt * 4)
    d.yaw += wrap(d.aim.yaw - d.yaw) * q
    d.pitch += (d.aim.pitch - d.pitch) * q
  }
  d.k = T.MathUtils.damp(d.k, on ? 1 : 0, on ? 5 : 3.2, dt)
  if (d.k < 0.004) return void (d.k = 0)
  const look = new V(s.x, max(s.y + (game.fallen ? 0.5 : 1), 0.35), s.z)
  const dir = boom(d.yaw, d.pitch)
  const from = new V(s.x, max(s.y + 1, 0.5), s.z)
  const room = max(1.6, clear(s, from, dir, RANGE))
  d.range = d.range == null ? room : T.MathUtils.damp(d.range, room, room < d.range ? 16 : 4, dt)
  const k = T.MathUtils.smoothstep(d.k, 0, 1)
  cam.position.lerp(from.addScaledVector(dir, d.range), k)
  cam.lookAt(view.focus.clone().lerp(look, k))
  // Leave the body in the open half of the picture beside the game over page.
  if (s.life?.over) {
    const wide = cam.aspect > 1.1
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      wide ? innerWidth * 0.24 * k : 0,
      wide ? 0 : innerHeight * 0.2 * k,
      innerWidth,
      innerHeight,
    )
  }
}
