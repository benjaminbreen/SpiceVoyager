import { PaintedMaterial } from './finish.js'
import * as T from 'three'
import { rng } from './world.js'
import { handheld } from './mesh.js'
import { mistTone } from './sky.js'

const { exp, hypot } = Math
const grey = new T.Color()
// Mist over the land. The sea shader hides its water at the same rate, and the
// sky takes the same colour, so an island goes into it without an edge.
export function throughMist(fog, sun, air, cam, gold, night) {
  if (air.mist <= 0.004) return
  const high = T.MathUtils.smoothstep(cam.position.y, 8, 158)
  fog.color.lerp(mistTone(grey, air, gold, night), 1 - exp(-6 * air.mist))
  fog.density = hypot(fog.density, air.mist * T.MathUtils.lerp(0.019, 0.0021, high))
  sun.intensity *= 1 - 0.5 * air.mist
}
// Rain round the eye, from a drizzle to a downpour. Heavy drops fall fast in
// long streaks. Drizzle is fine and slow, and the wind carries it aslant.
export function makeRain(scene) {
  const r = rng(659),
    v = [],
    COUNT = 1700
  for (let i = 0; i < COUNT; i++) {
    const x = r() * 34 - 17,
      y = r() * 17,
      z = r() * 33 - 17
    v.push(x, y, z, x, y, z)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  const fallen = { value: 0 },
    strength = { value: 0 },
    heavy = { value: 1 },
    slant = { value: new T.Vector2(0.24, -0.14) }
  const mat = new PaintedMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { fallen, strength, heavy, slant },
    vertexShader: `uniform float fallen,heavy;uniform vec2 slant;varying float h;
 void main(){
 vec3 p=position;float tip=mod(float(gl_VertexID),2.);
 float span=fract(floor(float(gl_VertexID)*.5)*.613);
 float d=mod(p.y-fallen*(.75+span*.25),17.);
 p.y=d-(mix(.07,.16,heavy)+mix(.09,.29,heavy)*span)*tip;
 // Each drop drifts down the wind as it falls, and wraps round the eye.
 p.xz=mod(p.xz+slant*(17.-p.y)+17.,34.)-17.;
 // Both ends of a streak wrap together, or it would cross the whole view.
 vec2 top=mod(position.xz+slant*(17.-d)+17.,34.)-17.;
 p.xz=top+slant*(d-p.y);
 h=(.23+.77*tip)*smoothstep(.0,.26,p.y)*(.41+.72*span);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `uniform float strength;varying float h;
 void main(){gl_FragColor=vec4(.79,.95,1.,strength*h);}`,
  })
  const rain = new T.LineSegments(g, mat)
  rain.frustumCulled = false
  scene.add(rain)
  let last = 0
  return (t, s, air) => {
    const wet = air.wet
    rain.visible = wet > 0.05
    // The fall is added up step by step, so a change of weight never jumps.
    const dt = Math.min(0.1, Math.max(0, t - last))
    last = t
    if (!rain.visible) return
    // 0 in a drizzle, 1 in the middle of a squall.
    const k = T.MathUtils.smoothstep(wet, 0.42, 0.85)
    heavy.value = k
    fallen.value = (fallen.value + dt * (6.5 + 9.5 * k)) % 1700
    strength.value = (0.26 + 0.3 * k) * T.MathUtils.smoothstep(wet, 0.05, 0.36)
    const w = air.angle ?? 0,
      lean = Math.min(1.15, (0.12 + 0.2 * (air.force ?? 1)) * (1.5 - 0.5 * k))
    slant.value.set(Math.sin(w) * lean, -Math.cos(w) * lean)
    g.setDrawRange(0, 2 * Math.round(COUNT * Math.min(1, 0.42 + 0.7 * k)))
    rain.position.set(s.x, 0, s.z)
  }
}

// Spindrift: ribbons of spray torn off the crests. Only a gale draws them.
export function makeWindRibbons(scene) {
  const count = handheld ? 14 : 28,
    segs = 8,
    r = rng(4271)
  const pos = [],
    uv = [],
    seed = [],
    idx = []
  for (let i = 0; i < count; i++) {
    const ox = (r() - 0.5) * 46,
      oy = 1.6 + r() * 8.5,
      oz = (r() - 0.5) * 46
    const phase = r(),
      len = 4.2 + r() * 4.4,
      w = 0.045 + r() * 0.045
    const base = i * (segs + 1) * 2
    for (let j = 0; j <= segs; j++) {
      const u = j / segs
      for (const side of [-1, 1]) {
        pos.push(ox, oy + side * w, oz)
        uv.push(u, side * 0.5 + 0.5)
        seed.push(phase, len, (i * 0.37) % 1)
      }
      if (j < segs) {
        const a = base + j * 2
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('seed', new T.Float32BufferAttribute(seed, 3))
  geo.setIndex(idx)
  const uniforms = {
    t: { value: 0 },
    windDir: { value: new T.Vector2(1, 0) },
    strength: { value: 0.4 },
    shown: { value: 0 },
    tint: { value: new T.Color('#e6ecee') },
  }
  const mat = new PaintedMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `attribute vec3 seed;uniform float t,strength;uniform vec2 windDir;varying vec2 vUv;varying float life;
 void main(){
  vec2 side=vec2(-windDir.y,windDir.x);
  float spd=3.8+strength*6.5;
  float cyc=fract(seed.x+t*(.11+.08*strength));
  life=sin(cyc*3.14159);
  float run=(cyc-.5)*46.-uv.x*seed.y*(.75+.45*strength);
  float wave=sin(uv.x*5.2+t*2.4+seed.z*12.)*(.28+.18*strength);
  float lift=cos(uv.x*3.6-t*1.8+seed.x*9.)*.24;
  vec3 p=position;
  p.xz+=windDir*run+side*wave;
  p.y+=lift+(uv.y-.5)*(.06+.05*strength)*sin(uv.x*3.14159);
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `uniform vec3 tint;uniform float strength,shown;varying vec2 vUv;varying float life;
 void main(){
  float along=sin(vUv.x*3.14159);
  float across=1.-abs(vUv.y*2.-1.);
  float a=along*along*smoothstep(0.,.65,across)*life*shown*clamp(.16+.28*strength,.08,.48);
  gl_FragColor=vec4(tint,a);
 }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  const color = new T.Color()
  return {
    update(t, s, air, { show, gold = 0, night = 0 }) {
      const gale = show ? T.MathUtils.smoothstep(air.gale, 0.35, 0.95) : 0
      mesh.visible = gale > 0
      if (!mesh.visible) return
      const w = air.angle
      uniforms.t.value = t
      uniforms.windDir.value.set(Math.sin(w), -Math.cos(w))
      uniforms.strength.value = 1.5
      uniforms.shown.value = gale
      color
        .set('#e6ecee')
        .lerp(new T.Color('#ffd39e'), gold * 0.65)
        .lerp(new T.Color('#8be3f4'), night * 0.7)
      uniforms.tint.value.copy(color)
      mesh.position.set(s.x, 0, s.z)
    },
    dispose() {
      geo.dispose()
      mat.dispose()
      mesh.removeFromParent()
    },
  }
}
