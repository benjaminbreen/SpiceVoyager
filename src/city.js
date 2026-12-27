import { stands } from './solids.js'
import { lampGlow } from './lamplight.js'
import { goanRoof } from './roofline.js'
import { breeze } from './ground.js'
import { receiveSun } from './goaLight.js'
import * as T from 'three'
import { swatch, handheld } from './mesh.js'
import { proud } from './proud.js'
import { height, ports } from './coasts.js'
import { lots, precincts, cloisters, customs, strand } from './velha.js'
const { sin, cos, abs, min, max, sqrt, PI, hypot } = Math
const plaster = 0xeed7a6,
  lime = 0xfff2ce,
  laterite = 0x964d38,
  shadow = 0x3d2524,
  dark = 0x231a1b,
  umber = 0x663b29
const colors = new Map()
const color = (c) => {
  if (!colors.has(c)) colors.set(c, new T.Color(c))
  return colors.get(c)
}
// All coordinates are relative to the port. Batch the walls, tiled roofs and
// woodwork together by encoding the surface in the third texture coordinate.
class Mason {
  xyz = []
  uv = []
  tint = []
  idx = []
  constructor() {
    this.set(0, 0, 0)
  }
  set(x, z, y, turn = 0) {
    this.x = x
    this.z = z
    this.y = y
    this.c = cos(turn)
    this.s = sin(turn)
  }
  face(c, a, b, d, e, kind = 0, shade = 1) {
    const col = color(c),
      base = this.xyz.length / 3
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      l = sqrt(dx * dx + dy * dy + dz * dz) || 1
    const vert = (p) => {
      const [x, y, z] = p
      this.xyz.push(this.x + x * this.c + z * this.s, this.y + y, this.z + z * this.c - x * this.s)
      const m = x - a[0],
        n = y - a[1],
        o = z - a[2],
        u = (m * dx + n * dy + o * dz) / l
      this.uv.push(u, sqrt(max(0, m * m + n * n + o * o - u * u)), kind, y)
      const f = shade * (kind === 2 ? 0.94 + 0.06 * min(1, max(0, y)) : 0.53 + 0.47 * min(1, max(0, y * 0.4)))
      this.tint.push(f * col.r, f * col.g, f * col.b)
    }
    vert(a)
    vert(b)
    vert(d)
    this.idx.push(base, base + 1, base + 2)
    if (e) {
      vert(e)
      this.idx.push(base, base + 2, base + 3)
    }
  }
  box(c, x, b, z, w, h, d, k = 0) {
    const [px, py, pz] = proud(w, h, d, x + b * 3 + z * 7)
    w += 2 * px
    d += 2 * pz
    b -= py
    h += 2 * py
    const i = x - w * 0.5,
      j = x + w * 0.5,
      l = z - d * 0.5,
      r = z + d * 0.5,
      t = b + h
    this.face(c, [i, b, r], [j, b, r], [j, t, r], [i, t, r], k)
    this.face(c, [j, b, l], [i, b, l], [i, t, l], [j, t, l], k)
    this.face(c, [j, b, r], [j, b, l], [j, t, l], [j, t, r], k, 0.91)
    this.face(c, [i, b, l], [i, b, r], [i, t, r], [i, t, l], k, 0.93)
    this.face(c, [i, t, r], [j, t, r], [j, t, l], [i, t, l], k)
  }
  panel(c, x, b, z, w, h, side = false, kind = 0) {
    const u = side ? 0 : w / 2,
      v = side ? w / 2 : 0
    this.face(c, [x - u, b, z + v], [x + u, b, z - v], [x + u, b + h, z - v], [x - u, b + h, z + v], kind)
  }
  // A raised clay cap follows each hip from corner to ridge.
  trim(a, b, r, c) {
    const dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = hypot(dx, dz) || 1
    const edge = (p, k) => [p[0] - (r * k * dz) / l, p[1] + (k ? 0.023 : r), p[2] + (r * k * dx) / l]
    for (const k of [-1, 1]) this.face(c, edge(a, k), edge(b, k), edge(b, 0), edge(a, 0), 0, k < 0 ? 0.79 : 1)
  }
  roof(c, x, b, z, w, d, h, cut = 0.91) {
    const u = w * 0.5,
      v = d * 0.5,
      l = x - u,
      r = x + u,
      f = z + v,
      a = z - v,
      t = b + h
    const hip = min(u, v) * cut
    const p = [x - (w > d ? u - hip : 0), t, z + (w > d ? 0 : v - hip)]
    const q = [2 * x - p[0], t, 2 * z - p[2]]
    const A = [l, b, f],
      B = [r, b, f],
      C = [r, b, a],
      D = [l, b, a]
    this.face(c, A, B, w > d ? q : p, w > d ? p : null, 2)
    this.face(c, B, C, q, w > d ? null : p, 2, 0.925)
    this.face(c, C, D, w > d ? p : q, w > d ? q : null, 2, 0.88)
    this.face(c, D, A, p, w > d ? null : q, 2)
    const capWidth = w > 11 || d > 14 ? 0.175 : 0.115
    if (!handheld || capWidth > 0.12) {
      for (const [a, b] of [
        [A, p],
        [B, w > d ? q : p],
        [C, q],
        [D, w > d ? p : q],
      ])
        this.trim(a, b, capWidth, 0xdf8e59)
    }
    this.trim(p, q, capWidth * 1.26, 0xf2aa68)
  }
  round(c, x, b, z, r, r2, h, n = 12) {
    if (handheld && max(r, r2) < 0.56) n = min(n, 6)
    for (let j = 0; j < n; j++) {
      const a = (j * PI * 2) / n,
        beta = ((j + 1) * PI * 2) / n
      const pt = (a, s, y) => [x + s * sin(a), y, z + s * cos(a)]
      this.face(
        c,
        pt(a, r, b),
        pt(beta, r, b),
        pt(beta, r2, b + h),
        r2 ? pt(a, r2, b + h) : null,
        0,
        0.84 + 0.16 * (j % 2),
      )
    }
  }
  arc(c, x, b, z, r, f, n = handheld ? 7 : 12) {
    for (let j = 0; j < n; j++) {
      const a = (j * PI) / n,
        t = ((j + 1) * PI) / n
      const pt = (a, s) => [x + s * cos(a), b + s * sin(a), z]
      this.face(c, pt(a, f), pt(t, f), pt(t, r), r ? pt(a, r) : null)
    }
  }
  window(x, b, z, r, h, trim = lime) {
    this.panel(trim, x, b - 0.14, z, 2 * r + 0.36, h + 0.14)
    this.arc(trim, x, b + h, z, 0, r + 0.18)
    this.arc(shadow, x, b + h, z + 0.02, 0, r)
    this.panel(dark, x, b, z + 0.026, 2 * r, h)
    this.panel(umber, x, b, z + 0.04, 0.09, h + r)
    this.panel(umber, x, b + 0.64 * h, z + 0.04, 2 * r, 0.085)
    this.box(trim, x, b - 0.19, z, 2 * r + 0.48, 0.19, 0.47)
  }
  cross(x, b, z, s = 1) {
    this.box(umber, x, b, z, 0.24 * s, 2.64 * s, 0.24 * s)
    this.box(umber, x, b + 1.62 * s, z, 1.73 * s, 0.25 * s, 0.25 * s)
  }
  build(root, mat, cast = true) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3))
    g.setAttribute('mason', new T.Float32BufferAttribute(this.uv, 4))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const m = new T.Mesh(g, mat)
    m.receiveShadow = true
    m.castShadow = cast
    root.add(m)
    return m
  }
}
function finish() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.9, side: T.DoubleSide, vertexColors: true })
  mat.onBeforeCompile = (s) => {
    for (const key of ['plaster', 'tile', 'masonry', 'teak', 'ajrak'])
      s.uniforms[key] = { value: swatch(key) }
    s.uniforms.air = breeze
    s.uniforms.lampGlow = lampGlow
    s.vertexShader =
      'uniform float air; attribute vec4 mason; varying vec4 limeUV;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlimeUV=mason; if(mason.z>7.5) transformed.y+=.083*sin(air*1.7+position.x*1.4+position.z*.7)*max(0.,-mason.w);',
      )
    s.fragmentShader =
      'uniform float lampGlow;uniform sampler2D plaster,tile,masonry,teak,ajrak;varying vec4 limeUV;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 uv=limeUV.xy;
    float kind=limeUV.z;
    float h=limeUV.w;
    vec3 tex=texture2D(plaster,uv*vec2(.16,.21)).rgb;
    float fleck=sin(streetPoint.x*2.7+streetPoint.z*3.14+sin(streetPoint.y*.84));
    vec3 wash=vec3(.58)+.66*tex.rrr+vec3(.03,.08,.14)*(tex.g-.55);
    wash*=mix(vec3(.58,.56,.47),vec3(1.),smoothstep(-.4,1.31,h+.46*fleck-.41*tex.r));
    if(kind<.5){
      diffuseColor.rgb*=wash;
    }else if(kind<1.5){
      vec3 rock=texture2D(masonry,uv*vec2(.24,.32)).rgb;
      diffuseColor.rgb*=vec3(.39)+1.17*rock;
    }else if(kind<2.5){
      vec3 terra=texture2D(tile,uv*vec2(.49,.46)).rgb;
      float wear=texture2D(plaster,streetPoint.xz*.068).r;
      float f=.53+.49*terra.r+.99*terra.g+.33*(wear-.6);
      f*=.55+.45*smoothstep(0.,.32,uv.y);
      diffuseColor.rgb*=vec3(f,f*(.83+terra.g),f*(.86+terra.b));
    }else if(kind<3.5){
      // Deeply set window with two louvred shutters and a lime surround.
      vec2 a=abs(uv-vec2(.515,.71));
      float edge=max(a.x/.515,a.y/.71);
      float slat=fract(uv.y*8.);
      float lattice=1.-smoothstep(.04,.21,fwidth(uv.y));
      diffuseColor.rgb*=.53+.54*smoothstep(.07,.52,uv.y);
      diffuseColor.rgb*=1.+lattice*(.51*slat-.38)*step(.04,a.x)*step(edge,.8);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.019,.009),smoothstep(.74,.8,edge));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.61,.37),smoothstep(.85,.9,edge));
    }else if(kind<4.5){
      diffuseColor.rgb*=vec3(.61)+texture2D(teak,uv.yx*vec2(.31,.69)).rrr*1.1;
    }else if(kind<5.5||kind>7.5){
      vec3 print=texture2D(ajrak,uv*vec2(.67,.5)).rgb;
      diffuseColor.rgb*=vec3(.58)+.79*print.rrr;
    }else if(kind<6.5){
      // An arcade in two storeys. UV coordinates are in metres.
      vec2 bay=vec2(abs(mod(uv.x,2.86)-1.43),mod(uv.y,3.79));
      float radius=length(vec2(bay.x,max(0.,bay.y-2.01)));
      float opening=(1.-smoothstep(.948,1.006,radius))*smoothstep(.31,.38,bay.y);
      vec3 soffit=vec3(.092,.05,.035)*(.41+.57*smoothstep(.1,1.1,bay.y));
      float ledge=smoothstep(.135,.17,abs(bay.y-.2));
      float rail=1.-smoothstep(.038,.073,abs(mod(bay.x,.233)-.116));
      float grille=step(3.79,uv.y)*(1.-smoothstep(1.06,1.13,bay.y))*max(rail,step(.94,bay.y));
      vec3 plaster=wash*mix(.6,1.,ledge);
      plaster*=mix(.66,1.,smoothstep(1.12,1.24,radius));
      diffuseColor.rgb=mix(diffuseColor.rgb*plaster,mix(soffit,vec3(.39,.209,.105),grille),opening);
    }else{
      vec2 pane=abs(vec2(mod(uv.x,2.69),mod(h,3.16))-vec2(1.345,1.64));
      float ink=1.-smoothstep(.55,.69,max(pane.x,.8*pane.y));
      diffuseColor.rgb=mix(diffuseColor.rgb*wash,vec3(.038,.042,.033),ink*step(.4,h));
    }
  `,
      )
    // Candle and oil light behind the shutters and under the arcades.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
    #include <emissivemap_fragment>
    if(lampGlow>.01&&kind>2.5&&kind<6.5&&(kind<3.5||kind>5.5)){
      vec3 cell=floor(vec3(streetPoint.x*.23,streetPoint.y*.33,streetPoint.z*.23));
      float home=fract(sin(dot(cell,vec3(12.99,78.23,37.72)))*4375.85);
      float on=smoothstep(home*1.4,home*1.4+.12,lampGlow);
      float gap=1.-smoothstep(.03,.2,dot(diffuseColor.rgb,vec3(.33)));
      totalEmissiveRadiance+=vec3(1.,.5,.15)*on*(kind<3.5?.12+.9*gap:.55*gap);
    }
  `,
    )
    receiveSun(s)
  }
  return mat
}
const palette = [
  0xffdfab, 0xffefc5, 0xd59260, 0xe2b374, 0xe9ddb2, 0xb57550, 0xd8a678, 0xf9dfb5, 0xebb078, 0xffe6cd,
  0xc78a58,
]
const tile = [0xaa5337, 0x864433, 0xa36248, 0x763931, 0xb96236, 0xc87949, 0x99402a]
function house(m, p, detail) {
  const { w, d, h, style, x, z, turn } = p
  const bazaar = abs(x) < 16 && z < -20,
    variant = Math.floor(p.detail * 107)
  const wall = palette[bazaar ? [0, 1, 4, 7, 8, 6, 3][variant % 7] : style],
    cap = tile[Math.floor(p.detail * tile.length)],
    shutter = [0x17554c, 0x346259, 0x6b3326, 0x26393a, 0x563126, 0x334e54][variant % 6]
  const y = height(1, -x, z)
  m.set(x, z, y, turn)
  const f = d / 2,
    roof = h + 0.21
  const { rise, hip } = goanRoof(p)
  if (detail === 'far') {
    m.box(wall, 0, -3, 0, w, h + 3.21, d, 7)
    m.roof(cap, 0, roof, 0, w + 0.91, d + 0.96, rise, hip)
    return
  }
  if (!detail) {
    m.box(wall, 0, -3, 0, w, h + 3, d)
    m.box(0x522817, 0, h - 0.24, 0, w + 0.72, 0.45, d + 0.78)
    m.roof(cap, 0, roof, 0, w + 0.91, d + 0.96, rise, hip)
    for (const a of [-1, 1]) {
      m.panel(0x683924, 0, h - 0.44, (f + 0.023) * a, w, 0.2)
      if (h > 5) m.panel(lime, 0, 3.19, (f + 0.032) * a, w, 0.15)
    }
    if ((variant % 3 !== 0 || bazaar) && h > 5) {
      m.box(0x513527, 0, 3.06, f + 0.425, w * 0.79, 0.21, 0.97, 4)
      m.panel(shutter, 0, 3.27, f + 0.875, w * 0.77, 0.61)
      m.panel(wood, 0, 3.88, f + 0.89, w * 0.79, 0.099)
    }
    m.panel(shadow, 0, 0, f + 0.015, 1.38, 2.28)
    if (bazaar) {
      m.box(wood, 0, 0.81, f + 0.72, w * 0.82, 0.15, 1.02)
      for (const k of [-1, 1]) m.box(wood, k * w * 0.31, 0, f + 0.72, 0.21, 0.84, 0.64)
      if (!handheld)
        for (let j = -2; j <= 2; j++)
          m.panel(
            [0xc05c31, 0x98552a, 0x245d5c, 0x9b3322][(j + variant + 2) % 4],
            j * 0.94,
            0.31,
            f + 1.232,
            0.92,
            0.61,
            false,
            5,
          )
    }
    m.panel(0x6b3826, 0, 0, -f - 0.015, 1.38, 2.28)
    if (style % 3 === 1 || bazaar) arcade(m, w, f, variant, bazaar)
    if (variant % 3 === 1) {
      m.box(laterite, w * 0.29, h - 0.08, -0.95, 0.61, 1.95, 0.62, 1)
      m.box(plaster, w * 0.29, h + 1.8, -0.95, 0.81, 0.2, 0.82)
    }
    for (const k of [-1, 1]) {
      for (let j = 0; j < (h > 5 ? 2 : 1); j++) {
        const a = 1 + j * 3
        for (const sign of [-1, 1]) {
          m.panel(shutter, w * 0.297 * k, a, (f + 0.026) * sign, 1.03, 1.42, false, 3)
          m.panel(shutter, (w * 0.5 + 0.026) * sign, a, d * 0.251 * k, 1.03, 1.42, true, 3)
        }
      }
    }
    return
  }
  m.box(laterite, 0, -2, 0, w + 0.18, 2.51, d + 0.18, 1)
  m.box(lime, 0, 0.45, 0, w + 0.27, 0.13, d + 0.26)
  for (const a of [-1, 1]) {
    m.box(lime, w * 0.5 * a, 0, f, 0.21, h, 0.21)
    m.box(lime, 0.8 * a, 0, f, 0.19, 2.53, 0.28)
    for (let j = 0; j < (h > 5 ? 2 : 1); j++) {
      const X = w * 0.297 * a,
        b = 1 + j * 3
      m.box(lime, X, b - 0.16, f, 1.39, 0.17, 0.41)
      m.box(lime, X, b + 1.39, f, 1.42, 0.17, 0.36)
      for (const k of [-1, 1]) m.box(shutter, X + k * 0.62, b, f + 0.095, 0.24, 1.4, 0.15)
      for (let l = 0; l < 6; l++) m.panel(0xb39366, X, b + l * 0.21 + 0.09, f + 0.06, 0.94, 0.04)
    }
  }
  m.box(lime, 0, 2.46, f, 1.96, 0.19, 0.47)
  m.box(umber, 0, 0.02, f + 0.14, 1.28, 2.19, 0.15)
  for (let k = 0; k < 3; k++) m.box(laterite, 0, 0.08 * k, f + 0.37 - k * 0.09, 1.81, 0.08, 0.8 - k * 0.15, 1)
  if (h > 5) {
    m.box(lime, 0, 3.3, 0, w + 0.22, 0.2, d + 0.22)
    m.panel(shutter, 0, 3.5, f + 0.08, 1.22, 2.13)
    if (variant % 3 !== 0 || bazaar) {
      m.box(umber, 0, 3.25, f + 0.43, w * 0.76, 0.21, 1.1)
      m.box(wood, 0, 4.26, f + 0.94, w * 0.76, 0.109, 0.109)
      for (let j = -6; j <= 6; j++) m.panel(wood, j * w * 0.06, 3.43, f + 0.993, 0.08, 0.85)
      if (bazaar || variant % 2 === 1) {
        const pos = sin(variant * 3) * w * 0.18
        m.panel(awningPaint[variant % 7], pos, 3.36, f + 1.018, 1.17, 0.96, false, 5)
        m.panel(lime, pos, 3.41, f + 1.024, 1.17, 0.063)
      }
    }
  }
  if (bazaar) goods(m, f, variant)
}
const wood = 0x673b25

function tower(m, x, z, w, h, round, wall, cap) {
  const r = w * 0.5
  if (round) {
    m.round(wall, x, -2, z, r, r, h + 2)
    for (const y of [1, h * 0.51, h - 1]) m.round(lime, x, y, z, r + 0.21, r + 0.21, 0.43)
    m.round(cap, x, h, z, r + 0.36, 0.12, r * 1.31)
    m.cross(x, h + r * 1.24, z, 0.8)
    return
  }
  m.box(wall, x, -2, z, w, h + 2, w)
  for (const y of [0, h * 0.36, h * 0.64, h * 0.73, h - 0.9, h - 0.31]) {
    m.box(lime, x, y, z, w + 0.62, 0.37, w + 0.62)
    m.box(0xccac86, x, y - 0.12, z, w + 0.42, 0.12, w + 0.42)
  }
  for (const k of [-1, 1])
    for (const l of [-1, 1]) {
      const u = x + k * (r - 0.26),
        v = z + l * (r - 0.26)
      m.box(lime, u, 0, v, 0.78, h, 0.78)
      m.round(lime, u, h, v, 0.46, 0.18, 1.34, 6)
      m.round(0xc18c54, u, h + 1.34, v, 0.22, 0.05, 0.61, 6)
    }
  for (let i = 0; i < 4; i++) {
    const a = PI * i * 0.5,
      U = x + sin(a) * (r + 0.064),
      V = z + cos(a) * (r + 0.064)
    const y = h * 0.76
    m.panel(0x523732, U, y, V, w * 0.41, h * 0.14, i % 2)
    m.panel(shadow, U, h * 0.464, V, w * 0.217, h * 0.095, i % 2)
    const face = (offset, bottom, width, rise, col) => {
      m.panel(col, U + sin(a) * offset, bottom, V + cos(a) * offset, width, rise, i % 2)
    }
    face(0.016, y - 0.21, w * 0.57, 0.28, lime)
    face(0.029, y + 0.021, w * 0.043, h * 0.14, umber)
    face(0.04, y + h * 0.093, w * 0.42, 0.15, umber)
    face(0.022, h * 0.464 - 0.19, w * 0.288, 0.195, lime)
    face(0.022, h * 0.559, w * 0.28, 0.18, lime)
    for (let j = -1; j <= 1; j += 2)
      m.box(lime, U + j * cos(a) * w * 0.24, y - 0.25, V - j * sin(a) * w * 0.24, 0.25, h * 0.16, 0.25)
  }
  m.window(x, h * 0.76, z + r + 0.105, w * 0.205, h * 0.134)
  m.box(0xb28561, x, h - 0.066, z, w + 0.38, 0.16, w + 0.38)
  m.round(wall, x, h, z, r * 0.73, r * 0.64, 0.85, 8)
  m.round(cap, x, h + 0.85, z, r * 0.75, 0.26, w * 0.42, 8)
  m.cross(x, h + 1 + w * 0.4, z, 0.75)
}
function church(m, p) {
  const { w, d, h, x, z, style, turn } = p,
    front = d / 2
  const y = height(1, -x, z)
  m.set(x, z, y, turn)
  const abbey = style === 'abbey',
    dome = style === 'dome',
    small = style === 'chapel',
    jesuit = style === 'jesuit',
    castle = style === 'rosary'
  const wall = jesuit ? 0xd39b74 : abbey ? 0xe8c39f : dome ? 0xfff0c9 : 0xf7e4be
  const cap = abbey || jesuit ? 0xb04428 : 0xc75d34
  const e = h * (jesuit ? 0.61 : 0.49),
    core = w * 0.65
  m.box(laterite, 0, -6, 0, w + 0.3, 7, d + 0.35, 1)
  m.box(wall, 0, 0.65, 0, w, e * 0.62, d)
  m.roof(cap, 0, 0.65 + e * 0.62, 0, w + 0.9, d + 0.7, e * 0.27)
  m.box(wall, 0, 1, 0, core, e - 1, d)
  m.roof(cap, 0, e, 0, core + 0.43, d + 0.65, e * 0.24)
  for (const a of [-1, 1]) {
    m.box(lime, a * w * 0.5, e * 0.6, 0, 0.53, 0.57, d + 0.35)
    for (let i = 0; i < 8; i++) {
      const Z = -d * 0.5 + 1.22 + (i * (d - 2.44)) / 7
      m.box(wall, a * w * 0.5, 0.59, Z, 1, e * 0.62, 0.96)
      m.box(lime, a * w * 0.5, e * 0.58, Z, 1.31, 0.53, 1.17)
      if (i === 7) continue
      m.panel(shadow, a * (w * 0.5 + 0.106), e * 0.265, Z + d / 16, 1.11, e * 0.24, true)
      m.panel(0x68453b, a * (core * 0.5 + 0.054), e * 0.78, Z + d / 16, 0.97, e * 0.164, true)
    }
  }
  // The river and hill approaches see the chancel long before the doors.
  for (const sign of [-1, 1]) {
    m.box(lime, sign * w * 0.41, 0.32, -front, 0.59, e * 0.61, 0.56)
    m.box(lime, sign * core * 0.457, e * 0.61, -front, 0.52, e * 0.4, 0.51)
    m.panel(shadow, w * 0.205 * sign, e * 0.24, -front - 0.088, w * 0.054, e * 0.21)
    m.box(lime, sign * w * 0.205, e * 0.24 - 0.14, -front, w * 0.09, 0.24, 0.5)
  }
  m.box(plaster, 0, e * 0.604, -front, w + 0.37, 0.43, 0.64)
  m.box(lime, 0, e - 0.29, -front, core + 0.38, 0.39, 0.47)
  m.panel(umber, 0, e * 0.72, -front - 0.033, 1.7, e * 0.19)
  m.box(lime, 0, e * 0.72 - 0.17, -front, 2.2, 0.23, 0.66)
  const face = front + 0.5
  m.box(wall, 0, 0, front - 0.65, w, e + 1.4, 2.3)
  for (let j = 0; j < 4; j++)
    m.box(0xd9ae87, 0, -1.87, front + 1.2, w * 0.83, 1.87 + 0.19 * (j + 1), 2.45 - j * 0.54, 1)
  for (const top of [e * 0.52, e + 1.3]) {
    m.box(lime, 0, top, face, w + 0.21, 0.39, 0.64)
    m.box(0xb58661, 0, top - 0.32, face, w + 0.13, 0.12, 0.48)
  }
  const pil = jesuit ? 0xf4c292 : lime
  for (const j of [-3, -1, 1, 3]) {
    const u = j * w * 0.108
    m.box(pil, u, 0.2, face, 0.71, e + 1.1, 0.84)
    for (const k of [0.69, e * 0.49, e * 0.58, e + 0.68]) m.box(lime, u, k, face, 1.11, 0.5, 1.08)
  }
  for (const j of [-1, 0, 1]) {
    const r = j ? w * 0.042 : w * 0.062
    const rise = e * (j ? 0.21 : 0.275),
      X = j * w * 0.214
    m.window(X, 0.79, face + 0.05, r, rise, pil)
    m.panel(0x5b3120, X, 0.79, face + 0.131, r * 1.93, rise, false, 4)
    m.panel(shadow, X, 0.79, face + 0.137, 0.07, rise)
    if (!j) {
      m.arc(pil, X, 0.79 + rise, face + 0.26, r + 0.18, r + 0.47)
      m.box(pil, 0, 1.11 + rise + r, face, r * 2 + 0.97, 0.22, 0.74)
      for (const k of [-1, 1]) {
        m.round(pil, k * (r + 0.34), 0.79, face + 0.34, 0.242, 0.188, rise, 8)
        m.box(lime, k * (r + 0.34), rise + 0.52, face + 0.34, 0.56, 0.28, 0.59)
        m.box(lime, k * (r + 0.34), 0.78, face + 0.34, 0.63, 0.44, 0.63)
      }
    }
    m.window(j * w * 0.214, e * 0.62, face + 0.05, r * 0.79, e * 0.182, pil)
  }
  const top = e + 1.64
  for (let k = 0; k < 4; k++)
    m.box(k % 2 ? pil : wall, 0, top + k * 0.78, face - 0.49, w * (0.73 - 0.12 * k), 0.89, 1.08)
  m.arc(lime, 0, top + 2.77, face + 0.19, 0, w * 0.112)
  m.window(0, top + 0.22, face + 0.28, 0.65, 1.14, wall)
  m.cross(0, top + 2.7 + w * 0.11, face - 0.17)
  for (const a of [-1, 1]) {
    if (jesuit || small) m.round(lime, w * 0.38 * a, top, face, 0.71, 0.1, 2.49, 6)
    else
      tower(
        m,
        w * 0.392 * a,
        front - w * 0.093,
        w * 0.24,
        dome ? h * 0.62 : h * 0.87,
        castle,
        wall,
        castle ? cap : lime,
      )
  }
  if (jesuit) tower(m, w * 0.38, -front + 2.7, 5.3, h * 0.94, false, wall, cap)
  if (abbey) for (const a of [-1, 1]) tower(m, w * 0.383 * a, -front + 3.1, 6.9, h * 0.74, false, wall, cap)
  if (dome) {
    const r = w * 0.39
    m.round(lime, 0, e, -0.6, r, r, 5, 16)
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8
      m.round(j % 2 ? plaster : 0x6c5843, sin(a) * r, e + 0.8, cos(a) * r - 0.6, 0.52, 0.46, 3.42, 6)
    }
    m.round(0xfaf0cc, 0, e + 4.5, -0.6, r + 0.55, r + 0.45, 0.71, 16)
    for (let j = 0; j < 9; j++) {
      const a = j * 0.16,
        b = a + 0.16
      m.round(0xe1d1aa, 0, e + 5 + r * sin(a), -0.6, r * cos(a), r * cos(b), r * (sin(b) - sin(a)), 24)
    }
    // Pair the drum pilasters and the raised ribs of the vault.
    for (let k = 0; k < 12; k++) {
      const a = (k * PI) / 6
      const p = (j, dd, offset) => [
        (r + offset) * cos(j * 0.16) * sin(a + dd),
        e + 5 + (r + offset) * sin(j * 0.16),
        (r + offset) * cos(j * 0.16) * cos(a + dd) - 0.6,
      ]
      for (let j = 0; j < 9; j++) {
        for (const l of [-1, 1])
          m.face(
            l < 0 ? 0xf7e6c7 : 0xfef6dc,
            p(j, l * 0.028, 0.032),
            p(j + 1, l * 0.028, 0.032),
            p(j + 1, 0, 0.227),
            p(j, 0, 0.227),
          )
      }
      m.round(lime, sin(a) * 1.39, e + 5.9 + r, cos(a) * 1.39 - 0.6, 0.11, 0.09, 2, 5)
    }
    m.round(0xb69567, 0, e + 4.13, -0.6, r + 0.23, r + 0.23, 0.32, 24)
    m.round(lime, 0, e + 5.9 + r, -0.6, 1.32, 1.32, 2.01)
    m.round(0xa87548, 0, e + 7.91 + r, -0.6, 1.48, 0.05, 1.49)
    m.cross(0, e + 9 + r, -0.6)
  }
}
function cloister(m, p) {
  m.set(p.x, p.z, height(1, -p.x, p.z))
  for (const a of [-1, 1]) {
    const z = a * (p.d * 0.5 - 3)
    m.box(plaster, 0, -4, z, p.w, 12, 6)
    m.roof(0xc9542f, 0, 8, z, p.w + 0.97, 6.72, 1.77)
    m.box(lime, 0, 3.77, z, p.w + 0.24, 0.38, 6.39)
    for (let x = 1.8 - p.w / 2; x < p.w / 2; x += 3.06) {
      for (const j of [0, 1]) m.panel(0x412b20, x, 0.56 + 4 * j, z + a * 3.05, 1.27, 2.32)
      if (x >= -p.w / 2 + 5.6 && x <= p.w / 2 - 5.6) {
        m.panel(shadow, x, 0.37, z - a * 3.05, 2.16, 2.19)
        m.panel(shadow, x, 4.21, z - a * 3.05, 2.16, 2.13)
        m.arc(shadow, x, 2.55, z - a * 3.06, 0, 1.08, 7)
        m.arc(shadow, x, 6.33, z - a * 3.06, 0, 1.08, 7)
      }
    }
    const length = p.d - 12
    for (const sign of [-1, 1]) {
      const at = a * (p.w / 2 - 3 + sign * 3)
      m.panel(plaster, at + a * sign * 0.086, 0.14, 0, length, 7.58, true, 6)
      m.box(lime, at, 3.77, 0, 0.53, 0.38, length)
      m.box(lime, at, 7.58, 0, 0.47, 0.29, length)
      m.box(laterite, at, -0.51, 0, 0.44, 0.8, length, 1)
    }
    m.box(lime, a * (p.w / 2 - 3), -4, 0, 6, 12, p.d - 8)
    m.roof(0xb3442c, a * (p.w / 2 - 3), 8, 0, 6.75, p.d - 6, 1.92)
  }
}
function gateway(m) {
  m.set(0, 12, 1.22)
  for (const k of [-1, 1]) {
    m.box(laterite, 4.2 * k, -0.4, 0, 3.44, 8.1, 2.3, 1)
    for (const j of [-1, 1]) {
      m.box(0xdea974, k * 3.37, 0.1, j * 1.17, 0.59, 7.36, 0.59)
      if (k > 0) m.arc(lime, 0, 4, j * 1.32, 2.4, 2.91, 24)
      for (let i = 0; i < 12; i++) {
        const pt = (n, side, top = false) => [
          k * 2.48 * cos((n * PI) / 24),
          top ? 7.76 : 4 + 2.43 * sin((n * PI) / 24),
          side * 1.15,
        ]
        m.face(laterite, pt(i, j), pt(i + 1, j), pt(i + 1, j, true), pt(i, j, true), 1)
        if (j > 0) m.face(laterite, pt(i, 1), pt(i, -1), pt(i + 1, -1), pt(i + 1, 1), 1)
      }
    }
    for (let y of [0.18, 3.75, 7.38]) m.box(plaster, 4.21 * k, y, 0, 3.66, 0.44, 2.91)
  }
  m.box(lime, 0, 7.8, 0, 12.51, 0.46, 2.96)
  m.box(laterite, 0, 8.26, 0, 4.9, 2.52, 2.31, 1)
  m.window(0, 8.52, 1.18, 0.7, 1.18)
  m.box(lime, 0, 10.76, 0, 5.25, 0.33, 2.65)
  m.roof(laterite, 0, 11.09, 0, 5.45, 2.85, 1.18)
  for (const x of [-5.43, 5.43, -2, 2]) m.round(lime, x, 8.21, 0, 0.53, 0.07, 1.85, 8)
}
function waterfront(m, jetties) {
  for (let x = -117; x < 134; x += 3) {
    if (abs(x) < 7) continue
    const z = strand(x)
    m.set(x, z, 0)
    m.box(0xb27455, 0, -1, -1.52, 3.16, 2.24, 3.56, 1)
    m.box(plaster, 0, 1.24, -0.23, 3.21, 0.22, 1)
    if (x % 12 === 0) m.box(laterite, 0, 1.26, -0.38, 0.74, 1.12, 0.75, 1)
  }
  for (const x of [-92, -65, -24, 24, 54, 86, 114]) {
    // In a narrow phone view most of these piers are behind the camera.
    // Give each one its own bounds so it can be culled with its cargo.
    const pier = handheld ? new Mason() : m
    if (handheld) jetties.push(pier)
    const z = strand(x),
      n = (abs(x) % 4) + 8
    pier.set(x, z, 0)
    for (let j = 0; j < n; j++) {
      for (const k of [-1, 1]) if (j % 3 === 0) pier.round(wood, k * 1.46, -1, j * 1.12, 0.164, 0.144, 2.9, 6)
      pier.box(j % 2 ? 0x945439 : 0x794630, 0, 1.07, j * 1.12, 3.39, 0.22, 1.104)
    }
    for (let j = 0; j < 5; j++) {
      const v = j * 1.31 + 0.33
      pier.round(j % 2 ? 0xad744a : 0x894226, 0.8, 1.3, v, 0.46, 0.42, 0.97, 7)
      pier.round(0xc5915a, 0.8, 2.26, v, 0.42, 0, 0.01, 7)
      if (!handheld) for (const b of [1.41, 2.07]) pier.round(0x47332a, 0.8, b, v, 0.47, 0.47, 0.081, 7)
    }
    // Stacked bales on the upstream edge of the landing.
    for (let j = 0; j < 4; j++) {
      const y = j > 2 ? 2.09 : 1.3
      pier.box(
        j === 3 ? 0x873e26 : 0xc6975f,
        -0.81,
        y,
        j === 3 ? 2.35 : j * 1.24 + 1.23,
        1.14,
        0.79,
        1.14,
        j === 3 ? 5 : 4,
      )
      for (const k of [-0.32, 0.32])
        pier.box(wood, -0.81 + k, y, j === 3 ? 2.35 : j * 1.24 + 1.23, 0.07, 0.81, 1.18)
    }
    for (const k of [-1, 1]) {
      pier.box(wood, k * 1.39, 1.22, 0.19, 0.135, 3.41, 0.135)
      pier.box(wood, k * 1.39, 1.22, 3.98, 0.135, 2.84, 0.135)
    }
    for (let j = 0; j < 6; j++) {
      const u = -1.66 + j * 0.55
      pier.face(
        j === 1 || j === 4 ? (x > 0 ? 0x8d3b26 : 0x376356) : 0xf6d18a,
        [u, 4.03, 4.29],
        [u + 0.56, 4.03, 4.29],
        [u + 0.56, 4.61, -0.15],
        [u, 4.61, -0.15],
        5,
      )
    }
  }
}
export function oldGoa(scene) {
  const root = stands(new T.Group()),
    port = ports[1]
  root.position.set(port.x, 0, port.z)
  root.name = 'Velha'
  scene.add(root)
  const mat = finish(),
    publicWorks = new Mason()
  shades(publicWorks)
  gateway(publicWorks)
  const jetties = []
  waterfront(publicWorks, jetties)
  warehouses(publicWorks)
  const temples = [publicWorks.build(root, mat), ...jetties.map((pier) => pier.build(root, mat))]
  for (const p of precincts) {
    const block = new Mason()
    church(block, p)
    temples.push(block.build(root, mat))
  }
  const courts = new Mason()
  for (const p of cloisters) cloister(courts, p)
  temples.push(courts.build(root, mat))
  const districts = new Map(),
    near = new Map()
  for (const p of lots) {
    const key = Math.floor(p.x / 60) * 100 + Math.floor(p.z / 60)
    if (!districts.has(key)) districts.set(key, { base: new Mason() })
    const d = districts.get(key)
    if (handheld) house((d.proxy ??= new Mason()), p, 'far')
    house(d.base, p, false)
    const block = Math.floor(p.x / 24) * 100 + Math.floor(p.z / 24)
    if (!near.has(block)) near.set(block, new Mason())
    house(near.get(block), p, true)
  }
  for (const d of districts.values()) {
    if (d.proxy) {
      d.far = d.proxy.build(root, mat, false)
      d.far.userData.skipBake = true
      d.proxy = null
    }
    d.body = d.base.build(root, mat)
    d.base = null
  }
  const details = Array.from(near.values(), (b) => {
    const decor = b.build(root, mat, false)
    decor.userData.skipBake = true
    return decor
  })
  near.clear()
  return (s, wide, light) => {
    root.visible = s.z > 500
    if (!root.visible) return
    for (const m of temples) m.castShadow = wide < 0.36
    for (const d of districts.values()) {
      const p = d.body.geometry.boundingSphere
      const r = hypot(p.center.x + port.x - s.x, p.center.z + port.z - s.z) - p.radius
      if (d.far) {
        d.far.visible = light && r > (wide > 0.7 ? 119 : 32)
        d.body.visible = !d.far.visible
      }
      d.body.castShadow = r < 33 && wide < 0.36
    }
    for (const decor of details) {
      const p = decor.geometry.boundingSphere
      decor.visible =
        wide < 0.38 &&
        hypot(p.center.x + port.x - s.x, p.center.z + port.z - s.z) < p.radius + (light ? 17 : 43)
    }
  }
}

function warehouses(m) {
  for (const [i, p] of customs.entries()) {
    const h = i === 0 ? 10 : i === 1 ? 5.2 : 6.24
    m.set(p.x, p.z, height(1, -p.x, p.z))
    const w = p.w,
      d = p.d,
      z = d / 2
    const paint = i === 0 ? 0xffd291 : i % 2 ? 0xe0ac7c : 0xe9d6ac
    m.box(laterite, 0, -2, 0, w, 2.7, d, 1)
    m.box(paint, 0, 0.66, 0, w, h - 0.66, d)
    m.box(lime, 0, h - 0.41, 0, w + 0.41, 0.35, d + 0.34)
    m.roof(i === 0 ? 0xbd552a : 0x9d4525, 0, h, 0, w + 1.39, d + 1.26, 2.35)
    m.panel(paint, 0, 0.31, -z - 0.045, w, Math.min(h - 0.77, 7.54), false, 6)
    for (const k of [-1, 1])
      m.panel(paint, (w / 2 + 0.045) * k, 0.31, 0, d, Math.min(h - 0.77, 7.54), true, 6)
    const n = i < 2 ? 7 : 5,
      a = w / n
    for (let k = 0; k < n; k++) {
      const x = (k + 0.5 - n * 0.5) * a
      m.window(x, 0.57, z + 0.035, a * 0.325, 2.1)
      m.panel(wood, x, 0.24, z + 0.107, a * 0.55, 1.82)
      if (i === 0) {
        m.window(x, 5.17, z + 0.03, 0.77, 1.84)
        for (const sign of [-1, 1]) m.box(0x356452, x + sign * 0.88, 5.18, z + 0.19, 0.41, 1.93, 0.17)
      }
      m.box(lime, x + a / 2 - 0.15, 0.18, z, 0.38, h - 0.46, 0.42)
    }
    m.box(0x713721, 0, 3.81, z + 0.68, w + 0.49, 0.35, 1.94)
    for (const side of [-1, 1]) m.box(lime, side * (w / 2 - 0.28), 0, z, 0.74, h, 0.74)
    if (i === 0) {
      for (const sign of [-1, 1]) tower(m, sign * 7.5, -1.9, 4.74, 11.5, false, paint, 0xb95b32)
      for (let k = -24; k <= 24; k++) m.box(wood, k * 0.421, 4.12, z + 1.56, 0.102, 1, 0.1)
      m.box(wood, 0, 5.08, z + 1.56, w, 0.124, 0.14)
    } else {
      for (let k = 0; k < 6; k++) m.round(0xac6434, k * 1.27 - 3, 0, z + 1, 0.43, 0.52, 1.32, 9)
    }
  }
}

const awningPaint = [0x8a3c27, 0x24605a, 0xc78643, 0x924133, 0x3b535c, 0xa76435, 0x29685d]
function arcade(m, w, f, v, shop) {
  const projection = shop ? 1.93 + (v % 4) * 0.19 : 1.15
  const h = shop ? 2.37 : 2.22,
    shade = awningPaint[v % 7]
  const n = shop ? 11 : 5
  for (let j = 0; j < n; j++) {
    const x = (j / n - 0.5) * w,
      end = x + w / n,
      y = h - 0.105 * sin((j * PI) / n)
    const c = (v % 3 === 0 ? j === 0 || j === n - 1 : j % 2) ? lime : shade
    m.face(
      c,
      [x, y, f + projection],
      [end, h - 0.105 * sin(((j + 1) * PI) / n), f + projection],
      [end, 2.98, f],
      [x, 2.98, f],
      v % 3 === 0 ? 5 : 0,
    )
    if (shop) m.panel(c, (x + end) * 0.5, y - 0.16, f + projection, w / n, 0.19)
  }
  if (!shop) return
  for (const k of [-1, 1]) {
    m.box(wood, k * (w * 0.5 - 0.18), -0.33, f + projection - 0.16, 0.105, h + 0.5, 0.124, 4)
    m.box(0xb28752, k * (w * 0.5 - 0.18), 1.88, f + projection - 0.16, 0.159, 0.18, 0.18)
  }
  m.box(wood, 0, h - 0.19, f + projection - 0.16, w, 0.105, 0.11)
}

function goods(m, f, v) {
  const paint = [0x8f3727, 0x316861, 0xf5e1ac, 0xbc6839, 0xeaab56, 0x183944]
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 0.697,
      z = f + 0.87,
      b = 0.96
    const c = paint[(j + v) % paint.length]
    if ((v + j) % 4 === 0) {
      for (let k = 0; k < 4; k++) m.box(paint[(v + k) % 6], x, b + 0.127 * k, z, 0.655, 0.121, 0.69, 5)
    } else if ((v + j) % 4 === 1) {
      m.round(c, x, b, z, 0.17, 0.29, 0.29, 9)
      m.round(c, x, b + 0.29, z, 0.29, 0.12, 0.21, 9)
      m.round(c, x, b + 0.5, z, 0.12, 0.14, 0.17, 9)
      m.round(lime, x, b + 0.67, z, 0.165, 0.163, 0.055, 9)
    } else {
      m.round(0xa76031, x, b, z, 0.204, 0.339, 0.264, 10)
      m.round(0xf0b16c, x, b + 0.26, z, 0.343, 0.34, 0.045, 10)
      m.round(
        [0xe08815, 0xb53a1f, 0x602812, 0x9c9e45][(j + v * 3) % 4],
        x,
        b + 0.298,
        z,
        0.32,
        0.035,
        0.174 + 0.078 * cos(j),
        9,
      )
    }
  }
  // Cloth bolts hanging from the side of the stall.
  for (let k = 0; k < 3; k++) {
    const x = 2.46 - k * 0.46
    m.panel(paint[(k + v) % 6], x, 1.03 + 0.26 * cos(v + k), f + 0.51, 0.457, 1.7, false, 5)
  }
}

// Canvas sun shades sag between the upper galleries, leaving the street
// and the view beneath clear. Ropes run the full span of the street.
function shades(m) {
  for (const p of lots) {
    if (p.x < 0 || p.x > 15 || p.z > -56 || p.z < -172) continue
    const opposite = lots.find((t) => t.x < 0 && t.x > -17 && abs(t.z - p.z) < 7)
    if (!opposite || p.h < 5 || p.turn > -1) continue
    const left = opposite.x + opposite.d / 2 - 0.21,
      right = p.x - p.d / 2 + 0.21
    const z = p.z
    const n = Math.floor(p.detail * 97)
    const y = height(1, 0, z) + 5.39
    const needsPost = opposite.h < 5 || abs(opposite.z - p.z) > 2.3 || opposite.turn < 1
    const anchor = needsPost ? -5.17 : left
    m.set(0, z, y)
    for (const k of [-1, 1]) {
      if (needsPost) m.box(wood, anchor, -6, k * 1.73, 0.114, 6.35, 0.124, 4)
      for (let j = 0; j < 8; j++) {
        const pt = (l, edge) => [anchor + (right - anchor) * l, -1.21 * sin(l * PI) + edge, k * 1.73]
        m.face(wood, pt(j / 8, 0), pt((j + 1) / 8, 0), pt((j + 1) / 8, 0.048), pt(j / 8, 0.048))
      }
    }
    for (let j = 0; j < 14; j++) {
      const pt = (k, a) => {
        const f = k / 14
        const x = anchor + 1.37 + f * (right - anchor - 2.74)
        return [x, -1.21 * sin((PI * (x - anchor)) / (right - anchor)), 1.75 * a]
      }
      const col = j % 4 === 0 || j === 13 ? awningPaint[n % 7] : [0xedc77e, 0xeee0bc, 0xe19c50][n % 3]
      m.face(col, pt(j, -1), pt(j + 1, -1), pt(j + 1, 1), pt(j, 1), 8)
    }
  }
}
