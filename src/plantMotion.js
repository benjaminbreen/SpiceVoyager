import * as T from 'three'
import { brushMotion } from './plantContact.js'

const stride = { value: new T.Vector4() }
const sweep = { value: new T.Vector4() }
const height = { value: new T.Vector2() }
const paths = () => ({ value: Array.from({ length: 3 }, () => new T.Vector4()) })
const pushes = paths(),
  pushCount = { value: 0 }
const levels = { value: new T.Vector3() }
const centres = paths(),
  flexion = paths()
const count = { value: 0 }
const passAt = paths(),
  passK = paths(),
  passCount = { value: 0 }

// Evaluate the damped response once per frame. A few points in world space
// serve every visible plant, including those left behind as the player runs.
export function moveLeaves(state, s) {
  const m = brushMotion(state)
  const close = m && (s.x - m.x) ** 2 + (s.z - m.z) ** 2 < 16
  // On islands there are no travel ticks while standing still.
  const rest = close && m.moved != null ? Math.exp(-6.8 * Math.max(0, s.time - m.moved)) : 0
  stride.value.set(s.x, s.z, rest ? s.x + (m.x - s.x) * rest : s.x, rest ? s.z + (m.z - s.z) * rest : s.z)
  const age = close ? s.time - m.swipe : 1
  const k = age >= 0 && age < 0.13 ? 1 - age / 0.13 : 0
  if (k) sweep.value.set(m.u, m.v, k * m.dx, k * m.dz)
  else sweep.value.set(0, 0, 0, 0)
  height.value.set(s.y, k ? m.height : s.y)
  pushCount.value = 0
  for (let j = 0; j < 3; j++) {
    const p = close && m.trails[j]
    const t = p ? s.time - p.t : 2
    if (t < 0 || t >= 1.18) {
      pushes.value[j].set(0, 0, 0, 0)
      continue
    }
    pushCount.value = j + 1
    const force = p.strength * Math.exp(-3.24 * t) * Math.sin(16 * t)
    pushes.value[j].set(p.x, p.z, p.dx * force, p.dz * force)
    levels.value.setComponent(j, p.y)
  }
  count.value = 0
  passCount.value = 0
  if (!close) return
  const f = m.passers
  if (f)
    for (const p of f.wakes) {
      const t = s.time - p.t
      if (t < 0 || t > 0.93) continue
      // Let the compressed patch rebound after the feet move clear. Keep
      // the last 50 ms of motion smooth between samples on faster displays.
      const j = passCount.value++
      const d = p.speed * Math.min(0.05, t)
      const free = Math.max(0, t - 0.064)
      const lift = p.strength * Math.min(1, 0.58 + (s.time - p.entered) * 6.2) * Math.exp(-4.18 * free)
      passAt.value[j].set(p.x + d * p.dx, p.z + d * p.dz, p.dx, p.dz)
      passK.value[j].set(
        p.y,
        Math.min(1.63, (p.animal ? 0.61 : 0.27) + 0.18 * p.speed),
        lift * Math.cos(14.23 * free),
        lift * Math.exp(-4.43 * free),
      )
    }
  // Player impulses take priority if both touch the same trunk.
  for (let n = 0; n < m.shakes.length + (f?.shakes.length ?? 0); n++) {
    const p = m.shakes[n] ?? f.shakes[0]
    const t = s.time - p.t
    if (t < 0 || t >= 1.78) continue
    const j = count.value++,
      w = p.spring * t
    const gain = p.strength * Math.exp(-(p.spring === 15 ? 3.2 : 2.03) * t)
    centres.value[j].set(p.plant.x, p.plant.z, p.dx, p.dz)
    flexion.value[j].set(
      p.plant.y,
      gain * Math.sin(w),
      gain * Math.sin(2.38 * w),
      gain * Math.sin(3.73 * w),
    )
  }
}

// The trunk bends first, then the tips whip back. Keep the root fixed.
// In a dense stand only the struck specimen should move.
export function treeShader(shader) {
  Object.assign(shader.uniforms, { shakeAt: centres, shakeK: flexion, shakeCount: count })
  return `
    uniform int shakeCount;
    uniform vec4 shakeAt[3],shakeK[3];
    vec3 shiver(vec2 base,vec3 p,float tip,float radius){
      for(int j=0;j<shakeCount;j++){
        vec2 r=base-shakeAt[j].xy;
        if(dot(r,r)>radius*radius)continue;
        vec2 dir=shakeAt[j].zw;
        vec4 k=shakeK[j];
        float h=clamp(p.y-k.x,0.,7.);
        vec2 dr=p.xz-shakeAt[j].xy;
        float lever=min(1.,length(dr)*.65);
        float w=tip*lever*smoothstep(.10,.85,h);
        float bend=.083*h*k.y;
        vec2 sw=dir*(bend+w*(.36*k.y+.34*k.z));
        sw+=vec2(-dir.y,dir.x)*w*.12*k.w;
        float drop=w*(.21*k.w-.22*k.z*dot(dir,dr))-.14*bend*bend;
        return vec3(sw.x,drop,sw.y);
      }
      return vec3(0.);
    }
    #ifdef USE_INSTANCING
    vec3 localBend(vec3 offset){
      mat3 axes=mat3(instanceMatrix);
      return (offset*axes) / max(vec3(.0001),vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2])));
    }
    #endif
  `
}

export function plantShader(shader) {
  Object.assign(shader.uniforms, {
    strideXZ: stride,
    sweepXZ: sweep,
    touchY: height,
    brushAt: pushes,
    brushY: levels,
    brushCount: pushCount,
    passAt,
    passK,
    passCount,
  })
  return `
    uniform vec4 strideXZ, sweepXZ, brushAt[3], passAt[3], passK[3];
    uniform int brushCount, passCount;
    uniform vec3 brushY;
    uniform vec2 touchY;
    vec3 partLeaves(vec3 p, float radius) {
      vec2 d=p.xz-strideXZ.xy;
      if(dot(d,d)>441.)return vec3(0.);
      vec2 push=vec2(0.);
      float press=0.;
      if(dot(d,d)<16. && p.y>=touchY.x-.08 && p.y<touchY.x+3.24) {
        vec2 trail=strideXZ.xy-strideXZ.zw;
        float u=clamp(-dot(d,trail)/max(.01,dot(trail,trail)),0.,1.);
        vec2 away=d+trail*u;
        float proximity=1.-smoothstep(.12,radius,length(away));
        push=proximity*(away*1.72+trail*.47);
        press=proximity*(1.-.32*u);
        vec2 cut=p.xz-sweepXZ.xy;
        float h=p.y-touchY.y;
        float weight=1.-smoothstep(.12,.84+radius*.46,dot(cut,cut)+.28*h*h);
        push+=sweepXZ.zw*weight*.71;
        press+=.52*weight*length(sweepXZ.zw);
      }
      for(int j=0;j<brushCount;j++){
        vec2 b=p.xz-brushAt[j].xy;
        float h=p.y-brushY[j];
        float w=1.-smoothstep(.09,.73+.45*radius,dot(b,b)+.19*h*h);
        push+=brushAt[j].zw*w*1.08;
        press+=dot(brushAt[j].zw,brushAt[j].zw)*w*.61;
      }
      for(int j=0;j<passCount;j++){
        vec2 b=p.xz-passAt[j].xy;
        if(dot(b,b)>9.)continue;
        vec2 dir=passAt[j].zw;
        vec4 k=passK[j];
        float h=p.y-k.x;
        if(h<-.07 || h>3.1)continue;
        float tail=clamp(-dot(b,dir)/k.y,0.,1.);
        vec2 side=b+tail*k.y*dir;
        float w=1.-smoothstep(.06,radius*.85,dot(side,side));
        w*=(1.-.53*tail)*(1.-smoothstep(1.91,3.12,h));
        push+=w*k.z*(1.84*side+dir*(.35+.32*k.y));
        // Hooves press grass down. A shoulder lifts an overhanging leaf.
        press+=w*k.w*(1.-1.73*smoothstep(.79,1.46,h));
      }
      push*=inversesqrt(max(1.,dot(push,push)*.86));
      return vec3(push.x,-clamp(press,-.62,1.),push.y);
    }
  `
}

// Crossed planes rotate independently. Convert the world displacement back
// into each blade's own axes so both halves bend in the same direction.
export const bendPlane = `
    vec3 rootAt=(modelMatrix*instanceMatrix[3]).xyz;
    vec3 axis=instanceMatrix[0].xyz;
    float stem=length(instanceMatrix[1].xyz);
    vec3 bend=partLeaves(rootAt+vec3(0.,stem*.68,0.),clamp(.5+.43*stem,.68,1.43));
    float give=uv.y*uv.y*min(stem,1.3);
    transformed.x+=give*dot(bend.xz,axis.xz)/max(.01,dot(axis,axis));
    transformed.z+=give*dot(bend.xz,instanceMatrix[2].xz);
    transformed.y+=uv.y*bend.y*.54;
`
