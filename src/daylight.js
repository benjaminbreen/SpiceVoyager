// One clock for the sea and the shore. The log turns over at eight in the
// morning, so a new voyage begins with the light and a day of trade runs from
// the early market to the lamps.
import { clamp } from './world.js'
const { cos, sin, PI } = Math
export const hourOf = (s) => ((((s.ship?.day ?? 0) % 1) + 1) * 24 + 8) % 24
// An hour ashore takes 40 seconds. At sea the ship keeps its own faster clock.
export const shoreDay = 24 * 40
const step = (v, a, b) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
// 1 at noon, −1 at midnight.
export const lightCycle = (hour) => cos(((hour - 12) / 12) * PI)
export function daylight(hour) {
  const cycle = lightCycle(hour),
    night = step(-cycle, 0.41, 0.79),
    gold = step(-cycle, -0.12, 0.45)
  // The sun crosses from east to west on the seaward side, so it sets over the
  // water. After dark the moon follows the same road twelve hours behind.
  const moon = night > 0.5,
    a = ((hour - (moon ? 24 : 12)) / 12) * PI,
    high = moon ? -cycle : cycle
  return {
    hour,
    cycle,
    night,
    gold,
    // Lamps are lit before it is quite dark, and put out after first light.
    lamps: step(-cycle, -0.1, 0.4),
    // No direct light at the moment the moon takes over.
    direct: Math.min(1, Math.abs(night - 0.5) * 3.2),
    x: -sin(a) * 0.93,
    y: 0.3 + 0.72 * Math.max(0, high + 0.08),
    z: -0.5,
  }
}
export const partOfDay = (h) =>
  h < 4.5
    ? 'Night'
    : h < 7
      ? 'Dawn'
      : h < 11
        ? 'Morning'
        : h < 14
          ? 'Noon'
          : h < 17
            ? 'Afternoon'
            : h < 19.5
              ? 'Dusk'
              : 'Night'
// One evening, one night and one dawn stand for the days between two ports.
export const passageHour = (game) => (14 + Math.min(1, game.watch ?? 0) * 17) % 24
