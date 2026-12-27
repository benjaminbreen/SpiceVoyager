import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, cyl, rod, oval, ring, lathe, cloth, bake, surface, handheld } from './mesh.js'
import { loose, cargoRock } from './looseCargo.js'
import { shapes, extent, turnOf, profile } from './rigid.js'
import { surfaceHeight } from './habitat.js'
import { regionOf } from './coasts.js'
import { surfaceAt } from './parkour.js'
import { produceArt } from './produceArt.js'

// The pots, sacks, bales and cloth of the quays are each one material and take
// their colour from the thing itself, so a kind costs one draw however many
// there are. A pale band on dark clay is written as how much paler it is.
const paler = (c, than) => {
  const a = new T.Color(c),
    b = new T.Color(than)
  return new T.Color(a.r / b.r, a.g / b.g, a.b / b.b)
}
const white = '#ffffff'
// The number is the first of its materials that takes the colour.
const tinted = {
  pot: 0,
  jar: 0,
  sack: 0,
  bale: 0,
  cloth: 0,
  basket: 0,
  sherd: 0,
  melon: 0,
  spill: 0,
  heap: 1,
  fold: 1,
  grain: 0,
  stalk: 0,
  orange: 0,
}
const mound = [
  [0.32, 0],
  [0.29, 0.05],
  [0.16, 0.19],
  [0.05, 0.25],
  [0, 0.26],
]
const tray = (g, y) =>
  lathe(
    g,
    surface('cane', '#c8955a', 5, 1),
    0,
    y,
    0,
    [
      [0, 0.02],
      [0.24, 0.02],
      [0.24, 0],
      [0.32, 0.22],
      [0.335, 0.24],
      [0.31, 0.235],
      [0.235, 0.035],
      [0, 0.035],
    ],
    handheld ? 9 : 16,
  )
const wares = {
  ...produceArt,
  pot(g) {
    const n = handheld ? 12 : 22,
      band = surface('glaze', paler('#fff1cd', '#bd7040')),
      dark = surface('glaze', '#4a3634')
    lathe(g, surface('glaze', white), 0, -0.5, 0, [[0, 0], ...profile.pot, [0.225, 0.985], [0.2, 0.93]], n)
    // Keep the paint on the same facets as the clay as it turns. The
    // reduced cylinder mesh on phones would disappear into the glaze.
    lathe(
      g,
      band,
      0,
      0,
      0,
      [
        [0.474, 0.1],
        [0.466, 0.13],
      ],
      n,
    )
    lathe(
      g,
      band,
      0,
      0,
      0,
      [
        [0.46, 0.153],
        [0.4565, 0.166],
      ],
      n,
    )
    cyl(g, dark, 0, -0.474, 0, 0.281, 0.275, 0.049, n)
    cyl(g, dark, 0, 0.44, 0, 0.215, 0.215, 0.012, n)
  },
  jar(g) {
    const n = handheld ? 10 : 18
    lathe(g, surface('glaze', white), 0, -0.29, 0, [[0, 0], ...profile.jar, [0.096, 0.59]], n)
    const dark = surface('glaze', '#6f5148')
    lathe(
      g,
      dark,
      0,
      0,
      0,
      [
        [0.279, 0.051],
        [0.271, 0.081],
      ],
      n,
    )
    cyl(g, dark, 0, 0.29, 0, 0.1, 0.1, 0.009, n)
    for (const k of [-1, 1]) ring(g, surface('glaze', '#e0e0e0'), k * 0.205, 0.19, 0, 0.066, 0.021)
  },
  sack(g) {
    const n = handheld ? 9 : 16
    const bag = lathe(
      g,
      surface('canvas', white, 3, 2.4),
      0,
      -0.48,
      0,
      [[0, 0], ...profile.sack, [0, 1.02]],
      n,
    )
    // Pleats converge on the tie, opening out again at the mouth.
    const p = bag.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        x = p.getX(i),
        z = p.getZ(i)
      if (y < 0.62) continue
      const fold = Math.sin(Math.atan2(x, z) * 4 + 0.44)
      const r = 1 + fold * (y > 1 ? 0.28 : y < 0.91 ? 0.087 : 0.034)
      p.setXYZ(i, x * r, y + (y > 1 ? fold * 0.028 : 0), z * r)
    }
    bag.geometry.computeVertexNormals()
    const cord = surface('canvas', '#6b4c3a')
    cyl(g, cord, 0, 0.465, 0, 0.16, 0.17, 0.05, 8)
    for (const h of [-0.263, -0.205]) cyl(g, cord, 0, h, 0, 0.461 + 0.11 * h, 0.458 + 0.11 * h, 0.022, n)
  },
  bale(g) {
    const [w, h, d] = shapes.bale.half
    const radius = shapes.bale.corner
    const shell = new RoundedBoxGeometry(2 * w, 2 * h, 2 * d, 1, radius)
    g.add(new T.Mesh(shell, surface('canvas', white, 2.2, 1.6)))
    // Follow the rounded corners without changing the collision volume.
    for (const k of [-0.43, 0.43]) {
      const points = [],
        faces = []
      for (let j = 0; j < 12; j++) {
        const a = ((Math.floor(j / 3) * 2 + (j % 3)) * Math.PI) / 4
        const y = (j < 3 || j >= 9 ? 1 : -1) * (h - radius) + (radius + 0.009) * Math.cos(a)
        const z = (j < 6 ? 1 : -1) * (d - radius) + (radius + 0.009) * Math.sin(a)
        points.push([k - 0.024, y, z], [k + 0.024, y, z])
        const p = j * 2,
          q = (p + 2) % 24
        faces.push([p, q, p + 1], [p + 1, q, q + 1])
      }
      cloth(g, surface('canvas', '#58372b', 1, 1, 'yz'), points, faces)
    }
  },
  cloth(g) {
    const [w, h, d] = shapes.cloth.half
    box(g, surface('canvas', white, 1, 1), 0, 0, 0, 2 * w, 2 * h - 0.012, 2 * d)
    box(g, surface('canvas', '#b9a48e'), 0, 0, 0, 2 * w + 0.006, 0.016, 2 * d + 0.006)
  },
  basket(g) {
    const n = handheld ? 9 : 16
    lathe(
      g,
      surface('cane', '#cf9854', 4, 1.6),
      0,
      -0.3,
      0,
      [
        [0, 0],
        [0.23, 0],
        [0.32, 0.55],
        [0.335, 0.6],
        [0.3, 0.6],
        [0.27, 0.52],
      ],
      n,
    )
    lathe(
      g,
      surface('cane', '#b8683a', 5, 3),
      0,
      0.2,
      0,
      [
        [0.29, 0.02],
        [0.17, 0.13],
        [0, 0.17],
      ],
      n,
    )
  },
  tray: (g) => tray(g, -0.12),
  heap(g) {
    tray(g, -0.17)
    lathe(g, white, 0, 0.03, 0, mound, handheld ? 9 : 16)
  },
  spill: (g) =>
    lathe(
      g,
      white,
      0,
      -0.03,
      0,
      mound.map(([r, y]) => [r * 1.25, y * 0.4]),
      handheld ? 9 : 16,
    ),
  melon(g) {
    oval(g, white, 0, 0, 0, 0.24, 0.225, 0.24)
    oval(g, '#5a4a34', 0, 0.225, 0, 0.02, 0.03, 0.02)
  },
  coil(g) {
    const rope = surface('cane', '#c08a4c', 5, 0.6)
    for (const [y, r] of [
      [-0.077, 0.222],
      [0, 0.226],
      [0.077, 0.22],
    ])
      ring(g, rope, 0, y, 0, r, 0.052).rotation.x = Math.PI / 2
  },
  // A curved piece of the wall of a pot.
  sherd(g) {
    const geo = new T.SphereGeometry(0.3, 4, 3, Math.PI / 2 - 0.45, 0.9, 1.12, 0.72)
    geo.translate(0, 0, -0.285)
    geo.rotateX(-Math.PI / 2)
    const a = geo.attributes.position
    // Broken edges are not square.
    for (let n = 0; n < a.count; n++) a.setX(n, a.getX(n) * (0.72 + 0.38 * Math.abs(Math.sin(n * 2.7))))
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, surface('glaze', white))
    g.add(m)
  },
  board: (g) => box(g, surface('teak', '#cc8b56', 1, 1), 0, 0, 0, 0.8, 0.04, 0.14),
}
function model(kind) {
  const body = new T.Group(),
    r = shapes[kind].r
  body.userData.street = true
  if (wares[kind]) {
    wares[kind](body)
    bake(body)
    return body.children
  }
  const straw = '#d29b55',
    iron = '#3c3931'
  if (kind === 'stone' || kind === 'rock') {
    oval(body, surface('rock', '#b09e81', 1.4, 1.25), 0, 0, 0, r * 1.09, r, r * 0.89, true).rotation.set(
      0.5,
      0.31,
      0.57,
    )
  } else if (kind === 'coconut') {
    oval(body, '#89622a', 0, 0, 0, r, r, r * 0.91)
    for (let j = 0; j < 3; j++)
      oval(
        body,
        '#3e3217',
        0.043 * Math.sin(j * 2.09),
        0.161,
        0.043 * Math.cos(j * 2.09),
        0.015,
        0.012,
        0.016,
        true,
      )
  } else if (kind === 'crate') {
    box(body, surface('teak', '#cc8b56', 1, 1), 0, 0, 0, r * 2, r * 2, r * 2)
    for (const k of [-1, 1]) {
      box(body, '#6a3c24', k * r * 0.77, 0, 0, 0.08, r * 2 + 0.04, r * 2 + 0.04)
      box(body, straw, k * r * 0.77, 0, 0, 0.02, r * 2 + 0.055, r * 2 + 0.055)
      box(body, '#905027', 0, 0, k * r, 0.079, 1.11, 0.053).rotation.z = 0.74
    }
  } else {
    const h = r * 1.14,
      wood = surface('teak', '#d4985b', 0.79, 0.7)
    for (const k of [-1, 1]) {
      rod(body, wood, [0, 0, 0], [h * k, 0, 0], r, 0.82 * r, 12)
      rod(body, '#814322', [h * k, 0, 0], [(h + 0.03) * k, 0, 0], 0.82 * r, 0.81 * r, 12)
      rod(body, straw, [(h + 0.031) * k, 0, 0], [(h + 0.039) * k, 0, 0], 0.66 * r, 0.66 * r, 12)
      for (const a of [0.21, 0.81])
        rod(
          body,
          iron,
          [a * h * k, 0, 0],
          [(a + 0.117) * h * k, 0, 0],
          r * (1.04 - 0.18 * a),
          r * (1.02 - 0.18 * a),
          12,
        )
      box(body, '#4f301a', (h + 0.04) * k, 0, 0, 0.015, r * 0.64, r * 0.181).rotation.x = 0.68
    }
  }
  bake(body)
  return body.children
}
// Reuse the loose object's instance through the pickup, including a short
// underarm toss when the player is out of arm's reach of the carrier.
const upright = new T.Quaternion(),
  axis = new T.Vector3(0, 1, 0)

// Pivot on the edge of the foot, switching sides as the vessel rocks
// back. Cloth yields a little under the same push. The instance and its
// contact shadow are reused for the whole motion.
const tilt = new T.Quaternion(),
  hinge = new T.Vector3()
function rock(matrix, r, age) {
  const weight = Math.exp(-age * (r.cloth ? 5.8 : 3.7)) * r.amplitude
  const a = Math.sin(age * r.rate) * weight,
    lift = Math.abs(Math.sin(a)),
    squash = r.cloth ? lift * 0.81 : 0,
    offset = Math.sin(a) * r.h + Math.sign(a) * (1 - Math.cos(a)) * r.base
  matrix.quaternion.premultiply(tilt.setFromAxisAngle(hinge.set(r.z, 0, -r.x), a))
  matrix.position.x += offset * r.x
  matrix.position.z += offset * r.z
  matrix.position.y += r.base * lift - r.h * (1 - Math.cos(a) + squash)
  if (squash) matrix.scale.multiply(hinge.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5))
}
function pack(matrix, o, s) {
  const a = s.spill
  const pocket = o.slot ?? 0
  const inHand = o.hand
  const age = s.time - o.returned
  const lift = T.MathUtils.smoothstep(age, 0, inHand ? 0.34 : 0.43)
  const toss = inHand ? T.MathUtils.smoothstep(age, 0.33, 0.83) : 1
  const down = a.bend
  const finish = a.ready == null ? 0 : T.MathUtils.smoothstep(s.time - a.ready, 0, 0.7)
  const yaw = a.yaw
  const stack = o.kind === 'fold',
    stick = o.kind === 'stalk',
    basket = o.kind === 'farmBasket'
  const ring = pocket * 2.4
  const spread = basket || stack || stick || o.kind === 'waterJar' ? 0 : 0.134
  const side = -0.164 * (1 - finish) + spread * Math.sin(ring)
  const front = 0.39 + spread * Math.cos(ring) + (stick ? 0.046 * ((pocket % 3) - 1) : 0)
  const high = basket
    ? 0.132
    : stack
      ? 0.035 + pocket * 0.067
      : stick
        ? 0.083 + 0.067 * Math.floor(pocket / 3)
        : o.kind === 'waterJar'
          ? 0.23
          : 0.233 + 0.012 * pocket
  const x = a.x + Math.sin(yaw) * front + Math.cos(yaw) * side
  const z = a.z + Math.cos(yaw) * front - Math.sin(yaw) * side
  const y = a.y + 0.841 + high - 0.39 * down
  matrix.position.set(x, y, z)
  if (inHand && toss < 1) {
    matrix.position.lerp(inHand, 1 - toss)
    matrix.position.y += toss * (1 - toss) * Math.min(4.8, 1.4 + 0.5 * Math.hypot(inHand.x - x, inHand.z - z))
  }
  matrix.position.lerp(o, 1 - lift)
  matrix.quaternion.slerp(
    upright.setFromAxisAngle(axis, yaw + (stack ? 0.065 * Math.sin(pocket * 13) : 0)),
    lift,
  )
}
export function propArt(root) {
  const batches = new Map(),
    matrix = new T.Object3D(),
    all = []
  const most = 224,
    tint = new T.Color()
  function batch(geo, mat, n = most) {
    const m = new T.InstancedMesh(geo, mat, n)
    m.frustumCulled = false
    m.count = 0
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.castShadow = m.receiveShadow = true
    root.add(m)
    all.push(m)
    return m
  }
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.09,.043,.034,.57*(1.-smoothstep(.03,.97,length(v))));}`,
  })
  const shadow = batch(new T.PlaneGeometry(1, 1), shade)
  shadow.castShadow = false
  function update(g, s, wide, light, t) {
    for (const m of all) m.count = 0
    const i = regionOf(s)
    // Keep the piece under the reaching hand and everything the carrier
    // holds visible even after other small objects have faded out.
    if (wide < 0.44 || s.spill)
      for (const o of loose(g.s)) {
        const d = Math.hypot(s.x - o.x, s.z - o.z)
        const handling = s.spill && s.spill.id === o.incident
        const packed = handling && o.returned != null
        const picking = handling && o.item === s.spill.target && !o.gone
        const returning = g.strayLoad?.carried && o === g.strayLoad.o && g.strayLoad.hand
        if (
          !packed &&
          !picking &&
          !returning &&
          (wide >= 0.44 || o.gone || (!o.held && d > (light ? 17 : 45)))
        )
          continue
        if (!batches.has(o.kind))
          batches.set(
            o.kind,
            model(o.kind).map((m) => batch(m.geometry, m.material)),
          )
        const meshes = batches.get(o.kind)
        const size = o.k ?? 1
        let x = o.x,
          y = o.y,
          z = o.z
        if (o.held) {
          const f = Math.min(1, (s.time - (g.liftAt ?? -1)) * 4)
          x += (s.x + 0.49 * Math.sin(s.heading) - x) * f
          z += (s.z - 0.49 * Math.cos(s.heading) - z) * f
          y += (s.y + 1.14 + 0.025 * Math.cos(g.stride * 2) - y) * f
        }
        matrix.position.set(x, y, z)
        matrix.quaternion.set(...turnOf(o))
        if (returning) {
          matrix.position.copy(returning)
          if (returning.q) matrix.quaternion.set(...returning.q)
        }
        if (packed) pack(matrix, o, s)
        const fade =
          o.incident && o.incident === s.topple?.id
            ? Math.max(0, Math.min(1, (s.topple.rightAt + 1.92 - s.time) * 2 - 0.17 * (o.item + 1)))
            : s.fallenLoad?.id === o.incident && o.incident
              ? Math.max(0, Math.min(1, s.fallenLoad.expires - s.time))
              : 1
        matrix.scale.setScalar(size * fade)
        const rocking = cargoRock(o, s.time)
        if (rocking) rock(matrix, rocking, s.time - rocking.at)
        matrix.updateMatrix()
        for (const [n, m] of meshes.entries()) {
          if (m.count >= most) continue
          if (n >= tinted[o.kind]) m.setColorAt(m.count, tint.set(o.c ?? '#bd7040'))
          m.setMatrixAt(m.count++, matrix.matrix)
        }
        if (
          returning ||
          packed ||
          o.wet ||
          o.held ||
          o.stem ||
          d > 24 ||
          shapes[o.kind].litter ||
          shadow.count >= most
        )
          continue
        const { r, h: tall } = extent(o)
        const h =
          (y > 3.4 ? surfaceAt(i, x, z, s.country)?.y : undefined) ?? surfaceHeight(i, x, z, s.country)
        if (Math.abs(h - y + tall) > 0.45) continue
        matrix.position.set(x, h + (o.source === 'farm' ? 0.006 : 0.046), z)
        matrix.rotation.set(-Math.PI / 2, 0, 0)
        matrix.scale.set(3 * r * fade, 2.6 * r * fade, 1)
        if (o.kind === 'stalk' || o.kind === 'fold') {
          const [qx, qy, qz, qw] = turnOf(o)
          matrix.rotation.z = Math.atan2(2 * (qy * qw - qx * qz), 1 - 2 * (qy * qy + qz * qz))
          if (o.kind === 'stalk') matrix.scale.set(1.52, 0.174, 1)
        }
        matrix.updateMatrix()
        shadow.setMatrixAt(shadow.count++, matrix.matrix)
      }
    for (const m of all) {
      m.visible = m.count > 0
      if (!m.visible) continue
      // Each batch follows the goods inside the walking radius. Refit its
      // bounds after packing so a whole stack behind the camera costs no
      // draw, and a thrown or carried piece can always come back into view.
      m.frustumCulled = light && m !== shadow
      if (m.frustumCulled) m.computeBoundingSphere()
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
  return {
    update,
    dispose() {
      for (const m of all) m.dispose()
      shade.dispose()
    },
  }
}
