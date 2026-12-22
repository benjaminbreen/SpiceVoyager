import { PaintedMaterial } from './finish.js'
import * as T from 'three'
import { rng } from './world.js'
export function makeRain(scene) {
  const r = rng(659),
    v = []
  for (let i = 0; i < 1700; i++) {
    let x = r() * 34 - 17,
      y = r() * 17,
      z = r() * 33 - 17
    v.push(x, y, z, x + 0.112, y - 0.47, z - 0.08)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  const clock = { value: 0 },
    strength = { value: 0 }
  const mat = new PaintedMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock, strength },
    vertexShader: `uniform float clock;varying float h;
 void main(){
 vec3 p=position;float tip=mod(float(gl_VertexID),2.);
 float span=fract(floor(float(gl_VertexID)*.5)*.613);
 float d=mod(p.y+.47*tip-clock*(12.+span*4.),17.);
 p.y=d-(.16+.29*span)*tip;p.x+=.24*(17.-d);p.z-=.14*(17.-d);
 h=(.23+.77*tip)*smoothstep(.0,.26,p.y)*(.41+.72*span);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `uniform float strength;varying float h;
 void main(){gl_FragColor=vec4(.79,.95,1.,strength*.56*h);}`,
  })
  const rain = new T.LineSegments(g, mat)
  rain.frustumCulled = false
  scene.add(rain)
  return (t, s, intensity) => {
    strength.value = intensity
    clock.value = t
    rain.visible = intensity > 0.05
    rain.position.set(s.x, 0, s.z)
  }
}
