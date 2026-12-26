// Bow-riding Indian Ocean spinner dolphins that occasionally surface alongside
// a briskly sailing ship, rewarding clean sailing with a gust and cheer.
import { group, oval, cyl, bake } from './mesh.js'
import { waveHeight } from './tide.js'
import { hullOf } from './hulls.js'
import { once } from './skills.js'

const { sin, cos, PI, max, min } = Math

function makeDolphin(parent) {
  const root = group(parent)
  const body = group(root)
  // Sleek sunlit teal-slate back, bright silver belly, rostrum, dorsal & pectoral fins.
  oval(body, '#4d7e99', 0, 0.06, 0.05, 0.21, 0.2, 0.92)
  oval(body, '#eaf5fa', 0, -0.05, 0.06, 0.17, 0.14, 0.8)
  cyl(body, '#5c8ea8', 0, -0.02, 1.02, 0.032, 0.078, 0.46, 8).rotation.x = PI / 2
  // Swept dorsal fin
  const dorsal = oval(body, '#325166', 0, 0.27, -0.05, 0.036, 0.19, 0.18)
  dorsal.rotation.x = -0.35
  // Pectoral flippers
  for (const side of [-1, 1]) {
    const fin = oval(body, '#34556b', side * 0.24, -0.06, 0.28, 0.2, 0.03, 0.1)
    fin.rotation.set(0.18, side * -0.45, side * -0.42)
  }
  bake(body)
  // Articulated tail fluke for lively swimming beats
  const tail = group(root, 0, 0.02, -0.78)
  oval(tail, '#385a70', 0, 0, -0.22, 0.1, 0.09, 0.34)
  for (const side of [-1, 1]) {
    const fluke = oval(tail, '#2d4b5e', side * 0.22, 0, -0.44, 0.24, 0.028, 0.12)
    fluke.rotation.y = side * -0.38
  }
  bake(tail)
  return { root, tail }
}

// Simulation tick: spawns a bow-riding pod during brisk fair-weather sailing
// and rewards holding course beside them.
export function dolphinTick(g, dt, storm = 0) {
  const s = g.s
  const cleanSea =
    s.port < 0 && !s.skiff && !s.wild && !s.life?.wreck && !s.life?.over && !s.ship.trade.crossing && storm < 0.35
  if (!cleanSea) {
    g.dolphins = null
    return
  }
  const d = g.dolphins
  if (d) {
    d.t += dt
    if (g.speed > 5.5) d.ride += dt
    if (!d.rewarded && d.ride >= 4.2) {
      d.rewarded = true
      const h = s.ship
      h.chain = min(8, (h.chain || 0) + 1)
      h.lastRide = s.time
      g.cool = 0
      g.boost = max(g.boost || 0, 1.7)
      g.gustKick = max(g.gustKick || 0, 0.95)
      once(s, 'dolphins-' + h.trade.legs, 6, 'Dolphins at the bow')
      g.emit('crest', max(4, h.chain))
      g.notice('Spinner dolphins ride your bow wave · fresh gust ready')
    }
    if (d.t >= d.dur) g.dolphins = null
    return
  }
  if (g.speed < 6.5) return
  g.dolphinCool = (g.dolphinCool ?? 22) - dt
  if (g.dolphinCool > 0) return
  const side = ((Math.floor(s.time * 13) + s.seed) & 1) ? 1 : -1
  g.dolphins = { t: 0, dur: 14, side, ride: 0, rewarded: false, seed: s.time }
  g.dolphinCool = 44 + ((s.seed + Math.floor(s.time)) % 22)
}

export function dolphinArt(scene) {
  const root = group(scene)
  const pod = [0, 1, 2].map(() => makeDolphin(root))
  const offsets = [
    [0.9, 1.8, 0.0, 1.0],
    [2.3, 0.1, 1.35, 0.88],
    [1.6, -1.6, 2.75, 0.82],
  ]
  root.visible = false
  return {
    update(g, s, t, storm, coast) {
      const d = g.dolphins
      root.visible = !!(d && s.port < 0 && !s.skiff && !s.wild && !g.yard && !s.ship.trade.crossing)
      if (!root.visible) return
      const hull = hullOf(s)
      const fade = min(1, d.t / 1.4, max(0, (d.dur - d.t) / 1.8))
      const fx = sin(s.heading),
        fz = -cos(s.heading)
      const rx = cos(s.heading) * d.side,
        rz = sin(s.heading) * d.side
      for (let i = 0; i < pod.length; i++) {
        const [lat, fore, ph, sc] = offsets[i]
        const cycle = t * 2.35 + ph
        const arc = sin(cycle)
        // Breach smoothly out of the water and dive back beneath the crest.
        const out = hull.beam + lat + 0.55 * sin(t * 1.1 + ph) + (1 - fade) * 4.5
        const ahead = hull.fore * 0.45 + fore + 0.7 * cos(cycle)
        const wx = s.x + fx * ahead + rx * out
        const wz = s.z + fz * ahead + rz * out
        const seaY = waveHeight(wx, wz, t, storm, coast)
        const jump = arc > -0.2 ? (arc + 0.2) * 1.32 * fade : -0.62 + arc * 0.5
        const { root: m, tail } = pod[i]
        m.scale.setScalar(sc * 1.12)
        m.position.set(wx, seaY + jump - 0.1, wz)
        m.rotation.order = 'YXZ'
        m.rotation.y = PI - s.heading + d.side * 0.12 * cos(t * 1.2 + ph)
        m.rotation.x = -0.58 * cos(cycle) * fade
        m.rotation.z = d.side * 0.22 * sin(cycle * 0.5)
        tail.rotation.x = 0.42 * sin(t * 11 + ph * 2)
      }
    },
    dispose() {
      root.traverse((m) => {
        m.geometry?.dispose()
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        for (const mat of mats) if (!mat.userData?.shared) mat.dispose()
      })
      root.removeFromParent()
    },
  }
}
