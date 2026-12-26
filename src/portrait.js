import * as T from 'three'
import { mesh, group, bake, oval } from './mesh.js'
const { sin, cos, PI, abs, max } = Math
const skinMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: T.DoubleSide })
// Each pose uses the same rings. The GPU blends the three phalanges and the
// opposable thumb together without an extra draw for every knuckle.
function fingers(side, skin, pose) {
  const xyz = [],
    rgb = [],
    tri = []
  const nail = skin.clone().lerp(new T.Color('#ffceb0'), 0.29)
  function tube(track, radius) {
    const n = 8,
      first = xyz.length / 3
    let up = new T.Vector3(0, 0, 1)
    track.forEach((p, i) => {
      const axis = track[Math.min(i + 1, track.length - 1)]
        .clone()
        .sub(track[max(0, i - 1)])
        .normalize()
      const out = new T.Vector3().crossVectors(axis, up).normalize()
      up.crossVectors(out, axis).normalize()
      for (let k = 0; k < n; k++) {
        const t = (k * 2 * PI) / n,
          r = radius * [1.14, 1.06, 1, 0.96, 0.93, 0.81, 0.48, 0.07][i]
        xyz.push(
          ...p
            .clone()
            .addScaledVector(out, r * cos(t))
            .addScaledVector(up, r * sin(t))
            .toArray(),
        )
        const c = (i === 5 || i === 6) && cos(t) * side < -0.65 ? nail : skin
        rgb.push(...c.clone().multiplyScalar([0.85, 1, 0.93, 1, 0.94, 1, 1.01, 0.97][i]).toArray())
        if (!i) continue
        const a = first + i * n + k,
          b = first + i * n + ((k + 1) % n)
        tri.push(a - n, b - n, b, a - n, b, a)
      }
    })
  }
  for (let i = 0; i < 4; i++) {
    const curl =
      pose === 'grip' ? 1 : pose === 'point' && i > 0 ? 0.92 : pose === 'soft' ? 0.31 + 0.071 * i : 0.052
    const gap = (1.43 - i) * (pose === 'open' ? 0.158 : 0.04)
    const len = [0.077, 0.085, 0.078, 0.061][i]
    const p = new T.Vector3(side * 0.005, -0.069 + 0.005 * abs(i - 1), 0.039 - 0.022 * i)
    const track = [p.clone()]
    for (let [portion, bend] of [
      [0.19, 0.61],
      [0.23, 0.97],
      [0.21, 1.9],
      [0.1, 2.13],
      [0.155, 2.83],
      [0.078, 3.01],
      [0.037, 3.07],
    ]) {
      const angle = bend * curl
      p.addScaledVector(new T.Vector3(-side * sin(angle), -cos(angle), gap).normalize(), portion * len)
      track.push(p.clone())
    }
    tube(track, [0.0117, 0.0122, 0.0111, 0.0097][i])
  }
  const c = pose === 'grip' ? 0.97 : pose === 'open' ? 0.05 : 0.46
  const curve = new T.CubicBezierCurve3(
    new T.Vector3(-side * 0.008, -0.022, 0.019),
    new T.Vector3(-side * 0.035, -0.041, 0.052),
    new T.Vector3(-side * 0.052, -0.061, 0.072 - c * 0.015),
    new T.Vector3(-side * (0.054 + 0.012 * c), -0.066 - c * 0.019, 0.084 - c * 0.065),
  )
  tube(
    [0, 0.24, 0.45, 0.56, 0.74, 0.88, 0.96, 1].map((f) => curve.getPoint(f)),
    0.0155,
  )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  return geo
}
export function glove(hand, s, skin, sculpt, street) {
  const palm = group(hand)
  sculpt(
    palm,
    skin,
    [
      [-0.084, 0.013, 0.028, 0.005],
      [-0.071, 0.023, 0.045, 0.005],
      [-0.056, 0.026, 0.046, 0.005],
      [-0.026, 0.03, 0.037, 0.005],
      [0.005, 0.03, 0.031, 0],
    ],
    14,
    0.78,
  )
  oval(palm, skin, -s * 0.014, -0.045, 0.021, 0.019, 0.033, 0.022)
  bake(palm)
  if (street) {
    mesh(hand, fingers(s, new T.Color(skin), 'soft'), skinMat)
    return () => {}
  }
  const [rest, ...poses] = ['soft', 'open', 'grip', 'point'].map((key) => fingers(s, new T.Color(skin), key))
  for (const attr of ['position', 'normal']) rest.morphAttributes[attr] = poses.map((g) => g.attributes[attr])
  const digits = mesh(hand, rest, skinMat)
  return (open, grip, point, dt) => {
    const a = digits.morphTargetInfluences
    const blend = dt ? 1 - Math.exp(-19 * dt) : 1
    a[0] += (open - a[0]) * blend
    a[1] += (grip - a[1]) * blend
    a[2] += (point - a[2]) * blend
  }
}
// Lip edges, mouth cavity, teeth and tongue share a curved seam against the cheeks.
export function speech(head, skin, bite = '#ffe3be') {
  const colors = [],
    idx = [],
    N = 20
  const shade = new T.Color(skin),
    upper = shade.clone().lerp(new T.Color('#712731'), 0.63),
    lower = shade.clone().lerp(new T.Color('#d05b53'), 0.52)
  const dark = new T.Color('#34151e'),
    teeth = new T.Color(bite),
    tongue = new T.Color('#b14749')
  const rows = [shade, upper, upper, dark, teeth, teeth, dark, dark, tongue, dark, lower, lower, shade]
  for (let j = 0; j < rows.length; j++)
    for (let k = 0; k <= N; k++) {
      const u = (2 * k) / N - 1
      const c = rows[j].clone()
      if (j === 4 || j === 5 || j === 8) c.lerp(dark, Math.min(1, abs(u) ** 4 * 4))
      colors.push(...c.toArray())
      const a = j * (N + 1) + k
      if (j && k) idx.push(a - N - 2, a - 1, a, a - N - 2, a, a - N - 1)
    }
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(colors.length), 3)
  geo.setAttribute('position', pos)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(idx)
  const mouth = mesh(head, geo, skinMat, 0, -0.091, 0)
  let prev = ''
  function articulate(sound, smile, round) {
    const key = Math.round(80 * sound) + 100 * Math.round(smile * 20) + 10000 * Math.round(round * 12)
    if (key === prev) return
    prev = key
    for (let k = 0; k <= N; k++) {
      const u = (2 * k) / N - 1,
        r = 1 - u * u,
        w = 0.034 + 0.006 * smile - 0.01 * round
      const corner = (0.003 + smile * 0.008) * u * u + 0.0014 * u
      const peak = 0.002 * Math.exp(-((abs(u) - 0.26) ** 2) / 0.036)
      const y = corner + r * (sound * 0.004 + 0.001)
      const gap = r * (0.0016 + 0.017 * sound)
      const ys = [
        y + 0.009 * r,
        y + (0.004 + peak) * r,
        y + 0.0004 * r,
        y,
        y - gap * 0.035,
        y - gap * 0.26,
        y - gap * 0.28,
        y - gap * 0.69,
        y - gap * 0.83,
        y - gap,
        y - gap - 0.002 * r,
        y - gap - 0.006 * r,
        y - gap - 0.01 * r,
      ]
      const depth = [
        -0.004, 0.003, 0.005, 0.004, 0.004, 0.004, 0.004, 0.004, 0.004, 0.004, 0.006, 0.004, -0.004,
      ]
      for (let j = 0; j < rows.length; j++) {
        const z = 0.139 + 0.251 * ys[j] - u * u * 0.006 + 0.003 * round * r + depth[j] * r
        pos.setXYZ(j * (N + 1) + k, w * u, ys[j], z)
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
  articulate(0, 0.12, 0)
  return { mouth, articulate }
}
// Keep the specular shape narrow on hair, soft on skin. The face masks
// are baked once so the shadows follow the head during dialogue.
const faces = new WeakMap()
function faceFinish(base) {
  if (!faces.has(base)) {
    const m = base.clone()
    m.customProgramCacheKey = () => 'portrait'
    m.onBeforeCompile = (shader) => {
      base.onBeforeCompile(shader)
      shader.vertexShader =
        'attribute vec2 complexion;varying vec2 maskLight;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n maskLight=complexion;',
        )
      shader.fragmentShader =
        'varying vec2 maskLight;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec3 eyeDir=normalize(vViewPosition);
        float rim=1.-max(0.,dot(eyeDir,normal));
        vec3 toward=normalize(vec3(.47,.72,.48));
        float roll=dot(normal,toward);
        float sheen=smoothstep(.86,1.,1.-abs(roll-.61));
        float hairStrength=maskLight.y;
        float bounce=maskLight.x;
        float tone=min(1.,.24+dot(outgoingLight,vec3(1.6,1.8,1.46)));
        outgoingLight+=tone*(bounce*(vec3(.105,.06,.035)*pow(max(roll,0.),15.)+vec3(.13,.049,.035)*rim*rim)
          +hairStrength*vec3(.19,.117,.1)*(sheen*.52+.67*rim*rim));
        #include <opaque_fragment>
      `,
        )
    }
    faces.set(base, m)
  }
  return faces.get(base)
}

export function complexion(base, s, hair) {
  const tint = new T.Color(s),
    locks = new T.Color(hair)
  for (const o of base.children) {
    const { position: p, color: c } = o.geometry.attributes
    const mask = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
    o.geometry.setAttribute('complexion', mask)
    o.material = faceFinish(o.material)
    for (let j = 0; j < p.count; j++) {
      if (abs(c.getX(j) - locks.r) < 0.002 && abs(c.getY(j) - locks.g) < 0.002) {
        mask.setY(j, 0.68 + 0.32 * sin(382 * p.getX(j) + sin(28 * p.getY(j))))
      }
      if (abs(c.getX(j) - tint.r) > 0.001 || abs(c.getY(j) - tint.g) > 0.001) continue
      mask.setX(j, 1)
      if (p.getZ(j) < 0.056) continue
      const x = abs(p.getX(j)),
        y = p.getY(j)
      const cheek = Math.exp(-(((x - 0.084) / 0.043) ** 2 + ((y + 0.043) / 0.035) ** 2))
      const socket = Math.exp(-(((x - 0.063) / 0.05) ** 2 + ((y - 0.019) / 0.032) ** 2))
      const fringe = T.MathUtils.smoothstep(y, 0.044, 0.105)
      const underLip = Math.exp(-((x / 0.035) ** 2 + ((y + 0.113) / 0.01) ** 2))
      const a = 1.01 + 0.11 * cos(17 * x) - 0.34 * socket - 0.21 * fringe - 0.18 * underLip
      c.setXYZ(j, tint.r * (a + cheek * 0.33), tint.g * (a - cheek * 0.147), tint.b * (a - cheek * 0.026))
    }
  }
}
