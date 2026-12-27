import { rustlingGrass } from './plantContact.js'
import { treeShader, plantShader } from './plantMotion.js'
import { riverWork } from './riverWork.js'
import { cottage, farmGround } from './farmstead.js'
import { cultivate } from './cultivation.js'
import { harbourCloth } from './harbourCloth.js'
import { watersideWall, landingWorks, ferryHouse, quayEdge, pierRail } from './waterside.js'
import { stands } from './solids.js'
import { sandBank, strandHeight } from './tide.js'
import { portRoof } from './roofline.js'
import { shutters } from './joinery.js'
import { stall, planter } from './bazaar.js'
import { relief, soilHeight } from './habitat.js'
import { marketWear, roadFinish } from './roadSurface.js'
import { neighbour } from './neighbours.js'
import * as T from 'three'
import { swatch, handheld, age, finish, woven } from './mesh.js'
import { proud } from './proud.js'
import { trees } from './groves.js'
import { caveMouth } from './caveMouth.js'
import { grasses } from './strandPlants.js'
import { rng } from './world.js'
import { mount, recordPart } from './fittings.js'
import { reefs } from './trade.js'
import { skin, dress, acrossLanes, pier, soil, pitch } from './streetArt.js'
import { lampGlow, wickTime } from './lamplight.js'
import { landmarkArt, kit, church1679, drawbridge, volcano, watchtower, townwall } from './landmarkArt.js'
const { cos, sin, PI, abs, min, max, hypot, round } = Math
const linen = '#fff1cd',
  teak = '#6e4a33',
  ink = '#311f20',
  red = '#a43a26'
const tint = (c, v) => new T.Color(c).multiplyScalar(v)
const materials = new Map()
// The pictures are brighter than old timber, coral stone or fired clay. Keep
// this much of their colour, and tint what is left.
const grade = {
  teak: [0.4, 1.85, 1.5, 1.15],
  masonry: [0.42, 1.1, 1.03, 0.92],
  tile: [0.76, 1.04, 0.98, 0.92],
  plaster: [0.78, 1.04, 1.02, 0.98],
  thatch: [0.72, 1.06, 1, 0.88],
}
// How deep the joints and courses are cut, in metres.
const cutDepth = {
  masonry: 0.035,
  tile: 0.05,
  plaster: 0.014,
  teak: 0.012,
  cane: 0.012,
  linen: 0.004,
  canvas: 0.0015,
}
// Each batch owns a stretch of street. Reuse the existing seamless materials
// across the whole port. Recesses and overhanging roofs cast real shadows.
function paint(key) {
  if (materials.has(key)) return materials.get(key)
  if (key === 'glaze' || key === 'brass') return finish(key)
  const map = ['lattice', 'panels', 'blinds'].includes(key)
    ? shutters(key)
    : key && key !== 'wash' && key !== 'crop'
      ? swatch(key)
      : null
  const m = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide })
  // Surfaces of one kind share a shader and differ only in their numbers. Each
  // new shader makes the player wait as they come into port.
  let kind = 'plain'
  if (key === 'crop') {
    kind = key
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        treeShader(shader) +
        plantShader(shader) +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          if(shakeCount>0) transformed+=shiver(position.xz,position,.87,2.17);
          transformed+=partLeaves(position,1.)*.31;
          `,
        )
    }
  }
  if (key === 'rock') {
    kind = key
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        'varying vec3 rockPos;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nrockPos=position;')
      s.fragmentShader =
        'varying vec3 rockPos;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        float layer=rockPos.y*1.68+.68*sin(rockPos.x*.51+rockPos.z*.18)+.44*diffuseColor.r;
        float band=sin(layer*2.37)+.32*cos(layer*5.3);
        float split=smoothstep(.74,1.19,band)*(1.-smoothstep(.1,.74,fwidth(layer)));
        diffuseColor.rgb*=vec3(1.31,1.54,1.63)*(.89+.16*sin(layer*.39)-.21*split);
      `,
        )
    }
  }
  if (key === 'thatch') {
    kind = key
    // V follows the slope. Slightly irregular overlapping courses and bindings.
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
       float row=vMapUv.y+.033*sin(vMapUv.x*16.)+.022*sin(vMapUv.x*53.);
       float band=fract(row);
       float cut=smoothstep(.0,.15,band)*(1.-smoothstep(.86,1.,band));
       float keep=1.-smoothstep(.08,.42,fwidth(row));
       vec2 uv=vec2(vMapUv.x+.41*floor(row),band);
       vec4 blades=textureGrad(map,uv,dFdx(vMapUv),dFdy(vMapUv));
       diffuseColor.rgb*=mix(vec3(.58,.45,.34),blades.rgb*(.89+.28*cut),keep);
      `,
      )
    }
  }
  if (key === 'wash') {
    kind = key
    // Limewash: cloudy coats, rain streaks and a splashed foot.
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 facade;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfacade=position;')
      shader.fragmentShader =
        `varying vec3 facade;
        float dab(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        float coat(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(dab(i),dab(i+vec2(1.,0.)),f.x),mix(dab(i+vec2(0.,1.)),dab(i+vec2(1.,1.)),f.x),f.y);}
        ` +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
        vec2 xy=vec2(facade.x*1.03+facade.z,facade.y-1.34);
        float cloud=.62*coat(xy*vec2(.62,.48))+.38*coat(xy*vec2(2.3,1.7)+7.);
        float grain=coat(xy*vec2(21.,16.));
        float run=coat(vec2(xy.x*3.7,xy.y*.16))*smoothstep(.4,3.2,xy.y);
        float foot=1.-smoothstep(.04,.62+.8*cloud,xy.y);
        diffuseColor.rgb*=.9+.15*cloud+.05*(grain-.5);
        diffuseColor.rgb*=1.-.17*smoothstep(.62,.95,run);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.62,.5),.72*foot);
      `,
        )
    }
  }
  if (key === 'plaster' || key === 'teak' || key === 'masonry' || key === 'tile') {
    kind = key === 'teak' ? key : 'facade'
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 facade;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfacade=position;')
      shader.fragmentShader =
        'varying vec3 facade;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        vec2 xy=vec2(facade.x+facade.z,facade.y-1.34);
        float patina=texture2D(map,vMapUv*2.68+vec2(.045,.32)).r;
        float wet=1.-smoothstep(.06,.87+.34*sin(xy.x*2.)+.11*sin(xy.x*9.),xy.y);
        float edge=smoothstep(2.7,3.54,mod(xy.y,3.49));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.59,.51,.49),wet);
        diffuseColor.rgb*=.92+.27*patina-.185*edge;
        ${
          key === 'teak'
            ? `float board=fract(xy.y*4.5);
        float joint=smoothstep(.014,.049,min(board,1.-board));
        float keep=1.-smoothstep(.05,.53,fwidth(xy.y*4.5));
        ${handheld ? '' : '// A post or a beam is one piece.\n        if(vTrim.z>0.&&min(vTrim.z,vTrim.w)<.6)keep=0.;'}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33,.54,.13))),.21)*vec3(1.11,1.34,1.49);
        diffuseColor.rgb*=1.-keep*(1.-joint)*.47;`
            : ''
        }
      `,
        )
    }
  }
  if (map && ['lattice', 'panels', 'blinds'].includes(key)) {
    // Four vertices belong to a single face. Key by the face so the two
    // halves of a shutter always light at the same moment.
    const strength = { value: { lattice: 1.5, blinds: 1.15, panels: 0.5 }[key] }
    kind = 'slats'
    m.onBeforeCompile = (shader) => {
      shader.uniforms.lampGlow = lampGlow
      shader.uniforms.wickTime = wickTime
      shader.uniforms.strength = strength
      shader.vertexShader =
        'flat varying float own;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nown=fract(float(gl_VertexID / 4)*.618034);',
        )
      shader.fragmentShader =
        'flat varying float own;uniform float lampGlow,strength,wickTime;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
        float slit=1.-smoothstep(.02,.3,dot(texture2D(map,vMapUv).rgb,vec3(.33)));
        float home=smoothstep(own*1.35,own*1.35+.12,lampGlow);
        float flick=.94+.048*sin(7.3*wickTime+31.*own)+.023*cos(12.1*wickTime+11.*own);
        totalEmissiveRadiance+=vec3(1.,.4,.114)*home*(.09+slit)*strength*flick;
      `,
        )
    }
  }
  if (!handheld && (cutDepth[key] || woven.has(key))) {
    m.bumpMap = map
    m.bumpScale = cutDepth[key] ?? 0.003
  }
  const own = m.onBeforeCompile,
    kept = { value: new T.Vector4(...(grade[key] ?? [1, 1, 1, 1])) },
    rub = { value: woven.has(key) ? 0 : 1 }
  m.onBeforeCompile = (shader) => {
    own.call(m, shader)
    Object.assign(shader.uniforms, { kept, rub })
    shader.fragmentShader =
      'uniform vec4 kept;uniform float rub;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb=mix(dot(diffuseColor.rgb,vec3(.33,.54,.13))*kept.yzw,diffuseColor.rgb,kept.x);`,
      )
    age(shader, 'rub')
  }
  m.customProgramCacheKey = () => 'port-' + kind
  materials.set(key, m)
  return m
}
// Faces drawn as part of one turned thing share their corners' light, so a pot
// of twelve sides looks round. A sharp edge, such as a rim, stays sharp.
function smooth(geo, turns) {
  const at = geo.attributes.position.array,
    normal = geo.attributes.normal.array,
    flat = normal.slice()
  for (let f = 0; f < turns.length;) {
    let end = f + 1
    while (end < turns.length && turns[end] === turns[f]) end++
    if (turns[f]) {
      const corners = new Map()
      for (let v = f * 4; v < end * 4; v++) {
        const key = [0, 1, 2].reduce((n, k) => n * 4099 + round(at[v * 3 + k] * 400), 0)
        if (!corners.has(key)) corners.set(key, [])
        corners.get(key).push(v * 3)
      }
      for (const list of corners.values())
        for (const v of list) {
          let x = 0,
            y = 0,
            z = 0
          for (const w of list)
            if (flat[v] * flat[w] + flat[v + 1] * flat[w + 1] + flat[v + 2] * flat[w + 2] > 0.44) {
              x += flat[w]
              y += flat[w + 1]
              z += flat[w + 2]
            }
          const l = hypot(x, y, z)
          if (l) normal.set([x / l, y / l, z / l], v)
        }
    }
    f = end
  }
}
const apart = (a, b) => hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
export function mason(root) {
  const bins = new Map()
  let moving,
    growing = false
  let cell = '',
    turn = 0,
    turns = 0,
    // Things are darker towards the ground they stand on.
    waist = 0,
    low = 1,
    high = 1
  const turned =
    (draw) =>
    (...how) => {
      const before = turn
      turn = ++turns
      draw(...how)
      turn = before
    }
  // `rim` marks a face whose four sides are true corners (1) or a frame it is
  // sunk within (-1). See age() in mesh.js.
  function face(c, a, b, d, e, mat = '', u = 1, v = 1, rim = 0) {
    const finish = mat
    if (handheld && (mat === 'glaze' || mat === 'brass')) mat = ''
    // The light version keeps the cut-outs at the far side of town, without
    // a separate draw of a handful of distant shutters in every district.
    if (
      handheld &&
      (mat === 'panels' || mat === 'lattice' || mat === 'blinds') &&
      (abs(a[0]) > 83 || abs(a[2]) > 83)
    ) {
      c = tint(c, 0.28)
      mat = ''
    }
    // Weaving is finer than masonry.
    if (mat === 'canvas') [u, v] = [u * 1.5, v * 2.5]
    else if (mat === 'cane' && rim) [u, v] = [u * 4, v * 4]
    const key = cell + mat
    if (!bins.has(key)) bins.set(key, { p: [], rgb: [], uv: [], tri: [], trim: [], turns: [], mat })
    const g = bins.get(key),
      j = g.p.length / 3
    // Orchard trunks have round footprints in the plant grid. The flat
    // faces in the render batch must not stop a stroke before it reaches them.
    if (growing && mat !== 'crop') {
      const runs = (g.groves ??= [])
      if (runs.at(-1)?.end === g.tri.length) runs.at(-1).end = g.tri.length + (e ? 6 : 3)
      else runs.push({ from: g.tri.length, end: g.tri.length + (e ? 6 : 3) })
    }
    if (moving) recordPart(moving, g)
    if (moving?.kind === 'leaf' || moving?.kind === 'hang' || finish !== mat) {
      const tags = (g.tags ??= new Map())
      tags.set(
        j,
        moving?.kind === 'leaf' || moving?.kind === 'hang' ? 'soft' : finish === 'brass' ? 'metal' : 'jar',
      )
    }
    const col = c.isColor ? c : new T.Color(c)
    for (const pt of [a, b, d, e ?? d]) {
      g.p.push(...pt)
      const f = (pt[1] < 1.61 ? 0.59 : 1) * (pt[1] > waist ? high : low)
      g.rgb.push(col.r * f, col.g * f, col.b * f)
    }
    g.turns.push(turn)
    const W = rim ? (apart(a, b) + apart(e, d)) / 2 : 0,
      H = rim ? apart(a, e) : 0,
      w = W * rim
    if (!handheld) g.trim.push(0, 0, w, H, W, 0, w, H, W, H, w, H, 0, H, w, H)
    const offset = mat === 'plaster' || mat === 'teak' ? Math.abs(a[0] * 0.073 + a[2] * 0.037) % 1.98 : 0
    if (mat === 'tile' || mat === 'thatch') {
      const axis = a[0] === b[0] ? 2 : 0
      const ratio = mat === 'thatch' ? 0.29 : 0.36
      for (const corner of [a, b, d, e ?? d])
        g.uv.push((corner[axis] - a[axis]) * ratio, corner === a || corner === b ? 0 : v)
    } else if (mat === 'teak' && w > 0 && W < 0.9 && H > W * 1.4) {
      // The grain runs the length of a post, as it does along a beam.
      const side = offset * 7.3
      g.uv.push(offset, side, offset, side + u, offset + v, side + u, offset + v, side)
    } else g.uv.push(offset, 0, offset + u, 0, offset + u, v, offset, v)
    g.tri.push(j, j + 1, j + 2)
    // Both halves end on the same corner, so a flat value covers the whole face.
    if (e) g.tri.push(j + 3, j, j + 2)
  }
  // Shade everything drawn by `draw` from its foot at y to its head at y + h.
  function standing(y, h, draw) {
    waist = y + h * 0.5
    low = h < 4 ? 0.8 : 0.9
    high = 1.05
    draw()
    low = high = 1
  }
  function box(c, x, y, z, w, h, l, mat = '') {
    const [px, py, pz] = proud(w, h, l, x + y * 3 + z * 7)
    w += 2 * px
    l += 2 * pz
    y -= py
    h += 2 * py
    const a = x - w / 2,
      b = x + w / 2,
      d = z - l / 2,
      e = z + l / 2,
      t = y + h
    const p = [a, y, d],
      q = [b, y, d],
      r = [b, y, e],
      s = [a, y, e],
      P = [a, t, d],
      Q = [b, t, d],
      R = [b, t, e],
      S = [a, t, e]
    standing(y, h, () => {
      face(c, p, q, Q, P, mat, w * 0.25, h * 0.28, 1)
      face(c, s, r, R, S, mat, w * 0.25, h * 0.28, 1)
      face(c, p, s, S, P, mat, l * 0.25, h * 0.28, 1)
      face(c, q, r, R, Q, mat, l * 0.25, h * 0.28, 1)
      face(c, P, Q, R, S, mat, w * 0.25, l * 0.25, 1)
      if (y > 1.6) face(c, p, q, r, s, mat, 1, 1, 1)
    })
  }
  const drum = turned((c, x, y, z, r, h, top = r, n = 12, mat = '') => {
    if (!handheld && n > 6 && Math.max(r, top) > 0.15) n = round(n * 1.6)
    const at = (j, y, r) => [x + cos((j * 2 * PI) / n) * r, y, z + sin((j * 2 * PI) / n) * r]
    for (let j = 0; j < n; j++) {
      const a = at(j, y + h, top),
        b = at(j + 1, y + h, top)
      face(c, at(j, y, r), at(j + 1, y, r), b, a, mat, 1, h * 0.26)
      if (top > 0) face(c, a, b, [x, y + h, z])
    }
  })
  function roof(c, x, y, z, w, d, h, hip = 0, mat = 'tile') {
    const lx = x - w / 2,
      rx = x + w / 2,
      f = z - d / 2,
      b = z + d / 2,
      l = [lx + hip, y + h, z],
      r = [rx - hip, y + h, z]
    const rise = mat === 'thatch' ? Math.round(Math.hypot(h, d * 0.5) * 2.7) : d * 0.22
    for (const k of [f, b]) face(c, [lx, y, k], [rx, y, k], r, l, mat, w * 0.3, rise)
    for (const [k, t] of [
      [lx, l],
      [rx, r],
    ])
      face(hip ? c : linen, [k, y, f], [k, y, b], t, null, hip ? mat : '', 1, rise)
    if (w > 5) {
      const trim = tint(c, 1.27)
      box(trim, x, y + h - 0.06, z, Math.max(0.21, w - 2 * hip + 0.21), 0.166, 0.216)
      if (!handheld)
        for (const [bx, end] of [
          [lx, l],
          [rx, r],
        ])
          for (const edge of [f, b]) {
            const t = 0.094
            face(
              trim,
              [bx - t, y + 0.036, edge],
              [bx + t, y + 0.036, edge],
              [end[0] + t, y + h + 0.055, z],
              [end[0] - t, y + h + 0.055, z],
            )
          }
    }
    box(tint(c, 0.68), x, y - 0.18, z, w, 0.2, d)
  }
  function spire(x, y, z, h, style) {
    const c = style === 'sand' ? '#d2ac70' : linen
    drum(c, x, y, z, h * 0.1, h * 0.7, h * 0.077, 8)
    drum(teak, x, y + h * 0.68, z, h * 0.1, h * 0.025, h * 0.11, 8)
    drum(c, x, y + h * 0.7, z, h * 0.065, h * 0.18, h * 0.06, 8)
    drum(style === 'sand' ? teak : '#38827a', x, y + h * 0.88, z, h * 0.077, h * 0.14, 0, 12)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      box(ink, x + 0.059 * h * cos(a), y + h * 0.75, z + 0.059 * h * sin(a), 0.33, 0.075 * h, 0.33)
    }
  }
  function arch(c, x, y, z, w, h, depth) {
    const r = w / 2
    for (let side of [-1, 1]) box(c, x + side * (r + 0.19), y, z, 0.38, h - r, depth)
    for (let j = 0; j < 10; j++) {
      const a = (PI * j) / 10,
        b = (PI * (j + 1)) / 10,
        at = (a, r, t) => [x + r * cos(a), y + h - w / 2 + r * sin(a), z + t * depth * 0.5]
      face(c, at(a, r, -1), at(b, r, -1), at(b, r + 0.42, -1), at(a, r + 0.42, -1))
      face(c, at(a, r, -1), at(b, r, -1), at(b, r, 1), at(a, r, 1))
    }
  }
  function flush() {
    for (const g of bins.values()) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(g.p, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(g.rgb, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(g.uv, 2))
      if (!handheld) geo.setAttribute('trim', new T.Float32BufferAttribute(g.trim, 4))
      geo.setIndex(g.tri)
      geo.computeVertexNormals()
      smooth(geo, g.turns)
      const m = new T.Mesh(geo, paint(g.mat))
      m.userData.finish = g.mat
      if (g.groves) m.userData.groves = g.groves
      if (g.tags) m.userData.faceTags = g.tags
      if (g.parts) for (const run of g.parts) run.position = geo.attributes.position
      m.receiveShadow = true
      m.castShadow = true
      // Standing corn parts for a walker.
      if (g.mat === 'crop') m.userData.soft = true
      root.add(m)
    }
    bins.clear()
  }
  return {
    face,
    box,
    drum,
    turned,
    standing,
    roof,
    spire,
    arch,
    flush,
    grove(draw) {
      growing = true
      draw()
      growing = false
    },
    mount(x, y, z, kind) {
      moving = kind ? mount(root, x, y, z, kind) : null
    },
    cell(x, z) {
      cell = Math.floor(x / 86) + '_' + Math.floor(z / 86) + '_'
    },
  }
}
function street(m, plan, b) {
  const { i, p } = plan,
    { box, face, roof, arch } = m,
    { x, z, w, d, floors, shade, type, side } = b
  const [tile, lime, paint, , leaf, stone] = p.palette
  const shape = portRoof(i, b, plan.country)
  const { timber, flat, cloth } = shape,
    dutch = i >= 10,
    carved = i === 7
  const raised = timber ? 1.42 : 0
  const [coat, grain] = skin(i, type)
  const wall = tint(coat, (i === 4 && grain === 'masonry' ? 1.45 : 0.88) + shade * 0.2)
  const top = shape.base
  const base = 1.33 + raised
  m.cell(x, z)
  if (timber && (!handheld || hypot(x, z) < 62)) {
    for (const end of [-1, 1]) {
      const v = z + end * (d * 0.5 - 0.39)
      for (let j = 1; j < 4; j++) {
        const u = x + (j - 2) * w * 0.227
        box(teak, u, 1.29, v, 0.22, 1.58, 0.23)
        for (const k of [-1, 1])
          face('#794532', [u, 1.49, v], [u + k * 0.99, 2.74, v], [u + k * 1.18, 2.74, v], [u, 1.25, v])
      }
      const u = x + end * (w * 0.5 + 0.036)
      for (let j = -1; j <= 1; j++) {
        const a = z + j * d * 0.266
        face(
          '#613c2e',
          [u, base + 1, a - 0.64],
          [u, base + 1, a + 0.64],
          [u, base + 2.6, a + 0.64],
          [u, base + 2.6, a - 0.64],
          'blinds',
        )
      }
    }
  }
  if (timber)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) box(teak, x + a * (w / 2 - 0.45), 1.31, z + b * (d / 2 - 0.39), 0.29, 1.65, 0.29)
  box(wall, x, base, z, w, top - base, d, timber ? 'teak' : grain)
  box(stone, x, base, z, w + 0.16, 0.45, d + 0.16, 'masonry')
  const color = type % 3 === 1 ? teak : paint
  const g = z + side * (d / 2 + 0.045)
  const simplified = handheld && (Math.hypot(x, z) > 74 || (plan.i === 7 && z > 42))
  const close =
    plan.country || plan.stops.some((q) => q.n < 3 && hypot(x - q.x, z - q.z) < (handheld ? 24 : 47))
  // The long back walls face the landing at Madras. Leave the street fronts
  // to dress(), which fits the porches, galleries and door surrounds.
  const back = z - side * (d / 2 + 0.05)
  const madras = close && i === 8 && !plan.country
  const casements = close && !flat && !timber && !plan.country && (!handheld || madras)
  const opening = (cx, h, t, wide, high, front = true) => {
    const sign = front ? Math.sign(t - z) : Math.sign(cx - x)
    const grain = high > 2 ? 'panels' : (i <= 6 || carved) && type % 3 !== 1 ? 'lattice' : 'blinds'
    const tinting =
      grain === 'lattice'
        ? '#f6cd9e'
        : type % 3 === 1
          ? '#b2774b'
          : type % 3 === 0
            ? '#519587'
            : tint(color, 2.25)
    const at = (offset, y, out) => [
      front ? cx + offset : cx + sign * out,
      h + y,
      front ? t + sign * out : t + offset,
    ]
    const rear = front && t === back
    const open = casements && (rear || (!front && !handheld && shade > 0.42)) && grain === 'blinds'
    face(
      open ? '#413032' : tinting,
      at(-wide / 2, 0, 0.02),
      at(wide / 2, 0, 0.02),
      at(wide / 2, high, 0.02),
      at(-wide / 2, high, 0.02),
      grain,
      1,
      1,
      -1,
    )
    if (simplified && !close) return
    if (handheld && !open) {
      // Face strips and an actual projecting lintel keep the shadow line
      // without drawing the buried backs of four boxes per window.
      const trim = i === 5 || i === 6 ? linen : teak
      const r = wide / 2 + 0.1
      face(trim, at(-r, high, 0.15), at(r, high, 0.15), at(r, high + 0.13, 0.15), at(-r, high + 0.13, 0.15))
      if (!close) return
      face(ink, at(-r, high, 0.15), at(r, high, 0.15), at(r, high, -0.04), at(-r, high, -0.04))
      face(trim, at(-r, -0.08, 0.09), at(r, -0.08, 0.09), at(r, 0.02, 0.09), at(-r, 0.02, 0.09))
      for (const k of [-1, 1])
        face(
          trim,
          at(k * r, 0, 0.04),
          at(k * (r - 0.12), 0, 0.04),
          at(k * (r - 0.12), high, 0.04),
          at(k * r, high, 0.04),
        )
      return
    }
    const strip = (dy, depth, height, c) =>
      box(c, cx, h + dy, t, front ? wide + 0.24 : depth, height, front ? depth : wide + 0.24)
    strip(high, 0.34, 0.118, i === 5 ? linen : teak)
    if (close) {
      const frame = i === 5 || i === 6 ? linen : '#81472c'
      strip(-0.084, 0.335, 0.115, frame)
      for (const k of [-1, 1]) {
        const [u, sy, v] = at(wide * 0.513 * k, 0, 0.008)
        box(frame, u, sy, v, front ? 0.093 : 0.18, high, front ? 0.18 : 0.093)
        if (open) {
          // Fold the lower leaves back against the wall, clear of the lane.
          const reach = h < base + 3 ? 0.067 : 0.24 + 0.14 * sin(cx + t + k * 2)
          const span = Math.sqrt((wide / 2) ** 2 - reach ** 2)
          const leaf = (u, y, depth = 0) => at(k * (wide * 0.54 + span * u), y, 0.081 + reach * u + depth)
          // Only the opening behind the slats emits lamplight.
          const board = (c, low, top, edge, tip) =>
            face(c, leaf(0, low, edge), leaf(1, low, edge), leaf(1, top, tip), leaf(0, top, tip))
          board(ink, 0, high, -0.035, -0.035)
          const count = handheld ? 4 : 7
          for (let j = 0; j < count; j++)
            board(tinting, (j * high) / count, ((j + 0.89) * high) / count, 0.041, -0.032)
          for (const edge of [0, 1])
            face(
              frame,
              leaf(edge, 0, 0.045),
              leaf(edge, high, 0.045),
              leaf(edge, high, -0.04),
              leaf(edge, 0, -0.04),
            )
          if (!handheld) for (const dy of [0.17, high - 0.24]) board(ink, dy, dy + 0.049, 0.054, 0.054)
        }
      }
      if (front && i === 5 && !handheld) arch(linen, cx, h, t, wide, high + 0.3, 0.28)
      if (high < 2 && shade > 0.48) {
        const r = wide * 0.645
        face(
          type % 2 ? paint : '#b9794a',
          at(-r, high + 0.12, 0.09),
          at(r, high + 0.12, 0.09),
          at(r, high - 0.04, 0.54),
          at(-r, high - 0.04, 0.54),
          'cane',
        )
      }
    }
  }
  for (let j = 0; j < floors; j++) {
    const y = base + j * 3.49
    if (j || i === 5) box(i === 5 ? linen : color, x, y, z, w + 0.19, 0.15, d + 0.19)
    for (const n of [-1, 0, 1]) {
      const door = !j && !n
      const cx = x + n * w * 0.302
      opening(cx, y + (door ? 0 : 0.89), g, door ? 1.57 : 1.12, door ? 2.58 : 1.46)
      if (!simplified && (i === 5 || dutch || carved)) {
        const dY = y + (door ? 2.54 : 2.31)
        box(i === 5 ? linen : paint, cx, dY + 0.13, g + side * 0.08, 1, 0.24, 0.14)
      }
    }
    for (const sign of [-1, 1]) {
      opening(x + sign * w * 0.5, y + 1, z, 1.29, 1.22, false)
      if (j === 0)
        box(color, x + sign * (w * 0.5 - 0.19), base, z - side * (d / 2 - 0.05), 0.21, top - base, 0.37)
    }
    opening(x, y + 0.82, back, 1.45, 1.6)
    if (madras) {
      // High vents on either side of the casement. The slats angle down
      // towards the street, leaving a dark gap below each one.
      for (const k of [-1, 1]) {
        const u = x + k * w * 0.313
        const sill = y + 1.83 + 0.22 * shade
        const slat = (c, a, b, out, tip) =>
          face(
            c,
            [u - 0.74, sill + a, back - side * out],
            [u + 0.74, sill + a, back - side * out],
            [u + 0.74, sill + b, back - side * tip],
            [u - 0.74, sill + b, back - side * tip],
          )
        slat('#24181b', 0, 0.61, 0, 0)
        for (let l = 0; l < 4; l++) slat(color, l * 0.15 + 0.03, l * 0.15 + 0.14, 0.12, 0.015)
        box(teak, u, sill + 0.6, back, 1.73, 0.101, 0.36)
        box(lime, u, sill - 0.097, back, 1.62, 0.116, 0.29)
      }
    }
  }
  if (madras) {
    // Wrap the sides and back, ending just short of the porch and doorway.
    const band = type % 2 ? '#924c32' : '#b45939'
    box(band, x, base + 0.33, z - side * 0.07, w + 0.19, 0.29, d + 0.05, 'wash')
    box(lime, x, base + 0.63, z - side * 0.07, w + 0.205, 0.055, d + 0.065)
    // Timber ends below the overhang, seated on a continuous wall plate.
    box(teak, x, top - 0.41, back, w, 0.13, 0.25)
    if (!handheld) {
      const count = round(w / 0.84)
      for (let j = 0; j < count; j++)
        box(teak, x + w * ((j + 0.5) / count - 0.5), top - 0.31, back - side * 0.18, 0.132, 0.14, 0.55)
    }
  }
  if (close) {
    const pigment = type % 3 === 1 ? '#82402b' : paint
    for (const k of [-1, 1]) {
      const v = z + side * (d * 0.5 + 0.085)
      box(pigment, x + k * (w * 0.5 - 0.14), base, v, 0.264, top - base, 0.13)
      box(linen, x + k * (w * 0.5 - 0.14), top - 0.5, v, 0.372, 0.118, 0.2)
    }
    if (!timber) {
      box(stone, x, 1.34, g + side * 0.31, 2.23, 0.147, 0.667, 'masonry')
      if (type % 2 || shade > 0.52)
        planter(m, x - w * 0.36, g + side * 0.49, 0.92 + 0.53 * shade, i === 5 || i === 6)
      if (!handheld && floors > 1 && shade > 0.35) {
        const v = g + side * 0.54
        for (let k = 0; k < 3; k++) {
          const u = x - w * 0.38 + k * w * 0.245
          const h = 3.98 + 0.4 * sin(k * 1.51 + x)
          face(
            k === 0 ? pigment : k === 1 ? linen : red,
            [u, h, v],
            [u + w * 0.204, h - 0.06, v],
            [u + w * 0.204, 5.43, v - 0.12 * side],
            [u, 5.43, v - 0.12 * side],
            k === 1 ? 'rosette' : 'linen',
          )
        }
        box(teak, x, 5.413, v - 0.11 * side, w, 0.052, 0.073)
      }
    }
    if (i === 5 || i === 6 || i === 4) {
      box(stone, x, top - 0.31, z, w + 0.16, 0.147, d + 0.16)
      box(lime, x, top - 0.118, z, w + 0.31, 0.122, d + 0.31)
    }
  }
  if (flat) {
    box(tint(stone, 0.85), x, top, z, w + 0.26, 0.18, d + 0.27)
    for (let s of [-1, 1]) box(wall, x, top + 0.17, z + s * (d * 0.5 - 0.15), w, 0.55, 0.31)
    if (i === 5 || type % 3 === 2) box(lime, x + w * 0.17, top, z, w * 0.46, 1.45, d * 0.55, grain)
    if (!simplified && i === 5) {
      for (let u = -3; u <= 3; u++)
        box(linen, x + u * w * 0.14, top + 0.5, z + (side * d) / 2, 0.36, 0.54, 0.42)
      for (let t of [-1, 1]) box(linen, x + t * w * 0.48, base, z + (side * d) / 2, 0.22, top - base, 0.32)
    }
    if (i === 4 && !simplified) {
      box(teak, x, base + 2.49, g + side * 0.55, w * 0.78, 0.26, 1.12)
      box(stone, x, base, g + side * 0.31, w * 0.65, 0.42, 0.61)
    }
  } else {
    if (timber) {
      for (let k = 0; k < 6; k++)
        box(teak, x, 1.39 + k * 0.234, g + side * (1.52 - 0.23 * k), 1.54, 0.16, 0.32)
      if (!simplified)
        for (let n = -4; n <= 4; n++)
          box(color, x + n * 0.106 * w, base + 0.12, g + side * 0.16, 0.066, 2.77, 0.066)
    }
    if (dutch && !timber && type % 3 && floors > 1) {
      for (let k = 0; k < 4; k++) box(wall, x, top + 0.65 * k, g, w * (1 - 0.234 * k), 0.66, 0.36)
      box(paint, x, top + 0.34, g + side * 0.23, 0.83, 1.07, 0.21)
    }
    roof(
      tint(cloth ? '#d79a4c' : tile, 0.75 + 0.41 * shade),
      x,
      top,
      z,
      w + 1,
      d + 1,
      shape.rise,
      shape.hip,
      cloth ? 'thatch' : 'tile',
    )
  }
  if (flat && !shape.parapet)
    roof(
      plan.country ? '#ab7840' : '#ae8350',
      x,
      shape.eave,
      z,
      w + 2 * shape.pad,
      d + 2 * shape.pad,
      shape.rise,
      shape.hip,
      'thatch',
    )
  if (i === 6 && floors === 1 && type % 2) {
    box(teak, x, base + 2.89, g + side * 1.27, w + 0.38, 0.19, 2.84, 'cane')
    for (let t of [-1, 0, 1]) box(stone, x + w * t * 0.46, base, g + side * 2.44, 0.25, 2.94, 0.26)
  }
  if (!plan.country) {
    const range = hypot(x, z)
    if (handheld ? close : range < 118) dress(m, plan, b, top)
    if (range < (handheld ? 52 : 115) || close) watersideWall(m, i, b, shape, wall)
  }
  if (
    !simplified &&
    (plan.country || ((carved || i === 11) && !close)) &&
    (carved || dutch || type % 2 === 1)
  ) {
    const v = base + 2.95
    const accent = type % 3 ? color : red
    box(teak, x, v, g + side * 0.56, w + 0.2, 0.17, 1.59)
    for (let s of [-1, 1]) box(accent, x + s * (w / 2 - 0.26), 1.32, g + side * 1.14, 0.21, v - 1.32, 0.21)
    if (floors > 1) {
      box(accent, x, v + 0.89, g + side * 1.23, w, 0.105, 0.14)
      for (let a = -2; a <= 2; a++) box(teak, x + w * 0.22 * a, v + 0.09, g + side * 1.23, 0.11, 0.8, 0.11)
    }
    if (carved || i === 8) {
      for (let j = 0; j < 7; j++) {
        const a = x + w * (j / 7 - 0.5),
          b = a + w / 7
        face(
          j % 2 ? linen : accent,
          [a, v + 0.17, g],
          [b, v + 0.17, g],
          [b, v - 0.28, g + side * 1.66],
          [a, v - 0.28, g + side * 1.66],
        )
      }
    }
  }
}
// A curtain wall enclosing a yard. The bastions differ in profile, projection
// and position. Keep the roof line low on the Swahili and Coromandel coasts.
function fortCourt(m, p, f) {
  const { x, z, w, d, type } = f,
    { box, drum, roof, arch, face } = m
  const [tile, lime, accent, , , stone] = p.palette
  const voc = type === 'voc',
    swahili = type === 'jesus',
    island = type === 'bastion'
  const y = 1.28,
    h = swahili ? 9.5 : voc ? 7.4 : island ? 8.2 : 5.6
  const wall = swahili ? '#bb704a' : voc ? '#a96a50' : island ? '#c9ac83' : '#eecfa0'
  const parapet = swahili ? '#edbb81' : voc ? '#b47a5a' : island ? '#e2cfa9' : '#ecd9b2'
  const north = z - d * 0.48
  const rampart = (cx, cz, w, d) => {
    box(wall, cx, y, cz, w, h, d, 'masonry')
    box(parapet, cx, y + h, cz, w + 0.22, 0.44, d + 0.22)
    box(wall, cx, y + h - 1, cz, w + 0.3, 0.27, d + 0.3)
  }
  box(island ? '#d5b27d' : '#ac7c54', x, 1.32, z, w, 0.16, d)
  for (const t of [-1, 1]) {
    rampart(x + t * w * 0.46, z, w * 0.08, d)
    rampart(x + t * (w * 0.25 + 1.18), north, w * 0.5 - 2.36, 3)
    for (let j = -3; j <= 3; j++) {
      box(ink, x + t * w * 0.5, y + h - 2, z + j * d * 0.103, 0.08, 0.53, 0.72)
      box(wall, x + t * (w * 0.234 + j * w * 0.058), y + h + 0.42, north - 1, w * 0.026, 0.84, 0.7)
    }
  }
  rampart(x, z + d * 0.46, w, d * 0.08)
  const bastion = (cx, cz, s, t, r) => {
    const levels = swahili && t === -1 ? 1.16 : 1
    const a = y + h * levels
    // Bent flanks and two faces meeting in a salient.
    const outline = [
      [0.05, -0.81],
      [0.77, -0.48],
      [1, 1],
      [-0.52, 0.76],
      [-0.88, 0.07],
    ]
    const pt = ([u, v], height, scale = 1) => [cx + s * u * r * scale, height, cz + t * v * r * scale]
    for (let j = 0; j < 5; j++) {
      const l = outline[j],
        b = outline[(j + 1) % 5]
      face(wall, pt(l, y, 1.1), pt(b, y, 1.1), pt(b, a), pt(l, a), 'masonry', 1.6, 1.7)
      face(parapet, pt(l, a), pt(b, a), pt(b, a + 0.89), pt(l, a + 0.89))
      face(island ? lime : stone, pt(l, a), pt(b, a), [cx, a, cz], null)
    }
    if (island || voc || (t > 0 && !swahili)) {
      drum(lime, cx + s * r * 0.74, a, cz + t * r * 0.74, 1.19, 2.16, 1.2, 7)
      drum(tile, cx + s * r * 0.74, a + 2.16, cz + t * r * 0.74, 1.4, 1.56, 0.2, 7)
    }
    for (const n of [-1, 1])
      box(ink, cx + s * r * 0.26 + n * 1.57, a + 0.82, cz + t * r * 0.77, 0.38, 0.36, 2.07)
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      if (island && s === -1 && t === 1) {
        rampart(x - w * 0.43, z + d * 0.415, 8, 11)
        continue
      }
      const radius = swahili ? (t < 0 ? 10.5 : 6.1) : voc ? 10 : island ? (t < 0 ? 6 : 9) : 5.5
      bastion(x + s * (w * 0.48 - 2), z + t * (d * 0.48 - 2), s, t, radius)
    }
  box(wall, x, 5.7, north, 5.5, h - 3.8, 3.12)
  arch(parapet, x, 1.34, north - 1.73, 4.7, 5.4, 0.61)
  box(teak, x, 1.34, north, 4.72, 4.48, 0.47)
  const store = (u, v, b, l, rise, madras = false) => {
    const dy = 1.43 + rise
    box(madras ? linen : lime, u, 1.43, v, b, rise, l, 'plaster')
    roof(madras ? '#c47245' : tile, u, dy, v, b + 1.12, l + 1.25, voc ? 4.71 : 2.97, island ? 0.08 : 2.21)
    for (let k = -2; k <= 2; k++) {
      box(accent, u + k * b * 0.177, dy - 3.26, v - l * 0.5, 1.23, 2.45, 0.26)
      if (madras) arch(teak, u + k * b * 0.177, 1.42, v - l * 0.5, 2.12, 4.32, 0.35)
    }
  }
  if (voc) {
    store(x, z + d * 0.29, w * 0.7, 10, 10.24)
    for (let s of [-1, 1])
      for (let j = -1; j <= 1; j++) store(x + s * w * 0.326, z + j * 13 - 6, w * 0.18, 12, 6.86)
    box(lime, x, 1.5, z - 7, 8, 0.42, 8)
    for (let s of [-1, 1]) box(teak, x + s * 3, 1.84, z - 7, 0.27, 3, 0.27)
    roof(tile, x, 4.87, z - 7, 8, 6, 2.26, 0.12)
  } else if (island) {
    for (let j = -1; j <= 1; j++) store(x, z + 13 * j, 31, 9.58, 6.1)
    for (let s of [-1, 1]) box(lime, x + s * 19, 1.42, z, 4, 0.8, 43)
  } else if (swahili) {
    store(x + 6, z + d * 0.27, w * 0.41, 10, 9.6)
    store(x - 11, z - 5, 13, 18, 5.6)
    // Rock-cut platform and the keep of the captain.
    box(wall, x - 14, 1.33, z + d * 0.27, 10, 13, 12, 'masonry')
    box(parapet, x - 14, 14.32, z + d * 0.27, 10.4, 0.36, 12.4)
    for (let k = -3; k <= 3; k++) box(teak, x + k * 2.8, 1.39, z - 6, 1.82, 1.5, 2.5)
  } else {
    store(x - 4, z, 32, 23, 10.8, true)
    for (let k of [-1, 1]) store(x + k * 16, z + 21, 26, 9, 5.2)
  }
  const u = x + w * 0.13
  drum(teak, u, 1.45, north + 1, 0.199, h + 13, 0.095, 6)
  for (let k = 0; k < 3; k++) {
    const c = voc ? [red, linen, '#324267'][k] : linen
    const a = y + h + 12 - k * 0.9
    face(
      c,
      [u, a, north + 1],
      [u + 5, a - 0.2, north + 0.39],
      [u + 5, a - 1.1, north + 0.39],
      [u, a - 0.9, north + 1],
    )
  }
}

function stronghold(m, p, f) {
  const { x, z, w, d, type } = f,
    { box, drum, roof, arch } = m
  const [tile, lime, accent, , , stone] = p.palette
  const rampart = type === 'jalali' || type === 'mirani'
  const color = rampart ? '#c49459' : '#987051'
  const y = rampart ? 15 : 1.24,
    h = rampart ? 6.5 : 8.1
  if (rampart) drum('#a26c47', x, -4, z, w * 0.81, y + 4, w * 0.61, 10, 'rock')
  box(color, x, y, z, w, h, d, 'masonry')
  box(lime, x, y + h, z, w + 0.24, 0.54, d + 0.24)
  for (let s of [-1, 1]) {
    for (let j = -6; j <= 6; j++) {
      box(color, x + (j * w) / 15, y + h + 0.46, z + (s * d) / 2, w / 37, 0.81, 0.78)
      box(color, x + (s * w) / 2, y + h + 0.46, z + (j * d) / 15, 0.8, 0.81, d / 37)
    }
    for (let t of [-1, 1]) {
      const a = x + s * (w / 2 - 4),
        b = z + t * (d / 2 - 4),
        H = h + (s === t ? 8.9 : 5.2)
      if (type === 'mirani' && s === -1) {
        box(color, a, y, b, 12, H + 2, 13, 'masonry')
        box(linen, a, y + H + 2, b, 12.3, 0.41, 13.3)
        continue
      }
      if (type === 'jalali' && s !== t) continue

      drum(color, a, y, b, 7, H, 5.79, 15, 'masonry')
      drum(lime, a, y + H - 0.8, b, 6.11, 0.44, 6.11, 15)
      for (let k = 0; k < 14; k++)
        box(color, a + 5.4 * sin((k * PI) / 7), y + H, b + 5.4 * cos((k * PI) / 7), 1, 1.2, 1)
    }
  }
  const front = z - d / 2
  box(ink, x, y, front - 0.04, 4, 4, 0.17)
  arch(linen, x, y, front - 0.3, 4.2, 6, 0.58)
  box(accent, x, y, front - 0.12, 3.3, 3.97, 0.14)
  const rise = y + h
  // A sunken court breaks the roof, with guns along the river face.
  box('#6f4f3a', x, rise + 0.02, z, w * 0.8, 0.56, d * 0.8)
  box('#c79f72', x, rise + 0.3, z, w * 0.76, 0.32, d * 0.76)
  for (let j = -3; j <= 3; j++)
    if (j) {
      box('#3a3433', x + j * w * 0.1, rise + 0.7, front + 1.7, 0.62, 0.62, 3.4)
      box(teak, x + j * w * 0.1, rise + 0.5, front + 2.6, 1.05, 0.5, 1.2)
    }
  for (const s of [-1, 1]) {
    box('#e2bd92', x + s * w * 0.33, rise + 0.5, z + d * 0.08, w * 0.09, 3.3, d * 0.5, 'plaster')
    roof('#a8553c', x + s * w * 0.33, rise + 3.8, z + d * 0.08, w * 0.12, d * 0.54, 1.3, 0.6)
    drum('#6c7f3d', x + s * w * 0.17, rise + 0.6, z - d * 0.27, 0.18, 1.6, 0.14, 5)
    drum('#7f9a48', x + s * w * 0.17, rise + 1.8, z - d * 0.27, 1.5, 1.8, 0.5, 7, 'grass')
  }
  box(lime, x, rise, z, w * 0.46, 4.8, d * 0.38, 'plaster')
  for (const s of [-1, 0, 1]) {
    drum(linen, x + s * w * 0.15, rise + 4.8, z, 2.3, 0.6, 2.2, 12)
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * PI * 0.5,
        b = ((j + 1) / 4) * PI * 0.5
      drum(
        linen,
        x + s * w * 0.15,
        rise + 5.4 + 2 * sin(a),
        z,
        2.2 * cos(a),
        2 * (sin(b) - sin(a)),
        2.2 * cos(b),
        12,
      )
    }
  }
  if (type === 'castle') {
    for (let n = -4; n <= 4; n++) {
      arch(linen, x + n * 3.65, rise, z - d * 0.195, 2.96, 4.16, 0.5)
      box(ink, x + 4 * n, 5.61, front, 0.81, 0.57, 0.42)
    }
  } else for (let n = -2; n <= 2; n++) box(ink, x - 1.8 * 5, y + 2.53, z + 4 * n, 0.6, 0.72, 0.21)

  for (let j = -3; j <= 3; j++) box(ink, x + j * w * 0.071, rise + 1.1, z - d * 0.19, 1.11, 2.32, 0.26)
  drum(teak, x, rise, z, 0.17, 17, 0.09, 7)
  m.face(
    p.id === 11 ? red : linen,
    [x, rise + 16, z],
    [x + 4, rise + 15.6, z + 0.5],
    [x + 3.9, rise + 13.62, z + 0.56],
    [x, rise + 14, z],
  )
}
function landmark(m, plan, f) {
  const { p } = plan
  const { face, box, arch, drum, roof, spire } = m,
    { x, z, w, d, type } = f
  const [tile, lime, accent, , , stone] = p.palette
  m.cell(x, z)
  if (landmarkArt(m, plan, f)) return
  if (['bastion', 'jesus', 'george', 'voc'].includes(type)) {
    fortCourt(m, p, f)
    if (type === 'george') church1679(kit(m, x + 25, 1.42, z - 6))
    return
  }
  if (type === 'castle') return stronghold(m, p, f)
  const y = 1.34
  if (type === 'mosque' || type === 'palace') {
    const h = type === 'palace' ? 4 : 7
    box(lime, x, y, z, w * 0.6, h, d * 0.54, 'teak')
    for (let j = 0; j < 3; j++) {
      const a = w * (0.8 - 0.23 * j)
      roof('#563625', x, y + h + 6 * j, z, a, a, 6.12, a * 0.47, 'thatch')
      for (let k of [-1, 1]) box('#dcaf5d', x, y + h + 6 * j - 0.54, z + k * a * 0.49, a, 0.38, 0.55)
    }
    spire(x, y + h + 17, z, 5, 'sand')
    for (let j = -5; j <= 5; j++) box('#713b27', x + j * w * 0.071, y, z - w * 0.356, 0.48, h, 0.48)
    return
  }
  if (type === 'loom') {
    for (let j = -3; j <= 3; j++)
      for (let n = -1; n <= 1; n++) {
        const u = x + j * 7.7,
          v = z + n * 12.4
        box([linen, '#efcf98', '#fff4d9'][n + 1], u, 1.44, v, 6, 0.1, 11.7, 'canvas')
        for (let s of [-1, 1]) box(teak, u + s * 3.15, 1.36, v, 0.16, 0.46, 12.1)
      }
    for (let n = -2; n <= 2; n++) drum('#8e472a', x + n * 3, 1.34, z - 20, 1.28, 0.95, 1.36, 10)
    return
  }
  if (type === 'caravan') {
    for (const sign of [-1, 1]) {
      box(stone, x + (sign * (w - 7)) / 2, y, z, 7, 7.22, d, 'masonry')
      box(lime, x, y, z + (sign * (d - 7)) / 2, w, 7.28, 7, 'plaster')
    }
    for (let j = -5; j <= 5; j++) {
      box(teak, x + j * 4.5, y, z - d / 2, 2.78, 3.66, 0.24)
      arch(lime, x + j * 4.5, y, z - d / 2 - 0.33, 2.92, 4.89, 0.55)
    }
    box(stone, x, y, z - d / 2, 9, 10.1, 4)
    arch(lime, x, y, z - d / 2 - 2.35, 5.3, 8.2, 0.73)
    box(teak, x, y, z - d / 2 - 2, 5.1, 6.38, 0.21)
    drum('#356062', x, 1.45, z, 6, 0.64, 5.3, 8)
    return
  }
  const church = type === 'paul' || type === 'chapel',
    hall = type === 'hall' || type === 'council'
  const hill = type === 'paul' ? 13 : 0
  if (hill) {
    drum('#7b883c', x, 0, z, 32, hill + 2, 21, 19, 'grass')
    for (let side of [-1, 1]) {
      box(stone, x + side * 31, y, z, 3.2, 7, 54, 'masonry')
      box(lime, x + side * 31, y + 7, z, 3.67, 0.55, 54)
      for (let sign of [-1, 1]) drum(stone, x + side * 31, y, z + sign * 26, 6.3, 8.1, 5.5, 5, 'masonry')
      box(stone, x, y, z + side * 26, 61, 7, 3, 'masonry')
      box(lime, x, y + 7, z + side * 26, 61, 0.55, 3)
    }
  }
  const b = y + hill,
    H = church ? 10 : hall ? 11 : 8
  const W = church ? w * 0.47 : w * 0.84,
    D = d * 0.68
  box(lime, x, b, z, W, H, D, 'plaster')
  if (hall || church) roof(tile, x, b + H, z, W + 2, D + 2, church ? 7 : 4, hall ? 5 : 0.4)
  else box(linen, x, b + H, z, W + 1, 0.71, D + 1)
  const n = church ? 1 : Math.floor(W / 6)
  for (let j = 0; j < n; j++) {
    const u = x + (j - (n - 1) / 2) * 4.6,
      v = z - D / 2
    box(teak, u, b, v - 0.16, 3.35, 3.68, 0.21)
    arch(stone, u, b, v - 0.41, 3.36, 5.38, 0.75)
    if (hall) {
      box(accent, u, b + 6.36, v, 1.91, 2.86, 0.37)
      for (const side of [-1, 1]) box(teak, u + 1.31 * side, b + 6.36, v, 0.67, 2.86, 0.29)
    }
  }
  if (church) {
    box(lime, x, b + H, z - D / 2, 4.2, 4, 0.66)
    box(teak, x, b + H + 4, z - D / 2, 0.31, 3.11, 0.32)
    box(teak, x, b + H + 5.72, z - D / 2, 2, 0.32, 0.33)
  } else if (type === 'minaret' || type === 'customs') spire(x - W * 0.38, b, z - D * 0.45, 26, 'sand')
  else if (hall) {
    box(teak, x, b + 5.16, z - D / 2, W + 0.65, 0.31, 3)
    if (type === 'hall') {
      roof(tile, x, b + 5.29, z - D * 0.5, W + 1, 6.57, 1.2, 0.09)
      for (let j = 0; j < 11; j++) box(stone, x, b + j * 0.39, z - D / 2 - 8 + j * 0.71, 6.7, 0.42, 0.81)
      for (let s of [-1, 1]) {
        for (let j = 0; j < 4; j++)
          box(lime, x + s * W * 0.37, b + H + 1.5 * j, z - D / 2, 8 - j * 1.9, 1.51, 0.9)
        box(accent, x + s * W * 0.37, b + H + 1, z - D / 2 - 0.51, 1.72, 2.09, 0.24)
      }
    }
    for (const s of [-1, 1]) box(linen, x + (s * W) / 2, b, z, 1.6, H, 1.6)
  } else if (type === 'gate') for (const k of [-1, 1]) drum(stone, x + k * W * 0.47, b, z, 4, 12, 3, 9)
}

// Paths, packed earth, gardens, projecting roof shadows and the tide line
// share the district plan. This layer costs one draw at either quality.
function land(root, plan, R) {
  const { width, depth, distance, trees, blocks, features, roads, p, i } = plan
  const c = document.createElement('canvas'),
    N = handheld ? 1024 : 2048
  c.width = c.height = N
  const g = c.getContext('2d'),
    scale = N / 684
  g.setTransform(scale, 0, 0, scale, N / 2, 180 * scale)
  const dry = i === 5 || i === 6
  g.fillStyle = dry ? (i === 5 ? '#c89a60' : '#b78251') : p.palette[4]
  g.fillRect(-342, -180, 684, 684)
  for (let z = -70; z < depth + 38; z += 2) {
    for (let x = -width - 11; x < width + 10; x += 2) {
      if (plan.inTown(x, z) < 0 && z > 5) continue
      g.fillStyle = i === 10 && x > 0 ? '#b5a95b' : soil[i][0]
      g.fillRect(x, z, 2.26, 2.26)
    }
  }
  for (const q of blocks) {
    g.fillStyle = i === 9 ? '#b9a868' : soil[i][0]
    g.fillRect(q.x - q.w * 0.71, q.z - q.d * 0.71, q.w * 1.42, q.d * 1.42)
  }
  if ([9, 10, 11, 7, 8].includes(i)) {
    const crops = ['#788842', '#9d9e45', '#8b9641', '#afaa54', '#526839']
    for (let j = 0; j < 120; j++) {
      const x = (R() - 0.5) * 600,
        z = depth + R() * 110
      g.fillStyle = crops[j % 5]
      g.fillRect(x, z, 12 + R() * 14, 10 + R() * 10)
    }
  }
  for (let k = 0; k < 15500; k++) {
    g.fillStyle = R() < 0.48 ? '#74402416' : '#ffffd417'
    g.beginPath()
    g.ellipse((R() - 0.5) * 684, R() * 484 - 67, 0.74 + R() * 9, 0.34 + R() * 4, R() * 0.4, 0, PI * 2)
    g.fill()
  }
  if (plan.country) {
    // Broad washes break up the ground between the gardens and the river.
    for (let k = 0; k < 820; k++) {
      const x = R() * 684 - 342,
        z = R() * 560 - 220
      g.beginPath()
      g.fillStyle = (dry ? ['#f2ce8a1a', '#9753351a'] : ['#edc2792a', '#14472325'])[k % 2]
      g.ellipse(x, z, 8 + R() * 36, 4 + R() * 21, sin(z) * 0.82, 0, PI * 2)
      g.fill()
    }
    farmGround(g, plan)
  }
  for (const road of roads) {
    g.beginPath()
    for (const [x, z] of road) g.lineTo(x, z)
    for (const [w, c] of [
      [9, '#895c363c'],
      [6, '#bd875b64'],
      [4, soil[i][1]],
      [2, '#fff0c127'],
    ]) {
      g.strokeStyle = c
      g.lineWidth = w
      g.stroke()
    }
  }
  for (let j = 0; j < 14000; j++) {
    g.fillStyle = R() > 0.36 ? '#532a1941' : '#ffffd678'
    const x = (R() - 0.5) * 300,
      z = R() * 210 - 18
    g.fillRect(x, z, 0.18 + R() * 0.29, 0.13)
  }
  for (const [x, z] of trees) {
    g.fillStyle = '#241e2939'
    g.beginPath()
    g.ellipse(x - 1.5, z + 1.6, 2.4, 3.4, 0.6, 0, PI * 2)
    g.fill()
  }
  for (const { x, z, w, d } of [...blocks, ...features]) {
    g.fillStyle = '#41313144'
    g.fillRect(x - w / 2 - 2.2, z - d / 2 + 0.5, w + 2.2, d + 2)
    g.fillStyle = '#3b252346'
    g.fillRect(x - w / 2 - 0.6, z - d / 2 - 0.46, w + 1.2, d + 0.91)
  }
  for (let j = -338; j < 339; j += 0.5) {
    const x = j,
      z = plan.edge(x)
    const wash = g.createLinearGradient(x, z - 2, x, z + 8)
    wash.addColorStop(0, '#996e4c')
    wash.addColorStop(0.46, '#f0cb8f')
    wash.addColorStop(1, '#f2d39700')
    g.fillStyle = wash
    g.fillRect(x, z - 3, 0.65, 12)
  }
  marketWear(g, plan)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.flipY = false
  const mat = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide })
  roadFinish(mat, plan)
  const pos = [],
    uv = [],
    col = [],
    shore = [],
    idx = [],
    // Keep full sampling along the waterline and over rolling terrain.
    // The town interiors have level streets and need far fewer rows.
    nx = handheld ? 162 : 279,
    nz = handheld ? (plan.country ? 132 : 90) : 211
  for (let j = 0; j <= nz; j++)
    for (let k = 0; k <= nx; k++) {
      // Keep rows parallel to the strand. A regular grid cuts the top
      // of a diagonal beach into a staircase, especially on mobile.
      const x = (k / nx - 0.5) * 684
      const edge = plan.country ? -12 : max(-202, min(145, plan.edge(x)))
      const first = Math.round(nz * 0.186),
        last = first + 24
      const z =
        j < first
          ? -287 + ((edge + 278) * j) / first
          : j <= last
            ? edge - 9 + (j - first) * 0.6
            : edge + 5.4 + ((380.6 - edge) * (j - last)) / (nz - last)
      const h = plan.country ? distance(x, z) : sandBank(distance(x, z), x, z)
      const hills = max(0, abs(x) - width - 4, z - depth - 4, plan.country ? -z - 4 : 0)
      const hilly = i === 6 ? 1.8 : [8, 7, 11, 5, 3].includes(i) ? 0.055 : 0.63
      const y =
        strandHeight(h) +
        relief(plan, x, z) +
        min(24, hills * 0.25) *
          (0.51 + 0.23 * sin(z * 0.12) + 0.18 * sin(x * 0.08) + 0.08 * sin(x * 0.33 + z * 0.18)) *
          hilly *
          min(1, max(0, h * 0.06))
      pos.push(x, y, z)
      uv.push((x + 342) / 684, (z + 180) / 684)
      const d = 0.76 + T.MathUtils.smoothstep(h, -0.9, 2.35) * (0.21 + 0.046 * sin(0.6 * x + 0.27 * z))
      col.push(d, d, d)
      shore.push(max(-8, min(30, h)))
      const a = j * (nx + 1) + k
      if (j && k && h > -8) idx.push(a - nx - 2, a - nx - 1, a, a - nx - 2, a, a - 1)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setAttribute('shore', new T.Float32BufferAttribute(shore, 1))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, mat)
  mesh.receiveShadow = true
  root.add(mesh)
}
// Carry the coastal plains into haze behind the playable district. Leave
// open water behind the narrow island towns and preserve river mouths.
function inlandHorizon(m, plan) {
  const { i, p } = plan
  const cliff = i === 6,
    arid = i === 5 || cliff,
    island = i === 3 || i === 4
  const depth = island ? 466 : cliff ? 256 : 298
  const soil = arid ? '#ab7354' : p.palette[4]
  const height = arid ? 47 : [7, 8, 11].includes(i) ? 14 : island ? 24 : 71
  const at = (j, k) => {
    const x = j * 18
    const coast = depth + 9 * cos(x * 0.075) + 8 * cos(x * 0.021 + i)
    const z = coast + (k === 0 ? -18 : k * 28)
    const h =
      0.43 +
      0.22 * cos(x * 0.021 + z * 0.017 + i) +
      0.18 * cos(x * 0.031 - z * 0.033) +
      0.1 * cos(x * 0.097 + k * 0.3)
    return [x, k === 0 ? -3 : k === 1 ? 1.16 : 2 + min(1, k * 0.18) * height * h, z]
  }
  m.cell(0, 650)
  for (let k = 0; k < 17; k++)
    for (let j = -46; j < 46; j++) {
      const c = tint(soil, 0.75 + 0.18 * sin(0.21 * j + k * 0.24) + 0.07 * cos(1.9 * j + 1.56 * k))
      m.face(c, at(j, k), at(j + 1, k), at(j + 1, k + 1), at(j, k + 1), arid ? 'rock' : 'grass', 0.93, 1.1)
    }
  if (!island && !arid) {
    const R = rng(90 + i)
    for (let k = 0; k < 88; k++) {
      const x = (R() - 0.5) * 640,
        z = 337 + R() * 81
      if (Math.abs(x) < 24) continue
      const y = 3 + R() * 6
      m.drum(tint(soil, 0.43 + 0.43 * R()), x, 0.43, z, 5 + R() * 4, y, 2 + R() * 3, 6)
    }
  }
}
function bridge(m, b, i = 8) {
  const { box } = m,
    { x, z, w, d } = b,
    [boards, rail] = pier[i]
  box('#916143', x, 1.09, z, w, 0.29, d, 'teak')
  const along = d > w
  const length = along ? d : w,
    width = along ? w : d
  const point = (u, v, h) => (along ? [x + u, h, z + v] : [x + v, h, z + u])
  const plank = b.clerk == null ? 0.33 : i === 11 ? 0.435 : i === 9 ? 0.215 : i === 6 ? 0.391 : 0.32
  const count = Math.ceil(length / plank)
  for (let j = 0; j < count; j++) {
    const a = length * (j / count - 0.5) + 0.012,
      b = length * ((j + 1) / count - 0.5) - 0.012
    const edge = width * 0.5 - 0.012 + 0.028 * cos(j * 1.452)
    const h = 1.392 + 0.004 * cos(j * 3.13)
    m.face(
      tint(boards, (i === 9 ? 2 : i === 5 || i === 6 ? 1.75 : 1.4) + 0.2 * sin(j * 11.4)),
      point(-edge, a, h),
      point(edge, a, h),
      point(edge, b, h),
      point(-edge, b, h),
      'teak',
      1.3,
      0.123,
      1,
    )
    if (!handheld)
      for (const k of [-1, 1]) {
        const u = k * edge * 0.84
        m.face(
          ink,
          point(u - 0.025, a + 0.1, h + 0.004),
          point(u + 0.025, a + 0.1, h + 0.004),
          point(u + 0.025, a + 0.15, h + 0.004),
          point(u - 0.025, a + 0.15, h + 0.004),
        )
      }
  }
  for (const sign of [-1, 1]) {
    const a = along ? x + sign * w * 0.47 : x,
      c = along ? z : z + sign * d * 0.47,
      opening = sign < 0 ? b.clerk : undefined
    const n = Math.ceil(length / 4.9)
    for (let j = 0; j <= n; j++) {
      const v = (j / n - 0.5) * length * 0.966,
        u = sign * width * 0.47
      const [px, , pz] = point(u, v, 0)
      box(rail, px, -0.68, pz, 0.26, 3.12, 0.26)
      box('#c58c54', px, 2.33, pz, 0.299, 0.115, 0.299)
      if (!handheld || j % 2 === 0) box('#d3a268', px, 2.07, pz, 0.292, 0.096, 0.292)
      if (j === n) continue
      const v1 = v + (length * 0.966) / n,
        mid = (v + v1) * 0.5
      // The ledger desk stands over the edge of the pier. Stop the rope
      // at the posts on either side and run the rail up to the booth.
      if (opening != null && z + v < opening && z + v1 > opening) continue
      if (b.clerk != null && pierRail(m, i, point, u, v, v1)) continue
      for (const [a, b] of [
        [v, mid],
        [mid, v1],
      ]) {
        const y = a === v ? 1.96 : 1.73,
          h = b === v1 ? 1.96 : 1.73
        m.face('#c79963', point(u, a, y), point(u, b, h), point(u, b, h + 0.052), point(u, a, y + 0.052))
      }
    }
    if (opening != null) {
      for (const [lo, hi] of [
        [z - d / 2, opening - 1.32],
        [opening + 1.32, z + d / 2],
      ])
        box(tint(rail, 1.25), a, 2.17, (lo + hi) / 2, 0.16, 0.15, hi - lo)
    } else box(tint(rail, 1.25), a, 2.17, c, along ? 0.16 : w, 0.15, along ? d : 0.16)
  }
}
// Shared vertices on the ridge slices keep the gullies continuous.
function ridge(m, x, z, height, seed, color, rock) {
  const n = handheld ? 12 : 18,
    r = rock ? 49 : 67
  const levels = handheld ? 5 : 8
  const slice = (k) => {
    const v = k / levels
    return Array.from({ length: n }, (_, j) => {
      const t = (2 * PI * j) / n + seed
      const noise = 0.14 * cos(t * 5 - v * 2) + 0.12 * sin(t * 3 + seed) + 0.09 * cos(t * 7 + seed * 0.35)
      const rim = (1 - v ** 1.32) ** 0.72 * r * (1 + noise)
      return [
        x + rim * cos(t) + 14 * v * sin(seed),
        -7 + height * v * (1 + noise * (rock ? 0.84 : 0.59) * (1 - v)),
        z + rim * sin(t) + 9 * v * cos(seed),
      ]
    })
  }
  let prev = slice(0)
  for (let k = 1; k <= levels; k++) {
    const next = slice(k)
    for (let j = 0; j < n; j++) {
      const a = (j + 1) % n,
        light = 0.78 + (0.31 * k) / levels + 0.11 * cos(j * 7 + seed)
      m.face(tint(color, light), prev[j], prev[a], next[a], next[j], rock ? 'rock' : 'grass', 1.9, 1.3)
    }
    prev = next
  }
}
// Marks that lie past the edge of the walkable streets.
function skyline(m, plan) {
  const { i, width, depth } = plan
  const at = (x, z, turn = 0) => {
    m.cell(x, z)
    return kit(m, x, 1.34, z, turn)
  }
  if (i === 5) {
    for (let x = -156; x <= 156; x += 78) townwall(at(x, depth + 10), { w: 78, d: 4.4 }, plan)
    for (const side of [-1, 1])
      for (const z of [58, 136]) townwall(at(side * (width + 9), z, PI / 2), { w: 78, d: 4.4 }, plan)
  }
  if (i === 6)
    for (const [x, z, h, seed] of [
      [142, 54, 33, 1.3],
      [-140, 62, 38, 2.6],
      [104, 146, 30, 4.1],
      [-98, 152, 35, 5.2],
      [36, 176, 27, 0.4],
    ])
      watchtower(at(x, z), 0, 0, h, seed)
  if (i === 9) volcano(at(-190, 640), '#5f7a63')
  if (i === 11) {
    volcano(at(120, 660), '#5b7768')
    for (const [n, b] of plan.bridges.entries()) {
      if (handheld && n % 2) continue
      m.cell(b.x, b.z)
      drawbridge(m, b)
    }
  }
}
// A banyan spreads by dropping new trunks. Several crowns stand over one seat.
const shadeTree = ({ x, z }) =>
  [
    [0, 0, 1.75],
    [3.3, 1.4, 1.2],
    [-2.9, 2.2, 1.25],
    [1.2, -3.5, 1.15],
    [-2.4, -2.5, 1.1],
  ].map(([dx, dz, scale], k) => ({
    x: x + dx,
    z: z + dz,
    y: 1.32,
    u: x,
    v: z,
    type: 'mango',
    rot: k * 1.9 + x,
    scale,
  }))
// A masula: high sides of thin plank sewn edge to edge with coir over a flat
// floor, with no ribs, so that it gives when it strikes the beach.
function surfBoat(m, x, z) {
  const rows = 5,
    cuts = handheld ? 10 : 14
  const at = (side, f, h, out = 0) => [
    x + side * (1.2 * (1 - 0.93 * abs(f) ** 2.7) * (0.52 + 0.48 * sin(h * 1.4)) + out),
    1.38 + 0.98 * h + abs(f) ** 3 * (0.1 + 0.36 * h),
    z + 4.1 * f * (0.9 + 0.1 * h),
  ]
  const f = (k) => (2 * k) / cuts - 1
  for (let k = 0; k < cuts; k++) {
    const a = f(k),
      b = f(k + 1)
    m.face('#6d4630', at(-1, a, 0), at(-1, b, 0), at(1, b, 0), at(1, a, 0), 'teak', 0.4, 0.6)
    for (const side of [-1, 1]) {
      for (let j = 0; j < rows; j++) {
        const h = j / rows,
          H = (j + 1) / rows
        m.face(
          ['#8d5f40', '#a06f4b', '#96684a', '#a97a54', '#8a5a3e'][j],
          at(side, a, h),
          at(side, b, h),
          at(side, b, H),
          at(side, a, H),
          'teak',
          0.3,
          0.12,
        )
        // The stitches cross each seam.
        if (j && !handheld)
          for (const u of [0.25, 0.75]) {
            const c = a + (b - a) * u
            m.face(
              linen,
              at(side, c - 0.006, h - 0.045, 0.012),
              at(side, c + 0.006, h - 0.045, 0.012),
              at(side, c + 0.006, h + 0.045, 0.012),
              at(side, c - 0.006, h + 0.045, 0.012),
            )
          }
      }
      m.face(teak, at(side, a, 1, 0.05), at(side, b, 1, 0.05), at(side, b, 1, -0.07), at(side, a, 1, -0.07))
      m.face(
        teak,
        at(side, a, 1, 0.05),
        at(side, b, 1, 0.05),
        at(side, b, 0.92, 0.05),
        at(side, a, 0.92, 0.05),
      )
    }
  }
  for (const u of [-1, 1]) m.box(teak, x, 1.4, z + u * 4.06, 0.17, 1.52, 0.15, 'teak')
  for (const u of [-0.62, -0.31, 0, 0.31, 0.62]) {
    const [end, y, w] = at(1, u, 0.84)
    m.box(teak, x, y, w, 2 * (end - x), 0.07, 0.24, 'teak')
  }
}
// Small oil lamps where people work after dark: the stalls, the workshop doors,
// the clerk's desk, the landing and the landmarks.
function hangLamps(m, plan) {
  const list = [],
    brass = '#a9752f',
    // An open oil lamp under a small hood.
    bowl = [
      [0.02, -0.1],
      [0.045, -0.085],
      [0.1, -0.045],
      [0.125, 0.005],
      [0.118, 0.012],
      [0.08, -0.015],
      [0, -0.02],
    ],
    hood = [
      [0.105, 0.105],
      [0.06, 0.135],
      [0.022, 0.175],
      [0, 0.18],
    ]
  const hang = (x, y, z, drop = 0.4, r = 1) => {
    m.cell(x, z)
    m.box(ink, x, y + 0.1, z, 0.022, drop, 0.022)
    if (handheld) {
      m.drum(brass, x, y - 0.07, z, 0.05, 0.07, 0.13, 7)
      m.drum(brass, x, y + 0.09, z, 0.1, 0.05, 0.02, 7)
    } else {
      kit(m, x, y, z).lathe(brass, 0, 0, 0, bowl, 14)
      kit(m, x, y, z).lathe(brass, 0, 0, 0, hood, 14)
    }
    const edge = handheld ? 0.058 : 0.093
    for (const side of [-1, 1]) m.box(brass, x + side * edge, y - 0.009, z, 0.014, 0.128, 0.014)
    list.push({ x, y: y + 0.05, z, r })
  }
  const stand = (x, z, r = 1) => {
    m.cell(x, z)
    m.box('#a87f5a', x, 1.3, z, 0.1, 1.95, 0.1, 'teak')
    m.box('#a87f5a', x + 0.17, 3.12, z, 0.44, 0.06, 0.07, 'teak')
    kit(m, x, 2.89, z).rod('#79442b', [0, 0, 0], [0.23, 0.24, 0], 0.026)
    hang(x + 0.34, 2.72, z, 0.36, r)
  }
  if (!plan.country) {
    for (const q of plan.stops.slice(0, 3))
      for (const k of [-1, 1]) hang(q.x + 1.72 * k, 3.36, q.z + 2.36, 0.8, 1.15)
    hang(-1.34, 2.99, -7.9, 1.08)
    for (const z of [-4.5, -13.5]) for (const k of [-1, 1]) stand(2.95 * k, z + (k > 0 ? 1.2 : 0))
    for (const q of plan.pitches ?? []) hang(q.x, 3.02, q.z, 0.5, 0.9)
  }
  for (const q of plan.places) {
    if (q.kind !== 'house') continue
    const { x, z, d, side } = q.house
    const y = plan.i === 9 || (plan.i === 10 && x > 10 && q.house.type === 3) ? 1.42 : 0
    hang(x + 1.22, 3.5 + y, z + side * (d / 2 + 0.52), 0.5)
  }
  for (const q of plan.sights ?? [])
    if (q.name && q.type !== 'townwall') stand(q.x + Math.min(q.w / 2 + 0.7, 5), q.z - q.d / 2 - 1.1, 1.2)
  return list
}
export function portArt(plan) {
  const { i, p, features, blocks } = plan
  const root = stands(new T.Group()),
    R = rng(9973 + i),
    m = mason(root)
  land(root, plan, R)
  inlandHorizon(m, plan)
  for (const b of blocks) {
    if (b.croft) cottage(m, i, b)
    else street(m, plan, b)
  }
  for (const q of plan.places) frontage(m, plan, q)
  if (plan.country) {
    landscape(m, plan, R)
    cultivate(root, m, plan, R)
    riverWork(root, m, plan, mason)
    caveMouth(root, plan.cave, (x, z) => soilHeight(plan, x, z))
  } else acrossLanes(m, plan)
  if (!plan.country) {
    for (const f of features) landmark(m, plan, f)
    skyline(m, plan)
    for (const b of plan.bridges) bridge(m, b, i)
    if (i === 8) {
      // Madras had an open surf landing. Two of its boats are drawn up on the
      // strand beside the path to the cloth merchants.
      for (const side of [-1, 1]) m.turned(surfBoat)(m, side * 6.8, -14)
    } else if ([3, 4, 7].includes(i)) {
      const stone = tint(pier[i][2], i === 7 ? 1.35 : 1.85)
      m.box(stone, 0, -1, -12, 5.8, 2.38, 24, 'masonry')
      for (let j = 0; j < 4; j++) m.box(stone, 0, -1, -24.33 - j * 0.74, 5.8, 2.1 - j * 0.35, 0.8, 'masonry')
      quayEdge(m, i, kit)
    } else bridge(m, { x: 0, z: -12, w: 4.83, d: 24, clerk: -9 }, i)
    for (const [n, q] of plan.stops.slice(0, 3).entries()) {
      m.cell(q.x, q.z)
      stall(m, p, q, n)
    }
    for (const q of plan.pitches) pitch(m, plan, q)
    foreshore(m, plan)
    landingWorks(m, i)
    highWater(m, plan)
    duneGrass(root, plan)
    harbourCloth(root, m, plan)
    for (const b of reefs[i])
      for (let j = 0; j < 4; j++) {
        const x = b.x + 2 * sin(j * 5),
          z = b.z + 2 * cos(j * 5)
        m.drum('#584d42', x, -2, z, b.r * 0.72, 3 + sin(j * 5), 1.25, 5, 'rock')
      }
    for (let j = 0; j < 44; j++) {
      const side = j % 2 ? 1 : -1,
        hill = i === 6
      const x = side * (plan.width + (hill ? 79 : 98) + R() * 92),
        z = R() * (plan.depth + 165) - (hill ? 92 : 12)
      if (i === 3 || i === 8 || i === 5 || i === 7 || i === 11) continue
      const h = (hill ? 68 : i === 10 || i === 9 ? 46 : 21) * (0.26 + 0.76 * R())
      if (i !== 4) ridge(m, x, z, h, j, hill ? '#a26b4d' : p.palette[4], hill)
    }
  }
  root.userData.lamps = hangLamps(m, plan)
  // One pass for the whole port. Houses and landmarks share their batches.
  m.flush()
  // Low trees on the opposite bank break the level skyline across
  // Mombasa's inlet and the river at Surat. Keep the channel clear.
  const vegetation = plan.trees.filter(
    ([x, z], k) => !handheld || k % 2 || (abs(x) < plan.width + 4 && z < plan.depth + 4),
  )
  if (!plan.country && (i === 4 || i === 7)) {
    const groves = rng(377 + i)
    for (let k = 0; k < 325; k++) {
      const x = groves() * 346 - 174,
        z = -121 - groves() * 46
      if (plan.distance(x, z) < 6 || Math.abs(x) > plan.width || (handheld && k % 2)) continue
      const shade = 0.5 + 0.3 * sin(0.15 * x) + 0.15 * cos(0.07 * z)
      if (groves() < shade) vegetation.push([x, z, groves() * 0.76 + 0.23])
    }
  }
  for (const palm of [true, false]) {
    const visible = vegetation.filter(([x, z, k]) => k < (i === 5 ? 0.36 : i === 6 ? 0.87 : 0.52) === palm)
    trees(
      root,
      visible
        .map(([x, z, k]) => ({
          x,
          z,
          y: 1.32 + relief(plan, x, z),
          u: x,
          v: z,
          type: palm ? (i === 8 ? 'palmyra' : i === 5 || i === 6 ? 'date' : 'coconut') : 'mango',
          rot: 21 * k,
          scale: 0.73 + 0.82 * R(),
        }))
        .concat(palm ? [] : (plan.sights ?? []).filter((q) => q.type === 'banyan').flatMap(shadeTree)),
      palm,
      i === 5 || i === 6 ? 2 : 0,
      true,
    )
  }
  return root
}
export function disposePort(root) {
  root.traverse((m) => {
    if (!m.isMesh) return
    m.geometry.dispose()
    if (m.isInstancedMesh) m.dispose()
    if (
      !m.material.userData.shared &&
      !materials.has(m.material.userData.portKey) &&
      ![...materials.values()].includes(m.material)
    ) {
      m.material.map?.dispose()
      m.material.dispose()
    }
  })
  root.removeFromParent()
}

// Objects sit to the sides of the working path, leaving the route from
// the landing to the first broker free. Dimensions are in game metres.
function foreshore(m, plan) {
  const { p, i } = plan,
    { box, roof, arch } = m
  const [tile, wall, , , , stone] = p.palette
  const cane = '#ce9b60',
    rope = '#c88f50'
  const shed = (x, z, w) => {
    for (let k of [-1, 1])
      for (let b of [-1, 1]) box(teak, x + k * (w / 2 - 0.54), 1.34, z + b * 1.85, 0.24, 3.66, 0.24)
    ferryHouse(m, i, x, z, w)
    box(cane, x, 1.34, z, w, 0.32, 4.2, 'teak')
  }
  const screen = (x, z, n) => {
    box(teak, x, 1.36, z, 0.22, 5, 0.22)
    box(teak, x + 4 * n, 1.36, z, 0.22, 5, 0.22)
    for (let j = 0; j < 20; j++) box(rope, x + j * 0.21 * n, 2 + 0.04 * sin(j), z, 0.021, 3.6, 0.022)
    for (let j = 0; j < 12; j++) box(rope, x + 2 * n, 2 + j * 0.31, z, 4, 0.025, 0.022)
  }
  // Dockside patterns, drying yards, timber scales and customs arcades.
  if (i === 3) {
    for (let k = 0; k < 4; k++) arch(linen, -6 - k * 3.85, 1.36, -2, 3.38, 4.3, 0.9)
    box(wall, -11.8, 5.67, -2, 15.8, 0.86, 1.41)
    roof(tile, -11.8, 6.58, -2, 16.4, 3.64, 1.24, 1.1)
  } else if (i === 4) {
    shed(-10, -3, 10)
    for (let k = 0; k < 15; k++)
      box(
        k % 2 ? teak : cane,
        -10,
        1.7 + 0.27 * Math.floor(k / 4),
        -4 + 0.36 * (k % 4),
        7,
        0.26,
        0.29,
        'teak',
      )
    screen(6, -2, 1)
  } else if (i === 6) {
    for (let k of [-1, 1]) {
      box(stone, k * 5, 1.33, -3.6, 2, 6.6, 2.32, 'masonry')
      box(linen, k * 5, 7.78, -3.6, 2.3, 0.29, 2.5)
      for (const n of [-1, 1]) box(stone, k * 5 + n * 0.66, 8, -3.6, 0.62, 0.84, 2.2)
    }
    arch('#d8aa73', 0, 1.33, -3.65, 8.1, 7, 1.83)
  } else if (i === 9) {
    shed(11, -4, 9)
    screen(-7, -1, -1)
  } else if (i === 10) {
    shed(-10, -4, 7)
    for (let k = 0; k < 5; k++) {
      box('#555055', -11.42 + 0.66 * k, 1.73, -5, 0.52, 0.46, 0.84)
      box('#aea298', -11.42 + 0.66 * k, 2.19, -5, 0.54, 0.09, 0.9)
    }
  } else if (i === 11) {
    box(teak, -9, 1.3, -5, 0.36, 8, 0.36)
    box(teak, -6.5, 8.67, -5, 6.6, 0.27, 0.32)
    for (let u of [-4, -3.77]) box(rope, u, 5.13, -5, 0.048, 3.5, 0.048)
    box(cane, -3.89, 4.34, -5, 1.41, 1.25, 1.41, 'teak')
  }
  // A short, readable counter at the agents' station.
  const q = plan.stops[3]
  box(teak, q.x, 1.37, q.z + 1.53, 2.5, 1, 0.83, 'teak')
  box(linen, q.x, 2.38, q.z + 1.53, 1, 0.03, 0.54)
  for (let sign of [-1, 1]) box(teak, q.x + sign * 1.26, 1.34, q.z + 1.61, 0.13, 3, 0.16)
  roof(p.palette[0], q.x, 4.27, q.z + 1.6, 3.7, 2.58, 1, 0.52)
}

// Lacquered door leaves, hanging fringes and work set outside the door.
function frontage(m, plan, q) {
  if (q.kind === 'walker' || q.kind === 'cave') return
  const { i, p } = plan,
    { box, face, drum } = m,
    [tile, , trim] = p.palette
  m.cell(q.x, q.z)
  if (q.kind === 'pass') {
    for (const sign of [-1, 1]) {
      const x = q.x + sign * 2.25,
        z = q.z
      box(teak, x, 1.33, z, 0.14, 4.16, 0.14)
      drum('#dda250', x, 5.49, z, 0.18, 0.25, 0.04, 7)
      for (let k = 0; k < 4; k++)
        box(k === 1 ? linen : trim, x + sign * 0.46, 4.8 - 0.42 * k, z, 0.91, 0.43, 0.044)
      for (let k = 0; k < 3; k++)
        drum('#e7b86a', x + sign * 0.26, 1.32 + 0.27 * k, z, 0.48, 0.26, 0.5, 10, 'cane')
    }
    box(teak, q.x, 5.19, q.z, 5.12, 0.16, 0.16)
    for (let k = -4; k <= 4; k++)
      box(
        k % 2 === 0 ? linen : '#b94228',
        q.x + k * 0.48,
        4.84 - 0.17 * cos(k),
        q.z,
        0.46,
        0.38 + 0.17 * cos(k),
        0.086,
      )
    return
  }
  const b = q.house,
    a = neighbour(i, q.id),
    x = b.x,
    s = b.side,
    z = b.z + s * (b.d / 2 + 0.21)
  const y = 1.34 + (i === 9 || (i === 10 && x > 10 && b.type === 3) ? 1.42 : 0)
  const c = ['#a03d24', trim, '#37546c', '#964528', '#265247'][a.id - 2]
  for (let side of [-1, 1]) {
    box(c, x + 0.91 * side, y, z, 0.18, 2.71, 0.22)
    for (let j = 0; j < 6; j++)
      box(linen, x + 0.91 * side, y + 0.17 + 0.39 * j, z + s * 0.12, 0.17, 0.061, 0.032)
    for (let j = 0; j < 3; j++)
      box(teak, x + (0.12 + j * 0.26) * side, y, z + s * 0.14, 0.25, 2.44, 0.052, 'teak')
    drum('#ddb56d', x + side * 0.21, y + 1.08, z + s * 0.21, 0.063, 0.13)
  }
  box(c, x, y + 2.5, z, 2.22, 0.28, 0.38)
  for (let n = -5; n <= 5; n++) {
    const u = x + n * 0.37,
      v = z + s * 2.02,
      h = y + 2.84
    face(
      n % 3 ? c : linen,
      [u - 0.185, h + 0.25, z],
      [u + 0.185, h + 0.25, z],
      [u + 0.185, h - 0.16, v],
      [u - 0.185, h - 0.16, v],
      'canvas',
    )
    box(n % 3 ? c : linen, u, h - 0.33, v, 0.37, 0.18, 0.05)
  }
}
function landscape(m, plan, R) {
  const { i, stones } = plan,
    { box, drum, face } = m
  for (const q of stones) {
    const { x, z, h, w, d } = q
    m.cell(x, z)
    let prev
    for (let k = 0; k <= 4; k++) {
      const loop = Array.from({ length: 9 }, (_, n) => {
        const a = (n * PI * 2) / 9 + x,
          r = (0.48 - 0.078 * k) * (1 + 0.24 * sin(n * 2 + z + k * 0.62))
        return [
          x + w * (r * cos(a) + k * 0.028),
          0.35 + (h + 1) * k * 0.25 * (1 + 0.087 * cos(3 * n + x)),
          z + d * (r * sin(a) + k * 0.019),
        ]
      })
      if (prev)
        for (let n = 0; n < 9; n++) {
          const r = (n + 1) % 9,
            c = tint(i === 6 ? '#94523f' : '#bf805e', 0.84 + R() * 0.29)
          face(c, prev[n], prev[r], loop[r], loop[n], 'rock')
          if (k === 4) face(c, loop[n], loop[r], loop[0])
        }
      prev = loop
    }
  }
  if (i === 5 || i === 6) {
    for (let j = -6; j <= 6; j++) ridge(m, 45 * j, 316, 65 + R() * 62, 3 * j, plan.p.palette[5], true)
    if (i === 6)
      for (const side of [-1, 1])
        for (let j = -2; j <= 9; j++)
          ridge(
            m,
            side * (plan.width + 86 + 14 * sin(j)),
            j * 29,
            26 + R() * 57,
            j * 2.7,
            plan.p.palette[5],
            true,
          )
  }
  for (const q of plan.places.filter((q) => q.house)) {
    const x = q.x - 5,
      z = q.z - 3
    m.cell(x, z)
    if (i === 11 && q.id === 5) {
      for (const u of [-1, 1]) {
        drum('#685343', x + u * 0.66, 1.34, z, 0.64, 2.31, 0.64, 12, 'rock')
        drum(teak, x + u * 0.66, 3.64, z, 0.25, 0.92)
      }
      box(teak, x, 4.16, z, 4, 0.26, 0.83)
    } else if (i === 5 || i === 3 || i === 6) {
      drum('#cc955c', x, 1.34, z, 1.4, 1.17, 1.25, 14, 'masonry')
      drum('#384c47', x, 2.52, z, 1, 0.035)
      box(teak, x, 4.1, z, 3.1, 0.14, 0.19)
      for (const sign of [-1, 1]) box(teak, x + sign * 1.39, 1.31, z, 0.16, 2.85, 0.16)
      box('#d59644', x, 2.64, z, 0.03, 1.53, 0.04)
    }
  }
}

// Coarse grass holds the top of the beach together. It grows in clumps, thick
// where nobody walks and gone where boats are drawn up.
function duneGrass(root, plan) {
  const R = rng(4417 + plan.i),
    spots = [],
    dry = plan.i === 5 || plan.i === 6
  const step = handheld ? 1.1 : 0.42
  for (let u = -plan.width - 14; u < plan.width + 14; u += step) {
    const clump = 0.5 + 0.31 * sin(0.37 * u + plan.i) + 0.27 * sin(0.093 * u + 2.1) + 0.2 * sin(1.13 * u)
    if (abs(u) < 7.5 || R() > clump * (dry ? 0.5 : 1)) continue
    const x = u + R() - 0.5,
      z = plan.edge(x) + 0.75 + R() ** 1.6 * 4.6
    const d = plan.distance(x, z)
    if (d < 0.55 || d > 6 || (d > 1.7 && !plan.free(x, z))) continue
    if (plan.strandGoods.some((q) => abs(q.x - x) < 3.4 && abs(q.z - z) < 2)) continue
    spots.push([x, soilHeight(plan, x, z) - 0.05, z, 0.36 + 0.62 * R() * clump, R() * 3.1, 0.72 + 0.4 * R()])
  }
  rustlingGrass(plan.i, spots)
  grasses(root, dry ? 2 : 0, spots)
}

// Scatter along the line where waves leave shell chips, pebbles and torn
// fronds. All pieces share the foreshore's geometry and draw call.
function highWater(m, plan) {
  const R = rng(9028 + plan.i)
  const scatter = (x, y, z, a, w, h, l, c) => {
    const point = (u, v, r = 0) => [
      x + cos(a) * u * w - sin(a) * v * l,
      y + r,
      z + sin(a) * u * w + cos(a) * v * l,
    ]
    const ridge = point(0.13, 0.14, h)
    const rim = [point(-1, -0.39), point(0.44, -1), point(1, 0.22), point(-0.36, 1)]
    for (let j = 0; j < 4; j++) m.face(tint(c, 1.08 - 0.116 * j), rim[j], rim[(j + 1) % 4], ridge)
  }
  for (let k = 0; k < (handheld ? 91 : 159); k++) {
    const u = R() * 202 - 101
    if (abs(u) < 5) continue
    const gap = 1.73 + R() ** 2 * 1.27 + 0.25 * sin(0.8 * u)
    const c = ['#fff1ce', '#c69a72', '#a7805b', '#935e43', '#fce0ba', '#76564a'][k % 6]
    for (let j = 0; j < 6; j++) {
      const x = u + (R() - 0.5) * 2,
        z = plan.edge(x) + gap + 0.47 * R()
      if (plan.distance(x, z) < 1.54) continue
      const w = 0.018 + R() ** 4 * 0.098
      scatter(x, 1.344, z, PI * R(), w, w * (0.15 + 0.31 * R()), w * (0.41 + 0.31 * R()), c)
    }
    if (k % 6 !== 0 || plan.i === 5 || plan.i === 6) continue
    const dir = 0.36 * sin(u) + 0.18 * R()
    for (let l = 0; l < 11; l++) {
      const x = u + l * 0.055,
        z = plan.edge(u) + gap + 0.41 + dir * l * 0.055
      if (plan.distance(x, z) < 1.56) continue
      const w = 0.089 + 0.057 * sin(l * 0.31)
      scatter(x, 1.348, z, dir + (l % 2 ? 0.7 : -0.7), w, 0.023, 0.032, l % 3 ? '#917443' : '#685531')
    }
  }
}
