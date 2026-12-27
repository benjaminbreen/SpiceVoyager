import { treeShader, plantShader, bendPlane } from './plantMotion.js'
import { breeze, bluster } from './ground.js'
import { margins } from './strandPlants.js'
import * as T from 'three'
import { rng } from './world.js'
import { vegetation, gardenBeds } from './field.js'
import { handheld } from './mesh.js'
import { receiveSun } from './goaLight.js'
import { spray } from './botanicalAtlas.js'
const { sin, cos, PI, sqrt, floor } = Math
const TAU = 2 * PI

// Draw one branch cluster. Paint the lower branches first, with a second,
// brighter set of leaves along the sunward edge of each spray.
function brush(draw, premultiplyAlpha = false) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  draw(canvas.getContext('2d'), rng(724))
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.premultiplyAlpha = premultiplyAlpha
  return tex
}
const broad = (c, R) => spray(c, R, 384, ['#173f2a', '#245a30', '#3b7a35', '#5f9a3d', '#8cba4a', '#b7d463'])
function feather(c, R) {
  for (let j = 0; j < 58; j++) {
    const p = j / 58,
      x = 6 + 364 * p
    for (const side of [-1, 1]) {
      const len = (0.69 + R() * 0.31) * 176 * sin(PI * p) ** 0.64
      const dx = Math.min(len * (0.17 + 0.48 * p) + R() * 10, 381 - x)
      const k = side * len
      const ink = c.createLinearGradient(x, 192, x + dx, 192 + k)
      ink.addColorStop(0, side === 1 ? '#306537' : '#356c36')
      ink.addColorStop(0.57, R() < 0.38 ? '#538b39' : '#79a43b')
      ink.addColorStop(1, R() < 0.21 ? '#d5b045' : '#a6c74a')
      c.fillStyle = ink
      c.beginPath()
      c.moveTo(x, 192)
      c.quadraticCurveTo(x + dx * 0.25, 192 + k * 0.78, x + dx, 192 + k)
      c.quadraticCurveTo(x + dx * 0.29 + 6, 192 + k * 0.71, x + 6, 192)
      c.fill()
    }
  }
  c.fillStyle = '#b2ae4a'
  c.fillRect(0, 190, 381, 4)
}

// The pleated palmyra fan has a bare petiole and an entire centre.
function pleats(c, R) {
  c.fillStyle = '#858c37'
  c.fillRect(0, 187, 160, 10)
  for (let i = -14; i < 15; i++) {
    const a = i * 0.088
    const r = (0.87 + 0.13 * R()) * Math.min(183 / Math.max(0.1, Math.abs(sin(a))), 212)
    for (const side of [-1, 1]) {
      c.fillStyle = side > 0 ? (i % 3 ? '#589040' : '#77943b') : i % 4 ? '#275539' : '#38693c'
      c.beginPath()
      c.moveTo(126, 192)
      c.lineTo(126 + r * cos(a), 192 + r * sin(a))
      c.lineTo(126 + 0.66 * r * cos(a + side * 0.052), 192 + 0.66 * r * sin(a + side * 0.052))
      c.fill()
    }
  }
}
function palmShape(fan, distant = false) {
  const pos = [],
    uv = [],
    col = [],
    idx = []
  const count = distant ? 4 : handheld ? 7 : fan ? 15 : 14
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i,
      l = fan ? 2.04 : 3.01 + 0.52 * sin(i * 1.68),
      s = sin(a),
      c = cos(a)
    const fall = (i + 0.35) / count
    const steps = distant ? 1 : handheld ? 2 : fan ? 3 : 5
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        base = pos.length / 3
      const rise = fan
        ? t * (2.4 - 3 * fall) - 0.37 * t * t
        : t * (4.13 - 1.85 * fall) - t * t * (2.45 + 2.39 * fall)
      for (const k of [-1, 1]) {
        const w = k * (fan ? 1.13 : 0.68)
        const twist = w * (0.28 * cos(3.65 * i) + 0.23 * t * sin(i))
        pos.push(c * t * l - s * w, rise + twist, s * t * l + c * w)
        uv.push(t, k === 1 ? 1 : 0)
        const f = (0.55 + 0.73 * t) * (1.36 - 0.72 * fall)
        col.push(f * (0.93 + 0.36 * fall), f, f * (1.19 - 0.22 * fall))
      }
      if (j) idx.push(base - 2, base - 1, base, base, base - 1, base + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// Many small sprays of leaves set about a handful of rounded boughs. Each
// spray takes its light from the shape of the whole crown and not from its own
// flat card, so a tree is bright on top and on the sunward side, and deep green
// within. Returns the corners, the normal and the brightness of each.
export function sprays(R, tips, count, size, flat = 1) {
  const heart = [0, 1, 2].map((k) => tips.reduce((sum, q) => sum + q.p[k], 0) / tips.length)
  const unit = (v) => {
    const l = Math.hypot(...v) || 1
    return v.map((n) => n / l)
  }
  const across = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const any = () => [R() - 0.5, R() - 0.5, R() - 0.5]
  const out = []
  for (const tip of tips) {
    const start = R() * TAU
    for (let j = 0; j < count; j++) {
      const y = 1 - (2 * (j + 0.5)) / count,
        c = sqrt(1 - y * y),
        a = start + j * 2.39996
      const way = [c * cos(a), y, c * sin(a)]
      const p = way.map((n, k) => tip.p[k] + n * tip.r * (k === 1 ? 0.8 * flat : 0.8))
      // Leave out what the next bough would hide.
      if (tips.some((q) => q !== tip && Math.hypot(...p.map((n, k) => n - q.p[k])) < q.r * 0.72)) continue
      const from = p.map((n, k) => n - heart[k])
      const face = unit(way.map((n, k) => n + 1.15 * any()[k] + (k === 1 ? 0.2 : 0)))
      const side = unit(across(face, any())),
        up = across(face, side),
        half = (tip.r * size * (0.87 + 0.3 * R())) / 2
      const normal = unit(unit(from).map((n, k) => 0.75 * n + 0.45 * way[k] + (k === 1 ? 0.28 : 0)))
      const open = Math.min(1, Math.max(0, 0.5 + 0.5 * normal[1] + 0.22 * way[1]))
      out.push({
        corners: [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([u, v]) => p.map((n, k) => n + half * (u * side[k] + v * up[k]))),
        normal,
        light: (0.4 + 0.72 * open) * (0.9 + 0.2 * R()),
      })
    }
  }
  return out
}
// Leaves let some of the sun through, and glow when it is behind them. A
// picture of leaves thins out as it shrinks, so it is filled in again far off.
// The picture must be loaded with premultiplied alpha, or its edges turn pale.
// `leafy` says how much of this a point has, and `card` whether it lies on a
// flat spray, which must vanish when seen edge on. Both are shader expressions.
export function leafLight(shader, leafy = '1.', card = '') {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <map_fragment>',
      `
    #ifdef USE_MAP
      vec4 leafTexel=texture2D(map,vMapUv);
      leafTexel.rgb/=max(.3,leafTexel.a);
      vec2 leafSpan=fwidth(vMapUv)*vec2(textureSize(map,0));
      leafTexel.a*=1.+.24*max(0.,log2(max(1.,max(leafSpan.x,leafSpan.y))));
      ${
        card &&
        `if(${card}){
        vec3 flatWay=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        leafTexel.a*=smoothstep(.06,.34,abs(dot(flatWay,normalize(vViewPosition))));
      }`
      }
      diffuseColor*=leafTexel;
    #endif`,
    )
    .replace(
      '#include <lights_lambert_pars_fragment>',
      `
    #include <lights_lambert_pars_fragment>
    float leafShare;
    void RE_Direct_Leaf(const in IncidentLight directLight,const in vec3 at,const in vec3 facing,const in vec3 eye,const in vec3 coat,const in LambertMaterial material,inout ReflectedLight reflectedLight){
      RE_Direct_Lambert(directLight,at,facing,eye,coat,material,reflectedLight);
      float through=pow(max(0.,-dot(eye,directLight.direction)),5.);
      reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*vec3(1.15,1.15,.42)*RECIPROCAL_PI*(.13+1.1*through)*leafShare;
    }
    #undef RE_Direct
    #define RE_Direct RE_Direct_Leaf`,
    )
    .replace('#include <lights_fragment_begin>', `leafShare=${leafy};\n#include <lights_fragment_begin>`)
}
const BARK = new T.Color(0x8a6044)
// A broad tree: its trunk and forks, and the crown they carry. The far one has
// a few large sprays where the near one has many.
function broadTree(dry, far) {
  const R = rng(dry ? 611 : 397),
    high = dry ? 2.9 : 5.5
  const tips = [{ p: [0.1, high + (dry ? 0.55 : 1.35), -0.1], r: dry ? 1.5 : 2 }]
  const n = handheld ? 4 : 6
  for (let j = 0; j < n; j++) {
    const a = (j / n) * TAU + R() * 0.5,
      d = (dry ? 1.95 : 2.15) * (0.86 + 0.3 * R())
    tips.push({
      p: [d * cos(a), high + (R() - 0.45) * (dry ? 0.35 : 1.1), d * sin(a)],
      r: (dry ? 1.3 : 1.7) * (0.85 + 0.3 * R()),
    })
  }
  const pos = [],
    normal = [],
    uv = [],
    col = [],
    idx = []
  const [count, size] = handheld ? [3, 2.05] : far ? [4, 1.85] : [9, 1.34]
  const set = sprays(R, tips, count, size, dry ? 0.5 : 1)
  for (const q of set) {
    const base = pos.length / 3,
      turn = floor(R() * 4)
    q.corners.forEach((p, k) => {
      pos.push(...p)
      normal.push(...q.normal)
      const c = (k + turn) % 4,
        l = q.light * (far ? 0.88 : 1)
      uv.push(c === 1 || c === 2 ? 1 : 0, c > 1 ? 1 : 0)
      col.push(l ** 1.2, l, l ** 0.82)
    })
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const leafy = pos.length / 3
  // The trunk leans a little and forks below the crown. It is part of the same
  // shape, so that a stand of trees is drawn in one go. Its shadow is cut from
  // the crown's picture, which is solid in the middle.
  const fork = [0.12, high * (dry ? 0.42 : 0.5), -0.06]
  const limb = (a, b, r, s, sides, from, to) => {
    const base = pos.length / 3
    for (let j = 0; j < sides; j++) {
      const t = (j / sides) * TAU,
        q = base + 2 * j,
        e = base + 2 * ((j + 1) % sides)
      for (const [p, girth, l] of [
        [a, r, from],
        [b, s, to],
      ]) {
        pos.push(p[0] + girth * cos(t), p[1], p[2] + girth * sin(t))
        normal.push(cos(t), 0, sin(t))
        uv.push(0.5, 0.5)
        col.push(BARK.r * l, BARK.g * l, BARK.b * l)
      }
      idx.push(q, q + 1, e + 1, q, e + 1, e)
    }
  }
  const girth = dry ? 0.2 : 0.33,
    top = [tips[0].p[0], high, tips[0].p[2]]
  // Phones have a budget of triangles, so one tapering trunk has to do there.
  if (handheld) limb([0, -0.5, 0], top, girth * 1.3, girth * 0.35, 3, 0.9, 0.5)
  else {
    const sides = far ? 3 : 5
    limb([0, -0.5, 0], [0.05, 0.5, 0], girth * 1.5, girth, sides, 0.8, 1)
    limb([0.05, 0.5, 0], fork, girth, girth * 0.72, sides, 1, 0.8)
    if (far) limb(fork, top, girth * 0.72, girth * 0.3, 3, 0.8, 0.45)
    else
      for (const q of tips.slice(1)) {
        const end = q.p.map((n, k) => fork[k] + (n - fork[k]) * 0.86)
        limb(fork, end, girth * 0.5, girth * 0.16, 3, 0.8, 0.45)
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setAttribute('leafy', new T.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(1, 0, leafy), 1))
  g.setIndex(idx)
  return g
}
// Near trees are drawn in full. The choice is made as a stand is drawn, and
// counts from the next picture. Phones have one kind.
const nearer = new T.Vector3()
function thin(mesh, near, far) {
  if (handheld) return
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const { center, radius } = mesh.boundingSphere
    mesh.geometry = nearer.copy(center).distanceTo(camera.position) - radius < 58 ? near : far
  }
}
function broadTrees(root, list, i, district) {
  const dry = i === 2,
    near = broadTree(dry, false),
    far = handheld ? near : broadTree(dry, true)
  const mat = new T.MeshLambertMaterial({
    map: brush(broad, true),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.4,
    alphaToCoverage: !handheld,
  })
  mat.customProgramCacheKey = () => 'crown' + district
  mat.onBeforeCompile = (s) => {
    s.uniforms.windClock = breeze
    s.uniforms.bluster = bluster
    s.vertexShader =
      treeShader(s) +
      plantShader(s) +
      'uniform float windClock,bluster;attribute float leafy;varying float leaf;\n' +
      s.vertexShader
        .replace(
          '#include <color_vertex>',
          '#include <color_vertex>\n leaf=leafy;if(leafy<.5)vColor.rgb=color.rgb;',
        )
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      vec2 stand=instanceMatrix[3].xz;
      if(shakeCount>0) transformed+=localBend(shiver(stand,(instanceMatrix*vec4(position,1.)).xyz,leafy,.1));
      // For a young bush bend the stem with its crown, keeping the foot fixed.
      if(instanceMatrix[1].y<.4){
        vec3 shift=partLeaves(instanceMatrix[3].xyz+vec3(0.,1.,0.),1.26);
        float give=smoothstep(.28,5.,position.y);
        transformed.x+=give*3.5*dot(shift.xz,instanceMatrix[0].xz)/instanceMatrix[1].y;
        transformed.z+=give*3.5*dot(shift.xz,instanceMatrix[2].xz)/instanceMatrix[1].y;
        transformed.y+=give*1.68*shift.y;
      }
      float gustOf=windClock*1.5+dot(stand,vec2(.31,.43));
      float loose=bluster*(smoothstep(1.4,6.,position.y)*.05+.012*length(position.xz));
      transformed.xz+=loose*(vec2(1.,.55)*(sin(gustOf)+.5*sin(gustOf*2.3+1.))+.8*sin(windClock*2.9+position.zx*1.7+stand));
    `,
        )
    s.fragmentShader =
      'varying float leaf;\n' +
      s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal*=faceDirection;',
      )
    leafLight(s, 'leaf', 'leaf>.5')
    s.fragmentShader = s.fragmentShader.replace(
      'diffuseColor*=leafTexel;',
      'if(leaf>.5)diffuseColor*=leafTexel;',
    )
    if (!district) receiveSun(s, 1.85)
  }
  // Small stands let the near ones differ from the far. Phones have only one
  // kind, so there a few large stands are cheaper.
  const cells = new Map(),
    wide = handheld ? 158 : district ? 84 : 118
  for (const item of list) {
    const key = floor(item.u / wide) * 64 + floor(item.v / wide)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(item)
  }
  for (const items of cells.values()) {
    const stand = new T.InstancedMesh(near, mat, items.length),
      R = rng(315),
      o = new T.Object3D(),
      tint = new T.Color()
    items.forEach((p, j) => {
      const s = p.scale
      o.position.set(p.x, p.y - 0.1, p.z)
      o.rotation.set(0.05 * sin(p.rot * 3), p.rot, 0.05 * cos(p.rot * 5), 'YXZ')
      o.scale.set(s * (0.9 + 0.22 * R()), s * (0.88 + 0.24 * R()), s * (0.9 + 0.22 * R()))
      o.updateMatrix()
      stand.setMatrixAt(j, o.matrix)
      if (dry) tint.setRGB(1.14 + R() * 0.44, 0.74 + R() * 0.23, 0.72 + R() * 0.42)
      else tint.setRGB(0.74 + R() * 0.62, 0.82 + R() * 0.32, 0.76 + R() * 0.5)
      stand.setColorAt(j, tint)
    })
    stand.userData.soft = true
    if (district) stand.castShadow = stand.receiveShadow = true
    stand.computeBoundingSphere()
    thin(stand, near, far)
    root.add(stand)
  }
}

export function trees(root, list, palm, i, district = false) {
  if (!list.length) return
  if (!palm) return broadTrees(root, list, i, district)
  const fan = list[0].type === 'palmyra'
  const mat = new T.MeshLambertMaterial({
    map: brush(fan ? pleats : feather, true),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.31,
    alphaToCoverage: !handheld,
  })
  mat.customProgramCacheKey = () => 'orchard' + i + fan
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <defaultnormal_vertex>',
      `
    #include <defaultnormal_vertex>
    transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);
    `,
    )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
    #include <normal_fragment_begin>
    normal*=faceDirection;
    `,
    )
    s.uniforms.windClock = breeze
    s.uniforms.bluster = bluster
    s.vertexShader =
      treeShader(s) +
      'uniform float windClock,bluster;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 base=instanceMatrix[3].xz;
      if(shakeCount>0){
        vec2 bottom=base-instanceMatrix[0].xz*${fan || i === 2 ? '.13' : '1.03'};
        transformed+=localBend(shiver(bottom,(instanceMatrix*vec4(position,1.)).xyz,uv.x,.12));
      }
      float feel=windClock*1.9+dot(base,vec2(.43,.55));
      float sway=bluster*(sin(feel)+.48*sin(feel*2.51+position.x+position.z));
      transformed.y+=uv.x*uv.x*(.147*sway+.036*sin(feel*4.+position.z));
      transformed.x+=.102*bluster*sin(feel)*uv.x;
    `,
      )
    leafLight(s)
    if (!district) receiveSun(s, 1.85)
  }
  const leaf = palmShape(fan)
  const farLeaf = handheld && !district ? palmShape(fan, true) : null
  const trunk = new T.CylinderGeometry(0.13, 0.218, 1, handheld ? 3 : 5, 1, true)
  const bark = new T.MeshLambertMaterial({ color: 0x805239 })
  bark.onBeforeCompile = (s) => {
    s.vertexShader =
      treeShader(s) +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      if(shakeCount>0){
        vec2 bottom=instanceMatrix[3].xz-.445*instanceMatrix[1].xz;
        transformed+=localBend(shiver(bottom,(instanceMatrix*vec4(position,1.)).xyz,0.,.12));
      }
    `,
      )
  }
  const cells = new Map()
  for (const item of list) {
    const key = floor(item.u / 158) * 32 + floor(item.v / 158)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(item)
  }
  for (const items of cells.values()) {
    const crowns = new T.InstancedMesh(leaf, mat, items.length)
    const stems = new T.InstancedMesh(trunk, bark, items.length)
    const R = rng(315),
      o = new T.Object3D()
    items.forEach((p, j) => {
      const s = p.scale
      const h = p.type === 'coconut' ? 6.38 : 7.12
      const lean = p.type === 'coconut' ? 1.03 : 0.13
      const x = p.x + lean * s * cos(p.rot),
        z = p.z - lean * s * sin(p.rot)
      o.position.set((p.x + x) / 2, p.y + (h / 2 - 0.38) * s, (p.z + z) / 2)
      o.rotation.set(0, p.rot, -Math.atan2(lean, h), 'YXZ')
      o.scale.set(s, (h + 0.86) * s, s)
      o.updateMatrix()
      stems.setMatrixAt(j, o.matrix)
      const tint = new T.Color().setRGB(0.58 + R() * 0.82, 0.67 + R() * 0.43, 0.69 + R() * 0.76)
      o.position.set(x, p.y + h * s, z)
      o.rotation.set(0.12, p.rot, 0.11, 'YXZ')
      o.scale.setScalar(s)
      o.updateMatrix()
      crowns.setMatrixAt(j, o.matrix)
      crowns.setColorAt(j, tint)
    })
    if (district) {
      stems.castShadow = crowns.castShadow = true
    }
    if (farLeaf) {
      crowns.computeBoundingSphere()
      crowns.userData.canopy = { leaf, farLeaf }
    }
    stems.userData.soft = crowns.userData.soft = true
    root.add(stems, crowns)
  }
}
export function groves(i) {
  const root = new T.Group()
  const plants = vegetation(i)
  trees(
    root,
    plants.filter((p) => p.type === 'mango' || p.type === 'kandi' || p.type === 'babul'),
    false,
    i,
  )
  for (const type of ['coconut', 'palmyra'])
    trees(
      root,
      plants.filter((p) => p.type === type),
      true,
      i,
    )
  if (i === 1) gardens(root)
  if (!handheld || i !== 1) root.add(margins(i))
  return root
}

function gardens(root) {
  const R = rng(3232)
  const plants = handheld ? gardenBeds().filter((p) => !p.extra) : gardenBeds()
  const flowers = brush((c, r) => {
    broad(c, r)
    for (let k = 0; k < 52; k++) {
      const x = (r() - 0.5) * 248,
        y = (r() - 0.5) * 216
      if (x * x + y * y > 15500) continue
      for (let j = 0; j < 6; j++) {
        c.fillStyle = ['#b63c26', '#ed5427', '#ef852f', '#fbb442'][j % 4]
        c.beginPath()
        c.ellipse(192 + x + r() * 19, 159 + y + r() * 19, 7, 4.7, r() * PI, 0, TAU)
        c.fill()
      }
    }
  })
  const mat = new T.MeshLambertMaterial({ map: flowers, alphaTest: 0.44, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      plantShader(s) +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + bendPlane)
    receiveSun(s, 1.34)
  }
  const n = handheld ? 2 : 3
  const beds = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, plants.length * n)
  const o = new T.Object3D()
  for (const [j, p] of plants.entries()) {
    const hue = R()
    const color = new T.Color().setRGB(hue < 0.27 ? 1.15 : 0.37, 0.82 + R() * 0.62, 0.66)
    const a = TAU * R()
    for (let k = 0; k < n; k++) {
      o.position.set(p.x, p.y + p.s * (k === 2 ? 0.52 : 0.278), p.z)
      o.rotation.set(k === 2 ? -1.46 : -0.47, a + 1.57 * k, 0.17, 'YXZ')
      o.scale.set(p.s * 1.41, p.s * (k === 2 ? 1.13 : 0.975), 1)
      o.updateMatrix()
      beds.setMatrixAt(j * n + k, o.matrix)
      beds.setColorAt(j * n + k, color)
    }
  }
  root.add(beds)
}
