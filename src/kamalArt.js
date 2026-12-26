// The star board, held up to the night sky by the player's own left hand: a small
// piece of hard wood with a knotted cord through its middle. The grip and shape
// follow Harry Congreve's account and drawing from the Coromandel coast (Madras
// Journal of Literature and Science, 1850), as reported in Madras Musings, vol. 32
// no. 15: long side upright, held from below in the left hand, and moved until it
// fills the space between horizon and star. That is later than 1679. A longer board
// for a higher star is unchecked.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { handheld } from './mesh.js'
import { LightMaterial } from './finish.js'
import { edge, isba } from './starSight.js'
import { bone, joined, blend, skinOf, open, meets, slope } from './flesh.js'
const { sin, cos, tan, min, max, abs, exp, hypot, PI } = Math
const { smoothstep: smooth, lerp } = T.MathUtils

// ── The left hand ──
// The near face of the board is toward the eye (+z) and the corner it is held by
// is at the origin. The thumb lies across the face and the fingers behind it.
const thumb = {
  root: [-3.9, -7.7, 0.5],
  base: [-3.0, -3.7, 1.95],
  bend: [-0.75, -0.35, 2.15],
  tip: [1.35, 1.45, 1.22],
}
const digits = [
  // knuckle, middle joint, last joint, tip, thickness at each
  [
    [-5.0, -0.7, -3.3],
    [-1.75, 2.35, -2.95],
    [0.55, 2.95, -2.0],
    [2.2, 2.35, -1.12],
    [1.02, 0.86, 0.76, 0.66],
  ],
  [
    [-5.35, -2.45, -4.2],
    [-1.75, 0.85, -3.75],
    [0.4, 1.5, -2.5],
    [1.9, 0.95, -1.15],
    [1.06, 0.9, 0.79, 0.69],
  ],
  [
    [-5.2, -4.35, -4.8],
    [-1.95, -1.05, -4.5],
    [-0.2, -0.45, -2.95],
    [0.75, -0.85, -1.4],
    [1.0, 0.85, 0.75, 0.66],
  ],
  [
    [-4.75, -6.1, -4.9],
    [-2.2, -2.75, -4.6],
    [-0.75, -2.05, -3.15],
    [-0.1, -2.3, -1.85],
    [0.88, 0.73, 0.64, 0.57],
  ],
]
const wrist = [-5.5, -10.6, -1.7],
  elbow = [-11.5, -34, 5.5]
const palmSide = (() => {
  const v = new T.Vector3(0.72, -0.18, 0.67).normalize()
  return v.toArray()
})()
const board = (x, y, z) => {
  const a = abs(x - 3) - 3,
    b = abs(y - 5) - 5,
    c = abs(z) - 0.32
  return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(0, max(a, b, c))
}
function handShape() {
  const palm = joined(
    [
      ...digits.map(([knuckle, , , , r], i) =>
        bone(
          [wrist[0] + 0.5 - i * 0.35, wrist[1] + 1.3, wrist[2] + 0.7 - i * 0.75],
          knuckle,
          1.45,
          r[0] * 1.12,
        ),
      ),
      bone([-4.6, -8.6, -0.7], [-3.7, -4.6, -1.6], 1.5, 1.15),
    ],
    1.5,
  )
  const arm = bone(wrist, elbow, 2.45, 3.9, palmSide, 1.32)
  const ball = bone(thumb.root, thumb.base, 1.75, 1.2)
  const near = joined(
    digits.map(([a, b, , , r]) => bone(a, b, r[0], r[1])),
    0.5,
  )
  const far = joined(
    digits.flatMap(([, b, c, d, r]) => [bone(b, c, r[1], r[2]), bone(c, d, r[2], r[3])]),
    0.5,
  )
  // The web of skin between thumb and forefinger.
  const web = bone([-3.6, -4.6, 0.6], [-4.2, -2.9, -2.2], 0.75, 0.7)
  const t1 = bone(thumb.base, thumb.bend, 1.13, 0.98),
    t2 = bone(thumb.bend, thumb.tip, 0.97, 0.8),
    // The pad spreads where it presses on the wood.
    pad = bone([0.35, 0.6, 1.5], [1.2, 1.35, 1.08], 0.86, 0.74)
  return (x, y, z) => {
    let d = blend(palm(x, y, z), arm(x, y, z), 3.2)
    d = blend(d, ball(x, y, z), 2.2)
    d = blend(d, web(x, y, z), 1.5)
    d = blend(d, near(x, y, z), 0.9)
    d = blend(d, far(x, y, z), 0.5)
    let q = blend(t1(x, y, z), blend(t2(x, y, z), pad(x, y, z), 0.5), 0.3)
    // Creases over the joint of the thumb.
    const u = (x - thumb.bend[0]) * 0.72 + (y - thumb.bend[1]) * 0.66
    if (abs(u) < 0.6 && z > 2) q += 0.022 * (1 + cos(u * 21)) * exp(-u * u * 11) * min(1, (z - 2) * 2)
    d = blend(d, q, 0.55)
    // Flesh gives way to the board.
    return max(d, -(board(x, y, z) - 0.015))
  }
}
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)
function* hand(skin, cell = handheld ? 0.25 : 0.19) {
  const f = handShape(),
    c = new T.Color(skin),
    base = c.toArray()
  const shade = [base[0] * 0.42, base[1] * 0.27, base[2] * 0.24],
    pale = [base[0] * 1.12 + 0.05, base[1] * 1.12 + 0.03, base[2] * 1.1 + 0.03],
    flush = [base[0] * 1.06, base[1] * 0.8, base[2] * 0.76]
  const withBoard = (x, y, z) => min(f(x, y, z), board(x, y, z))
  const colour = (x, y, z, n) => {
    const o = open(withBoard, x, y, z, n)
    let q = mix(shade, base, smooth(o, 0.05, 0.95))
    // Paler on the palm, redder at the joints and the ends of the fingers.
    const inner = n[0] * palmSide[0] + n[1] * palmSide[1] + n[2] * palmSide[2]
    if (y < -1 && x > -4.5) q = mix(q, pale, 0.35 * smooth(inner, 0.2, 0.9) * o)
    const joint = exp(-((x - thumb.bend[0]) ** 2 + (y - thumb.bend[1]) ** 2 + (z - 3) ** 2) * 0.9)
    const end = exp(-((x - thumb.tip[0]) ** 2 + (y - thumb.tip[1]) ** 2 + (z - 1) ** 2) * 0.7)
    q = mix(q, flush, min(0.6, 0.5 * joint + 0.45 * end))
    const m = 1 + 0.035 * sin(x * 2.1 + y * 1.3) * sin(y * 1.7 - z * 2.3)
    return q.map((v) => v * m)
  }
  const root = new T.Group()
  const flesh = new T.Mesh(
    yield* skinOf(f, [-10.5, -21, -8], [4, 5, 5.5], cell, colour),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 }),
  )
  root.add(flesh)
  root.add(nail(f, base))
  return root
}
// The thumbnail is laid on the finished thumb, a rounded plate with a paler moon
// at its root and a pale edge.
function nail(f, base) {
  const a = new T.Vector3(...thumb.bend),
    b = new T.Vector3(...thumb.tip),
    along = b.clone().sub(a).normalize(),
    up = new T.Vector3(-0.12, 0.05, 1),
    out = up.addScaledVector(along, -up.dot(along)).normalize(),
    side = new T.Vector3().crossVectors(along, out)
  const N = 14,
    M = 18,
    pos = [],
    rgb = [],
    nor = [],
    tri = []
  const bed = [min(1, base[0] * 0.9 + 0.2), base[1] * 0.85 + 0.14, base[2] * 0.85 + 0.12],
    white = [min(1, base[0] * 0.75 + 0.36), base[1] * 0.75 + 0.33, base[2] * 0.75 + 0.27]
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * 2 - 1,
        t = (j / M) * 2 - 1
      // A square drawn in to a rounded nail.
      const wide = (1 - 0.32 * max(0, -t) ** 2.6 - 0.2 * max(0, t) ** 5) * 0.6,
        long = t * 0.74 * (1 - 0.13 * s * s * (t > 0 ? 1 : 1.3))
      const p = b
        .clone()
        .addScaledVector(along, long - 0.2)
        .addScaledVector(side, s * wide)
        .addScaledVector(out, 2)
      const q = meets(f, p.toArray(), out.clone().negate().toArray()),
        n = slope(f, ...q)
      const rim = max(abs(s), abs(t)),
        lift = 0.042 * (1 - rim ** 8) - 0.012
      pos.push(...q.map((v, k) => v + n[k] * lift))
      nor.push(...n)
      const moon = 1 - smooth(hypot(s * 0.9, t + 1.12), 0.35, 0.62),
        edge = smooth(t, 0.8, 0.9)
      rgb.push(...mix(mix(bed, white, 0.5 * moon), white, edge * 0.8).map((v) => v * (rim > 0.93 ? 0.72 : 1)))
      if (i && j) {
        const k = j * (N + 1) + i
        tri.push(k - N - 2, k - N - 1, k - 1, k - 1, k - N - 1, k)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, side: T.DoubleSide }),
  )
}

// Two turns of dark leather and a brass ring, which each of the three travelers
// wears at the wrist.
function bands() {
  const root = new T.Group(),
    dir = new T.Vector3(...elbow).sub(new T.Vector3(...wrist)).normalize()
  root.position.set(...wrist)
  // Across the arm, along it, and through it.
  const z = new T.Vector3(...palmSide)
  z.addScaledVector(dir, -z.dot(dir)).normalize()
  root.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(new T.Vector3().crossVectors(dir, z), dir, z),
  )
  const leather = new T.MeshStandardMaterial({ color: '#7c4329', roughness: 0.62 }),
    brass = new T.MeshStandardMaterial({ color: '#c98a3c', roughness: 0.3, metalness: 0.55 })
  const strap = (at, wide, thick, m) => {
    const r = 2.5 + at * 0.061,
      half = wide / 2
    const g = new T.LatheGeometry(
      [
        [r - 0.1, -half],
        [r + thick * 0.8, -half * 0.94],
        [r + thick, -half * 0.6],
        [r + thick, half * 0.6],
        [r + thick * 0.8, half * 0.94],
        [r - 0.1, half],
      ].map((p) => new T.Vector2(...p)),
      40,
    )
    const o = new T.Mesh(g, m)
    o.position.y = at
    o.scale.z = 0.79
    root.add(o)
  }
  strap(1.5, 0.42, 0.42, brass)
  strap(3.0, 1.3, 0.22, leather)
  strap(4.7, 1.3, 0.2, leather)
  return root
}

// ── The board ──
// Hard dark wood, cut with the grain upright and rubbed pale along its edges.
function timber() {
  const m = new T.MeshStandardMaterial({ color: '#7d5236', roughness: 0.5 })
  m.userData = { size: { value: new T.Vector3() }, gleam: { value: 0 } }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData)
    sh.vertexShader =
      'varying vec3 vAt;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;')
    sh.fragmentShader =
      `varying vec3 vAt;uniform vec3 size;uniform float gleam;
float chance(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float wander(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(chance(i),chance(i+vec2(1,0)),f.x),mix(chance(i+vec2(0,1)),chance(i+vec2(1,1)),f.x),f.y);}
float rings,fibre,pores,rub;
float carve(){
 vec2 p=vAt.xy+vec2(vAt.z*.8,0.);
 float bend=1.5*wander(vec2(p.x*.33+7.,p.y*.16))+.35*wander(vec2(p.x*1.1,p.y*.4+3.));
 float r=length(vec2((p.x+1.1)*1.1,p.y*.15-1.1))+bend;
 float k=fract(r*1.7);
 rings=smoothstep(0.,.82,k)*(1.-smoothstep(.86,1.,k));
 fibre=wander(vec2(p.x*42.+bend*8.,p.y*1.3));
 pores=smoothstep(.66,1.,wander(vec2(p.x*46.+bend*6.,p.y*3.6+40.)))*(.3+.7*(1.-rings));
 vec2 in_=size.xy*.5-abs(vAt.xy);
 rub=1.-smoothstep(.02,.3+.25*wander(vAt.xy*1.7),min(in_.x,in_.y));
 return .006*fibre-.010*pores+.004*rings;
}
` +
      sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 float relief=carve();
 diffuseColor.rgb*=mix(vec3(1.12,1.08,1.02),vec3(.60,.54,.50),rings*.8);
 diffuseColor.rgb*=.86+.28*fibre;
 diffuseColor.rgb*=1.-.24*pores;
 // Years of the same thumb have darkened the corner it is held by.
 float held=exp(-.11*dot(vAt.xy+size.xy*.5-vec2(1.6,1.2),vAt.xy+size.xy*.5-vec2(1.6,1.2)));
 diffuseColor.rgb*=1.-vec3(.30,.36,.40)*held;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.31,.17),rub*.62);
 // The cord has worn the lip of its hole.
 float eye=length(vAt.xy);
 diffuseColor.rgb*=mix(1.,.12,1.-smoothstep(.20,.26,eye));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.29,.16),.5*smoothstep(.25,.29,eye)*(1.-smoothstep(.31,.5,eye)));`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+.22*pores-.16*rub+.12*fibre,.2,1.);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
 {
  // The relief is in centimetres, and so is the place on the board.
  vec3 px=dFdx(vAt),py=dFdy(vAt);
  float far=max(length(px),length(py)),keep=1.-smoothstep(.03,.12,far);
  vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition),a=cross(vy,normal),b=cross(normal,vx);
  float det=dot(vx,a)*faceDirection;
  vec2 dh=vec2(dFdx(relief),dFdy(relief))*.01*keep;
  normal=normalize(abs(det)*normal-sign(det)*(dh.x*a+dh.y*b));
 }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
 // On the mark, the star runs along the top edge.
 totalEmissiveRadiance+=gleam*vec3(.75,.86,1.2)*exp(-vAt.x*vAt.x*.9)*smoothstep(size.y*.5-.16,size.y*.5-.02,vAt.y);`,
        )
  }
  return m
}

// ── The cord ──
// Two strands laid together, with a knot for each finger of height. A knot comes to
// the teeth when the board fills just that many fingers of sky. It lies along +z,
// and its one other shape hangs slack.
const CORD = 78
function cord(tall, fingers) {
  const N = handheld ? 260 : 620,
    M = 8,
    r = 0.105,
    pos = [],
    nor = [],
    sag = [],
    tri = []
  for (let i = 0; i <= N; i++) {
    // Finer near the board, where the eye is on it.
    const z = CORD * (i / N) ** 1.25,
      hang = -4 * (z / CORD) * (1 - z / CORD)
    for (let j = 0; j < M; j++) {
      const a = (j / M) * 2 * PI,
        lay = a - z * 7,
        R = r * (0.72 + 0.34 * abs(cos(lay)))
      pos.push(R * cos(a), R * sin(a), z)
      const lean = (-0.34 * sin(2 * lay)) / 1.1
      nor.push(cos(a + lean), sin(a + lean), 0.3 * sin(2 * lay))
      sag.push(0, hang, 0)
      if (i) {
        const k = i * M + j,
          l = i * M + ((j + 1) % M)
        tri.push(k - M, l - M, l, k - M, l, k)
      }
    }
  }
  const knot = new T.TorusKnotGeometry(0.135, 0.085, 44, 7, 2, 3),
    kp = knot.attributes.position,
    kn = knot.attributes.normal
  const tie = (z, big = 1) => {
    const from = pos.length / 3,
      hang = -4 * (z / CORD) * (1 - z / CORD)
    for (let i = 0; i < kp.count; i++) {
      pos.push(kp.getX(i) * big, kp.getY(i) * big, z + kp.getZ(i) * big * 1.25)
      nor.push(kn.getX(i), kn.getY(i), kn.getZ(i))
      sag.push(0, hang, 0)
    }
    for (const k of knot.index.array) tri.push(from + k)
  }
  // Beyond the heights in common use there is a knot for every second finger.
  for (let n = 3; n < fingers * 2; n += n < fingers + 5 ? 1 : 2) {
    const z = tall / 2 / tan((n * isba * PI) / 360)
    if (z < CORD - 2) tie(z)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  geo.setIndex(tri)
  geo.morphAttributes.position = [new T.Float32BufferAttribute(sag, 3)]
  geo.morphTargetsRelative = true
  return geo
}

// ── The star ──
function pilotStar() {
  const mat = new LightMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { force: { value: 1 }, turn: { value: 0 } },
    vertexShader:
      'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 at;uniform float force,turn;
void main(){
  float r=length(at),fade=smoothstep(1.,.35,r);
  float core=exp(-r*r*420.)*5.+exp(-r*r*90.)*1.1;
  vec2 q=abs(at);
  float rays=exp(-q.x*70.)*exp(-q.y*5.5)+exp(-q.y*70.)*exp(-q.x*5.5);
  vec2 d=abs(vec2(at.x+at.y,at.x-at.y))*.7071;
  rays+=.3*(exp(-d.x*80.)*exp(-d.y*11.)+exp(-d.y*80.)*exp(-d.x*11.));
  rays*=.8+.2*sin(turn);
  float halo=.12*exp(-r*5.2);
  gl_FragColor=vec4((vec3(1.,1.02,1.1)*core+vec3(.62,.78,1.25)*rays+vec3(.4,.58,1.2)*halo)*fade*force,1.);
}`,
  })
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  m.frustumCulled = false
  m.renderOrder = 3
  return m
}

// Where the sight stands on the screen, in pixels: the horizon, the height of one
// finger, and the line up from the horizon that the star stands on.
export function sightLines(v) {
  const w = innerWidth,
    h = innerHeight,
    line = (v.horizon ?? 0.66) * h
  return {
    w,
    h,
    line,
    x: w * (w > h ? 0.52 : 0.56),
    finger: min(h * 0.031, (line - 54) / (v.fingers * 1.22)),
  }
}
const ARM = 0.6
export function kamalArt() {
  const root = new T.Group(),
    held = new T.Group(),
    wood = new T.Mesh(undefined, timber()),
    line = new T.Mesh(undefined, new T.MeshStandardMaterial({ color: '#cbb083', roughness: 0.9 })),
    star = pilotStar()
  held.add(wood, line)
  held.scale.setScalar(0.01)
  line.position.z = 0.25
  root.add(held, star)
  // Nothing held this close to the eye belongs in the mirror of the water.
  const near = (o) => o.traverse((m) => (m.layers.set(1), (m.frustumCulled = false)))
  let of, tall, grip, tone, work
  let top = 0,
    slip = 0,
    pull = 0,
    flare = 0,
    was = 0,
    ring = 9
  const mouth = new T.Vector3(),
    lamp = new T.Vector3()
  // The hand is the slow part. It is made once, a little in each frame.
  function* make(skin) {
    grip?.traverse((o) => (o.geometry?.dispose(), o.material?.dispose()))
    grip?.removeFromParent()
    tone = skin
    grip = new T.Group().add(yield* hand(skin), bands())
    held.add(grip)
  }
  function finish(skin, until = Infinity) {
    if (skin !== tone) work = make(skin)
    while (work && performance.now() < until) if (work.next().done) work = null
    return !work
  }
  function fit(v) {
    of = v
    // A pilot had a set of boards. The one for a high star is longer.
    tall = lerp(8.4, 13, smooth(v.fingers, 4, 16))
    const wide = tall * 0.56
    wood.geometry.dispose()
    line.geometry.dispose()
    wood.geometry = new RoundedBoxGeometry(wide, tall, 0.62, 4, 0.13)
    wood.material.userData.size.value.set(wide, tall, 0.62)
    line.geometry = cord(tall, v.fingers)
    line.updateMorphTargets()
    grip.position.set(-wide / 2, -tall / 2, 0)
    near(root)
    top = -9
    slip = pull = flare = was = 0
    ring = 9
  }
  return {
    root,
    // Made ready while the ship is still on her way to the night.
    ready(skin, { r, cam, scene }) {
      if (of || !finish(skin, performance.now() + 3)) return
      fit({ fingers: 10 })
      const was = r.getRenderTarget(),
        to = new T.WebGLRenderTarget(1, 1)
      r.setRenderTarget(to)
      r.compileAsync(root, cam, scene)
      r.setRenderTarget(was)
      to.dispose()
    },
    draw(v, { cam, skin, torch, t, dt }) {
      if (of !== v) (finish(skin), fit(v))
      cam.layers.enable(1)
      root.position.copy(cam.position)
      root.quaternion.copy(cam.quaternion)
      const { w, h, line: sea, x, finger } = sightLines(v),
        k = (2 * tan((cam.fov * PI) / 360)) / h
      // From a place on the screen to a direction from the eye, one unit ahead.
      const X = (px) => (px - w / 2) * k,
        Y = (py) => (h / 2 - py) * k

      // How high the top edge stands above the horizon, in fingers. Until it is
      // raised it waits below. No star stands under four, so it is exact by three.
      const rest = (-0.32 * (h - sea)) / finger
      const aim = lerp(rest, edge(v), smooth(v.size, 0, 3))
      if (v.size < was - 0.4) slip = top - aim
      was = v.size
      slip *= exp(-9 * dt)
      top = aim + slip
      const up = Y(sea - top * finger),
        foot = Y(sea)
      // At arm's length until the foot of the board comes up to the horizon, and
      // then nearer, so that it fills the space.
      const far = min(ARM, up > foot ? (tall * 0.01) / (up - foot) : ARM)
      const still = v.steady ? 0 : v.frozen ? 0.15 : 1
      pull += ((v.held ? 1 : 0) - pull) * (1 - exp(-7 * dt))
      const drift = still * 0.004 * sin(v.t * 1.1)
      held.position.set(X(x) * far + drift, up * far - tall * 0.005, -far - 0.0031)
      held.rotation.set(
        0,
        0.2 + still * 0.035 * sin(v.t * 0.9),
        still * (0.014 * sin(v.t * 1.55 + 0.7) + 0.006 * sin(v.t * 3.7)),
      )

      // The cord is drawn tight to the teeth while the board is up, and hums when
      // the reading is taken.
      held.updateMatrix()
      mouth.set(0.004, -0.085, 0.01)
      mouth.applyMatrix4(held.matrix.clone().invert())
      line.up.set(0, 1, 0)
      line.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), mouth.sub(line.position).normalize())
      if (v.last && ring > 2) ring = 0
      if (!v.last) ring = 9
      ring += dt
      line.morphTargetInfluences[0] =
        3.2 * (1 - pull) * (v.last ? 0.25 : 1) + 0.5 * exp(-5 * ring) * sin(ring * 46)

      // The star, far off, so that the board covers it.
      const lit = v.last?.grade === 'true' ? 1 : 0
      flare += (lit - flare) * (1 - exp(-6 * dt))
      const away = 320
      star.position.set(X(x) * away, Y(sea - v.fingers * finger) * away, -away)
      star.scale.setScalar(away * k * (h * 0.075) * (1 + 0.7 * flare))
      star.material.uniforms.force.value =
        (v.steady ? 1 : 1 + 0.1 * sin(v.t * 9) + 0.05 * sin(v.t * 23)) * (1 + 0.6 * flare)
      star.material.uniforms.turn.value = v.steady ? 0 : v.t * 5
      wood.material.userData.gleam.value = flare * 1.6

      // A lamp on deck behind the shoulder.
      lamp.set(0.42, -0.3, 0.2).applyQuaternion(cam.quaternion).add(cam.position)
      torch.position.copy(lamp)
      torch.intensity = 0.5 + (v.steady ? 0 : 0.025 * sin(t * 9) + 0.015 * sin(t * 13.7))
    },
  }
}
