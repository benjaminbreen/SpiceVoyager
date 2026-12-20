import { bearing, wrap, clamp, dist, target } from '../src/world.js'
import { swell } from '../src/passage.js'

// Feed the same steering, throttle, gust and docking inputs as a player.
// The tender decision is left to the host (browser or headless runner).
export function helm(game) {
  const s = game.s,
    r = s.ship.run
  if (s.port >= 0 || !r) return
  const p = target(s),
    error = wrap(bearing(s, p) - s.heading)
  const landing = r.leg === r.points.length
  if (landing && dist(s, p) < 3 && game.action?.[1] === 'land') {
    game.press('e')
    return
  }
  if (Math.abs(error) < 0.1 && game.speed > 5 && game.cool <= 0 && dist(s, p) > 25 && swell(s) > 0.87)
    game.press(' ')
  return { x: clamp(error * 4.9, -1, 1), z: Math.abs(error) < 0.53 ? 1 : 0 }
}
