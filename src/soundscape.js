import { bank, camp, falls, height, inland, ports, site, smooth, trail } from './coasts.js'
import { surfaceAt, underfoot } from './parkour.js'
import { bearing, dist, squall, stepAt, whale } from './world.js'

function footing(s, scene, u, v) {
  const i = scene.port,
    p = ports[i]
  if (scene.sea || scene.dive) return 'water'
  if (scene.inside || scene.roof) return i === 0 ? 'wood' : 'stone'
  if (s.trial && stepAt(s.x, s.z, Infinity)) return 'stone'
  if (dist(s, p.tower) < 3.05) return 'stone'
  const pier = (s.z - p.z) * p.sign
  if (Math.abs(s.x - p.x) < 1.65 && pier > 14 && pier <= p.r + 3) return 'wood'
  if (dist(s, p) < p.r - 5) return i === 1 ? 'stone' : 'sand'

  const h = height(i, u, v)
  // Goa's two plunge pools sit well above the ocean.
  if (i === 1) {
    for (const [x, z] of falls) {
      const inPool = Math.abs(u - x + 6) <= 6.75 && Math.abs(v - z) <= 6.75
      if (inPool && h < (x === 77 ? 2.15 : 14.98)) return 'water'
    }
  }
  if (h < 0.25) return 'water'
  if (h < 1.35) return 'sand'
  const slope = Math.hypot(
    height(i, u + 0.5, v) - height(i, u - 0.5, v),
    height(i, u, v + 0.5) - height(i, u, v - 0.5),
  )
  if (slope > 0.9 || (i === 2 && h > 15)) return 'stone'
  return i === 2 || Math.abs(v - trail(i, u)) < 1.65 ? 'sand' : 'grass'
}

// The whale breathes on the renderer's clock, which keeps running on the title screen.
export function soundScene(game, menu = false, panel = '', t = game.s.time) {
  const s = game.s,
    sea = s.port < 0,
    dive = !!game.dive,
    outside = !sea && !s.room && !s.below
  const overseas = s.port >= 3 || (sea && s.foreignSea >= 3)
  if (overseas)
    return {
      ...soundScene(
        { ...game, s: { ...s, port: sea ? -1 : 0, foreignSea: null, x: 0, z: sea ? -80 : 1, trail: 4 } },
        menu,
        panel,
        t,
      ),
      shore: 1 - smooth(0, 60, Math.abs(s.z + 14)),
      roof: outside && (!!game.motion?.r || !!underfoot(s)),
      surface: sea ? 'water' : s.z < 0 ? 'wood' : 'stone',
      port: [0, 1, 2, 2, 2, 0, 0, 1, 1][(sea ? s.foreignSea : s.port) - 3],
    }
  let port = sea ? 0 : s.port,
    edge = bank(port, s.x, s.z)
  if (sea) {
    for (let i = 1; i < ports.length; i++) {
      const d = bank(i, s.x, s.z)
      if (d > edge) {
        port = i
        edge = d
      }
    }
  }
  const [u, v] = inland(port, s.x, s.z),
    wild = outside && Math.hypot(u, v) > 24,
    w = !menu && !s.room && !s.below && s.trail < 4 ? whale(s) : null,
    distance = w ? dist(s, w) : Infinity,
    spout = t % 4 < 1.4 && distance < 38
  const scene = {
    sea,
    port,
    menu,
    paused: !!panel,
    settings: panel === 'settings',
    ending: panel === 'ending' || panel === 'record',
    storm: menu || s.below ? 0 : squall(s),
    dive,
    wading: outside ? game.wading || 0 : 0,
    air: game.dive?.air,
    chain: game.dive?.chain,
    inside: !!s.room && !dive,
    cave: !!s.below,
    trial: panel === 'caveTrial',
    dispatch: game.progress?.timeLeft != null,
    speed: Math.abs(game.speed),
    creep: outside && !!game.creep,
    gust: sea && game.boost > 0,
    roof: outside && (!!game.motion?.r || (s.y > 4.7 && !!surfaceAt(port, s.x, s.z))),
    wild,
    chase:
      !!s.skiff?.watch ||
      !!game.fight ||
      !!s.trial ||
      (wild && s.hikes?.[port] === 1) ||
      (sea && distance < 13),
    shore: 1 - smooth(3, 34, Math.abs(edge)),
    falls: 0,
    fire: 0,
    whale: spout ? 1 - distance / 38 : 0,
    whalePan: spout && distance > 0 ? Math.sin(bearing(s, w) - s.yaw) : 0,
  }
  if (wild) {
    const fire = site(port, ...camp[port])
    scene.fire = 1 - smooth(1, 12, dist(s, fire))
    scene.firePan = Math.sin(bearing(s, fire) - s.yaw)
  }
  if (wild && port === 1) {
    for (const [x, z] of falls) {
      const d = Math.hypot(u - x + 4.8, v - z)
      scene.falls = Math.max(scene.falls, 1 - smooth(5, 32, d))
    }
  }
  if (s.below) {
    scene.shore = [0.87, 0.13, 0.5][s.port]
    scene.wading = game.wet ? 0.7 : 0
  }
  scene.surface = s.below ? (game.wet ? 'water' : ['sand', 'stone', 'sand'][s.port]) : footing(s, scene, u, v)
  return scene
}
