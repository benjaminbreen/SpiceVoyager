import { PaintedMaterial } from './finish.js'
import * as T from 'three'
import { group, swatch, surface, mesh, cyl, rod, oval, path, cloth, cream, bake, V } from './mesh'
import { rng, TAU } from './world'
const { sin, cos } = Math
export function reef() {
  const scene = new T.Scene(),
    R = rng(1681)
  const fog = new T.Color('#126572')
  scene.background = fog
  scene.fog = new T.FogExp2(fog, 0.071)
  scene.add(new T.HemisphereLight(0x91fffd, 0x397789, 1.86))
  const sun = new T.DirectionalLight(0xcaffdf, 2.44)
  sun.position.set(-5, 15, -8)
  scene.add(sun)
  const time = { value: 0 }
  // Two drifting layers of refracted light meet on the rippled sand.
  let sand = mesh(
    scene,
    new T.PlaneGeometry(80, 80, 130, 130).rotateX(-Math.PI / 2),
    new PaintedMaterial({
      uniforms: { time, bank: { value: swatch('sand') } },
      vertexShader: `varying vec3 p;void main(){
 p=position;p.y=.075*sin(p.x*1.61+p.z*.74)+.04*sin(3.9*p.z+.3*p.x);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;uniform float time;uniform sampler2D bank;
 float light(vec2 q,float f){
 vec2 h=q+sin(q.yx*.93+time*.62+f)*.74;
 float n=sin(h.x*2.17+time+f)+sin(h.y*2.43)+sin(h.x-h.y+time*.37);
 return pow(max(0.,1.-abs(n)*.54),6.);
 }
 void main(){
 vec2 q=p.xz;float d=length(cameraPosition-p);
 float a=sin(q.y*6.5+sin(q.x*1.29)*1.7+q.x*1.73);
 vec3 col=mix(vec3(.063,.42,.453),vec3(.51,.79,.652),.5+.25*sin(q.x*.75+sin(q.y*.8))+.16*a);
 col*=.68+.56*texture2D(bank,q*.29).g;
 col+=.25*light(q,0.)+.15*light(q*.91,.37);
 col*=1.-.38*smoothstep(8.,17.,length(q+vec2(0,4)));
 gl_FragColor=vec4(mix(col,vec3(.071,.396,.447),smoothstep(4.,27.,d)),1.);}`,
    }),
  )
  sand.castShadow = false
  const kelp = group(scene)
  for (let j = 0; j < 270; j++) {
    let x = R() * 36 - 18,
      z = R() * 36 - 22,
      edge = Math.max(Math.abs(x), Math.abs(z + 4)) > 11
    if (!edge && R() < 0.49) continue
    let h = group(kelp, x, -0.086, z)
    h.scale.setScalar(edge ? 0.96 + R() * 1.73 : 0.19 + R() * 0.41)
    oval(h, surface('rock', R() > 0.5 ? '#519997' : '#577fa1'), 0, 0, 0, 1.04, 0.93, 0.92, true)
    for (let k = 0; k < 9; k++) {
      let a = R() * TAU,
        root = group(h, 0.73 * cos(a), 0.46, 0.73 * sin(a))
      root.rotation.y = a
      if (j % 4 === 0) {
        let color = k % 2 ? '#e3634a' : '#cf3554'
        rod(root, color, [0, 0, 0], [0.17, 0.68, 0], 0.071, 0.035, 5)
        for (let s of [-1, 1])
          rod(root, color, [0.12, 0.41, 0], [0.18 + s * 0.241, 0.553 + R() * 0.3, 0], 0.045, 0.032, 4)
      } else if (j % 4 === 1) {
        const c = k % 2 ? '#c36735' : '#8f557e',
          y = R() * 0.66 + 0.34
        cyl(root, c, 0, y * 0.5, 0, 0.16, 0.079, y, 7)
        cyl(root, '#563050', 0, y + 0.002, 0, 0.095, 0.095, 0.01, 7)
      } else {
        cloth(
          root,
          k % 2 ? '#55ab71' : '#168068',
          [
            [0, 0, 0],
            [0.3, 0.63, -0.18],
            [0.44, 0.96 + R(), 0.15],
            [0.3, 0.66, 0.14],
            [0.29, 0.68, 0],
          ],
          [[0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]],
        )
      }
    }
  }
  for (let j = 0; j < 500; j++)
    oval(
      kelp,
      j % 3 ? '#508884' : '#9fc8a8',
      R() * 24 - 12,
      0.034,
      R() * 24 - 16,
      R() * 0.14,
      0.067,
      R() * 0.19,
      true,
    )
  bake(kelp)
  const oysters = Array.from({ length: 21 }, () => {
    let q = group(scene),
      h = group(q)
    oval(h, '#4f3739', 0, 0.117, 0, 0.56, 0.157, 0.44, true)
    oval(h, '#ffdfbd', 0, 0.183, 0, 0.51, 0.127, 0.405, true)
    oval(h, '#a66264', 0, 0.489, -0.282, 0.503, 0.463, 0.14, true).rotation.x = -0.56
    for (let k = -5; k <= 5; k++) {
      let a = k * 0.223
      rod(
        h,
        k % 2 ? '#f0956f' : '#ffdaa7',
        [0, 0.18, -0.017],
        [sin(a) * 0.51, 0.53 + 0.307 * cos(a), -0.17 - 0.283 * cos(a)],
        0.031,
        0.02,
      )
    }
    bake(h)
    let pearl = oval(q, new T.MeshBasicMaterial({ color: 0xfff9c7 }), 0, 0.49, 0.108, 0.171)
    let shine = mesh(
      q,
      new T.OctahedronGeometry(0.118),
      new T.MeshBasicMaterial({ color: 0xffef98 }),
      0,
      1,
      0,
    )
    shine.scale.y = 1.85
    return { q, pearl, shine }
  })
  const fish = []
  for (let i = 0; i < 3; i++) {
    let m = group(scene)
    let c = ['#efa552', '#40bbb4', '#ffc67a'][i]
    oval(m, c, 0, 0, 0, 0.27, 0.123, 0.057, true)
    for (let l of [-1, 1]) {
      oval(m, '#1a2940', 0.151, 0.028, l * 0.047, 0.019)
      cloth(
        m,
        c,
        [
          [-0.17, 0, 0],
          [-0.375, 0.137 * l, 0],
          [-0.32, 0, 0],
        ],
        [[0, 1, 2]],
      )
    }
    oval(m, cream, -0.041, 0, 0, 0.039, 0.125, 0.065, true)
    bake(m)
    for (let k = 0; k < 14; k++) {
      let q = k ? m.clone() : m
      scene.add(q)
      fish.push(q)
    }
  }
  let mote = new T.BufferGeometry()
  mote.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 3500 * 3 }, (_, i) => (i % 3 === 1 ? R() * 12 : R() * 40 - 20)),
      3,
    ),
  )
  const dust = new T.Points(
    mote,
    new T.PointsMaterial({ color: 0xb9ffff, size: 0.034, transparent: true, opacity: 0.48 }),
  )
  scene.add(dust)
  const shafts = group(scene)
  for (let i = 0; i < 24; i++) {
    let q = mesh(
      shafts,
      new T.PlaneGeometry(0.28 + R() * 2, 18),
      new T.MeshBasicMaterial({
        color: 0x81fff7,
        transparent: true,
        opacity: 0.033,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    q.position.set(R() * 32 - 16, 6, R() * 23 - 16)
    q.rotation.z = 0.39
  }
  const shadow = oval(
    scene,
    new T.MeshBasicMaterial({ color: 0x0b3638, transparent: true, opacity: 0.38 }),
    0,
    0.12,
    0,
    0.41,
    0.015,
    0.91,
  )
  const bubbles = Array.from({ length: 14 }, () =>
    oval(
      scene,
      new T.MeshBasicMaterial({ color: 0x98fff9, wireframe: true, transparent: true, opacity: 0.3 }),
      0,
      0,
      0,
      0.046,
      0.045,
      0.043,
      true,
    ),
  )
  return {
    scene,
    draw(t, d, a, cam, game) {
      time.value = t
      dust.rotation.y = t * 0.027
      shafts.position.x = sin(t * 0.64)
      oysters.forEach(({ q, pearl, shine }, i) => {
        const b = d.beds[i]
        q.visible = !b.taken
        q.position.set(b.x, 0.056, b.z)
        q.rotation.y = d.yaw
        pearl.visible = b.pearl
        shine.position.y = 1.31 + 0.176 * sin(t * 3 + i)
        shine.rotation.y = t * 3
      })
      fish.forEach((o, i) => {
        let k = Math.floor(i / 14),
          f = t * (0.27 + k * 0.027) + k * 2.1 + 0.049 * (i % 14)
        o.position.set(
          9 * sin(f) + 1.88 * cos(i * 3),
          2 + k * 0.962 + 0.7 * cos(i * 7) + 0.19 * sin(f * 6),
          -4 + 8 * cos(f) + 2 * sin(i * 6),
        )
        o.rotation.y = f + 0.18 * sin(i + t * 12)
      })
      let y = 1.16 + 0.09 * cos(t * 3.4) + Math.max(0, 1 - d.elapsed) * 3
      a.actor.position.set(d.x, y - 0.87, d.z)
      a.actor.rotation.set(0, Math.PI - d.heading, 0, 'YXZ')
      a.swim(t, game.speed)
      shadow.position.set(d.x, 0.128, d.z)
      shadow.rotation.y = -d.heading
      bubbles.forEach((o, i) => {
        let f = (i / 14 + t * 0.53) % 1
        o.position.set(
          d.x + 0.54 * sin(d.heading) + 0.15 * sin(i + t),
          y + 0.48 + f * 2.1,
          d.z - 0.54 * cos(d.heading) + 0.21 * cos(i + t),
        )
      })
      let c = cos(d.yaw),
        h = sin(d.yaw)
      cam.position.set(d.x - 4.26 * h, 4.03, d.z + 4.26 * c)
      cam.lookAt(d.x + h * 2, 0.92, d.z - c * 2)
      cam.fov = d.dash > 0 ? 72 : 64
    },
  }
}
