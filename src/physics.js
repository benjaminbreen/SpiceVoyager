import { breakCargo, scare } from './action.js'
import { World, Body, Box, Vec3, Sphere, Cylinder } from 'cannon-es'
import { walkable, ports, homes, priest, dist, clamp, wrap, bearing } from './world.js'

// Coordinates for the three streets are relative to the port centre.
export const routes = [
  [
    [-6, -8, 4, 1],
    [4, 7, 3, -1],
    [-6, 8, 3, -1],
  ],
  [
    [-2, -5, 4, 0],
    [7, 9, -3, 2],
    [-6, 8, 4, 1],
  ],
  [
    [5, -6, 4, 1],
    [-8, 11, 4, -2],
    [3, 4, 2, -1],
  ],
]
const rings = [
  [1.25, 2.06],
  [-2, 2.7],
  [5.45, 0.8],
]
const piles = [
  [
    [-7, 4],
    [7, 4],
    [6, -10],
    [1, 13],
  ],
  [
    [-7, 5],
    [4, 8],
  ],
  [
    [-7, 9],
    [4.72, -6],
  ],
]
const amphorae = [
  [
    [6.97, -6],
    [-5, -10],
  ],
  [
    [-9, 5.7],
    [6, 5.7],
    [6.8, 5.7],
    [7.65, 5.7],
  ],
  [
    [2, -2],
    [-3, -3],
    [7, 8],
    [-7, 2.6],
    [-5, 7.8],
  ],
]
const dims = {
  cask: [0.345, 0.465, 9],
  jar: [0.295, 0.402, 4],
  crate: [0.36, 0.36, 6],
  tin: [0.222, 0.265, 0.46],
  ball: [0.203, 0.203, 2.9],
  fruit: [0.126, 0.126, 0.39],
}
const sin = Math.sin,
  cos = Math.cos
export const pitchSpeed = 8.65
export const releaseY = 1.29
export const rise = 4.32
export const gravity = 15
const vector = (x, y, z) => new Vec3(x, y, z)
export class Street {
  constructor(s) {
    this.port = s.port
    this.room = s.room
    const i = s.port,
      p = ports[i],
      inside = !!this.room
    this.y = inside ? 0.034 : 1.245
    this.objects = []
    this.walkers = []
    this.tins = []
    this.blocks = []
    this.bump = 0
    this.launch = 0
    this.clock = 0
    this.mute = 0.35
    const world = (this.world = new World({ gravity: vector(0, -gravity, 0), allowSleep: true }))
    world.defaultContactMaterial.friction = 0.46
    world.defaultContactMaterial.restitution = 0.19
    world.solver.iterations = 12
    const add = (b) => {
      world.addBody(b)
      return b
    }
    this.hero = add(new Body({ type: Body.KINEMATIC, position: vector(0, -20, 0) }))
    for (let y of [0.28, 0.77, 1.26]) this.hero.addShape(new Sphere(0.305), vector(0, y, 0))
    const block = (x, z, w, h, d, a = 0) => {
      const b = add(
        new Body({ shape: new Box(vector(w / 2, h / 2, d / 2)), position: vector(x, this.y + h / 2, z) }),
      )
      b.quaternion.setFromEuler(0, a, 0)
      return b
    }
    const pots = new Set()
    const loose = new Map()
    const people = new Map()
    this.startled = []
    this.collisions = []
    const spawn = (kind, x, z, alt = 0, k = 1) => {
      let [radius, half, mass] = dims[kind]
      const r = radius * k,
        h = half * k
      const sphere = kind === 'ball' || kind === 'fruit'
      const shape = sphere
        ? new Sphere(r)
        : kind === 'crate' || kind === 'tin'
          ? new Box(vector(r, h, r))
          : new Cylinder(r, r, h, 12)
      const body = add(
        new Body({
          mass: mass * k ** 3,
          shape,
          position: vector(x, this.y + h + alt, z),
          linearDamping: kind === 'ball' ? 0.016 : sphere ? 0.22 : 0.13,
          angularDamping: sphere ? 0.53 : 0.39,
          sleepSpeedLimit: 0.14,
          sleepTimeLimit: 0.47,
        }),
      )
      const obj = { body, kind, r, h, k, home: body.position.clone() }
      this.objects.push(obj)
      loose.set(body, obj)
      const pottery = kind === 'jar' || kind === 'tin'
      if (pottery) pots.add(body)
      body.addEventListener('collide', ({ contact, body: other }) => {
        if (
          obj.launched > 0 &&
          other !== this.hero &&
          Math.abs(contact.getImpactVelocityAlongNormal()) > 2.1
        ) {
          if (obj.kind === 'jar') this.collisions.push([obj, body.velocity.x, body.velocity.z])
          if (people.has(other)) this.startled.push(people.get(other))
        }
        // Queue secondary impacts. Never remove a body during a solver step.
        const source = loose.get(other)
        if (
          (source?.launched > 0 || (source === this.ball && this.flying)) &&
          Math.abs(contact.getImpactVelocityAlongNormal()) > 3.25
        ) {
          this.collisions.push([obj, other.velocity.x, other.velocity.z])
        }
        // Cannon reports a collision to both bodies. Let the pot ring out
        // even if the ball receives the first callback.
        if (this.clock <= this.mute || (!pottery && pots.has(other))) return
        const force = Math.abs(contact.getImpactVelocityAlongNormal())
        if (force <= 2.1) return
        const distance = dist(this.at, body.position)
        if (distance >= 10) return
        this.mute = this.clock + 0.075
        const pan = sin(bearing(this.at, body.position) - this.at.yaw)
        this.event(pottery ? 'clatter' : 'thud', { kind, force, distance, pan })
      })
      return obj
    }
    if (inside) {
      block(0, 0, 11, 1, 9).position.y = this.y - 0.5
      for (let sign of [-1, 1]) {
        block(sign * 5.09, 0, 0.28, 4, 9)
        block(0, sign * 4.25, 11, 4, 0.28)
      }
      block(3.96 * s.room.side, 2.07, 1.96, 0.9, 3)
      block(-2.86, -1.92, 2.57, 1.4, 1.3)
      block(3.42, -1.97, 2.18, 1.4, 1.15)
      block(0, -3.66, 10, 3, 0.86)
      for (let j = 0; j < 3; j++) spawn('jar', -4.36 * s.room.side, 1.29 + j * 0.91, 0, 1.15 + j * 0.12)
      spawn('fruit', -2.94 * s.room.side, 1.65)
      spawn('fruit', -3.32 * s.room.side, 1.31)
      spawn('jar', -3.54 * s.room.side, 2.11, 0, 0.87)
      return
    }
    // Shallow, radial beach and central floor. Anything past the surf is returned to its berth.
    const radius = p.r - 5
    add(new Body({ shape: new Cylinder(radius, radius, 1, 52), position: vector(p.x, this.y - 0.5, p.z) }))
    for (let j = 0; j < 36; j++) {
      let a = (j * Math.PI) / 18
      const b = block(p.x + (radius + 2.9) * sin(a), p.z + (radius + 2.9) * cos(a), 4, 0.4, 6.32)
      b.position.y = this.y - 0.78
      b.quaternion.setFromEuler(0.196, a, 0, 'YXZ')
    }
    for (let [x, z, w, d, a] of homes[i]) block(p.x + x, p.z + z, w, 5, d, a)
    block(p.market.x, p.market.z, 4.1, 1.15, 1.68)
    add(new Body({ shape: new Cylinder(3, 3, 3.6, 20), position: vector(p.tower.x, 3.01, p.tower.z) }))
    if (!i)
      for (let [x, z] of [
        [5, -6],
        [-7, -10],
      ]) {
        block(x, z, 3.23, 1.11, 1.48, x * 0.046)
        this.blocks.push([x, z, 1.62, 0.74, x * 0.046])
      }
    const patrols = routes[i].concat([[p.market.x - p.x + 0.45, p.market.z - p.z - 1.17, 0, 0]])
    if (i === 1) patrols.push([priest.x - p.x, priest.z - p.z, 0, 0])
    patrols.forEach(([x, z, dx, dz], j) => {
      const body = add(
        new Body({
          mass: j < 3 ? 39 : 112,
          shape: new Sphere(0.32),
          position: vector(p.x + x, this.y + 0.36, p.z + z),
          fixedRotation: true,
          allowSleep: false,
        }),
      )
      body.linearFactor.set(1, 0, 1)
      body.addShape(new Sphere(0.31), vector(0, 0.57, 0))
      people.set(body, j)
      this.walkers.push({ body, x: p.x + x, z: p.z + z, dx, dz, j, phase: 0, shock: 0, yaw: 0, speed: 0 })
    })
    for (const [x, z] of piles[i]) {
      for (let j = 0; j < 2; j++) spawn('cask', p.x + x + j * 0.83, p.z + z, 0, j ? 0.78 : 1.04)
    }
    for (const [x, z] of amphorae[i]) spawn('jar', p.x + x, p.z + z)
    const [cx, cz] = rings[i]
    this.goal = { x: p.x + cx, z: p.z + cz }
    for (const j of [-1, 1, 0]) this.tins.push(spawn('tin', p.x + cx + j * 0.224, p.z + cz, j ? 0 : 0.539))
    // Start the stack at rest. A quick throw should hit the same stack as a delayed one.
    for (const tin of this.tins) tin.body.sleep()
    this.ball = spawn('ball', this.goal.x, this.goal.z + (i === 0 ? 6.21 : 7.02))
    for (const [x, z] of [
      [-2.95, 7.85],
      [3.24, -1.1],
    ]) {
      const u = p.x + x,
        v = p.z + z
      if (!walkable(i, u, v, 1.24)) continue
      spawn('crate', u, v)
      spawn('crate', u + 0.77, v)
      spawn('crate', u + 0.38, v, 0.737)
      for (let j = 0; j < 4; j++) spawn('fruit', u - 0.26 + j * 0.28, v + 0.55)
    }
  }
  reset(o) {
    const b = o.body
    b.position.copy(o.home)
    b.velocity.setZero()
    b.angularVelocity.setZero()
    b.quaternion.set(0, 0, 0, 1)
    b.aabbNeedsUpdate = true
    if (o.kind === 'tin') b.sleep()
    else b.wakeUp()
  }
  prompt(g) {
    if (!this.ball || this.port !== g.s.port || g.s.room || g.s.trial || g.reel) return
    if (this.carried && this.carried !== this.ball) return ['Throw ' + this.carried.kind, 'toss']
    if (this.held) return ['Throw · Q to face the stack', 'throw']
    if (
      !g.jumpCount &&
      !g.swing &&
      !g.roll &&
      dist(g.s, this.ball.body.position) < 1.58 &&
      this.clock > (this.pickAfter || 0)
    )
      return ['Lift coir ball', 'lift']
    if (!g.jumpCount && !this.flying && !g.swing && !g.roll && this.clock > (this.pickAfter || 0)) {
      const obj = this.near(g.s)
      if (obj) return ['Lift ' + (obj.kind === 'jar' ? 'clay jar' : 'fruit'), 'lift']
    }
  }
  near(s) {
    let closest = null,
      distance = 1.53
    for (const item of this.objects)
      if (!item.broken && !item.launched && (item.kind === 'fruit' || item.kind === 'jar')) {
        const d = dist(s, item.body.position)
        if (d < distance && Math.abs(s.y - item.body.position.y) < 1.45) {
          closest = item
          distance = d
        }
      }
    return closest
  }
  lift(g) {
    const item = this.carried || (dist(g.s, this.ball.body.position) < 1.58 ? this.ball : this.near(g.s))
    if (!item) return
    const b = item.body
    if (!this.held) {
      this.carried = item
      if (this.flying || this.tins.some((o) => dist(o.home, o.body.position) > 0.28)) {
        for (const o of this.tins) this.reset(o)
      }
      this.flying = 0
      this.won = false
      this.held = true
      this.lifted = this.clock
      this.origin = b.position.clone()
      this.world.removeBody(b)
      b.quaternion.set(0, 0, 0, 1)
      g.emit('catch')
      g.emit('pluck', 1)
      g.notice(
        item === this.ball ? 'Try seven paces · Q to line up' : 'Turn to aim · throw along the dotted path',
      )
      return
    }
    this.held = false
    this.carried = null
    this.launch = 0.36
    this.pickAfter = this.clock + 0.65
    if (item === this.ball) this.flying = this.clock || 0.00001
    else item.launched = 1.35
    const s = g.s
    this.range = dist(s, this.goal)
    const offset = item.kind === 'jar' ? 0.75 : 0.55
    b.position.set(s.x + sin(s.heading) * offset, s.y + releaseY, s.z - cos(s.heading) * offset)
    b.velocity.set(sin(s.heading) * pitchSpeed, rise, -cos(s.heading) * pitchSpeed)
    b.angularVelocity.set(-8, 1, 2)
    this.world.addBody(b)
    b.wakeUp()
    g.emit('throw')
  }
  challenge(g) {
    if (!this.ball) return
    const s = g.s,
      b = (this.carried || this.ball).body
    if (this.held) {
      const u = clamp((this.clock - this.lifted) * 3.7, 0, 1)
      this.origin.lerp(
        vector(s.x + 0.424 * sin(s.heading), s.y + 1.21, s.z - 0.424 * cos(s.heading)),
        u * u * (3 - 2 * u),
        b.position,
      )
      return
    }
    if (!this.flying) return
    const age = this.clock - this.flying
    if (
      age < 3 &&
      !this.won &&
      this.tins.every((o) => dist(o.home, o.body.position) > 0.43 || o.body.position.y < o.home.y - 0.24)
    ) {
      this.won = true
      s.pots ??= [0, 0, 0]
      const first = !s.pots[s.port]
      s.pots[s.port] = Math.max(s.pots[s.port], Math.max(1, Math.round(this.range * 10) / 10))
      if (first) g.reward('pearl')
      else {
        g.emit('chime')
        g.emit('save')
      }
      g.notice('Clean sweep · best ' + s.pots[s.port] + ' paces' + (first ? ' · pearl won' : ''))
    }
    if (age > 3.3) {
      this.flying = 0
      this.won = false
      this.reset(this.ball)
      for (const o of this.tins) this.reset(o)
    }
  }
  step(g, dt) {
    const s = g.s,
      at = (this.at = s.room || s),
      base = s.room ? 0 : s.y
    this.clock += dt
    this.event = g.emit
    this.bump = Math.max(0, this.bump - dt * 2.9)
    this.launch = Math.max(0, this.launch - dt)
    for (const [x, z, w, d, a] of this.blocks) {
      if (base > this.y + 1.04) continue
      const dx = at.x - x,
        dz = at.z - z
      const u = dx * cos(a) - dz * sin(a),
        v = dx * sin(a) + dz * cos(a)
      if (Math.abs(u) < w + 0.22 && Math.abs(v) < d + 0.22) {
        const side = w - Math.abs(u) < d - Math.abs(v)
        const du = side ? Math.sign(u || 1) * (w + 0.22) - u : 0,
          dv = side ? 0 : Math.sign(v || 1) * (d + 0.22) - v
        const nx = at.x + du * cos(a) + dv * sin(a),
          nz = at.z - du * sin(a) + dv * cos(a)
        if (walkable(s.port, nx, nz, base)) {
          at.x = nx
          at.z = nz
        }
      }
    }
    const h = this.hero
    if (dist(h.position, at) > 0.65 || Math.abs(h.position.y - base) > 0.55) h.position.set(at.x, base, at.z)
    h.velocity.set((at.x - h.position.x) / dt, (base - h.position.y) / dt, (at.z - h.position.z) / dt)
    h.aabbNeedsUpdate = true
    for (const a of this.walkers) {
      const { body: b, j } = a,
        v = b.velocity,
        pos = b.position
      const f = 0.5 - 0.5 * cos(this.clock * (0.53 + j * 0.067) + j * 11)
      const dx = a.x + a.dx * f - pos.x,
        dz = a.z + a.dz * f - pos.z
      const k = Math.min(5, 1.57 / Math.max(0.1, Math.hypot(dx, dz)))
      a.shock = Math.max(0, a.shock - dt * 1.93)
      const follow = 1 - Math.exp(-dt * (a.shock > 0 ? 6 : 14))
      // Take a step aside on a glancing approach. A direct charge still makes contact.
      let sidestep = 0
      if (!a.shock && base < this.y + 1.27 && g.speed > 1.5) {
        const rx = pos.x - at.x,
          rz = pos.z - at.z
        const along = (rx * g.vx + rz * g.vz) / g.speed
        const side = (rx * g.vz - rz * g.vx) / g.speed
        if (along > 0 && along < 2.55 && Math.abs(side) > 0.14 && Math.abs(side) < 0.99) {
          sidestep = (Math.sign(side) * Math.min(3.1, 8 * (0.99 - Math.abs(side)))) / g.speed
        }
      }
      a.flee = Math.max(0, (a.flee || 0) - dt)
      if (a.flee > 0 && dist(pos, ports[this.port]) > ports[this.port].r - 7) a.flee = 0
      const running = a.flee > 0
      const pace = a.flee > 1.92 ? 2.8 : Math.min(4.7, a.flee * 6)
      const tx = running ? pace * a.away.x : dx * k + sidestep * g.vz
      const tz = running ? pace * a.away.z : dz * k - sidestep * g.vx
      v.x += (tx - v.x) * follow
      v.z += (tz - v.z) * follow
      if (dist(at, pos) < 0.69 && base < this.y + 1.27 && a.shock <= 0 && g.speed > 1.5) {
        a.shock = 1
        this.bump = 0.83
        g.emit('thud', 3)
      }
    }
    this.world.step(dt)
    for (const [o, x, z] of this.collisions) {
      const speed = Math.max(1, Math.hypot(x, z))
      breakCargo(g, this, o, x / speed, z / speed, 2)
    }
    this.collisions.length = 0
    for (const j of this.startled) {
      scare(this.walkers[j], s)
      if (!this.room) g.reportAssault?.(this.walkers[j].body.position)
    }
    this.startled.length = 0
    for (const a of this.walkers) {
      const b = a.body,
        v = b.velocity,
        q = b.position
      a.speed = Math.min(4, Math.hypot(v.x, v.z))
      a.phase += a.speed * dt * 3.75
      const d = dist(at, q)
      const yaw = (a.flee > 0 ? a.flee > 1.92 : d < 2.15 || a.shock)
        ? bearingFacing(q, at)
        : a.speed > 0.13
          ? Math.atan2(v.x, v.z)
          : a.yaw
      a.yaw += wrap(yaw - a.yaw) * (1 - Math.exp(-dt * 9))
      if (d < 0.615 && base < this.y + 1.26 && d > 0.001) {
        const x = at.x + ((at.x - q.x) * (0.615 - d)) / d,
          z = at.z + ((at.z - q.z) * (0.615 - d)) / d
        if (walkable(s.port, x, z, base)) {
          at.x = x
          at.z = z
        }
      }
      if (a.speed >= 4) v.scale(0.8, v)
    }
    this.challenge(g)
    for (const o of this.objects) {
      if (o === this.carried) continue
      if (o.launched) o.launched = Math.max(0, o.launched - dt)
      if (o.broken) {
        o.broken = Math.max(0, o.broken - dt)
        if (!o.broken) {
          if (dist(at, o.home) < 1.5) {
            o.broken = 0.8
            continue
          }
          o.durability = null
          this.reset(o)
          this.world.addBody(o.body)
        }
        continue
      }
      const b = o.body
      if (
        b.position.y < -0.6 ||
        (!this.room && dist(b.position, ports[this.port]) > ports[this.port].r + 0.4)
      )
        this.reset(o)
      if (o === this.ball && !this.flying && dist(b.position, o.home) > 2.4 && b.velocity.length() < 0.25)
        this.reset(o)
    }
  }
}
function bearingFacing(a, b) {
  return Math.PI - bearing(a, b)
}
