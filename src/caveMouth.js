// The way into a cave, built in rock where it stands: by the shore, in a hill
// or on an empty island. The shape comes from crag.js.
import * as T from 'three'
import { group, oval, rod, bake, finish, handheld } from './mesh.js'
import { PaintedMaterial } from './finish.js'
import { net } from './rockNet.js'
import { cragOf, outOfCrag } from './crag.js'
import { stands } from './solids.js'
import { breeze } from './ground.js'
import { noise, rng } from './chance.js'

const { sin, cos, min, max, hypot, abs, exp, ceil, PI } = Math
const clamp = (n, a, b) => min(b, max(a, n))

const skins = new Map()
function skin(rock) {
  const key = JSON.stringify(rock)
  if (skins.has(key)) return skins.get(key)
  const c = cragOf(rock),
    { wide, high, deep, q } = c,
    big = max(wide, deep) > 34
  const cell = (handheld ? 0.95 : 0.55) * (big ? 1.35 : 1)
  const from = [-wide * 0.62 - 1, -4, -deep * 1.28 - 1],
    size = [wide * 1.24 + 2, high * 1.5 + 6, deep * 1.28 + 7]
  const n = size.map((l) => ceil(l / cell) + 1),
    D = new Float32Array(n[0] * n[1] * n[2])
  for (let k = 0, at = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++, at++)
        D[at] = c.air(from[0] + i * cell, from[1] + j * cell, from[2] + k * cell)
  const base = new T.Color(q.base),
    low = new T.Color(q.low),
    moss = new T.Color('#5d7436'),
    wet = new T.Color('#3b3a33'),
    deepest = new T.Color('#0a2a2b'),
    tint = new T.Color(),
    // The picture of rock is a dark brown. This brings the stone back to its own colour.
    lift = new T.Color(2.2, 3.3, 4.4),
    col = []
  const { pos, nor, idx } = net(D, n, from, cell, (x, y, z, gx, gy, gz, read) => {
    let shut = 0
    for (const [h, w] of [
      [0.6, 0.4],
      [1.4, 0.34],
      [3, 0.3],
    ])
      shut += w * clamp(1 - read(x + gx * h, y + gy * h, z + gz * h) / (h * 0.5), 0, 1)
    const broad = noise(x * 0.21 + 3, y * 0.34, z * 0.21),
      fine = noise(x * 1.3, y * 1.9, z * 1.3)
    tint.copy(low).lerp(base, clamp(0.25 + broad * 0.7 + fine * 0.35, 0, 1))
    if (q.beds > 0.5) tint.multiplyScalar(0.86 + 0.24 * noise(3, y * 1.7 + broad, 5))
    // Rain leaves dark streaks down a face.
    tint.multiplyScalar(
      1 - 0.3 * clamp((noise(x * 0.9 + 7, y * 0.05, z * 0.9) - 0.56) * 5, 0, 1) * (1 - abs(gy)),
    )
    const green = rock.arid
      ? 0
      : q.green * clamp((gy - 0.35) * 2.4, 0, 1) * clamp((noise(x * 0.35, 8, z * 0.35) - 0.22) * 3, 0, 1)
    if (green) tint.lerp(moss, green)
    if (rock.notch) tint.lerp(wet, 0.6 * clamp(1.4 - y, 0, 1))
    const inside =
      z < 0.4 && c.air(x + gx * 0.5, y, z + 1.6) > 0 && abs(x) < 4.4 && y < 4.4
        ? exp(min(0, z + 0.6) * 0.5)
        : 1
    tint.multiplyScalar((1 - 0.66 * shut) * (0.05 + 0.95 * inside))
    if (inside < 0.5) tint.lerp(deepest, 0.55 * (1 - inside))
    else tint.multiply(lift)
    col.push(tint.r, tint.g, tint.b)
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  geo.setIndex(idx)
  geo.userData.kept = true
  skins.set(key, geo)
  return geo
}

const glowMat = () =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: breeze },
    vertexShader: `varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 q;uniform float time;void main(){
      float a=smoothstep(1.,.1,length(q))*(.85+.15*sin(time*.7));
      // Growths on the wall: a few crowded patches, a scatter of points.
      vec2 g=q*5.+vec2(2.,7.),c=floor(g),f=g-c;float near=9.;
      for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 k=c+vec2(x,y);
        vec2 r=fract(sin(vec2(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3))))*43758.5);
        near=min(near,length(vec2(x,y)+r-f)/(.25+.75*r.x*r.y));}
      float dots=smoothstep(.62,.05,near),crowd=.5+.5*sin(q.x*3.1+sin(q.y*4.)*1.4);
      gl_FragColor=vec4(vec3(.03,.21,.18)*a*(.22+crowd*.35+1.5*dots*crowd),1.);}`,
  })

// Water that falls in front of the way in, a little to one side of it.
function fall(g, h, w, z) {
  const uniforms = { time: breeze },
    geo = new T.PlaneGeometry(w, h, handheld ? 8 : 16, handheld ? 8 : 14),
    p = geo.attributes.position
  for (let k = 0; k < p.count; k++) {
    const f = 0.5 - p.getY(k) / h
    p.setXYZ(
      k,
      p.getX(k) * (1 + 0.14 * f),
      h * (1 - f),
      z - 0.4 + (4 - min(z, 1)) * Math.sqrt(f) + 0.22 * sin(p.getX(k) * 3.1),
    )
  }
  const sheet = new T.Mesh(
    geo,
    new PaintedMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float time;
      float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
      void main(){
        float t=sqrt(1.02-q.y);
        float a=n2(vec2(q.x*13.,t*5.-time*2.4)),b=n2(vec2(q.x*37.+a,t*9.-time*3.6));
        float thread=smoothstep(.34,.86,.55*a+.55*b);
        float gap=smoothstep(.28,.62,n2(vec2(q.x*5.+3.,t*1.3-time*.35)));
        float edge=smoothstep(0.,.16,min(q.x,1.-q.x)-.06*a);
        float foam=smoothstep(.80,1.02,t);
        vec3 c=mix(vec3(.36,.62,.62),vec3(.94,.98,.96),clamp(thread+foam,0.,1.));
        gl_FragColor=vec4(c,clamp((.14+.72*thread)*mix(.35,1.,gap)+foam*.6,0.,.94)*edge);
      }`,
    }),
  )
  g.add(sheet)
  const pool = new T.Mesh(
    new T.CircleGeometry(w * 0.86, 28),
    new PaintedMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 q;void main(){q=position.xy/${(w * 0.86).toFixed(2)};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float time;void main(){
        float d=length(q-vec2(0.,.18));
        float r=.5+.5*sin(d*24.-time*5.+sin(q.x*7.)*1.2);
        float white=(1.-smoothstep(.05,.55,d))*.8+.22*r*(1.-smoothstep(.3,.95,d));
        gl_FragColor=vec4(mix(vec3(.13,.36,.35),vec3(.92,.98,.96),clamp(white,0.,1.)),.86*(1.-smoothstep(.72,1.,length(q))));}`,
    }),
  )
  pool.rotation.x = -PI / 2
  pool.position.set(0, 0.06, z + 3.7 - min(z, 1))
  g.add(pool)
  return g
}

// at: a row of mouths.js. land: the height of the ground at a point.
export function caveMouth(parent, at, land) {
  const { rock, creepers, falls } = at,
    g = stands(group(parent, at.x, at.y, at.z)),
    ground = (u, v) => {
      if (!land) return 0
      const p = outOfCrag(at, u, v)
      return land(p.x, p.z) - at.y
    },
    c = cragOf(rock),
    r = rng(rock.seed * 131 + 7)
  g.rotation.y = at.yaw
  const m = new T.Mesh(skin(rock), finish('crag'))
  m.castShadow = m.receiveShadow = true
  g.add(m)
  const glow = new T.Mesh(new T.PlaneGeometry(4.4, 3.8), glowMat())
  glow.position.set(-(m.geometry.userData.bend ?? 0), 1.6, -6.6)
  g.add(glow)

  // The ground darkens as it goes in under the rock.
  const deep = new T.PlaneGeometry(6.4, 11, 1, 12).rotateX(-PI / 2).translate(0, 0, -5),
    spots = deep.attributes.position,
    tone = []
  for (let k = 0; k < spots.count; k++) {
    const v = spots.getZ(k)
    spots.setY(k, ground(0, v) + 0.05)
    tone.push(0.01, 0.02, 0.022, 0.97 * clamp((0.6 - v) / 5, 0, 1))
  }
  deep.setAttribute('color', new T.Float32BufferAttribute(tone, 4))
  const shade = new T.Mesh(
    deep,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  )
  shade.renderOrder = 1
  g.add(shade)

  // Broken rock at the foot, and what the last people to come here left.
  const low = group(g),
    { base, low: dark } = c.q
  for (let k = 0; k < (handheld ? 16 : 40); k++) {
    const u = (r() - 0.5) * rock.wide * 0.95,
      v = 5.5 * r() - 0.6
    const s = 0.1 + r() ** 3 * 0.75
    if (abs(u) < 2.5 + s || c.air(u, 0.4, v) < -0.2) continue
    oval(
      low,
      r() < 0.5 ? base : dark,
      u,
      ground(u, v) + s * 0.25,
      v,
      s,
      s * 0.7,
      s * (0.7 + 0.5 * r()),
      true,
    ).rotation.y = r() * 6
  }
  const side = r() < 0.5 ? -1 : 1,
    fx = side * 2.9,
    fz = 3.4,
    fy = ground(fx, fz)
  for (let k = 0; k < 7; k++)
    oval(
      low,
      '#4a443f',
      fx + 0.36 * cos(k * 0.9),
      fy + 0.05,
      fz + 0.36 * sin(k * 0.9),
      0.12,
      0.09,
      0.11,
      true,
    )
  for (let k = 0; k < 4; k++)
    rod(
      low,
      '#231a16',
      [fx - 0.25 + 0.17 * k, fy + 0.05, fz - 0.2],
      [fx + 0.1, fy + 0.13, fz + 0.18 - 0.08 * k],
      0.03,
    )
  if (creepers)
    for (let k = 0; k < (handheld ? 9 : 22); k++) {
      const u = (r() - 0.5) * 5.6
      let v = 2.4,
        top = 3.9 + r() * 1.6
      while (v > -2 && c.air(u, top, v) > 0.05) v -= 0.12
      if (v <= -2) continue
      const long = 0.7 + r() * (abs(u) < 1.7 ? 1.1 : 2.4)
      rod(low, '#5a4128', [u, top, v + 0.12], [u + 0.1, top - long, v + 0.32], 0.018, 0.012)
      for (let j = 0; j < long * 5; j++)
        oval(
          low,
          j % 3 ? '#4a6b2e' : '#6f8a3c',
          u + 0.02 * j + (j % 2 ? 0.07 : -0.07),
          top - j * 0.2,
          v + 0.2 + 0.03 * j,
          0.06,
          0.12,
          0.05,
          true,
        ).rotation.z = j % 2 ? 0.6 : -0.6
    }
  bake(low)
  if (falls) {
    const f = group(g, side * -1.75, 0, 0),
      h = min(rock.high * 0.6, 9.5)
    let v = 5
    while (v > -6 && c.air(side * -1.75, h, v) > 0.1) v -= 0.1
    fall(f, h, 3.2, v)
  }
  return g
}
