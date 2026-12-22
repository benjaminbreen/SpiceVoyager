// A squall seen from the deck: a heaped cloud with a dark flat base, a grey
// shaft of rain leaning back from it, lightning under the cloud and, with the
// sun behind the watcher, a rainbow in the rain. The ruffled water of the gust
// front is drawn by the sea shader from the same cells.
import { handheld } from './mesh.js'
import * as T from 'three'
import { PaintedMaterial } from './finish.js'
import { squalls, lightning } from './squalls.js'
import { rng } from './world.js'

const SLOTS = 3
const BASE = 30
const horizon = `
vec3 farAir(float gold,float night){
  vec3 pearl=mix(vec3(.813,.916,.929),vec3(1.,.54,.33),gold);
  return mix(pearl,vec3(.262,.35,.54),night);
}
`

// The cloud is a heap of rounded lumps. Each is drawn on a proxy sphere and
// the shader works out how much cloud the eye looks through, so its edge is
// smooth at any distance and from underneath. x and z are in units of the
// cloud's spread, y and the height in world units above the base. All the
// lumps of one cloud go to the graphics card in one or two calls.
// [x, y, z, width, height, depth, flat bottom (−2 for none)]
function heap() {
  const r = rng(4107)
  // The middle of the cloud, flat underneath like the rest of the base.
  const lumps = [[0, 13, 0, 0.92, 26, 0.92, -0.5]]
  const tier = (n, from, to, y0, y1, w0, w1, h0, h1, cut) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.6 * r()) / n) * Math.PI * 2,
        d = from + (to - from) * r(),
        w = w0 + (w1 - w0) * r(),
        h = h0 + (h1 - h0) * r()
      // The upper wind carries the head forward. Local +z is the track.
      const y = cut > -1 ? -cut * h : y0 + (y1 - y0) * r()
      lumps.push([Math.cos(a) * d, y, Math.sin(a) * d + 0.004 * y, w, h, w, cut])
    }
  }
  tier(8, 0.62, 0.9, 0, 0, 0.42, 0.58, 14, 23, -0.5)
  // The low shelf reaches ahead of the rain, over the gust front.
  for (const [x, z, w, h] of [
    [-0.62, 1.12, 0.5, 11],
    [0.04, 1.34, 0.56, 12],
    [0.66, 1.08, 0.48, 10],
  ])
    lumps.push([x, 0.45 * h, z, w, h, w * 0.8, -0.45])
  tier(5, 0.24, 0.5, 23, 33, 0.4, 0.52, 16, 21, -2)
  tier(3, 0.08, 0.26, 42, 52, 0.31, 0.4, 15, 19, -2)
  tier(2, 0, 0.12, 60, 66, 0.24, 0.29, 12, 14, -2)
  return lumps
}
const RISE = 78

const cloudVertex = `uniform vec3 sunDir;attribute vec2 own;
 varying vec3 ro;varying vec3 op;varying vec3 wpos;varying vec3 sunL;varying vec3 isc;varying vec2 tall;varying vec2 mine;
 void main(){
 mat4 place=modelMatrix*instanceMatrix;
 mat4 back=inverse(place);
 ro=(back*vec4(cameraPosition,1.)).xyz;op=position;mine=own;
 vec3 sc=vec3(length(place[0].xyz),length(place[1].xyz),length(place[2].xyz));
 // The sun in the lump's own frame, with the stretch taken out.
 sunL=transpose(mat3(place))*sunDir/sc;isc=1./sc;
 tall=vec2(sc.y,place[3].y);
 vec4 w=place*vec4(position,1.);wpos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
const cloudFragment =
  `uniform float strength,fade,flash,gold,night,rise;uniform vec3 sunDir;
 varying vec3 ro;varying vec3 op;varying vec3 wpos;varying vec3 sunL;varying vec3 isc;varying vec2 tall;varying vec2 mine;` +
  horizon +
  `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
 // Rounded billows with creases between them.
 float billow(vec3 q){q+=.35*vnoise(q*1.3+4.);return .55*abs(2.*vnoise(q*1.7)-1.)+.3*abs(2.*vnoise(q*3.9+9.)-1.)+.15*vnoise(q*8.3);}
 void main(){
 float seed=mine.x,cut=mine.y;
 vec3 rd=normalize(op-ro);
 float b=dot(ro,rd),c=dot(ro,ro)-1.;
 float disc=b*b-c;
 if(disc<=0.)discard;
 float root=sqrt(disc);
 float t0=max(0.,-b-root),t1=-b+root;
 // A cumulus base is flat where the air stops rising.
 float under=0.;
 if(cut>-1.5){
   float tp=(cut-ro.y)/(abs(rd.y)<1e-5?1e-5:rd.y);
   if(rd.y>0.){if(tp>t0){t0=tp;under=1.;}}else t1=min(t1,tp);
 }
 float len=t1-t0;
 if(len<=0.)discard;
 vec3 pin=ro+rd*t0;
 vec3 mid=ro+rd*(t0+t1)*.5;
 vec3 q=(under>.5?vec3(pin.x*1.7,0.,pin.z*1.7):normalize(pin+vec3(1e-4)))+seed;
 float h=billow(q);
 // How much cloud the eye looks through. The billows scallop the edge.
 float depth=.25*len*len*(.45+1.1*h);
 float w=max(.08,1.2*fwidth(depth));
 float body=smoothstep(.17-w,.17+w,depth);
 if(body<=.003)discard;
 vec3 nl=under>.5?vec3(0.,-1.,0.):normalize(pin*isc+vec3(1e-5));
 float sunny=smoothstep(-.3,.7,dot(nl,normalize(sunL)));
 float up=.5+.5*nl.y;
 float lift=clamp((mid.y*tall.x+tall.y-${BASE}.)/rise,0.,1.);
 vec3 shadow=mix(vec3(.37,.46,.61),vec3(.3,.19,.33),gold);
 vec3 lit=mix(vec3(1.,.965,.86),vec3(1.,.62,.36),gold);
 vec3 slate=mix(vec3(.17,.2,.28),vec3(.2,.13,.2),gold);
 // Creases between the billows stay in shade.
 float light=sunny*(.74+.26*up)*(.74+.26*smoothstep(.04,.42,h));
 // The foot of the cloud is in its own shadow and heavy with rain.
 float foot=1.-smoothstep(0.,.42,lift);
 // The side darkens into the base where the two meet.
 float brim=1.-smoothstep(0.,.07,(pin.y*tall.x+tall.y-${BASE}.)/rise);
 float dark=max(max(foot*.7,brim),smoothstep(-.1,-.8,nl.y));
 vec3 col=mix(shadow,slate,dark);
 col=mix(col,lit,light*(1.-.4*foot)*(1.-brim));
 col*=mix(.94+.1*h,.8+.42*h,under);
 vec3 ray=normalize(wpos-cameraPosition);
 // A thin edge with the sun behind it shines.
 col+=lit*.2*(1.-smoothstep(.17,.45,depth))*pow(max(0.,dot(ray,sunDir)),5.)*(1.-night);
 col=mix(col,mix(vec3(.12,.16,.28),vec3(.07,.1,.2),dark)+light*(1.-dark)*vec3(.12,.14,.18),night);
 col+=flash*vec3(.72,.78,.95)*(.35+.65*foot);
 float far=length(wpos.xz-cameraPosition.xz);
 col=mix(col,farAir(gold,night)*.9,.5*smoothstep(130.,420.,far));
 gl_FragColor=vec4(col,body*min(1.,strength*2.2)*fade);}`

// Primary bow at 42 degrees from the point opposite the sun, red outside. The
// second bow at 51 degrees is fainter with its colours the other way round.
// It shows only along rays that pass through sunlit rain.
const bowFragment = `uniform vec3 anti;uniform vec4 cells[${SLOTS}];uniform float day,gold;varying vec3 wpos;
 vec3 hue(float t){float h=.78*(1.-clamp(t,0.,1.));return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
 void main(){
 vec3 ray=normalize(wpos-cameraPosition);
 float ang=degrees(acos(clamp(dot(ray,anti),-1.,1.)));
 float t=(ang-40.1)/2.5;
 float bow=smoothstep(0.,.25,t)*(1.-smoothstep(.75,1.,t));
 vec3 col=mix(vec3(.9),hue(t),.82)*bow;
 float u=(ang-50.2)/3.6;
 col+=mix(vec3(.9),hue(1.-u),.82)*smoothstep(0.,.25,u)*(1.-smoothstep(.75,1.,u))*.2;
 // The sky inside the bow is a little brighter than outside it.
 col+=vec3(.05)*(1.-smoothstep(36.,40.4,ang));
 float wet=0.;
 for(int i=0;i<${SLOTS};i++){
   vec4 c=cells[i];
   vec2 o=cameraPosition.xz-c.xy,d=ray.xz;
   float dd=dot(d,d);
   if(c.w<=0.||dd<1e-5)continue;
   float rr=c.z*1.12;
   float bq=dot(o,d)/dd,h=bq*bq-(dot(o,o)-rr*rr)/dd;
   if(h<=0.)continue;
   float s=sqrt(h),ta=max(0.,-bq-s),tb=-bq+s;
   // Rain falls between the cloud base and the sea.
   if(ray.y>1e-4)tb=min(tb,(${(BASE * 1.12).toFixed(1)}-cameraPosition.y)/ray.y);
   else if(ray.y<-1e-4)tb=min(tb,cameraPosition.y/-ray.y);
   // No bow in the rain overhead: the cloud has the sun.
   wet=max(wet,c.w*smoothstep(0.,c.z*.8,tb-ta)*smoothstep(c.z*.7,c.z*1.3,length(o)));
 }
 col*=mix(vec3(1.),vec3(1.,.74,.5),gold);
 // Against the sea the bow is faint.
 gl_FragColor=vec4(col,.46*wet*day*(.25+.75*smoothstep(-.1,.03,ray.y)));}`

export function squallArt() {
  // The shader traces the lump, so its proxy only has to enclose a unit
  // sphere. Eighty flat faces do that from a radius of 1.07.
  const shape = new T.IcosahedronGeometry(1.09, 1)
  const lumps = heap()
  const shaft = new T.CylinderGeometry(1, 1, 1, handheld ? 30 : 56, handheld ? 5 : 8, true)
  const bolt = new Float32Array(3 * 14)
  const slots = []
  const root = new T.Group()
  root.name = 'Squalls'
  const sunDir = { value: new T.Vector3(0.6, 0.33, -0.8).normalize() }
  for (let i = 0; i < SLOTS; i++) {
    const u = {
      strength: { value: 0 },
      fade: { value: 1 },
      flash: { value: 0 },
      gold: { value: 0 },
      night: { value: 0 },
      time: { value: 0 },
      lean: { value: new T.Vector2() },
      inside: { value: 1 },
      rise: { value: 50 },
      sunDir,
    }
    const cloud = new T.Group()
    const parts = lumps.map(([x, y, z, w, h, d, cut], k) => ({
      x,
      y,
      z,
      w,
      h,
      d,
      cut,
      seed: 7.3 * k + 31 * i,
    }))
    // From outside a lump its near face is drawn, so the cloud covers what is
    // in it. From inside there is only the far face to draw. Each kind is one
    // instanced mesh, and the outer one is made first so it is drawn first.
    const layer = (side) => {
      const lump = new T.BufferGeometry()
      for (const name in shape.attributes) lump.setAttribute(name, shape.attributes[name])
      lump.setIndex(shape.index)
      const own = new T.InstancedBufferAttribute(new Float32Array(lumps.length * 2), 2)
      own.setUsage(T.DynamicDrawUsage)
      lump.setAttribute('own', own)
      const mesh = new T.InstancedMesh(
        lump,
        new PaintedMaterial({
          uniforms: u,
          transparent: true,
          depthWrite: false,
          side,
          vertexShader: cloudVertex,
          fragmentShader: cloudFragment,
        }),
        lumps.length,
      )
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      mesh.count = 0
      cloud.add(mesh)
      return mesh
    }
    const outer = layer(T.FrontSide),
      inner = layer(T.BackSide)
    const rain = new T.Mesh(
      shaft,
      new PaintedMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader: `uniform vec2 lean;varying vec2 at;varying vec3 n;varying vec3 wp;
 void main(){at=uv;vec3 p=position;
 // The foot of the shaft trails behind the cloud that sheds it.
 p.xz+=lean*(.5-p.y);
 n=normalize(mat3(modelMatrix)*vec3(normal.x,0.,normal.z));
 vec4 w=modelMatrix*vec4(p,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader:
          `uniform float strength,fade,flash,gold,night,time,inside;varying vec2 at;varying vec3 n;varying vec3 wp;` +
          horizon +
          `float one(float x){return fract(sin(x*12.9898)*43758.5453);}
 void main(){
 float column=at.x*170.;float id=floor(column);
 float streak=1.-smoothstep(.0,.5,abs(fract(column)-.5));
 float fall=fract(at.y*2.4+time*(.8+.6*one(id))+one(id*7.3));
 float bead=smoothstep(0.,.3,fall)*(1.-smoothstep(.55,1.,fall));
 // Heavier and lighter falls of rain around the shaft.
 float sheet=.72+.28*sin(at.x*37.+2.6*sin(at.x*11.+time*.05));
 float body=(.52+.3*streak*bead)*sheet;
 float foot=smoothstep(0.,.05,at.y);
 float head=1.-smoothstep(.45,.97,at.y);
 vec3 view=normalize(cameraPosition-wp);
 float soft=smoothstep(.05,.6,abs(dot(normalize(n),normalize(vec3(view.x,0.,view.z)))));
 vec3 col=mix(vec3(.4,.47,.55),vec3(.56,.44,.46),gold);
 // Spray where the rain meets the sea.
 col=mix(col,vec3(.8,.86,.9),.55*(1.-smoothstep(0.,.14,at.y)));
 col=mix(col,vec3(.16,.21,.33),night)+flash*vec3(.5,.55,.7);
 float far=length(wp.xz-cameraPosition.xz);
 col=mix(col,farAir(gold,night)*.9,.5*smoothstep(110.,400.,far));
 gl_FragColor=vec4(col,strength*fade*inside*body*foot*(.1+.9*head)*soft);}`,
      }),
    )
    rain.frustumCulled = false
    rain.renderOrder = 1
    const strike = new T.Line(
      new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(bolt.slice(), 3)),
      new T.LineBasicMaterial({ color: 0xf4f7ff, transparent: true, depthWrite: false, fog: false }),
    )
    strike.frustumCulled = false
    strike.renderOrder = 2
    strike.visible = false
    const group = new T.Group()
    group.add(cloud, rain)
    root.add(group, strike)
    slots.push({ group, cloud, parts, outer, inner, rain, strike, u, drawn: null })
  }
  // One band of sky around the point opposite the sun carries both bows.
  const bowU = {
    anti: { value: new T.Vector3(0, 0, 1) },
    cells: { value: Array.from({ length: SLOTS }, () => new T.Vector4(0, 0, 1, 0)) },
    day: { value: 1 },
    gold: { value: 0 },
  }
  const band = []
  const ring = 96,
    steps = 5
  for (let j = 0; j <= steps; j++) {
    const a = ((37 + (19 * j) / steps) * Math.PI) / 180
    for (let k = 0; k <= ring; k++) {
      const f = (k / ring) * Math.PI * 2
      band.push(300 * Math.sin(a) * Math.cos(f), 300 * Math.sin(a) * Math.sin(f), 300 * Math.cos(a))
    }
  }
  const faces = []
  for (let j = 0; j < steps; j++)
    for (let k = 0; k < ring; k++) {
      const a = j * (ring + 1) + k,
        b = a + ring + 1
      faces.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const bowShape = new T.BufferGeometry()
  bowShape.setAttribute('position', new T.Float32BufferAttribute(band, 3))
  bowShape.setIndex(faces)
  const bow = new T.Mesh(
    bowShape,
    new PaintedMaterial({
      uniforms: bowU,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec3 wpos;void main(){vec4 w=modelMatrix*vec4(position,1.);wpos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: bowFragment,
    }),
  )
  bow.frustumCulled = false
  bow.renderOrder = 3
  root.add(bow)
  const forward = new T.Vector3(0, 0, 1)
  const gaze = new T.Vector3(),
    spot = new T.Vector3(),
    size = new T.Vector3(),
    level = new T.Quaternion(),
    placed = new T.Matrix4()

  // Returns how brightly lightning lights the scene this frame, 0 to 1.
  return (scene, s, t, cam, { dusk = 0, darkness = 0, off = false, sun, day = 1, wide = 0 } = {}) => {
    if (root.parent !== scene) scene.add(root)
    // The lookout is above the cloud base. Clear the air so the town shows.
    const clear = 1 - T.MathUtils.smoothstep(wide, 0.06, 0.42)
    const list = off || clear <= 0 ? [] : squalls(s).filter((c) => c.d < 400)
    const bolt = off ? null : lightning(s)
    if (sun) sunDir.value.copy(sun)
    cam.getWorldDirection(gaze)
    let glare = 0
    slots.forEach((slot, i) => {
      const c = list[i]
      slot.group.visible = !!c
      slot.strike.visible = false
      bowU.cells.value[i].w = 0
      if (!c) return
      // A young cell is small and low. It spreads and heaps up as it grows.
      const spread = c.r * (0.7 + 0.35 * c.e + 0.25 * Math.min(1, c.age / 20))
      const tall = (1.1 + 0.008 * c.r) * (0.4 + 0.6 * c.e)
      const turn = Math.atan2(c.ux, c.uz)
      slot.group.position.set(c.x, 0, c.z)
      slot.group.rotation.y = turn
      const ox = cam.position.x - c.x,
        oz = cam.position.z - c.z
      const lx = ox * Math.cos(turn) - oz * Math.sin(turn),
        lz = ox * Math.sin(turn) + oz * Math.cos(turn)
      // The lumps are drawn farthest first, as separate meshes would be, so
      // the nearer ones paint over those behind.
      const gx = gaze.x * Math.cos(turn) - gaze.z * Math.sin(turn),
        gz = gaze.x * Math.sin(turn) + gaze.z * Math.cos(turn)
      for (const p of slot.parts) {
        p.px = p.x * spread
        p.py = BASE + p.y * tall
        p.pz = p.z * spread
        p.sx = p.w * spread
        p.sy = p.h * tall
        p.sz = p.d * spread
        p.within = Math.hypot((lx - p.px) / p.sx, (cam.position.y - p.py) / p.sy, (lz - p.pz) / p.sz) < 1.16
        p.far = (p.px - lx) * gx + (p.py - cam.position.y) * gaze.y + (p.pz - lz) * gz
      }
      slot.parts.sort((a, b) => b.far - a.far)
      slot.outer.count = slot.inner.count = 0
      for (const p of slot.parts) {
        const mesh = p.within ? slot.inner : slot.outer,
          k = mesh.count++
        mesh.setMatrixAt(k, placed.compose(spot.set(p.px, p.py, p.pz), level, size.set(p.sx, p.sy, p.sz)))
        mesh.geometry.attributes.own.setXY(k, p.seed, p.cut)
      }
      for (const mesh of [slot.outer, slot.inner]) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.geometry.attributes.own.needsUpdate = true
      }
      slot.rain.scale.set(c.r * 0.97, BASE + 1, c.r * 0.97)
      slot.rain.position.y = (BASE + 1) / 2 - 0.6
      const u = slot.u
      const away = Math.hypot(ox, oz)
      u.strength.value = c.e
      u.fade.value = clear * (1 - T.MathUtils.smoothstep(Math.hypot(c.x - s.x, c.z - s.z), 330, 400))
      u.rise.value = RISE * tall
      // From under the cloud the rain is the streaks around the ship.
      u.inside.value = T.MathUtils.smoothstep(away, c.r * 0.7, c.r * 1.3)
      u.gold.value = dusk
      u.night.value = darkness
      u.time.value = t
      // Local +z is the track, so the foot trails to local −z.
      u.lean.value.set(0, -0.34)
      bowU.cells.value[i].set(c.x, c.z, c.r, c.e * u.fade.value)
      const since = s.time - c.flash
      const lit = since >= 0 && since < 0.42 ? Math.exp(-since * 9) * (0.55 + 0.45 * Math.cos(since * 70)) : 0
      u.flash.value = Math.max(0, lit)
      if (bolt && bolt.cell.id === c.id && since >= 0 && since < 0.22) {
        if (slot.drawn !== bolt.id) {
          slot.drawn = bolt.id
          const r = rng(1 + Math.floor(Math.abs(bolt.x * 31 + bolt.z * 17)))
          const p = slot.strike.geometry.attributes.position
          let x = bolt.x,
            z = bolt.z
          for (let k = 0; k < 14; k++) {
            const y = BASE * (1 - k / 13)
            p.setXYZ(k, x, y, z)
            x += (r() - 0.5) * 5.4
            z += (r() - 0.5) * 5.4
          }
          p.needsUpdate = true
        }
        slot.strike.visible = Math.cos(since * 70) > -0.3
        slot.strike.material.opacity = 1 - since / 0.22
        glare = Math.max(glare, lit * (1 - T.MathUtils.smoothstep(bolt.d, 60, 320)))
      }
    })
    // The bow needs the sun out and low enough to throw it above the horizon.
    const light = day * (1 - darkness)
    bow.visible = light > 0.02 && list.length > 0
    if (bow.visible) {
      bowU.anti.value.copy(sunDir.value).negate()
      bowU.day.value = light
      bowU.gold.value = dusk
      // The bow stands in the nearest rain, so nearer things hide it.
      let reach = 380
      for (const c of list)
        reach = Math.min(reach, Math.hypot(c.x - cam.position.x, c.z - cam.position.z) - c.r * 1.12)
      bow.position.copy(cam.position)
      bow.scale.setScalar(Math.max(14, reach) / 300)
      bow.quaternion.setFromUnitVectors(forward, bowU.anti.value)
    }
    return glare
  }
}

// The same cells for the sea shader: x, z, rain radius, strength.
export function seaCells(s, cells, dirs, off) {
  const list = off ? [] : squalls(s)
  for (let i = 0; i < cells.length; i++) {
    const c = list[i]
    if (c) {
      cells[i].set(c.x, c.z, c.r, c.e)
      dirs[i].set(c.ux, c.uz)
    } else cells[i].set(0, 0, 1, 0)
  }
}
