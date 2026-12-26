// The simulation is fixed at 60 Hz. Render the interval between its two most
// recent samples. Never move the real simulation or the saved position backwards.
export const step = 1 / 60
const arc = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export class Presentation {
  constructor() {
    this.before = {}
    this.pose = {}
    this.ship = {}
  }
  sample(g) {
    const s = g.s
    // A new game can omit optional fields carried by the previous save.
    // Only reuse the presentation objects while sampling the same game.
    if (this.owner !== s) {
      this.pose = {}
      this.ship = {}
    }
    this.owner = s
    const b = this.before
    b.port = s.port
    b.active = !s.room
    b.x = s.x
    b.y = s.y
    b.z = s.z
    b.time = s.time
    b.heading = s.heading
    b.yaw = s.yaw
    b.day = s.ship.day
    b.speed = g.speed
    b.stride = g.stride ?? 0
    b.heel = g.heel || 0
  }
  state(g, acc) {
    const s = g.s,
      b = this.before
    if (
      this.owner !== s ||
      !b.active ||
      b.port !== s.port ||
      s.room ||
      Math.abs(s.time - b.time - step) > 1e-6 ||
      Math.hypot(s.x - b.x, s.z - b.z) > 1.5
    )
      return s
    const f = Math.min(1, Math.max(0, acc / step))
    for (const k in this.pose) if (!(k in s) && !k.startsWith('render')) delete this.pose[k]
    const p = Object.assign(this.pose, s)
    for (const k of ['x', 'y', 'z', 'time']) p[k] = b[k] + (s[k] - b[k]) * f
    for (const k of ['heading', 'yaw']) {
      const d = arc(b[k], s[k])
      if (k === 'heading' || Math.abs(d) < 0.28) p[k] = b[k] + d * f
    }
    p.renderStride = b.stride + ((g.stride ?? 0) - b.stride) * f
    p.renderSpeed = b.speed + (g.speed - b.speed) * f
    if (s.port < 0) {
      p.ship = Object.assign(this.ship, s.ship)
      p.ship.day = b.day + (s.ship.day - b.day) * f
      p.renderHeel = b.heel + ((g.heel || 0) - b.heel) * f
    } else {
      delete p.renderHeel
    }
    return p
  }
}
