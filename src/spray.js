import { PaintedMaterial } from './finish.js'
import * as T from 'three'
import { rng } from './world.js'
import { waveHeight } from './ocean.js'

// The whale breath and the two bow sheets share one transparent particle draw.
export function seaSpray(scene) {
  const N = 420,
    rand = rng(8904)
  const pool = Array.from({ length: N }, () => [rand(), rand(), rand(), rand()])
  const positions = new T.BufferAttribute(new Float32Array(N * 3), 3).setUsage(T.DynamicDrawUsage)
  const params = new T.BufferAttribute(new Float32Array(N * 2), 2).setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', positions)
  geo.setAttribute('drop', params)
  const uniforms = { height: { value: 0 }, night: { value: 0 } }
  const foam = new T.Points(
    geo,
    new PaintedMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec2 drop; uniform float height; varying float alpha;
 void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(drop.x*height/max(.2,-v.z),1.,drop.x>.31?52.:14.);
 alpha=drop.y;
 }`,
      fragmentShader: `varying float alpha;uniform float night;
 void main(){
 vec2 p=2.*gl_PointCoord-1.;
 p.x*=1.33;
 float coverage=1.-smoothstep(.03,1.,dot(p,p));
 gl_FragColor=vec4(mix(vec3(.9,.99,1.),vec3(.33,.69,.89),night),coverage*alpha);
 }`,
    }),
  )
  foam.frustumCulled = false
  scene.add(foam)
  return (s, t, speed, source, spout, light, night, height, storm, coast) => {
    const sailing = s.port < 0 && speed > 1
    foam.visible = !!(sailing || spout)
    if (!foam.visible) return
    let count = 0
    const x = Math.sin(s.heading),
      z = -Math.cos(s.heading),
      k = Math.min(1.35, (speed - 1) * 0.093)
    const level = waveHeight(s.x + x * 2, s.z + z * 2, t, storm, coast)
    for (let j = 0; j < (light ? 160 : N); j++) {
      const [u, v, w, q] = pool[j]
      if (j % 3 === 0 && spout) {
        const f = (t * 1.07 + q) % 1,
          a = u * 6.283,
          r = Math.pow(f, 0.71) * (0.23 + v * 1.33)
        positions.setXYZ(
          count,
          source.x + r * Math.sin(a) + f * f * (1.18 + storm * 1.3),
          source.y + (2.38 + w * 1.64) * f * (2.4 - f * 1.55),
          source.z + r * Math.cos(a),
        )
        params.setXY(
          count++,
          v < 0.31 ? 0.049 + 0.06 * w : 0.2 + f * 1.19,
          (v < 0.31 ? 0.71 : 0.27) * (1 - f) * (1 - f),
        )
      } else if (sailing) {
        const f = (q + t * (1.21 + 0.55 * v)) % 1
        const bulk = j % 5 === 0,
          a = (s.skiff ? 0.68 : 1) * (j % 2 ? 1 : -1) * (0.83 + 0.47 * v + f * k * (0.42 + 1.11 * w))
        const along = (s.skiff ? 1.84 : 2.67) - u * 1.32 - f * (3.5 + speed * 0.36)
        positions.setXYZ(
          count,
          s.x + x * along - z * a,
          level + 0.04 + k * f * (1 - f) * (1.47 + q * 3.25 + storm * 1.43),
          s.z + z * along + x * a,
        )
        params.setXY(
          count++,
          bulk ? 0.095 + f * 0.16 : 0.012 + v * 0.038,
          Math.min(1, k) * (bulk ? 0.29 : 0.94) * (1 - f) * (1 - f * 0.63),
        )
      }
    }
    uniforms.height.value = height
    uniforms.night.value = night
    geo.setDrawRange(0, count)
    positions.needsUpdate = params.needsUpdate = true
  }
}
