import { dist, bearing, wrap } from '../src/world.js'
// Decide from the same wind-up, proximity and recovery cues shown in the HUD.
export function fightPilot(g, style = 'read') {
  const c = g.fight,
    s = g.s,
    still = { x: 0, z: 0 }
  if (!c || c.result || c.between) return still
  if (style === 'still') return { ...still, z: c.started ? 0 : 1 }
  if (style === 'mash') {
    if (!g.swing || g.swing < 0.145) g.press('f')
    return { x: 0, z: 1 }
  }
  if (style === 'hold') return { ...still, guard: true }
  const alive = c.foes.filter((e) => e.hp)
  const threat =
    alive.find((e) => e.mode === 'wind') || alive.find((e) => e.mode === 'strike' && !e.connected)
  const vulnerable = alive.find((e) => ['stagger', 'rest'].includes(e.mode) && e.timer > 0.22)
  const aim = threat || vulnerable || c.target
  if (c.target !== aim || !c.lock) g.press('e')
  const d = dist(s, aim)
  if (threat) {
    if (threat.mode === 'wind' && threat.timer < 0.13) {
      if (threat.heavy || style === 'dodge') {
        if (!c.dodge && !c.cool) g.press(' ')
        return c.evades % 3 === 1 ? { x: 0, z: -1 } : { x: Math.cos(c.elapsed) > 0 ? 1 : -1, z: 0.16 }
      }
      return { ...still, guard: true }
    }
    if (threat.mode === 'strike') return { ...still, guard: !threat.heavy }
    return { x: 0, z: d > 2.48 ? 0.6 : 0 }
  }
  if (c.counter || vulnerable || (d < 2.35 && c.next > 0.35)) {
    if (!g.swing || g.swing < 0.11) g.press('f')
    if (c.counter || d < 1.5) return still
  }
  const a = wrap(bearing(s, aim) - s.yaw)
  const walk = d > 1.87 ? 1 : 0
  return { x: Math.sin(a) * walk, z: Math.cos(a) * walk }
}
