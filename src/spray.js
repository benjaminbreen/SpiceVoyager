import { hullOf } from './hulls.js'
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
 float bio=smoothstep(.2,.85,night);
 vec3 dayCol=vec3(.92,.99,1.);
 vec3 bioCol=vec3(.32,1.16,1.38);
 gl_FragColor=vec4(mix(dayCol,bioCol,bio),coverage*alpha*(1.+.28*bio));
 }`,
    }),
  )
  foam.frustumCulled = false
  scene.add(foam)
  return (s, t, speed, source, spout, light, night, height, storm, coast) => {
    const sailing = s.port < 0 && speed > 1,
      hull = hullOf(s)
    foam.visible = !!(sailing || spout)
    if (!foam.visible) return
    let count = 0
    const x = Math.sin(s.heading),
      z = -Math.cos(s.heading),
      streak = 1 + 0.1 * Math.min(6, s.ship?.chain || 0),
      k = Math.min(1.5, (speed - 1) * 0.093 * streak)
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
          a =
            (s.skiff ? 0.68 : hull.beam * 0.62) *
            (j % 2 ? 1 : -1) *
            (0.83 + 0.47 * v + f * k * (0.42 + 1.11 * w))
        const along = (s.skiff ? 1.84 : hull.water[1]) - u * (s.skiff ? 1.32 : 2.6) - f * (3.5 + speed * 0.36)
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

// Spray fine enough to hang in the air: soft puffs that spread as they thin.
function spume(count) {
  const at = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
    look = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage),
    geo = new T.BufferGeometry()
  geo.setAttribute('position', at)
  geo.setAttribute('look', look)
  const height = { value: 800 },
    tint = { value: new T.Color('#eef6f8') }
  const mesh = new T.Points(
    geo,
    new PaintedMaterial({
      uniforms: { height, tint },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 look;uniform float height;varying vec2 v;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 gl_PointSize=min(look.x*height*projectionMatrix[1][1]/max(.3,-p.z),height*.5);v=look.yz;}`,
      fragmentShader: `varying vec2 v;uniform vec3 tint;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
 void main(){vec2 p=2.*gl_PointCoord-1.;
  float torn=.6*n(p*3.+v.y*40.)+.4*n(p*8.+v.y*70.);
  float a=(1.-smoothstep(.1,1.,length(p)))*smoothstep(.22,.75,torn);
  gl_FragColor=vec4(tint,a*v.x);}`,
    }),
  )
  mesh.frustumCulled = false
  mesh.onBeforeRender = (r) => (height.value = r.domElement.height / 2)
  const list = Array.from({ length: count }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    age: 9,
    size: 1,
  }))
  let next = 0
  return {
    mesh,
    tint: tint.value,
    puff(p, v, size) {
      const d = list[(next = (next + 1) % count)]
      d.p.copy(p)
      d.v.copy(v)
      d.age = 0
      d.size = size
    },
    step(dt) {
      list.forEach((d, j) => {
        d.age += dt
        const k = d.age / 1.3
        if (k < 1) {
          d.v.multiplyScalar(1 - 1.5 * dt)
          d.v.y -= 4.4 * dt
          d.p.addScaledVector(d.v, dt)
        }
        at.setXYZ(j, d.p.x, d.p.y, d.p.z)
        look.setXYZ(
          j,
          d.size * (0.5 + 1.1 * Math.sqrt(Math.min(1, k))),
          k < 1 ? 0.85 * (1 - k) ** 1.3 : 0,
          j / count,
        )
      })
      at.needsUpdate = look.needsUpdate = true
    },
  }
}
// Drops thrown up by one thing hitting the water: a fish, a net, a sea breaking.
// A heavy sea throws soft spray along with them.
export function droplets(count, size = 1, soft = 0) {
  const drops = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({
      color: '#f4fbfb',
      roughness: 0.2,
      emissive: '#7f98a0',
      emissiveIntensity: 0.25,
    }),
    count,
  )
  drops.frustumCulled = false
  const list = Array.from({ length: count }, () => ({
      p: new T.Vector3(),
      v: new T.Vector3(),
      left: 0,
      size: 0,
    })),
    o = new T.Object3D()
  const cloud = soft ? spume(soft) : null
  if (cloud) drops.add(cloud.mesh)
  let next = 0
  return {
    mesh: drops,
    tint: cloud?.tint,
    splash(at, n, power, spread = 0.8) {
      for (let j = 0; j < n; j++) {
        const d = list[(next = (next + 1) % count)],
          a = Math.random() * Math.PI * 2,
          r = Math.random()
        d.p.copy(at)
        d.v.set(
          Math.cos(a) * r * power * spread,
          (0.9 + 1.5 * Math.random()) * power,
          Math.sin(a) * r * power * spread,
        )
        d.left = 0.9
        d.size = (0.012 + 0.03 * Math.random()) * size
        if (cloud && j % 5 === 0)
          cloud.puff(at, o.position.copy(d.v).multiplyScalar(0.8), power * (0.3 + 0.35 * Math.random()))
      }
    },
    step(dt) {
      cloud?.step(dt)
      list.forEach((d, j) => {
        d.left -= dt
        if (d.left > 0) {
          d.v.y -= 7.5 * dt
          d.p.addScaledVector(d.v, dt)
        }
        o.position.copy(d.p)
        o.scale.setScalar(d.left > 0 ? d.size * Math.min(1, d.left * 4) : 0)
        o.updateMatrix()
        drops.setMatrixAt(j, o.matrix)
      })
      drops.instanceMatrix.needsUpdate = true
    },
  }
}
