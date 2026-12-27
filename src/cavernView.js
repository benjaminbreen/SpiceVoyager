// Draws whatever wild place the player is in: a cave (caveView.js) or an empty
// island (islandView.js), with the traveler and the camera.
import { drawContacts } from './contactArt.js'
import * as T from 'three'
import { searchPose } from './seaChestArt.js'
import { furnishings } from './seaChest.js'
import { handheld } from './mesh.js'
import { buildCave, caveEye, wallEye } from './caveView.js'
import { buildIsland } from './islandView.js'
import { isleHeight, isleOf } from './isle.js'
import { cragOf, intoCrag } from './crag.js'
import { clamp } from './world.js'
import { impact, sway } from './impact.js'

const { sin, cos, PI } = Math

// How fast the boughs of each tree widen above its trunk.
const spread = { dragon: 0.9, broad: 0.5, palm: 0.1 }
function disposeScene(scene, keep = []) {
  const skip = new Set(keep.filter(Boolean))
  for (const node of skip) node.removeFromParent()
  const geos = new Set(),
    mats = new Set()
  scene.traverse((m) => {
    if (m.geometry) geos.add(m.geometry)
    const list = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
    for (const mat of list) if (!mat.userData?.shared) mats.add(mat)
  })
  geos.forEach((g) => g.dispose())
  mats.forEach((m) => m.dispose())
}
export function leaveWild(view) {
  if (!view.wildScene) return
  const actors = view.people ? Object.values(view.people).map((p) => p.actor) : []
  const { scene, dispose } = view.wildScene
  dispose?.(actors)
  disposeScene(scene, actors)
  for (const actor of actors) if (actor && view.scene && actor.parent !== view.scene) view.scene.add(actor)
  view.wildScene = null
}
const facing = new T.Vector3(),
  framing = new T.Vector3()
export function drawWild(view, game, t, dt) {
  const s = game.s,
    w = s.wild,
    inCave = w.mode === 'cave'
  if (view.wildScene?.key !== w.mode + '-' + w.key) {
    leaveWild(view)
    view.wildScene = inCave ? buildCave(w) : buildIsland(w, s)
  }
  const ws = view.wildScene,
    hero = view.people[s.id],
    cam = view.cam
  // Nobody goes in without a light.
  if (inCave) hero.wear({ ...s.kit, item: 'lamp' })
  ws.scene.add(hero.actor)
  hero.actor.visible = true
  hero.actor.position.set(s.x, s.y + 0.03, s.z)
  hero.actor.rotation.set(0, PI - s.heading, 0, 'YXZ')
  view.phase += dt * (game.speed || 0) * 2.15
  const b = furnishings(w).box
  hero.animate(
    t,
    view.phase,
    Math.min(1, (game.speed || 0) / 6),
    !!game.jumpCount,
    game.swing || 0,
    game.roll || 0,
    false,
    { game, search: searchPose(game, b) },
  )
  const art = inCave && game.view?.wide ? game.view : null
  if (inCave) {
    const { lamp } = hero.rig
    if (lamp?.anchor.visible) {
      hero.actor.updateWorldMatrix(true, true)
      lamp.frame.localToWorld(facing.set(0, -0.28, 0))
    } else facing.set(s.x + 0.4 * sin(s.heading), s.y + 1, s.z - 0.4 * cos(s.heading))
    ws.update(game, t, facing, art)
  } else ws.update(game, t, dt)

  // Look past the traveler's shoulder at anything within reach.
  const dx = b.x - s.x,
    dz = b.z - s.z
  const distance = Math.hypot(dx, dz)
  const ahead = (dx * sin(s.yaw) - dz * cos(s.yaw)) / Math.max(0.01, distance)
  const focus =
    game.fight || art || game.jumpCount
      ? 0
      : clamp((2.62 - distance) / 1.21, 0, 1) * clamp((ahead - 0.32) / 0.43, 0, 1)
  ws.focus = T.MathUtils.damp(ws.focus ?? focus, focus, 6, dt)
  const k = ws.focus
  const what = game.action?.[1]
  const close = what === 'wild-find' || what === 'wild-cache' || what === 'wild-stash'
  ws.past = clamp((ws.past ?? 0) + (close ? dt : -dt) * 1.6, 0, 1)
  const turn = s.yaw + 0.55 * ws.past * ws.past * (3 - 2 * ws.past) * (1 - k) + 1.04 * k,
    fx = sin(turn),
    fz = -cos(turn)
  const pitch = clamp((view.pitch ?? 0.22) + 0.6 * k, -0.05, 0.88)
  const duel = game.fight
  cam.fov = (cam.aspect < 1 ? 66 : 56) + (game.dash ? game.dash * 10 : 0) - 6.5 * (duel?.finishZoom || 0)
  if (inCave) {
    const c = ws.cave.shape
    cam.position.copy(caveEye(c, s, fx, fz, pitch, (3.9 - 1.94 * k) * (view.zoom || 1)))
    facing.set(s.x + fx * 1.8, s.y + 1.5 - pitch * 0.5, s.z + fz * 1.8)
  } else {
    const { mouth, plants } = isleOf(w),
      rock = cragOf(mouth.rock)
    const eye = (arm) => cam.position.set(s.x - fx * arm, s.y + 1.85 + pitch * arm * 0.78, s.z - fz * arm)
    // Draw in rather than look out from inside the rock or under the sand.
    let arm = 1
    while (arm < (6.2 - 4.66 * k) * (view.zoom || 1)) {
      const p = eye(arm + 0.25),
        [u, v] = intoCrag(mouth, p.x, p.z)
      if (rock.air(u, p.y - mouth.y, v) < 0.45) break
      // Boughs spread out above the trunk, so a high eye keeps further from it.
      const above = Math.max(0, p.y - s.y - 1.6)
      if (
        plants.some(
          (q) => q.kind in spread && Math.hypot(q.x - p.x, q.z - p.z) < 0.62 + spread[q.kind] * above,
        )
      )
        break
      arm += 0.25
    }
    // In at once, out again slowly.
    ws.arm = arm < (ws.arm ?? 0) ? arm : T.MathUtils.damp(ws.arm ?? arm, arm, 3, dt)
    eye(ws.arm)
    cam.position.y = Math.max(cam.position.y, isleHeight(w, cam.position.x, cam.position.z) + 0.4)
    facing.set(s.x + fx * 1.4, s.y + 1.35 - pitch * 0.4, s.z + fz * 1.4)
  }
  if (k > 0.001) {
    facing.lerp(framing.set(s.x + 0.64 * dx, s.y + 0.92 + (b.y - s.y) * 0.64, s.z + 0.64 * dz), k)
  }
  // Step up to a picture on the wall, with room beside it for the card.
  ws.near = clamp((ws.near ?? 0) + (art ? dt : -dt) * 1.7, 0, 1)
  if (art) ws.art = art
  if (ws.near > 0) {
    const k = ws.near * ws.near * (3 - 2 * ws.near)
    const { eye, to } = wallEye(ws.cave.shape, ws.art, cam)
    cam.position.lerp(eye, k)
    facing.lerp(to, k)
    hero.actor.visible = ws.near < 0.5
  }
  if (duel?.shake && impact.level) {
    cam.position.y += 0.055 * sin(duel.shake * 17) * duel.shake * impact.level
    cam.position.x += 0.064 * sin(duel.shake * 22) * duel.shake * impact.level
  }
  cam.lookAt(facing)
  sway(cam, t)
  cam.updateProjectionMatrix()
  if (inCave && !handheld) {
    cam.updateMatrixWorld()
    ws.rock.lake.reflect(view.r, ws.scene, cam, true)
  }
  drawContacts(ws.scene, game, cam)
  view.paint(ws.scene, cam, game.dialog && !art ? 0.64 : 1)
  view.scene.add(hero.actor)
}
