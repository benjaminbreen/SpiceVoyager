// What is drawn round the special moves: the streak behind the weapon, dust and
// sand, pepper, powder smoke, coins, and whatever has left somebody's hand.
import * as T from 'three'
import { cyl, group, handheld, lathe, oval, rod } from './mesh.js'
import { dustTint, softPuffs } from './dustArt.js'
import { holding } from './heldArt.js'
import { ground } from './combat.js'
import { toolOf, tools } from './tools.js'
import { clamp, rng } from './world.js'
import { daylight, hourOf } from './daylight.js'
const { sin, cos, PI, min, max, hypot, floor } = Math
const V = T.Vector3

const white = new T.Color('#f3ecdc'),
  spray = new T.Color('#dff3f4'),
  pepper = new T.Color('#7d6650'),
  speck = new T.Color('#3d3029'),
  soot = new T.Color('#5d544d'),
  clay = new T.Color('#b0653d')
const some = (n) => (handheld ? Math.ceil(n * 0.42) : n)

// A star of light with four thin points, turned to the eye.
function star(scene) {
  const p = []
  const [a, b] = [1, 0.085]
  for (const [x, y] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ])
    p.push(
      0,
      0,
      0,
      x * a,
      y * a,
      0,
      x * b - y * b,
      y * b + x * b,
      0,
      0,
      0,
      0,
      x * b + y * b,
      y * b - x * b,
      0,
      x * a,
      y * a,
      0,
    )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const m = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      color: '#fff1c9',
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    }),
  )
  m.renderOrder = 6
  m.frustumCulled = false
  m.visible = false
  scene.add(m)
  return m
}
// The streak: bright at the point of the weapon, gone by the middle of it.
const STEPS = 72,
  LIFE = 0.23
function streak(scene) {
  const geo = new T.BufferGeometry(),
    at = new T.BufferAttribute(new Float32Array(STEPS * 9), 3),
    tone = new T.BufferAttribute(new Float32Array(STEPS * 12), 4),
    faces = []
  for (let i = 0; i < STEPS - 1; i++)
    for (const k of [0, 1]) {
      const a = i * 3 + k
      faces.push(a, a + 1, a + 3, a + 1, a + 4, a + 3)
    }
  geo.setAttribute('position', at)
  geo.setAttribute('color', tone)
  geo.setIndex(faces)
  const m = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }),
  )
  m.frustumCulled = false
  m.renderOrder = 3
  scene.add(m)
  const curve = (a, b, c, d, t, j) =>
    0.5 *
    (2 * b[j] +
      (c[j] - a[j]) * t +
      (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
      (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)
  const color = new T.Color(),
    tip = [0, 0, 0],
    mid = [0, 0, 0]
  return (trail, now, tint, dark) => {
    const list = trail?.filter((q) => now - q.t < LIFE + 0.02) ?? []
    m.visible = list.length > 2
    if (!m.visible) return
    color.set(tint)
    // A streak is only the light on the blade, so there is less of it after dark.
    m.material.opacity = 1 - 0.68 * dark
    let n = 0
    const each = min(4, floor((STEPS - 1) / (list.length - 1)))
    for (let i = 0; i < list.length - 1 && n < STEPS - 1; i++) {
      const [a, b, c, d] = [list[max(0, i - 1)], list[i], list[i + 1], list[min(list.length - 1, i + 2)]]
      const pace = hypot(...c.tip.map((v, j) => v - b.tip[j])) / max(0.004, c.t - b.t)
      for (let k = 0; k <= each && n < STEPS; k++) {
        if (k === each && i < list.length - 2) break
        const t = k / each
        for (let j = 0; j < 3; j++) {
          tip[j] = curve(a.tip, b.tip, c.tip, d.tip, t, j)
          mid[j] = curve(a.in, b.in, c.in, d.in, t, j)
        }
        const age = (now - (b.t + (c.t - b.t) * t)) / LIFE,
          show = clamp(1 - age, 0, 1) ** 1.15 * clamp((pace - 3) / 5, 0, 1)
        for (const [r, f, alpha] of [
          [0, 0, 1],
          [1, 0.16, 0.62],
          [2, 1, 0],
        ]) {
          const v = n * 3 + r
          at.setXYZ(
            v,
            tip[0] + (mid[0] - tip[0]) * f,
            tip[1] + (mid[1] - tip[1]) * f,
            tip[2] + (mid[2] - tip[2]) * f,
          )
          tone.setXYZW(v, color.r, color.g, color.b, alpha * show)
        }
        n++
      }
    }
    geo.setDrawRange(0, max(0, n - 1) * 12)
    at.needsUpdate = tone.needsUpdate = true
  }
}
// One long thin light between two points: a ball in flight, or the line of a cut.
function line(scene) {
  const geo = new T.BufferGeometry(),
    at = new T.BufferAttribute(new Float32Array(12), 3)
  geo.setAttribute('position', at)
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const m = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }),
  )
  m.frustumCulled = false
  m.renderOrder = 4
  m.visible = false
  scene.add(m)
  const a = new V(),
    b = new V(),
    side = new V(),
    mid = new V()
  return {
    m,
    set(p, q, width, cam) {
      a.set(p.x, p.y, p.z)
      b.set(q.x, q.y, q.z)
      mid.lerpVectors(a, b, 0.6)
      side.copy(b).sub(a).cross(mid.clone().sub(cam.position)).normalize().multiplyScalar(width)
      at.setXYZ(0, a.x, a.y, a.z)
      at.setXYZ(1, mid.x + side.x, mid.y + side.y, mid.z + side.z)
      at.setXYZ(2, b.x, b.y, b.z)
      at.setXYZ(3, mid.x - side.x, mid.y - side.y, mid.z - side.z)
      at.needsUpdate = true
    },
  }
}
// Small hard things thrown about, which fall and lie where they fell.
function scatter(scene, geo, mat, limit) {
  const m = new T.InstancedMesh(geo, mat, limit),
    o = new T.Object3D(),
    list = []
  m.setColorAt(0, new T.Color())
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled = false
  m.visible = false
  scene.add(m)
  return {
    add(p) {
      if (list.length >= limit) list.shift()
      list.push(p)
    },
    draw(now, hand) {
      let n = 0
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i],
          age = now - p.t
        if (age > p.life || age < -0.5) {
          list.splice(i, 1)
          continue
        }
        // It stops where it comes down.
        const drop = p.y - p.floor,
          fall = (p.vy + Math.sqrt(p.vy * p.vy + 4 * 9 * drop)) / 18,
          t = min(max(0, age), fall)
        let [x, y, z] = [p.x + p.vx * t, p.y + p.vy * t - 9 * t * t, p.z + p.vz * t]
        if (p.home && hand) {
          const k = clamp((age - 0.24) / 0.3, 0, 1) ** 2
          x += (hand[0] - x) * k
          y += (hand[1] - y) * k
          z += (hand[2] - z) * k
          if (k === 1) continue
        }
        o.position.set(x, y, z)
        o.rotation.set(p.spin * t * 9, p.spin * 5, p.spin * t * 6)
        o.scale.setScalar(p.size * clamp((p.life - age) * 5, 0, 1))
        o.updateMatrix()
        m.setMatrixAt(n, o.matrix)
        m.setColorAt(n++, p.c)
      }
      m.count = n
      m.visible = n > 0
      if (n) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
    },
  }
}

// What comes out of the pouch, drawn large enough to be seen from behind.
const made = {
  dates(g) {
    oval(g, '#6b3a22', 0, 0, 0, 0.034, 0.055, 0.034).rotation.z = 0.5
    oval(g, '#7d4527', 0.045, 0.02, 0.01, 0.031, 0.051, 0.031).rotation.z = -0.4
  },
  betel(g) {
    // A leaf folded to a point round the nut and pinned with a clove.
    const leaf = cyl(g, '#3f8a45', 0, 0, 0, 0.066, 0.004, 0.13, 4)
    leaf.rotation.set(0.5, 0.6, 0.2)
    oval(g, '#2f6d38', 0, 0.055, 0.03, 0.06, 0.018, 0.05)
    oval(g, '#4a2a1c', 0, 0.02, 0.062, 0.012)
  },
  opium(g) {
    oval(g, '#2b1811', 0, 0, 0, 0.044, 0.04, 0.044)
    oval(g, '#8d6a4a', 0.012, 0.026, 0.01, 0.034, 0.014, 0.034)
  },
  pepper(g) {
    oval(g, '#d8c3a0', 0, 0, 0, 0.07, 0.06, 0.07)
    oval(g, '#4a3a30', 0, 0.034, 0, 0.056, 0.034, 0.056)
  },
  silver(g) {
    for (const [x, y, z, r] of [
      [0, 0, 0, 0.1],
      [0.03, 0.022, 0.01, 0.5],
      [-0.02, 0.043, 0.018, -0.3],
    ])
      cyl(g, '#e6e4dc', x, y, z, 0.05, 0.05, 0.014, 12).rotation.x = r
  },
  pot(g) {
    lathe(g, '#b0653d', 0, -0.1, 0, [
      [0, 0],
      [0.07, 0.004],
      [0.118, 0.06],
      [0.124, 0.115],
      [0.086, 0.17],
      [0.05, 0.19],
      [0.062, 0.212],
      [0, 0.214],
    ])
    oval(g, '#e4d3ac', 0, 0.112, 0, 0.058, 0.016, 0.058)
    rod(g, '#5c4a35', [0.02, 0.11, 0], [0.075, 0.19, 0.02], 0.011, 0.009)
  },
}

export function specialArt(scene) {
  const R = rng(9173)
  const puffs = softPuffs(scene, 'Moves', handheld ? 90 : 230)
  const grains = scatter(
    scene,
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial(),
    handheld ? 80 : 220,
  )
  const coins = scatter(
    scene,
    new T.CylinderGeometry(1, 1, 0.22, 10),
    new T.MeshLambertMaterial({ emissive: '#6b675c' }),
    handheld ? 24 : 44,
  )
  const ribbon = streak(scene),
    flash = star(scene),
    glint = star(scene),
    ember = star(scene),
    shot = line(scene),
    cut = line(scene)
  const silver = new T.Color('#e9e6da')
  // Paler than the ground it came from, or it could not be seen against it.
  const pale = new T.Color()
  const earth = (s, x, z) =>
    pale
      .copy(dustTint(s, { x, y: s.y, z }))
      .lerp(white, 0.34)
      .clone()
  let spear = null,
    trail = null,
    tint = white
  const flown = new Map()
  const between = (a, b) => a + (b - a) * R()

  function dust(s, x, z, speed, yaw, o = {}) {
    puffs.add({
      t: s.time - R() * 0.03,
      life: (o.life ?? 0.9) * between(0.7, 1.2),
      x,
      y: o.y ?? ground(s, x, z),
      z,
      vx: sin(yaw) * speed,
      vz: -cos(yaw) * speed,
      lift: (o.lift ?? 0.3) * between(0.5, 1.5),
      size: (o.size ?? 0.6) * between(0.7, 1.3),
      seed: R(),
      thick: o.thick,
      c: o.c ?? earth(s, x, z),
      up: o.up,
    })
  }
  function grain(s, x, y, z, yaw, out, up, o = {}) {
    grains.add({
      t: s.time - R() * 0.02,
      life: (o.life ?? 0.9) * between(0.8, 1.3),
      x,
      y,
      z,
      vx: sin(yaw) * out,
      vz: -cos(yaw) * out,
      vy: up,
      floor: ground(s, x, z) + 0.01,
      size: (o.size ?? 0.018) * between(0.6, 1.5),
      spin: between(-1, 1),
      c: o.c ?? dustTint(s, { x, y: s.y, z }),
    })
  }
  const spawn = {
    ring(s, q) {
      const n = some(q.sand ? 40 : 32)
      for (let i = 0; i < n; i++) {
        const yaw = (i / n) * PI * 2 + R() * 0.3
        // A sweep raises it in a turn. A blow throws it all out at once.
        const away = q.sand ? yaw + 1.05 : yaw
        const r = q.sand ? q.size * between(0.45, 0.8) : 0.35
        dust(s, q.x + sin(yaw) * r, q.z - cos(yaw) * r, (q.size - r) * 3.4 * between(0.7, 1.1), away, {
          size: 0.95,
          life: q.life ?? 1.05,
          lift: 0.5,
          thick: 0.95,
        })
      }
      for (let i = 0; i < some(q.crack ? 46 : 24); i++) {
        const yaw = R() * PI * 2,
          r = between(0.2, q.sand ? 1.7 : 0.7)
        grain(
          s,
          q.x + sin(yaw) * r,
          q.y + 0.06,
          q.z - cos(yaw) * r,
          yaw,
          between(1, 4.6),
          between(1.6, q.crack ? 5.4 : 3),
          {
            size: q.crack ? 0.034 : 0.02,
          },
        )
      }
    },
    sand(s, q) {
      const x = q.x + sin(q.yaw) * 0.95,
        z = q.z - cos(q.yaw) * 0.95
      for (let i = 0; i < some(44); i++) {
        const yaw = q.yaw + between(-0.62, 0.62)
        dust(s, x, z, between(5, 15), yaw, {
          y: q.y + between(0.4, 1.1),
          size: 0.62,
          life: 0.95,
          lift: between(0.1, 0.9),
          thick: 0.85,
        })
      }
      for (let i = 0; i < some(120); i++)
        grain(
          s,
          x,
          q.y + between(0.3, 1),
          z,
          q.yaw + between(-0.7, 0.7),
          between(2.5, 9.5),
          between(1, 4.4),
          {
            size: 0.017,
            life: 1.1,
          },
        )
    },
    water(s, q) {
      const d = q.up ? 0 : 0.95,
        x = q.x + sin(q.yaw) * d,
        z = q.z - cos(q.yaw) * d
      for (let i = 0; i < some(q.up ? 14 : 40); i++) {
        const yaw = q.up ? R() * PI * 2 : q.yaw + between(-0.6, 0.6)
        puffs.add({
          t: s.time,
          life: between(0.5, 0.85),
          x,
          y: q.y + 0.2,
          z,
          vx: sin(yaw) * between(q.up ? 0.3 : 3, q.up ? 1.2 : 8),
          vz: -cos(yaw) * between(q.up ? 0.3 : 3, q.up ? 1.2 : 8),
          up: between(3, 6),
          size: between(0.16, 0.42),
          seed: R(),
          thick: 0.8,
          c: spray,
        })
      }
      for (let i = 0; i < some(q.up ? 24 : 70); i++)
        grain(
          s,
          x,
          q.y + 0.4,
          z,
          q.up ? R() * PI * 2 : q.yaw + between(-0.7, 0.7),
          between(0.6, q.up ? 2 : 8),
          between(2, 5.4),
          {
            c: spray,
            size: 0.02,
          },
        )
    },
    pepper(s, q) {
      const x = q.x + sin(q.yaw) * 0.6,
        z = q.z - cos(q.yaw) * 0.6
      for (let i = 0; i < some(34); i++)
        dust(s, x, z, between(4, 11), q.yaw + between(-0.3, 0.3), {
          y: q.y + between(1.05, 1.5),
          size: 0.58,
          life: 1.8,
          lift: between(-0.1, 0.5),
          thick: 0.8,
          c: pepper,
        })
      for (let i = 0; i < some(90); i++)
        grain(s, x, q.y + 1.35, z, q.yaw + between(-0.36, 0.36), between(2, 6.5), between(-0.2, 2.2), {
          c: speck,
          size: 0.012,
        })
    },
    smoke(s, q) {
      const n = some(30)
      for (let i = 0; i < n; i++) {
        const k = i / n
        dust(
          s,
          q.x,
          q.z,
          q.up ? between(0.4, 1.6) : 1.2 + 6.4 * k * R(),
          q.up ? R() * PI * 2 : q.yaw + between(-0.3, 0.3),
          {
            y: q.y - 0.12 + (q.up ? k * 0.7 : 0),
            size: 0.36 + 0.3 * k,
            life: 1.9,
            lift: q.up ? between(1, 3.6) : between(0.2, 1.1),
            thick: 0.72,
            c: white,
          },
        )
      }
      // Sparks and bits of burning wad.
      for (let i = 0; i < some(20); i++)
        grain(
          s,
          q.x,
          q.y,
          q.z,
          q.up ? R() * PI * 2 : q.yaw + between(-0.25, 0.25),
          q.up ? between(0.3, 1.4) : between(4, 10),
          q.up ? between(4, 8) : between(-0.5, 2),
          {
            c: new T.Color('#ffb84a'),
            size: 0.014,
            life: 0.4,
          },
        )
    },
    coins(s, q) {
      for (let i = 0; i < q.n; i++) {
        const yaw = R() * PI * 2
        coins.add({
          t: s.time + 0.02 * i,
          life: 1.3,
          x: q.x,
          y: q.y,
          z: q.z,
          vx: sin(yaw) * between(0.4, 1.3),
          vz: -cos(yaw) * between(0.4, 1.3),
          vy: between(2.4, 4.4),
          floor: ground(s, q.x, q.z) + 0.02,
          size: 0.042,
          spin: between(-1, 1) || 0.5,
          home: i % 3 !== 2,
          c: silver,
        })
      }
    },
    // Silver goes in a fan over the ground, and is gone as they gather it up.
    strewn(s, q) {
      const n = handheld ? 14 : 26
      for (let i = 0; i < n; i++) {
        const yaw = q.yaw + between(-0.62, 0.62)
        coins.add({
          t: s.time + 0.05 * R(),
          life: between(1.8, 3.1),
          x: q.x + sin(q.yaw) * 0.6,
          y: q.y + 1.32,
          z: q.z - cos(q.yaw) * 0.6,
          vx: sin(yaw) * between(1.6, 5.6),
          vz: -cos(yaw) * between(1.6, 5.6),
          vy: between(0.8, 3),
          floor: ground(s, q.x, q.z) + 0.025,
          size: 0.052,
          spin: between(-1, 1) || 0.5,
          c: silver,
        })
      }
    },
    // Fire first, then black smoke and bits of the pot, and dust along the ground.
    blast(s, q) {
      const hot = [new T.Color('#fff0b0'), new T.Color('#ffb443'), new T.Color('#f0672a')]
      for (let i = 0; i < some(34); i++)
        dust(s, q.x, q.z, between(1.5, 7.5), R() * PI * 2, {
          y: q.y + between(0.15, 0.7),
          size: between(0.5, 0.95),
          life: 0.42,
          lift: between(0.8, 4),
          thick: 1,
          c: hot[i % 3],
        })
      for (let i = 0; i < some(38); i++)
        dust(s, q.x, q.z, between(0.6, 3.6), R() * PI * 2, {
          y: q.y + between(0.2, 1),
          size: between(0.7, 1.2),
          life: 1.9,
          lift: between(0.7, 2.6),
          thick: 0.75,
          c: i % 3 ? soot : white,
        })
      for (let i = 0; i < some(26); i++) {
        const yaw = (i / some(26)) * PI * 2
        dust(s, q.x + sin(yaw) * 0.4, q.z - cos(yaw) * 0.4, between(7, 10), yaw, {
          size: 0.85,
          life: 0.9,
          lift: 0.3,
          thick: 0.9,
        })
      }
      for (let i = 0; i < some(48); i++)
        grain(s, q.x, q.y + 0.25, q.z, R() * PI * 2, between(2, 8), between(2, 7), {
          c: i % 4 ? clay : hot[1],
          size: i % 4 ? 0.036 : 0.02,
          life: 1.3,
        })
    },
    wind() {},
    ball() {},
    cut() {},
    weapon() {},
  }

  // A man's weapon, turning over in the air and standing in the ground after.
  function flying(g, s, q, weapons) {
    let m = flown.get(q)
    if (!m) {
      m = weapons?.(q.type ?? 0)
      if (!m) return
      scene.add(m)
      flown.set(q, m)
    }
    const age = s.time - q.t,
      time = 0.78,
      f = clamp(age / time, 0, 1)
    const base = ground(s, q.land.x, q.land.z)
    const y = q.y + (base + 0.5 - q.y) * f + 4 * 1.75 * f * (1 - f)
    m.visible = true
    m.position.set(q.x + (q.land.x - q.x) * f, y, q.z + (q.land.z - q.z) * f)
    const shiver = f === 1 ? 0.2 * Math.exp(-5 * (age - time)) * sin(46 * (age - time)) : 0
    // Point down and leaning a little by the time it lands.
    m.rotation.set(PI * (1 + 4 * (1 - f)) + 0.22 + shiver, (q.yaw ?? 0) + 0.7, 0)
    if (f === 1 && !q.stuck) {
      q.stuck = true
      for (let i = 0; i < some(8); i++) dust(s, q.land.x, q.land.z, 1.4, R() * PI * 2, { size: 0.34 })
    }
  }

  const aim = new V(),
    tail = new V(),
    along = new V(0, 1, 0)
  function pole(g, s) {
    const q = g.thrown
    if (!q) {
      if (spear) spear.visible = false
      return
    }
    if (!spear) {
      spear = group(scene)
      holding(spear, 'spear').position.set(0, 0, 0)
      spear.traverse((m) => (m.castShadow = true))
    }
    spear.visible = true
    const reach = tools.spear.reach - tools.spear.choke
    if (q.flying) aim.set(sin(q.yaw), -q.fall / 24, -cos(q.yaw)).normalize()
    else {
      const since = s.time - (q.landed ??= s.time)
      const k = 0.13 * Math.exp(-4.5 * since) * sin(40 * since)
      aim.set(sin(q.yaw) * 0.62, -0.78 + k, -cos(q.yaw) * 0.62).normalize()
    }
    spear.quaternion.setFromUnitVectors(along, aim)
    tail.copy(aim).multiplyScalar(q.flying ? -reach : -reach + 0.16)
    spear.position.set(q.x, q.y, q.z).add(tail)
  }

  // In the hand until it goes, and the pot again in the air.
  const things = {}
  const thing = (kind) => {
    if (!things[kind]) made[kind]((things[kind] = group(scene)))
    return things[kind]
  }
  function belongings(g, s, now, cam) {
    for (const k in things) things[k].visible = false
    ember.visible = false
    const a = g.attack,
      q = g.lob
    let at = null
    if (a?.item && !a.spent && a.phase > 0.12 && g.offHand) {
      const o = thing(a.item)
      o.visible = true
      o.position.set(...g.offHand)
      o.rotation.set(0, PI - s.heading, 0)
      if (a.item === 'pot') at = o
    } else if (q) {
      const f = clamp((now - q.t) / q.time, 0, 1),
        base = ground(s, q.to.x, q.to.z) + 0.1
      const o = (at = thing('pot'))
      o.visible = f < 1
      o.position.set(
        q.from.x + (q.to.x - q.from.x) * f,
        q.from.y + (base - q.from.y) * f + 4 * q.high * f * (1 - f),
        q.from.z + (q.to.z - q.from.z) * f,
      )
      o.rotation.set(f * 11, PI - s.heading, f * 3)
      // Its match leaves a line of smoke.
      if (o.visible && now - (q.last ?? 0) > 0.02) {
        q.last = now
        const { x, y, z } = o.position
        dust(s, x, z, 0.2, R() * PI * 2, { y, size: 0.22, life: 0.7, lift: 0.2, thick: 0.7, c: white })
      }
    }
    if (at?.visible && cam) {
      ember.visible = true
      ember.position.set(0.08, 0.2, 0.02).applyEuler(at.rotation).add(at.position)
      ember.quaternion.copy(cam.quaternion)
      ember.rotateZ(now * 9)
      ember.scale.setScalar(0.17 + 0.05 * sin(now * 47))
    }
  }

  return (g, cam, weapons) => {
    const s = g.s,
      now = s.time
    belongings(g, s, now, cam)
    if (g.attack?.special) {
      trail = g.attack.trail
      tint = toolOf(s).tilt ? '#eef4ff' : '#fff0cf'
    }
    ribbon(trail, now, tint, s.wild ? 0.35 : daylight(hourOf(s)).night)
    pole(g, s)
    flash.visible = shot.m.visible = cut.m.visible = false
    const hand = g.offHand ?? [s.x, s.y + 1.2, s.z]
    const shows = g.shows ?? []
    for (const q of shows) {
      if (q.port !== s.port) continue
      const age = now - q.t
      if (!q.drawn) {
        q.drawn = true
        if (age < 0.3) spawn[q.kind]?.(s, q)
      }
      if (q.kind === 'weapon') flying(g, s, q, weapons)
      else if (!cam || age < 0) continue
      else if (q.kind === 'smoke' && age < 0.09) {
        flash.visible = true
        flash.position.set(q.x, q.y + (q.up ? 0.3 : 0), q.z)
        flash.quaternion.copy(cam.quaternion)
        flash.rotateZ(q.t * 7)
        flash.scale.setScalar(1.25 * (1 - age / 0.12))
      } else if (q.kind === 'blast' && age < 0.17) {
        flash.visible = true
        flash.position.set(q.x, q.y + 0.7, q.z)
        flash.quaternion.copy(cam.quaternion)
        flash.rotateZ(q.t * 5 + age * 3)
        flash.scale.setScalar(3.4 * (1 - age / 0.17) ** 0.7)
      } else if (q.kind === 'ball' && age < 0.11) {
        shot.m.visible = true
        shot.m.material.color.set('#fff3c4')
        shot.m.material.opacity = 1 - age / 0.12
        shot.set(q, q.to, 0.03, cam)
      } else if (q.kind === 'cut' && age < 0.62) {
        // It hangs there a moment before anyone falls.
        const f = age / 0.62
        cut.m.visible = true
        cut.m.material.color.set('#f7fbff')
        cut.m.material.opacity = 0.95 * (1 - f) ** 1.2
        cut.set(q, { ...q.to, y: q.y }, 0.05 * (1 - f) + 0.006, cam)
      } else if (q.kind === 'wind' && age < q.life && now - (q.last ?? 0) > 0.022) {
        q.last = now
        for (let i = 0; i < (handheld ? 1 : 2); i++) {
          const yaw = R() * PI * 2,
            r = between(0.8, 1.9)
          dust(s, s.x + sin(yaw) * r, s.z - cos(yaw) * r, between(3, 6), yaw - 1.75, {
            size: 0.55,
            life: 0.75,
            lift: between(0.4, 2.2),
            thick: 0.5,
          })
          grain(
            s,
            s.x + sin(yaw) * r,
            s.y + 0.05,
            s.z - cos(yaw) * r,
            yaw - 1.6,
            between(1, 3),
            between(1, 4),
          )
        }
      }
    }
    for (const [q, m] of flown)
      if (!shows.includes(q) || q.port !== s.port || now - q.t > 14 || now < q.t) {
        m.removeFromParent()
        flown.delete(q)
      }
    const w = g.windup,
      shine = w?.tip && w.flash !== undefined ? (now - w.flash) / 0.3 : 1
    glint.visible = !!cam && shine >= 0 && shine < 1
    if (glint.visible) {
      glint.position.set(...w.tip)
      glint.quaternion.copy(cam.quaternion)
      glint.rotateZ(0.4 + shine * 0.9)
      glint.scale.setScalar(0.36 * sin(PI * shine ** 0.6))
    }
    grains.draw(now)
    coins.draw(now, hand)
    if (cam) puffs.draw(s, cam, (p) => p.y)
  }
}
