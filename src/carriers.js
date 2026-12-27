import { hourOf, shoreDay } from './daylight.js'
import { group, oval, box, rod, cyl, surface, bake, cream } from './mesh.js'
import { contact } from './cargo.js'
import { passer } from './citizen.js'
import { passerby } from './appearance.js'
const { sin, cos, atan2, hypot, PI } = Math
// Panniers ride with the back. The head, tail and four shoulders have
// separate pivots, with diagonally opposite legs swinging together.
function mule(g, j) {
  const root = group(g),
    body = group(root),
    head = group(root, 0, 1.33, 0.62)
  const hide = ['#764631', '#544945', '#846147'][j % 3],
    feet = []
  oval(body, hide, 0, 1.04, 0, 0.327, 0.39, 0.8)
  rod(body, hide, [0, 1, 0.44], [0, 1.51, 0.72], 0.29, 0.17)
  oval(head, hide, 0, 0.18, 0.18, 0.167, 0.2, 0.26)
  oval(head, '#c69973', 0, 0.042, 0.407, 0.132, 0.116, 0.144)
  oval(head, '#3d2820', 0, 0.016, 0.493, 0.106, 0.07, 0.062)
  cyl(head, '#a23b22', 0, 0.13, 0.28, 0.17, 0.159, 0.04, 12).rotation.x = PI * 0.32
  box(body, surface('madder', cream), 0, 1.379, -0.06, 0.83, 0.13, 0.86)
  const tail = group(root, 0, 1.16, -0.67)
  rod(tail, '#341d1c', [0, 0, 0], [0, -0.77, -0.17], 0.035, 0.068)
  for (const a of [-1, 1]) {
    oval(head, hide, a * 0.084, 0.415, 0.051, 0.057, 0.173, 0.077).rotation.z = -a * 0.28
    oval(head, '#2a1b16', a * 0.145, 0.214, 0.256, 0.027, 0.033, 0.04)
    rod(head, '#862e19', [a * 0.15, 0.307, 0.07], [a * 0.13, 0.04, 0.436], 0.018)
    cyl(body, surface('cane', cream), a * 0.397, 1.036, -0.09, 0.306, 0.238, 0.59, 9)
    oval(body, j % 2 ? '#684531' : '#b38a55', a * 0.397, 1.32, -0.09, 0.286, 0.108, 0.278, true)
    for (const b of [-1, 1]) {
      const leg = group(root, 0.185 * a, 0.94, b * 0.49)
      rod(leg, hide, [0, 0.095, 0], [0, -0.412, -0.08 * b], 0.133, 0.083)
      rod(leg, hide, [0, -0.412, -0.08 * b], [0, -0.86, 0.04], 0.072, 0.056)
      cyl(leg, '#35231c', 0, -0.862, 0.054, 0.061, 0.091, 0.136, 8)
      bake(leg)
      feet.push({ leg, a, b })
    }
  }
  bake(body)
  bake(head)
  bake(tail)
  return {
    root,
    move(t, f) {
      for (const { leg, a, b } of feet) leg.rotation.x = 0.38 * sin(f + a * 0.44) * a * b
      body.position.y = 0.039 * cos(2 * f)
      head.rotation.x = 0.095 * sin(f) + 0.23 * (0.5 + 0.5 * sin(0.78 * t))
      tail.rotation.z = 0.27 * sin(t * 3.9)
    },
  }
}
// Follow the sampled road rather than cutting across a bend or a plot.
export function carriers(scene, port, seed) {
  const g = group(scene)
  const pairs = [0, 1, 2].map((j) => ({
    shade: contact(g, 1),
    mule: mule(g, j),
    walker: passer(g, passerby(port, j, true, seed, true)),
  }))
  const update = (plan, t, s, light, wide, dialog, fight) => {
    const h = hourOf(s)
    g.visible = !!plan.country && !dialog && wide < 0.49 && h >= 5.25 && h < 18.75 && (h < 11.75 || h > 13.5)
    if (!g.visible) return
    const line = plan.roads[0],
      len = line.length - 1
    const pack = plan.i === 5 || plan.i === 6
    for (const [j, { shade, mule, walker }] of pairs.entries()) {
      const beast = pack && j !== 0
      const time = (((h - 8) * shoreDay) / 24) * 0.011 + 2.48 - j * 0.032
      const u = (0.49 + 0.48 * cos(time)) * len
      const idx = Math.floor(u),
        f = u - idx
      const [x, z] = line[idx],
        [nx, nz] = line[idx + 1]
      const a = x + f * (nx - x) + (j % 2 ? 0.54 : -0.47),
        b = z + f * (nz - z)
      const d = hypot(s.x - a, s.z - b)
      // Bearers keep clear of a robbery on the road.
      const visible =
        (!beast || d > 1.09) &&
        d < (light ? 36 : 74) &&
        !(fight && hypot(fight.center.x - a, fight.center.z - b) < 11)
      const char = beast ? mule : walker
      mule.root.visible = visible && beast
      walker.root.visible = visible && !beast && !s.company?.crew.some((p) => p.key === walker.look.key)
      shade.visible = visible && beast
      if (!visible) continue
      char.root.position.set(a, 1.36, b)
      char.root.rotation.y = atan2(nx - x, nz - z) + (sin(time) > 0 ? PI : 0)
      char.move(
        t,
        (sin(time) > 0 ? 2 * len - u : u) * 5.9 + j,
        0.71 * Math.abs(sin(time)),
        wide < 0.26 && d < (light ? 9 : 17),
      )
      shade.position.set(a, 1.389, b)
    }
  }
  update.dispose = () => {
    pairs.forEach((p) => {
      p.walker.dispose()
      p.shade.material.dispose()
    })
    g.traverse((o) => o.geometry?.dispose())
    g.removeFromParent()
  }
  return update
}
