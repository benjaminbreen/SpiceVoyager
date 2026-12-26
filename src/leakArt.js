// A leak seen from inside the hold, by night. The lantern you carry shows a
// small part of the side: dark damp seams, and the one with the sea coming in.
import * as T from 'three'
import { group, oval, rod, bake, surface, cyl } from './mesh.js'
const { sin, cos, min, max, exp, abs } = Math

const DROPS = 240
// Wet wood, dark until the lantern comes near, with water running down it.
const wetness = `
varying vec2 at;varying vec3 here;
uniform vec3 lamp;uniform float t,run,seed,size;
float hash(float n){return fract(sin(n*91.7+seed)*43758.5);}
void main(){
  float wide=mix(.5,.34,run);
  float top=smoothstep(1.,.9,at.y),x=abs(at.x-.5);
  float shape=smoothstep(wide,wide*.35,x+.05*sin(at.y*17.+seed))*top*smoothstep(0.,.35,at.y);
  float d=distance(here,lamp)/size,lit=1.5/(1.+12.*d*d);
  float shine=0.;
  for(int i=0;i<7;i++){
    float k=float(i),c=.5+(hash(k)-.5)*wide*1.5+.012*sin(at.y*23.+k*4.);
    float speed=mix(.05,.85,run)*(.7+.6*hash(k+9.));
    float drop=fract(at.y+t*speed+hash(k+3.));
    shine+=smoothstep(.022,.0,abs(at.x-c))*(mix(.12,.42,run)+smoothstep(.72,1.,drop)*mix(.6,1.5,run));
  }
  shine*=shape*lit;
  gl_FragColor=vec4(vec3(1.,.83,.58)*shine,shape*.62);
}`
// Black water, with the lantern broken up in the ripples.
const surfaceOf = `
varying vec2 at;varying vec3 here;
uniform vec3 lamp;uniform float t,size;
void main(){
  vec2 p=here.xz/size;
  vec2 slope=.05*vec2(cos(p.x*9.+t*1.7)+cos((p.x+p.y)*15.+t*2.3),cos(p.y*8.-t*1.4)+cos((p.x+p.y)*15.+t*2.3))
    +.035*vec2(cos(p.x*27.-t*2.6),cos(p.y*24.+t*2.9));
  vec3 n=normalize(vec3(-slope.x,1.,-slope.y)),to=(lamp-here)/size;
  vec3 back=reflect(normalize(here-cameraPosition),n);
  float d=dot(to,to),shine=pow(max(0.,dot(back,normalize(to))),90.)*5./(1.+.5*d);
  gl_FragColor=vec4(vec3(.004,.009,.01)+vec3(1.,.66,.3)*(shine+.03/(1.+3.*d)),.9);
}`
const plain =
  'varying vec2 at;varying vec3 here;void main(){at=uv;vec4 w=modelMatrix*vec4(position,1.);here=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'

// It is all set out in a hold 2.62 high with the leak on the port side, then
// turned to face her far side and made the size of whichever hold she has.
export function leakArt(ship, lantern) {
  const root = group(ship),
    size = { value: 1 },
    lampAt = new T.Vector3(),
    clock = { value: 0 }
  const hand = group(root),
    held = lantern(hand)
  held.light.decay = 1.7

  const stain = (run) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(0.44, 1, 1, 14),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        premultipliedAlpha: true,
        side: T.DoubleSide,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        uniforms: { lamp: { value: lampAt }, t: clock, size, run: { value: run }, seed: { value: 0 } },
        vertexShader: plain,
        fragmentShader: wetness,
      }),
    )
    root.add(m)
    return m
  }
  const stains = [stain(1), ...Array.from({ length: 5 }, () => stain(0))]
  // Water squirting in from the open seam.
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial(), DROPS)
  drops.frustumCulled = false
  const life = Array.from({ length: DROPS }, (_, j) => ({
    at: j / DROPS,
    a: Math.random(),
    b: Math.random(),
    c: Math.random(),
  }))
  root.add(drops)
  // Tallow and coal, driven in with a mallet.
  const plug = group(root)
  oval(plug, '#d8c496', 0, 0, 0, 0.035, 0.05, 0.1)
  for (let j = 0; j < 7; j++)
    oval(plug, '#241d1b', -0.03, 0.05 * sin(j * 2.4), 0.09 * cos(j * 1.7), 0.018, 0.02, 0.024)
  bake(plug)
  const mallet = group(root)
  cyl(mallet, surface('teak', '#c99a63'), 0, 0, 0, 0.07, 0.07, 0.2).rotation.z = Math.PI / 2
  rod(mallet, '#8a5a35', [0, 0, 0], [-0.03, -0.42, 0.12], 0.02, 0.024)
  bake(mallet)
  const water = new T.Mesh(
    new T.PlaneGeometry(6, 12),
    new T.ShaderMaterial({
      transparent: true,
      uniforms: { lamp: { value: lampAt }, t: clock, size },
      vertexShader: plain,
      fragmentShader: surfaceOf,
    }),
  )
  water.rotation.x = -Math.PI / 2
  root.add(water)

  const o = new T.Object3D(),
    tint = new T.Color(),
    v3 = new T.Vector3()
  let shown,
    wasWide,
    skin,
    level = 0
  return {
    hide() {
      root.visible = water.visible = false
      shown = null
      wasWide = null
    },
    camera(cam, wide, hull) {
      const { floor, bays } = hull.hold,
        f = (size.value = (hull.deck - 0.05 - floor) / 2.62)
      root.position.set(0, floor, bays[2])
      root.rotation.y = Math.PI
      root.scale.setScalar(f)
      root.updateMatrixWorld()
      held.light.distance = 2.5 * f
      skin = (z, y) => (hull.half(bays[2] - z * f, floor + y * f) - 0.09) / f
      const wall = skin(-0.35, 1.5)
      cam.position.copy(root.localToWorld(v3.set(wall - 3.6, 1.72, -0.35)))
      cam.lookAt(root.localToWorld(v3.set(wall, 1.5, -0.35)))
      cam.fov = wide ? 45 : 66
    },
    draw(v, { cam, wide, t, dt, still }) {
      root.visible = water.visible = true
      clock.value = t
      // Upright screens see less of the side, so the seams stand closer together.
      const span = wide ? [-2.15, 1.45] : [-1.15, 0.45],
        rise = [1.12, 2.1]
      const z = (x) => span[0] + (span[1] - span[0]) * (1 - x),
        y = (h) => rise[0] + (rise[1] - rise[0]) * h
      const wall = (p, off = 0) => v3.set(skin(z(p.x), y(p.y)) - 0.05 - off, y(p.y), z(p.x))
      if (shown !== v || wasWide !== wide) {
        if (shown !== v) level = 0
        shown = v
        wasWide = wide
        ;[v.spot, ...v.damp].forEach((p, j) => {
          const m = stains[j],
            pos = m.geometry.attributes.position
          m.material.uniforms.seed.value = j * 3.7 + p.x * 9
          m.position.set(0, 0, 0)
          for (let q = 0; q < pos.count; q++) {
            const u = m.geometry.attributes.uv.getX(q) - 0.5,
              h = y(p.y) + 0.03 - (1 - m.geometry.attributes.uv.getY(q)) * (0.9 + 0.3 * (j % 2))
            const at = z(p.x) + u * (j ? 0.3 : 0.42)
            pos.setXYZ(q, skin(at, h) - 0.012, h, at)
          }
          pos.needsUpdate = true
          m.geometry.computeBoundingSphere()
        })
        stains.forEach((m, j) => (m.visible = j <= v.damp.length))
      }
      const sway = still ? 0 : 1
      wall(v.lamp, 0.42)
      // It hangs a little to one side, so as not to hide what it shows.
      hand.position.set(v3.x, v3.y + 0.76 + 0.012 * sway * sin(t * 1.9), v3.z - 0.2)
      hand.rotation.set(0.05 * sway * sin(t * 1.4), 0, 0.06 * sway * sin(t * 1.1))
      held.light.intensity = 3.4 * size.value ** 1.7 * (1 + sway * (0.05 * sin(t * 11) + 0.04 * sin(t * 17)))
      held.flame.getWorldPosition(lampAt)
      const open = 1 - v.plug
      stains[0].material.uniforms.run.value = 0.25 + 0.75 * open

      const src = wall(v.spot).clone()
      const pump = still ? 1 : 0.85 + 0.15 * sin(t * 5)
      life.forEach((p, j) => {
        const u = (p.at + t * 1.7) % 1,
          far = (0.35 + 0.5 * p.a) * pump * (0.35 + 0.65 * open)
        const x = src.x - far * u * 1.15,
          h = src.y + (0.1 * p.b + 0.05) * u * 2 - 1.5 * u * u,
          along = src.z + (p.c - 0.5) * 0.34 * u
        o.position.set(x, h, along)
        const near = o.position.distanceTo(root.worldToLocal(v3.copy(lampAt)))
        const lit = 1.9 / (1 + 11 * near * near)
        const size = j / DROPS < open ? 0.003 + 0.005 * p.b * p.b : 0
        o.scale.set(size * (u < 0.3 ? 5 : 1), size * (1 + 7 * u), size)
        o.updateMatrix()
        drops.setMatrixAt(j, o.matrix)
        drops.setColorAt(j, tint.setRGB(0.92 * lit, 0.86 * lit, 0.72 * lit))
      })
      drops.instanceMatrix.needsUpdate = true
      drops.instanceColor.needsUpdate = true

      plug.visible = v.plug > 0
      plug.position.copy(src)
      plug.scale.setScalar(0.4 + 0.75 * v.plug)
      const work = v.held && v.found && !v.grade
      mallet.visible = work
      if (work) {
        const beat = (v.t / 0.38) % 1,
          back = sin(Math.PI * min(1, beat * 1.25)) ** 0.7
        mallet.position.set(src.x - 0.16 - 0.24 * back, src.y + 0.02 + 0.07 * back, src.z + 0.03)
        mallet.rotation.set(0, 0, 0.5 * back)
      }
      level += (v.water - level) * (1 - exp(-2 * dt))
      water.position.set(0, 0.06 + 0.72 * level, 0)

      // Where the side lies on the screen, so a hand on it moves the lantern there.
      cam.updateMatrixWorld()
      const spot = (x, h) => {
        wall({ x, y: h }).applyMatrix4(root.matrixWorld).project(cam)
        return [((v3.x + 1) * innerWidth) / 2, ((1 - v3.y) * innerHeight) / 2]
      }
      const [x0, y0] = spot(0, 1),
        [x1, y1] = spot(1, 0)
      v.box = { x0, x1: abs(x1 - x0) < 1 ? x0 + 1 : x1, y0, y1: max(y0 + 1, y1) }
    },
  }
}
