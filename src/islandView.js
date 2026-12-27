import { rustlingGrass } from './plantContact.js'
import { treeShader } from './plantMotion.js'
// An empty island as it is drawn: sand and grass, the surf round it, palms or
// dragon's-blood trees, a wreck, and the rock with the cave in it.
import * as T from 'three'
import { group, box, rod, bake, cloth, cream, swatch, handheld } from './mesh.js'
import { PaintedMaterial } from './finish.js'
import { wildSpots } from './caverns.js'
import { isleHeight, isleOf, outAt, reachAt, SHORE } from './isle.js'
import { caveMouth } from './caveMouth.js'
import { goods, watch } from './caveView.js'
import { seaChest } from './seaChestArt.js'
import { furnishings, camp } from './seaChest.js'
import { parcel } from './portGoods.js'
import { trees } from './groves.js'
import { grasses } from './strandPlants.js'
import { blow, breeze, walker } from './ground.js'
import { fightArt } from './fightArt.js'
import { floatHull, playerShip } from './vessels.js'
import { hullOf } from './hulls.js'
import { dyes } from './passage.js'
import { noise, rng } from './chance.js'

const { sin, cos, hypot, max, min, abs, PI } = Math
const clamp = (n, a, b) => min(b, max(a, n))
const toSun = new T.Vector3(25, 27, 21)

const skyParts = `
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 skyAt(vec3 d){
 float h=max(d.y,0.);
 vec3 c=mix(vec3(.80,.91,.94),vec3(.40,.70,.88),pow(min(1.,h*1.9),.62));
 c=mix(c,vec3(.13,.40,.71),smoothstep(.2,1.,h));
 float s=max(dot(d,normalize(vec3(25.,27.,21.))),0.);
 return c+vec3(1.,.86,.6)*(.22*pow(s,9.)+.5*pow(s,90.));
}`
function sky(scene) {
  scene.add(
    new T.Mesh(
      new T.SphereGeometry(230, 32, 18),
      new PaintedMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { time: breeze },
        vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 d;uniform float time;${skyParts}
        float puff(vec2 p){float f=0.,a=.5;for(int i=0;i<5;i++){f+=a*n2(p);p=p*2.07+vec2(3.1,1.7);a*=.5;}return f;}
        void main(){
          vec3 v=normalize(d),c=skyAt(v);
          // Fair-weather cloud, in towers low down and thin above.
          vec2 p=v.xz/(abs(v.y)+.16)*1.25+vec2(time*.006,0.);
          float n=puff(p),up=puff(p-normalize(vec2(25.,21.))*.16);
          float body=smoothstep(.50,.66,n)*smoothstep(.015,.1,v.y)*(1.-.75*smoothstep(.3,.8,v.y));
          vec3 white=mix(vec3(.62,.72,.80),vec3(1.,.985,.95),clamp(.62+(n-up)*5.,0.,1.));
          gl_FragColor=vec4(mix(c,white,body*.92),1.);}`,
      }),
    ),
  )
}

// Rings of water that follow the shore, each knowing how far out it lies.
function sea(scene, w) {
  const around = handheld ? 72 : 128,
    rings = [21, 22.5, 23.5, 24.3, 25.2, 26.5, 28.5, 31, 34, 38, 44, 54, 72, 110, 226],
    pos = [],
    out = [],
    idx = []
  rings.forEach((r, j) => {
    for (let k = 0; k < around; k++) {
      const a = (k / around) * PI * 2,
        x = cos(a),
        z = sin(a),
        f = 1 + (reachAt(w, x, z) - 1) * clamp((60 - r) / 26, 0, 1)
      pos.push(x * r * f, 0, z * r * f)
      out.push(r - SHORE)
      if (!j) continue
      const p = (j - 1) * around + k,
        q = (j - 1) * around + ((k + 1) % around)
      idx.push(p, q, p + around, q, q + around, p + around)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('out1', new T.Float32BufferAttribute(out, 1))
  g.setIndex(idx)
  const m = new T.Mesh(
    g,
    new PaintedMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { time: breeze },
      vertexShader: `attribute float out1;varying float far;varying vec3 at;void main(){far=out1;at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float far;varying vec3 at;uniform float time;${skyParts}
      float swell(vec2 p){return .5*n2(p*.55+vec2(time*.35,time*.2))+.3*n2(p*1.35-vec2(time*.5,-time*.3))+.2*n2(p*3.1+vec2(-time*.7,time*.6));}
      void main(){
        vec2 p=at.xz;float d=distance(cameraPosition,at),near=1.-smoothstep(30.,150.,d);
        float e=.12,a=swell(p),bx=swell(p+vec2(e,0.)),bz=swell(p+vec2(0.,e));
        vec3 n=normalize(vec3((a-bx)*2.6*near,1.,(a-bz)*2.6*near));
        vec3 v=normalize(cameraPosition-at);
        // The reef: pale sand and darker coral heads under clear water.
        float heads=smoothstep(.52,.72,n2(p*.42+4.)*.65+n2(p*1.3)*.35)*smoothstep(2.,6.,far)*(1.-smoothstep(20.,32.,far));
        float depth=smoothstep(0.,1.,far/34.);
        vec3 c=mix(vec3(.62,.89,.80),vec3(.10,.63,.68),smoothstep(0.,.3,depth));
        c=mix(c,vec3(.02,.30,.50),smoothstep(.45,1.,depth));
        c=mix(c,vec3(.10,.40,.40),heads*.55);
        // Light drawn into a net on the sand below.
        float net1=pow(1.-abs(sin(p.x*1.7+2.4*n2(p*.8+time*.3))*sin(p.y*1.5+2.4*n2(p*.8-time*.27))),7.);
        c+=vec3(.20,.24,.16)*net1*(1.-smoothstep(1.,14.,far))*near;
        float f=.03+.72*pow(1.-max(dot(n,v),0.),4.);
        vec3 r=reflect(-v,n);r.y=abs(r.y);
        c=mix(c,skyAt(r),f);
        c+=vec3(1.,.93,.75)*pow(max(dot(r,normalize(vec3(25.,27.,21.))),0.),240.)*1.6;
        // Waves come in, break and slide up the sand. More break on the reef.
        float rag=n2(p*.45)*2.4+n2(p*1.9)*.7;
        float roll=fract((far+rag)*.17+time*.085);
        float crest=smoothstep(.80,.97,roll)*(1.-smoothstep(.97,1.,roll));
        float lace=smoothstep(.42,.72,n2(p*2.7+time*.25)*.6+n2(p*6.3-time*.2)*.4);
        float foam=crest*(1.-smoothstep(1.,8.5,far))*(.45+.55*lace);
        float reef=smoothstep(24.,27.,far+rag)*(1.-smoothstep(29.,33.,far+rag));
        foam=max(foam,reef*smoothstep(.55,.8,n2(vec2(far*.5-time*.55,atan(p.y,p.x)*13.))*.7+lace*.35)*.8);
        float reach1=.35*sin(time*.55+rag)-.55;
        foam=max(foam,(1.-smoothstep(.0,.42,abs(far-reach1-.3)))*(.35+.65*lace));
        c=mix(c,vec3(.97,.99,.97),foam*.92);
        c=mix(c,skyAt(normalize(vec3(-v.x,.02,-v.z))),smoothstep(70.,220.,d)*.75);
        float wet=smoothstep(reach1-.1,reach1+.5,far);
        gl_FragColor=vec4(c,wet*max(foam,mix(.42,1.,smoothstep(0.,7.,far))));
      }`,
    }),
  )
  m.position.y = 0.06
  m.renderOrder = 2
  scene.add(m)
}

function land(scene, w, isle) {
  const step = handheld ? 1.7 : 0.9,
    n = Math.ceil(76 / step),
    pos = [],
    col = [],
    uv = [],
    idx = [],
    tint = new T.Color(),
    pale = new T.Color(1.0, 1.5, 3.4),
    sand = new T.Color(w.biome === 'jungle' ? '#e3c998' : w.biome === 'dragon' ? '#e6cfa4' : '#f6e5bd'),
    damp = new T.Color('#b59a6c'),
    grass = new T.Color({ jungle: '#64853a', dragon: '#b3a066', coral: '#9aa455', sand: '#d3bd7f' }[w.biome]),
    stone = new T.Color('#a99b83')
  for (let j = 0; j <= n; j++)
    for (let k = 0; k <= n; k++) {
      const x = k * step - 38,
        z = j * step - 38,
        y = isleHeight(w, x, z),
        r = outAt(w, x, z)
      const broad = noise(x * 0.19 + 7, w.id, z * 0.19),
        fine = noise(x * 0.9, 4, z * 0.9)
      tint.copy(sand).multiplyScalar(0.93 + 0.1 * fine)
      const green =
        clamp((19.5 - r + 5 * (broad - 0.5)) / 4, 0, 1) *
        clamp((abs(x) - 1 + 2.4 * (fine - 0.5)) / 2.2, 0, 1) *
        clamp(broad * 2.6 - (w.biome === 'jungle' ? 0.2 : w.biome === 'sand' ? 1.1 : 0.75), 0, 1)
      tint.lerp(grass, green * 0.85)
      tint.lerp(
        stone,
        0.6 * clamp((-z - 12) / 5, 0, 1) * clamp(1.4 - abs(x) / 16, 0, 1) * clamp(abs(x) / 3, 0.25, 1),
      )
      tint.lerp(damp, clamp((0.42 - y) * 3, 0, 1))
      // The picture of sand is a strong orange. This leaves only its grain.
      tint.multiply(pale)
      pos.push(x, y, z)
      col.push(tint.r, tint.g, tint.b)
      uv.push(x * 0.21, z * 0.21)
      if (k && j) {
        const a = j * (n + 1) + k
        idx.push(a - n - 2, a - 1, a - n - 1, a - n - 1, a - 1, a)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, map: swatch('sand') }))
  m.receiveShadow = true
  scene.add(m)
}

// Dracaena cinnabari: a bare trunk, branches that fork like a blown umbrella,
// and a tuft of stiff leaves at the end of every one.
function dragonTrees(scene, list) {
  if (!list.length) return
  const blades = handheld ? 9 : 15,
    pos = [],
    nor = []
  for (let k = 0; k < blades; k++) {
    const a = k * 2.4,
      lift = 0.25 + 1.05 * (k / blades),
      l = 0.62,
      c = cos(a),
      s = sin(a)
    const tip = [c * l * cos(lift), l * sin(lift), s * l * cos(lift)]
    pos.push(-s * 0.05, 0, c * 0.05, s * 0.05, 0, -c * 0.05, ...tip)
    for (let q = 0; q < 3; q++) nor.push(c * 0.35, 0.94, s * 0.35)
  }
  const tuft = new T.BufferGeometry()
  tuft.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  tuft.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  const ends = [],
    wood = group(scene)
  for (const q of list) {
    const r = rng(Math.round(q.rot * 1e4)),
      s = q.scale * 1.05,
      at = (x, y, z) => [q.x + x * s, q.y + y * s, q.z + z * s]
    const bark = r() < 0.5 ? '#8d7a68' : '#9b8976',
      crook = [0.12 * (r() - 0.5), 2.1, 0.12 * (r() - 0.5)]
    rod(wood, bark, at(0, -0.4, 0), at(crook[0] * 0.4, 0.5, crook[2] * 0.4), 0.42 * s, 0.29 * s)
    rod(wood, bark, at(crook[0] * 0.4, 0.45, crook[2] * 0.4), at(...crook), 0.29 * s, 0.25 * s)
    const arms = Array.from({ length: 5 }, (_, k) => {
      const a = k * 1.2566 + q.rot,
        d = 0.95 + 0.2 * r()
      const p = [d * cos(a), 3 + 0.2 * r(), d * sin(a)]
      rod(wood, bark, at(...crook), at(...p), 0.17 * s, 0.11 * s)
      return p
    })
    const count = handheld ? 16 : 34
    for (let k = 0; k < count; k++) {
      const a = k * 2.39996 + q.rot,
        d = 2.35 * Math.sqrt((k + 0.4) / count),
        p = [d * cos(a), 4 - 0.12 * d * d + 0.12 * (r() - 0.5), d * sin(a)]
      const arm = arms.reduce((m, b) =>
        hypot(b[0] - p[0], b[2] - p[2]) < hypot(m[0] - p[0], m[2] - p[2]) ? b : m,
      )
      if (!handheld || k % 2) rod(wood, bark, at(...arm), at(...p), 0.085 * s, 0.05 * s)
      ends.push([...at(...p), s * (1.05 + 0.3 * r()), r() * 6, 0.8 + 0.4 * r()])
    }
  }
  bake(wood)
  const m = new T.InstancedMesh(
      tuft,
      new T.MeshLambertMaterial({ color: '#ffffff', side: T.DoubleSide }),
      ends.length,
    ),
    o = new T.Object3D(),
    c = new T.Color()
  m.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      treeShader(shader) +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        if(shakeCount>0){
          vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
          transformed+=smoothstep(.0,.5,length(position))*localBend(shiver(instanceMatrix[3].xz,p,.62,3.));
        }
        `,
      )
  }
  ends.forEach(([x, y, z, s, a, l], k) => {
    o.position.set(x, y - 0.04, z)
    o.rotation.y = a
    o.scale.setScalar(s)
    o.updateMatrix()
    m.setMatrixAt(k, o.matrix)
    m.setColorAt(k, c.set('#4d7040').multiplyScalar(l))
  })
  m.castShadow = m.receiveShadow = true
  scene.add(m)
}

// What the sea has left of a ship: her keel and frames, and some planking.
function wreck(scene, w, x, z, turn, size, seed) {
  const g = group(scene, x, isleHeight(w, x, z) - 0.25, z),
    r = rng(seed),
    grey = ['#7d6c5a', '#6a5a4a', '#8b7a66']
  g.rotation.set(0.1, turn, 0.2)
  g.scale.setScalar(size)
  rod(g, grey[1], [-4.4, 0.05, 0], [4.2, 0.1, 0], 0.16, 0.13)
  rod(g, grey[1], [4.2, 0.1, 0], [5.3, 1.7, 0], 0.14, 0.1)
  const shape = (u, k) => {
    const full = 1.75 * (1 - (abs(u) / 5) ** 2.4),
      a = (k / 5) * 1.45
    return [u, 1.55 * (1 - cos(a)) * 1.1 + 0.12, full * sin(a)]
  }
  for (let j = 0; j < 9; j++)
    for (const side of [-1, 1]) {
      const u = -3.8 + j * 0.95,
        up = 2 + Math.floor(r() * 4)
      for (let k = 0; k < up; k++) {
        const a = shape(u, k),
          b = shape(u, k + 1)
        rod(
          g,
          grey[j % 3],
          [a[0], a[1], a[2] * side],
          [b[0], b[1], b[2] * side],
          0.085 - k * 0.007,
          0.078 - k * 0.007,
        )
      }
    }
  for (let k = 1; k < 5; k++)
    for (let j = 0; j < 8; j++) {
      if (r() < 0.2 + k * 0.12) continue
      const a = shape(-3.8 + j * 0.95, k),
        b = shape(-2.85 + j * 0.95, k)
      const plank = box(
        g,
        grey[(j + k) % 3],
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        -(a[2] + b[2]) / 2 - 0.06,
        1,
        0.24,
        0.05,
      )
      plank.rotation.set(0.95 - k * 0.24, Math.atan2(b[2] - a[2], 0.95), 0)
    }
  bake(g)
}

function seabirds(scene) {
  const birds = Array.from({ length: 6 }, (_, i) => {
    const g = group(scene)
    for (const s of [-1, 1])
      cloth(
        g,
        cream,
        [
          [0, 0, 0.18],
          [0, 0, -0.18],
          [s * 0.66, 0.25, 0],
          [s * 1.18, 0.07, -0.2],
        ],
        [[0, 1, 2, 0, 2, 3]],
      )
    bake(g)
    const pos = g.children[0].geometry.attributes.position
    g.userData.flap = (t) => {
      const amp = 0.42 * sin(t * 5.8 + i * 4.3) * max(0, sin(t * 1.35 + i * 1.7))
      for (let k = 0; k < pos.count; k++) {
        const l = abs(pos.getX(k))
        pos.setY(k, (l > 0.9 ? 0.07 : l > 0.35 ? 0.25 : 0) + amp * l)
      }
      pos.needsUpdate = true
    }
    return {
      g,
      rad: 10 + (i % 3) * 5.5,
      spd: 0.24 + i * 0.028,
      y: 6.2 + (i % 4) * 1.45,
      ph: i * 1.05,
      dir: i % 2 ? 1 : -1,
    }
  })
  return (t) => {
    for (const b of birds) {
      const a = b.ph + t * b.spd * b.dir
      b.g.position.set(sin(a) * b.rad, b.y + 0.95 * sin(a * 1.7), cos(a) * b.rad - 6)
      b.g.rotation.y = (b.dir > 0 ? PI / 2 : -PI / 2) + a
      b.g.rotation.z = b.dir * 0.22 * (0.6 + 0.4 * sin(a))
      b.g.userData.flap(t)
    }
  }
}

export function buildIsland(w, s) {
  const scene = new T.Scene(),
    isle = isleOf(w),
    ground = (x, z) => isleHeight(w, x, z),
    { plants, mouth } = isle
  scene.background = new T.Color('#bfe0ea')
  scene.fog = new T.FogExp2('#cfe6ea', 0.0045)
  sky(scene)
  scene.add(new T.HemisphereLight('#e4f4ff', '#cfae78', 1.75))
  const sun = new T.DirectionalLight('#fff0cf', 3.25)
  sun.position.copy(toSun)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 31, bottom: -31, near: 1, far: 90 })
  sun.shadow.mapSize.setScalar(handheld ? 1024 : 2048)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.045
  scene.add(sun)

  land(scene, w, isle)
  sea(scene, w)
  caveMouth(scene, mouth, ground)
  const of = (kind) => plants.filter((q) => q.kind === kind)
  trees(
    scene,
    of('palm').map((q) => ({ ...q, type: 'coconut' })),
    true,
    0,
    true,
  )
  trees(scene, of('broad'), false, 0, true)
  trees(
    scene,
    of('shrub').map((q) => ({ ...q, scale: q.scale * 0.2 })),
    false,
    w.biome === 'dragon' ? 2 : 0,
    true,
  )
  dragonTrees(scene, of('dragon'))
  const r = rng(w.id * 71 + 5),
    tufts = [],
    many = { jungle: 1100, coral: 620, dragon: 300, sand: 170 }[w.biome] * (handheld ? 0.45 : 1)
  for (let k = 0; k < many * 4 && tufts.length < many; k++) {
    const a = r() * 6.283,
      d = 4 + 17 * Math.sqrt(r()),
      x = cos(a) * d,
      z = sin(a) * d
    if (abs(x) < 1.8 || isle.blocks(x, z) || hypot(x, z + 4) < 2.6) continue
    if (noise(x * 0.19 + 7, w.id, z * 0.19) < 0.43) continue
    tufts.push([x, ground(x, z) - 0.03, z, 0.3 + 0.34 * r(), r() * 6, 0.8 + 0.5 * r()])
  }
  rustlingGrass(isle, tufts)
  grasses(scene, w.biome === 'dragon' || w.biome === 'sand' ? 2 : 0, tufts)
  wreck(scene, w, 15.4, 3, 1.25, 0.85, 5 + w.id)
  if (w.biome === 'sand') {
    wreck(scene, w, -15.5, 6.5, 0.7, 1.05, 40)
    wreck(scene, w, 13.5, -10.5, 2.3, 0.7, 41)
  }

  const updateChest = seaChest(scene, furnishings(w).box, w.cargoKey)
  const caches = {}
  for (const spot of wildSpots(w).filter((q) => q.kind === 'cache')) {
    if (spot.id === 'east') continue
    const c = group(scene, spot.x, ground(spot.x, spot.z), spot.z)
    // What has been gathered and left in a heap to dry.
    parcel(c, goods[1], 0.1, 0, 0, 1.05)
    parcel(c, goods[1], -0.62, 0, 0.18, 0.9)
    rod(c, '#6b4a30', [-0.9, 0.05, 0.7], [0.8, 0.12, 0.62], 0.05, 0.03)
    caches[spot.id] = c
  }
  const men = watch(scene, w, camp, ground, 'fought')
  const ship = playerShip(scene),
    dye = dyes[s.ship.dye]
  ship.userData.fit(hullOf(s).type)
  ship.userData.wear({ band: dye[1], cloth: dye[2], paint: dye[3] })
  ship.position.set(14, 0.05, 38)
  const birds = seabirds(scene),
    rivals = fightArt(scene)
  return {
    key: 'island-' + w.key,
    scene,
    rivals,
    update(game, t, dt) {
      blow(dt, { force: 1 })
      walker.value.set(game.s.x, game.s.z)
      floatHull(ship, t, PI * 0.35, 0, 0)
      birds(t)
      updateChest(game)
      for (const [id, m] of Object.entries(caches)) m.visible = !game.s.wild?.looted?.includes(id)
      men.update(game, t)
      rivals(game, t)
    },
  }
}
