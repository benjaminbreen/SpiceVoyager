// Oil lamps after dark. Every flame in a port shares one draw, and so do the
// pools of light beneath them. The nearest lamp also lights whoever stands by it.
import * as T from 'three'
import { PaintedMaterial } from './finish.js'
import { handheld } from './mesh.js'
import { homes, ports, floor } from './world.js'

// Windows read this directly. See paint() in portArt.js.
export const lampGlow = { value: 0 },
  wickTime = { value: 0 }
// The street lamps stay alight, but most households put out their lights
// before midnight. Varying thresholds in the window shaders stagger bedtime.
export function roomLight(day) {
  const hour = day.hour
  const asleep = T.MathUtils.smoothstep(hour, 20.5, 23.58) + 1 - T.MathUtils.smoothstep(hour, 4.3, 5.7)
  return day.lamps * (1 - 0.84 * asleep)
}
const flicker = `float flick(float k,float t){return .9+.06*sin(t*7.3+k*17.)+.05*sin(t*12.7+k*31.);}`
// Mannar, Goa and Lahari Bandar: two lamps on each house front, one at the
// stall, one at the clerk's desk and a pair on the landing.
export function shoreLamps() {
  return homes.flatMap((list, i) => {
    const p = ports[i],
      out = []
    const add = (x, z, up, r = 1) => {
      const ground = floor(i, x, z)
      out.push({ x, z, y: ground + up, ground: ground + 0.05, r })
    }
    for (const [x, z, w, d, turn] of list)
      for (const k of [-1, 1]) {
        const u = k * w * 0.36,
          v = d / 2 + 0.42
        add(
          p.x + x + u * Math.cos(turn) + v * Math.sin(turn),
          p.z + z - u * Math.sin(turn) + v * Math.cos(turn),
          2.05,
        )
      }
    for (const k of [-1, 1]) {
      add(p.market.x + k * 1.75, p.market.z + 1.05, 2.1, 1.15)
      add(p.x + k * 1.75, p.z + p.sign * 15.4, 1.6)
    }
    add(p.x - 1.5, p.z + p.sign * 12.2, 1.75, 1.1)
    return out
  })
}
export function lamplight(scene, lamps) {
  const n = lamps.length,
    uniforms = { lit: { value: 0 }, t: wickTime, height: { value: 700 } }
  const flames = new T.BufferGeometry()
  flames.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      lamps.flatMap((q) => [q.x, q.y, q.z]),
      3,
    ),
  )
  flames.setAttribute(
    'own',
    new T.Float32BufferAttribute(
      lamps.flatMap((q, j) => [(j * 0.618) % 1, q.r ?? 1]),
      2,
    ),
  )
  const share = { uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending }
  const sparks = new T.Points(
    flames,
    new PaintedMaterial({
      ...share,
      vertexShader: `attribute vec2 own;uniform float lit,t,height;varying float glow;${flicker}
 void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*v;
  glow=smoothstep(own.x*.55,own.x*.55+.3,lit)*flick(own.x,t);
  // Pull the halo toward the eye so the lamp's own bracket cannot cut it.
  gl_Position.z-=.006*gl_Position.w*min(1.,-v.z*.1);
  gl_PointSize=glow<.01?0.:clamp(own.y*1.5*height/max(.3,-v.z),3.,240.);
 }`,
      fragmentShader: `varying float glow;
 void main(){
  float r=length(2.*gl_PointCoord-1.);
  float halo=pow(max(0.,1.-r),2.3),core=1.-smoothstep(.045,.14,r);
  gl_FragColor=vec4((vec3(1.15,.58,.18)*halo*.74+vec3(1.32,1.08,.7)*core)*glow,1.);
 }`,
    }),
  )
  const pool = new T.InstancedBufferGeometry()
  pool.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3))
  pool.setIndex([0, 2, 1, 0, 3, 2])
  pool.instanceCount = n
  pool.setAttribute(
    'at',
    new T.InstancedBufferAttribute(
      new Float32Array(lamps.flatMap((q) => [q.x, q.ground ?? 1.39, q.z, 3.3 * (q.r ?? 1)])),
      4,
    ),
  )
  const pools = new T.Mesh(
    pool,
    new PaintedMaterial({
      ...share,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: `attribute vec4 at;uniform float lit,t;varying vec2 q;varying float glow;${flicker}
 void main(){q=position.xz;float k=fract(at.x*.317+at.z*.173);glow=smoothstep(k*.55,k*.55+.3,lit)*flick(k,t);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(at.xyz+position*at.w,1.);}`,
      fragmentShader: `varying vec2 q;varying float glow;
 void main(){float f=max(0.,1.-length(q));gl_FragColor=vec4(vec3(1.,.56,.23)*f*f*.56*glow,1.);}`,
    }),
  )
  // Drifting warm fireflies and bazaar embers near dusk/night lamps.
  const moteCount = n ? (handheld ? 28 : 72) : 0
  let motes = null
  if (moteCount) {
    const pos = [],
      meta = []
    for (let j = 0; j < moteCount; j++) {
      const q = lamps[(j * 7 + 3) % n]
      const a = j * 2.39996,
        rad = 1.1 + ((j * 0.618) % 1) * 5.2
      pos.push(
        q.x + Math.cos(a) * rad,
        (q.ground ?? 1.39) + 0.7 + ((j * 0.37) % 1) * 2.7,
        q.z + Math.sin(a) * rad,
      )
      meta.push((j * 0.731) % 1, 0.55 + ((j * 0.41) % 1) * 0.9, j % 3 === 0 ? 1 : 0)
    }
    const mg = new T.BufferGeometry()
    mg.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    mg.setAttribute('meta', new T.Float32BufferAttribute(meta, 3))
    motes = new T.Points(
      mg,
      new PaintedMaterial({
        ...share,
        vertexShader: `attribute vec3 meta;uniform float lit,t,height;varying float pulse,warm;
 void main(){
  vec3 p=position;
  float ph=meta.x*6.283+t*meta.y;
  p.x+=sin(ph*.73+meta.x*9.)*.72;
  p.y+=sin(ph*1.17)*.34+fract(t*.07*meta.y+meta.x)*meta.z*1.1;
  p.z+=cos(ph*.61+meta.x*13.)*.72;
  vec4 v=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*v;
  float blink=.35+.65*pow(.5+.5*sin(t*(1.8+meta.y*1.4)+meta.x*19.),2.);
  pulse=smoothstep(.08,.55,lit)*blink*(1.-smoothstep(26.,64.,-v.z));
  warm=meta.z;
  gl_PointSize=pulse<.02?0.:clamp((.18+.13*meta.y)*height/max(.5,-v.z),3.5,22.);
 }`,
        fragmentShader: `varying float pulse,warm;
 void main(){
  float r=length(2.*gl_PointCoord-1.);
  float a=pow(max(0.,1.-r),2.);
  vec3 c=mix(vec3(1.5,1.24,.48),vec3(1.6,.78,.24),warm);
  gl_FragColor=vec4(c*a*pulse,1.);
 }`,
      }),
    )
    motes.frustumCulled = false
    motes.visible = false
    scene.add(motes)
  }
  for (const m of [sparks, pools]) {
    m.frustumCulled = false
    m.visible = false
    scene.add(m)
  }
  // One real light, on machines that can carry it.
  const near = handheld ? null : new T.PointLight('#ffb05e', 0, 13, 1.5)
  if (near) scene.add(near)
  return {
    update(t, s, day, height) {
      const on = day.lamps > 0.01
      lampGlow.value = roomLight(day)
      uniforms.lit.value = day.lamps
      sparks.visible = pools.visible = on && n > 0
      if (motes) motes.visible = on && s.port >= 0 && !s.room
      uniforms.t.value = t
      uniforms.height.value = height
      if (!near) return
      let best,
        d = 11
      if (on)
        for (const q of lamps) {
          const gap = Math.hypot(q.x - s.x, q.z - s.z)
          if (gap < d) {
            d = gap
            best = q
          }
        }
      const want = best ? 17 * day.lamps * (1 - (d / 11) ** 2) : 0
      near.intensity += (want - near.intensity) * 0.14
      if (best) near.position.lerp(new T.Vector3(best.x, best.y + 0.1, best.z), near.intensity < 1 ? 1 : 0.12)
    },
    dispose() {
      for (const m of [sparks, pools, ...(motes ? [motes] : [])]) {
        m.geometry.dispose()
        m.material.dispose()
        m.removeFromParent()
      }
      near?.removeFromParent()
      near?.dispose()
    },
  }
}
