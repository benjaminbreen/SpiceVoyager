import { grotto, poolDepth } from './grotto'
import { landmarks } from './caveArt'
import { clearance } from './caves'
import { clamp } from './world'
const { sin, cos } = Math

function build(layout) {
  const env = grotto(layout),
    art = landmarks(env.scene, layout)
  return {
    layout,
    scene: env.scene,
    update(game, t) {
      const p = game.s.below
      env.update(t, p)
      art.update(t, p, game.progress)
      game.wet = poolDepth(layout, p.x, p.z) > 0
    },
    dispose() {
      art.dispose()
      env.dispose()
    },
  }
}

export function drawCave(view, game, t, dt) {
  if (view.caveScene?.layout !== game.cavern) {
    view.caveScene?.dispose()
    view.caveScene = build(game.cavern)
  }
  const cave = view.caveScene,
    hero = view.people[game.s.id],
    cam = view.cam,
    p = game.s.below
  cave.update(game, t)
  cave.scene.add(hero.actor)
  hero.actor.visible = true
  hero.actor.position.set(p.x, 0.03, p.z)
  hero.actor.rotation.set(0, Math.PI - p.heading, 0, 'YXZ')
  view.phase += dt * game.speed * 2.17
  hero.animate(t, view.phase, Math.min(1, game.speed / 6), false, 0, 0, false, false, { game })

  const fx = sin(p.yaw),
    fz = -cos(p.yaw),
    zoom = view.zoom
  let arm = 0
  for (let d = 0.13; d < 4.25 * zoom; d += 0.13) {
    const x = p.x - fx * d,
      z = p.z - fz * d
    if (
      clearance(game.cavern, x, z) < 0.52 ||
      game.cavern.rooms.some((r) => Math.hypot(x - r.x, z - r.z) < 1.39)
    )
      break
    arm = d
  }
  // Ease back out after passing a column. Pull in immediately at a wall.
  cave.arm = Math.min(arm, (cave.arm ?? arm) + dt * 6.4)
  const a = cave.arm
  const pitch = clamp(view.pitch, -0.05, 0.92)
  cam.position.set(p.x - fx * a, 1.92 + pitch * a * 0.93, p.z - fz * a)
  cam.position.y = Math.min(
    3.74 + 0.42 * clearance(game.cavern, cam.position.x, cam.position.z),
    cam.position.y,
  )
  cam.lookAt(p.x + fx * 1.6, 1.63 - 0.68 * pitch, p.z + fz * 1.6)
  cam.fov = (cam.aspect < 1 ? 69 : 59) + (game.dash ? game.dash * 13 : 0)
  cam.updateProjectionMatrix()
  hero.actor.visible = a > 0.66
  view.paint(cave.scene, cam, 0.71)
  view.scene.add(hero.actor)
  view.wasMenu = true
}
