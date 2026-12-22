// A squall seen from the deck. The cloud itself is drawn in the sky (sky.js).
// Here are the grey curtains of rain leaning back from it, lightning under the
// cloud and, with the sun behind the watcher, a rainbow in the rain. The
// ruffled water of the gust front is drawn by the sea shader from the same cells.
import { handheld } from './mesh.js'
import * as T from 'three'
import { PaintedMaterial } from './finish.js'
import { squalls, lightning } from './squalls.js'
import { puffs, puffNoise, CLOUD_BASE } from './sky.js'
import { rng } from './world.js'

const SLOTS = 4
const BASE = CLOUD_BASE
const horizon = `
vec3 farAir(float gold,float night){
  vec3 pearl=mix(vec3(.813,.916,.929),vec3(1.,.54,.33),gold);
  return mix(pearl,vec3(.262,.35,.54),night);
}
`
// Rain hangs in curtains. The eye looks through the whole fall, so the shader
// adds it up along the ray: thick in the middle, nothing at the rim, with
// denser columns that drift past one another as the watcher moves.
const rainVertex = `uniform vec2 lean;uniform vec3 mid;uniform vec2 size;varying vec3 wp;
 void main(){vec3 p=position;p.xz*=1.06;
 // The foot of the fall trails behind the cloud that sheds it.
 vec4 w=vec4(mid.x+p.x*size.x+lean.x*(1.-p.y)*size.y,p.y*size.y,mid.z+p.z*size.x+lean.y*(1.-p.y)*size.y,1.);
 wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
const rainFragment =
  `uniform float strength,fade,flash,gold,night,time,inside,seed;uniform vec2 lean;uniform vec3 mid;uniform vec2 size;varying vec3 wp;` +
  horizon +
  puffNoise +
  `void main(){
 // Stand the leaning fall upright and give it a radius and height of one.
 vec3 a=cameraPosition,r=wp-cameraPosition;
 vec3 o=vec3(a.x-mid.x-lean.x*(size.y-a.y),a.y,a.z-mid.z-lean.y*(size.y-a.y));
 vec3 e=vec3(r.x+lean.x*r.y,r.y,r.z+lean.y*r.y);
 o=vec3(o.x/size.x,o.y/size.y,o.z/size.x);e=vec3(e.x/size.x,e.y/size.y,e.z/size.x);
 float q=dot(e.xz,e.xz),b=dot(o.xz,e.xz)/max(q,1e-6),g=b*b-(dot(o.xz,o.xz)-1.)/max(q,1e-6);
 if(g<=0.)discard;
 g=sqrt(g);
 float t0=max(0.,-b-g),t1=-b+g;
 float y0=(0.-o.y)/(abs(e.y)<1e-5?1e-5:e.y),y1=(1.-o.y)/(abs(e.y)<1e-5?1e-5:e.y);
 t0=max(t0,min(y0,y1));t1=min(t1,max(y0,y1));
 if(t1<=t0)discard;
 float sum=0.,wet=0.,along=(t1-t0)*length(r);
 for(int i=0;i<RAIN_STEPS;i++){
  vec3 p=o+e*mix(t0,t1,(float(i)+.5)/float(RAIN_STEPS));
  float m=max(0.,1.-dot(p.xz,p.xz));
  vec2 at=p.xz*size.x;
  // Columns of heavier rain, tall and narrow, sliding slowly downwards.
  float c=puffAt(vec3(at.x*.085+seed,p.y*.55+time*.05,at.y*.085));
  float f=puffAt(vec3(at.x*.34,p.y*1.6+time*.32,at.y*.34+seed));
  float d=m*smoothstep(.2,.8,c)*(.55+.9*f);
  // The fall thins as it nears the ground and is densest under the cloud.
  sum+=d*(.45+.55*p.y);wet+=d*(1.-smoothstep(0.,.07,p.y));
 }
 sum*=along/float(RAIN_STEPS);
 float alpha=1.-exp(-sum*.07);
 float up=clamp(wp.y/size.y,0.,1.);
 vec3 col=mix(mix(vec3(.55,.62,.69),vec3(.7,.53,.5),gold),mix(vec3(.25,.3,.39),vec3(.27,.18,.25),gold),smoothstep(.25,1.,up));
 // Spray where the rain meets the sea.
 col=mix(col,vec3(.82,.88,.92),clamp(wet*.16,0.,.5));
 col=mix(col,mix(vec3(.17,.22,.33),vec3(.07,.095,.17),up),night)+flash*vec3(.42,.47,.6);
 float far=length(wp.xz-cameraPosition.xz);
 col=mix(col,farAir(gold,night)*.9,.55*smoothstep(130.,470.,far));
 gl_FragColor=vec4(col,alpha*strength*fade*inside*smoothstep(0.,.012,up+.004));}`
// A stroke is a narrow ribbon turned to the watcher, white in the core.
const boltFragment = `uniform float lit;varying vec2 at;void main(){
 float x=abs(at.x);float core=1.-smoothstep(.05,.13,x);float glow=pow(max(0.,1.-x),3.);
 gl_FragColor=vec4(mix(vec3(.55,.66,1.),vec3(1.),core),lit*at.y*(core+.42*glow));}`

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
   if(ray.y>1e-4)tb=min(tb,(${(BASE * 1.05).toFixed(1)}-cameraPosition.y)/ray.y);
   else if(ray.y<-1e-4)tb=min(tb,cameraPosition.y/-ray.y);
   // No bow in the rain overhead: the cloud has the sun.
   wet=max(wet,c.w*smoothstep(0.,c.z*.8,tb-ta)*smoothstep(c.z*.7,c.z*1.3,length(o)));
 }
 col*=mix(vec3(1.),vec3(1.,.74,.5),gold);
 // Against the sea the bow is faint.
 gl_FragColor=vec4(col,.46*wet*day*(.25+.75*smoothstep(-.1,.03,ray.y)));}`

export function squallArt() {
  const shaft = new T.CylinderGeometry(1, 1, 1, handheld ? 20 : 32, 1, false).translate(0, 0.5, 0)
  const puff = { value: puffs() }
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
      mid: { value: new T.Vector3() },
      size: { value: new T.Vector2(1, 1) },
      seed: { value: 0 },
      puff,
    }
    const rain = new T.Mesh(
      shaft,
      new PaintedMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        side: T.FrontSide,
        defines: { RAIN_STEPS: handheld ? 7 : 12 },
        vertexShader: rainVertex,
        fragmentShader: rainFragment,
      }),
    )
    rain.frustumCulled = false
    rain.renderOrder = 8
    const lit = { value: 0 }
    const strike = new T.Mesh(
      new T.BufferGeometry(),
      new PaintedMaterial({
        uniforms: { lit },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        vertexShader:
          'attribute vec2 edge;varying vec2 at;void main(){at=edge;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader: boltFragment,
      }),
    )
    strike.frustumCulled = false
    strike.renderOrder = 9
    strike.visible = false
    root.add(rain, strike)
    slots.push({ rain, strike, u, lit, drawn: null })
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
  bow.renderOrder = 10
  root.add(bow)
  const forward = new T.Vector3(0, 0, 1)

  // Returns how brightly lightning lights the scene this frame, 0 to 1.
  return (scene, s, t, cam, { dusk = 0, darkness = 0, off = false, sun, day = 1, wide = 0 } = {}) => {
    if (root.parent !== scene) scene.add(root)
    scene.userData.squalls = root
    // The lookout is above the cloud base. Clear the air so the town shows.
    const clear = 1 - T.MathUtils.smoothstep(wide, 0.06, 0.42)
    const list = off || clear <= 0 ? [] : squalls(s).filter((c) => c.d < RAIN_SIGHT)
    const bolt = off ? null : lightning(s)
    if (sun) sunDir.value.copy(sun)
    let glare = 0
    slots.forEach((slot, i) => {
      const c = list[i]
      slot.rain.visible = !!c
      slot.strike.visible = false
      bowU.cells.value[i].w = 0
      if (!c) return
      const u = slot.u
      const away = Math.hypot(cam.position.x - c.x, cam.position.z - c.z)
      u.mid.value.set(c.x, 0, c.z)
      u.size.value.set(c.r * 1.12, BASE + 6)
      u.seed.value = seedOf(c) % 61
      u.strength.value = c.e
      u.fade.value = clear * fadeOut(c.d, RAIN_SIGHT)
      // From under the cloud the rain is the streaks around the ship.
      u.inside.value = T.MathUtils.smoothstep(away, c.r * 0.6, c.r * 1.35)
      slot.rain.material.side = away < c.r * 1.55 ? T.BackSide : T.FrontSide
      u.gold.value = dusk
      u.night.value = darkness
      u.time.value = t
      // The foot of the fall trails behind the cloud.
      u.lean.value.set(-c.ux * 0.3, -c.uz * 0.3)
      bowU.cells.value[i].set(c.x, c.z, c.r, c.e * u.fade.value)
      const since = s.time - c.flash
      const lit = flicker(since)
      u.flash.value = lit
      if (bolt && bolt.cell.id === c.id && since >= 0 && since < 0.34) {
        if (slot.drawn !== bolt.id) {
          slot.drawn = bolt.id
          slot.strike.geometry.dispose()
          slot.strike.geometry = stroke(bolt, cam.position)
        }
        slot.strike.visible = lit > 0.05
        slot.lit.value = Math.min(1, lit * 1.5) * clear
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

const RAIN_SIGHT = 470
const fadeOut = (d, end) => 1 - T.MathUtils.smoothstep(d, end - 110, end)
const seedOf = (c) => {
  let h = 7
  for (const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) % 9973
  return h
}
// A stroke flares, dims and flares again along the same channel.
const flicker = (since) =>
  since >= 0 && since < 0.5 ? Math.exp(-since * 7) * (0.6 + 0.4 * Math.cos(since * 62)) : 0
// The channel wanders on its way down and throws off a few dead branches.
function stroke(bolt, eye) {
  const r = rng(1 + Math.floor(Math.abs(bolt.x * 31 + bolt.z * 17)))
  const position = [],
    edge = [],
    index = []
  const side = new T.Vector3(eye.z - bolt.z, 0, bolt.x - eye.x).normalize()
  const wide = 0.5 + bolt.d * 0.011
  const run = (x, y, z, end, steps, bend, w, power) => {
    const from = position.length / 3,
      forks = []
    for (let k = 0; k <= steps; k++) {
      const thin = w * (1 - (0.6 * k) / steps)
      for (const q of [-1, 1]) {
        position.push(x + side.x * q * thin, y, z + side.z * q * thin)
        edge.push(q, power * (power < 1 ? 1 - k / steps : 1))
      }
      if (k < steps) {
        const a = from + 2 * k
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
      if (power === 1 && k > 2 && k < steps - 3 && r() < 0.34)
        forks.push([x, y, z, y - 14 - 22 * r(), 6, (r() < 0.5 ? -1 : 1) * (2.2 + 2.6 * r()), w * 0.55, 0.65])
      const h = (y - end) / Math.max(1, steps - k)
      const step = bend + (r() - 0.5) * 7
      x += side.x * step + (r() - 0.5) * 2
      z += side.z * step + (r() - 0.5) * 2
      y -= h
    }
    for (const fork of forks) run(...fork)
  }
  run(bolt.x, BASE + 8, bolt.z, 0, 22, 0, wide, 1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('edge', new T.Float32BufferAttribute(edge, 2))
  g.setIndex(index)
  return g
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

// And for the clouds overhead: the same, with the way each one leans, the
// lightning inside it and a number that keeps two clouds from looking alike.
const SKY_SIGHT = 555
export function skyCells(s, cells, ways, off) {
  const list = off ? [] : squalls(s)
  for (let i = 0; i < cells.length; i++) {
    const c = list[i]
    if (c) {
      cells[i].set(c.x, c.z, c.r, c.e * fadeOut(c.d, SKY_SIGHT))
      ways[i].set(c.ux, c.uz, flicker(s.time - c.flash), seedOf(c) % 97)
    } else cells[i].set(0, 0, 1, 0)
  }
}
