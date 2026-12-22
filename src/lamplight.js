// Oil lamps after dark. Every flame in a port shares one draw, and so do the
// pools of light beneath them. The nearest lamp also lights whoever stands by it.
import * as T from 'three'
import { PaintedMaterial } from './finish.js'
import { handheld } from './mesh.js'
import { homes, ports, floor } from './world.js'

// Windows read this directly. See paint() in portArt.js.
export const lampGlow = { value: 0 }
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
    uniforms = { lit: lampGlow, t: { value: 0 }, height: { value: 700 } }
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
  float halo=pow(max(0.,1.-r),2.6),core=1.-smoothstep(.045,.13,r);
  gl_FragColor=vec4((vec3(1.,.55,.19)*halo*.62+vec3(1.,.9,.62)*core)*glow,1.);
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
      lampGlow.value = day.lamps
      sparks.visible = pools.visible = on && n > 0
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
      for (const m of [sparks, pools]) {
        m.geometry.dispose()
        m.material.dispose()
        m.removeFromParent()
      }
      near?.removeFromParent()
      near?.dispose()
    },
  }
}
