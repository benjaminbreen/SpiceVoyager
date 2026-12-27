// The stone of a cave. The shape in caveShape.js is turned into one skin of
// rock, hung with stalactites, and lit by the lantern in your hand, by the
// daylight at the mouth and by what the stone and the water give back.
//
// Lime does glow for some seconds after a bright light has left it, and small
// life in sea water flashes where it is stirred. Both are drawn stronger and
// longer here than they are.
import * as T from 'three'
import { handheld, swatch } from './mesh.js'
import { LightMaterial, inLight } from './finish.js'
import { net } from './rockNet.js'
import { noise, rng } from './chance.js'
import { clearance, facing, floorAt, foldAt, hollow, roofOf, strike, waterDepth } from './caveShape.js'

const { min, max, hypot, abs, sin, cos, sqrt, exp, floor, PI } = Math
const clamp = (n, a, b) => min(b, max(a, n))
const lin = (c, k = 1) => new T.Color(c).multiplyScalar(k)

// base and low: the two colours of the rock. flow: the lime that has run over
// it. pits: how full of holes it is. bands: how plainly it lies in beds.
const stones = {
  limestone: { base: '#b3a792', low: '#5c5650', flow: '#f4ead2', pits: 0.15, bands: 0.25 },
  coral: { base: '#cbbd9d', low: '#7d7362', flow: '#efe3c6', pits: 0.75, bands: 0.4 },
  laterite: { base: '#a8512f', low: '#4b2118', flow: '#d39a62', pits: 1, bands: 0.1 },
  granite: { base: '#a08c7c', low: '#4d4643', flow: '#cdbda2', pits: 0.05, bands: 0 },
  basalt: { base: '#6f655c', low: '#312d2e', flow: '#a99f8c', pits: 0.3, bands: 0.55 },
  sandstone: { base: '#c08a5c', low: '#6d432f', flow: '#e2bd87', pits: 0.2, bands: 1 },
}
export const stoneOf = (name) => stones[name] ?? stones.limestone

const shared = `
uniform sampler2D stone,mem;
uniform vec3 base,low,flowing,lamp,ray,way,after,afterDeep,plankton,daylight;
uniform vec4 box,hole,fire;
uniform vec3 walker;
uniform vec4 pools[3];
uniform vec4 panels[2];
uniform vec3 posts[6];
uniform float time,power,pits,bands,living,day;
vec4 memory(vec2 p){return texture2D(mem,(p-box.xy)*box.zw);}
// Pillars throw long soft shadows that swing as the lantern goes by.
float shaded(vec3 p){
  float s=1.;
  vec2 a=lamp.xz,b=p.xz-a;
  float l=dot(b,b)+.0001;
  for(int i=0;i<6;i++){
    if(posts[i].z<=0.)continue;
    vec2 c=posts[i].xy-a;
    float t=dot(c,b)/l;
    if(t<.02||t>.985)continue;
    float d=length(c-b*t);
    float soft=.06+.32*t;
    s*=smoothstep(posts[i].z-soft*.5,posts[i].z+soft,d)*(1.-smoothstep(.86,.985,t))+smoothstep(.86,.985,t);
  }
  return s;
}
float beam(vec3 p){
  if(hole.z<=0.)return 0.;
  vec2 q=p.xz+ray.xz*((hole.w-p.y)/ray.y)-hole.xy;
  float leaf=.5+.5*sin(q.x*3.1+sin(q.y*2.3+time*.21)*1.7)*sin(q.y*3.7+sin(q.x*2.9-time*.17)*1.4);
  return (1.-smoothstep(hole.z*.62,hole.z,length(q)))*mix(.42,1.,smoothstep(.28,.62,leaf));
}
// A fire on the floor, lower and redder than the lantern.
vec3 firelight(vec3 p,vec3 n){
  if(fire.w<=0.)return vec3(0.);
  vec3 F=fire.xyz-p;float fd=length(F);
  return vec3(1.,.50,.18)*fire.w/(.9+fd*fd*.26)*(1.-smoothstep(10.,19.,fd))*max(0.,(dot(n,F/fd)+.15)/1.15)*8.;
}
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
`
const clouds = `
float cloud3(vec3 p){
  vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`
const vertex = `
attribute vec4 rock;
varying vec3 vP,vN;varying vec4 vR;varying float vHung;
void main(){
  vHung=0.;
  vec4 p=vec4(position,1.);
  vec3 n=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  vHung=1.;
  mat3 m=mat3(instanceMatrix);
  n/=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
  n=m*n;
  #endif
  vP=p.xyz;vN=normalize(n);vR=rock;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const fragment =
  shared +
  clouds +
  `
varying vec3 vP,vN;varying vec4 vR;varying float vHung;
// Two turns of the same picture, so that its repeats do not show.
vec3 turned(vec2 p,float k){return mix(texture2D(stone,p).rgb,texture2D(stone,mat2(.79,-.61,.61,.79)*p*.83+vec2(.37,.13)).rgb,k);}
vec3 face3(vec3 p,vec3 w,float k){
  return turned(p.zy,k)*w.x+turned(p.xz,k)*w.y+turned(p.xy,k)*w.z;
}
void main(){
  vec3 N=normalize(vN);
  vec3 V=normalize(cameraPosition-vP);
  float far=distance(cameraPosition,vP);
  float ao=vR.x,run=vR.y,thin=vR.z;
  // Whatever hangs between the eye and the walker thins away.
  if(vHung>.5||thin>.5){
    vec3 T=walker-cameraPosition;float tl=length(T);T/=tl;
    float ta=clamp(dot(vP-cameraPosition,T),0.,tl-.3);
    float gap=length(vP-cameraPosition-T*ta);
    float keep=max(smoothstep(.35,1.,gap),step(tl-.31,ta));
    keep=min(keep,smoothstep(.5,1.3,far));
    if(hash(floor(vec3(gl_FragCoord.xy,1.)))>keep)discard;
  }
  if(thin>.5&&dot(N,V)<0.)N=-N;
  vec3 w=pow(abs(N),vec3(5.));w/=dot(w,vec3(1.));
  float broad=cloud3(vP*.55+3.),fineCloud=cloud3(vP*vec3(2.3,.8,2.3)+9.);
  float k2=smoothstep(.35,.65,broad);
  vec3 wide=face3(vP*.135+vec3(.31,.17,.63),w,k2);
  vec3 close=face3(vP*.47+vec3(.7,.1,.4),w,1.-k2);
  float a=dot(wide,vec3(.333)),b=dot(close,vec3(.333));
  // Coral and laterite are eaten into holes. The holes are dark and deep.
  float worm=0.;
  if(pits>.02){
    vec3 q=vP*5.3+2.2*(wide-.25);
    worm=sin(q.x+1.7*sin(q.y*1.1+q.z))*sin(q.y*1.3+1.5*sin(q.z*1.2+q.x*.7))*sin(q.z*1.1+1.6*sin(q.x*1.3));
    worm=smoothstep(.12,.5,worm)*pits*(1.-run*.8)*(1.-smoothstep(5.,16.,far));
  }
  float flat_=smoothstep(.7,.95,N.y)*smoothstep(1.4,.8,vP.y);
  // People paint where the rock is smooth and lime has made it pale. They cut
  // where the weather has given it a dark skin, down to the pale stone below.
  float panel=0.,skin=0.;
  for(int i=0;i<2;i++)if(panels[i].w!=0.){
    vec3 q=(vP-panels[i].xyz)*vec3(1.,1.6,1.);
    float in_=1.-smoothstep(.62,1.12,length(q)/abs(panels[i].w)+.35*(a-.3));
    if(in_>panel){panel=in_;skin=step(panels[i].w,0.);}
  }
  worm*=1.-.8*panel;
  float relief=mix(.34*a+.22*b+.10*fineCloud,.10*a+.05*b+.10*fineCloud,run)-.17*worm;
  float grit=0.;
  if(flat_>.01){
    float g1=cloud3(vP*7.1),g2=cloud3(vP*2.1+40.);
    grit=smoothstep(.62,.86,g1)*smoothstep(.45,.7,g2);
    relief=mix(relief,.018*b+.05*g2+.045*grit,flat_*.92);
  }
  relief*=1.-.62*panel;
  // Beds of rock, and the thin rings that lime leaves as it runs down.
  float bed=sin((vP.y+.35*sin(vP.x*.23)+.3*sin(vP.z*.19)+a*.8)*5.2);
  relief+=bands*.05*smoothstep(-.2,.7,bed)*(1.-run);
  float lip=sin(vP.y*31.+a*16.+sin(vP.x*2.7+vP.z*2.1)*1.3);
  relief+=run*.006*lip*(1.-smoothstep(2.,8.,far));
  vec3 dx=dFdx(vP),dy=dFdy(vP);
  float hx=dFdx(relief),hy=dFdy(relief);
  vec3 r1=cross(dy,N),r2=cross(N,dx);
  float det=dot(dx,r1);
  float fine=1.-smoothstep(5.,22.,far);
  // Keep fine grain from turning whole facets away from the lamp. The rough
  // slopes in the limestone map can grow without bound near grazing angles.
  vec3 tilt=sign(det)*(hx*r1+hy*r2)*fine*.23;
  N=normalize(N-tilt/max(1.e-10,abs(det)+length(tilt)*1.38));

  float k=smoothstep(.06,.42,a*.62+b*.5);
  vec3 col=mix(low,base,k);
  col*=mix(vec3(1.),wide/max(.05,a),.42);
  col*=1.-.16*bands*(1.-run)*smoothstep(-.1,.9,bed);
  // Rust and black run down from the seams.
  float streak=texture2D(stone,vec2((vP.x+vP.z)*.33,vP.y*.022+.4)).g;
  col=mix(col,flowing*(.70+1.05*b),run*.9);
  col=mix(col,col*vec3(.72,.40,.22),smoothstep(.24,.42,streak)*.5*(1.-w.y)*(1.-.65*run));
  col=mix(col,col*vec3(.30,.29,.30),smoothstep(.20,.10,streak)*.62*(1.-w.y));
  col*=1.-.72*worm;
  col=mix(col,mix(mix(col,vec3(.50,.43,.33),.55)*(.62+1.25*b),mix(low,vec3(.075,.045,.032),.72)*(.5+1.1*b),skin),panel*mix(.62,.8,skin));
  // Silt on the floor.
  float level=flat_*(1.-run*.4);
  col=mix(col,mix(mix(low,base,.62)*vec3(1.04,.94,.80)*(.72+.6*b),base*(.7+1.1*b),grit),level*.86);
  float wet=clamp(run*.75+.35*smoothstep(.3,.12,streak)+smoothstep(.34,.0,vP.y)*.9,0.,1.);
  col*=1.-.34*wet*(1.-run*.55);

  vec3 light=vec3(0.);
  vec3 shine=vec3(0.);
  // The lantern.
  vec3 L=lamp-vP;float d=length(L);L/=d;
  float s=shaded(vP);
  float near=power*s/(1.7+d*d*.34)*(1.-smoothstep(13.,25.,d));
  float nl=dot(N,L);
  light+=vec3(1.,.70,.40)*near*mix(max(0.,(nl+.10)/1.10),.35+.65*abs(nl),thin)*7.5;
  // A curtain of lime lets the lantern through from behind.
  if(thin>.5){
    float ring=.55+.45*sin(vP.y*15.+a*9.);
    light+=vec3(1.,.42,.13)*near*max(0.,-dot(normalize(vN)*sign(dot(normalize(vN),V)),L))*9.*ring;
  }
  vec3 H=normalize(L+V);
  float gloss=mix(22.,130.,wet);
  shine+=vec3(1.,.68,.36)*near*pow(max(0.,dot(N,H)),gloss)*(.35+5.*wet)*step(0.,nl);
  // Daylight from the mouth and through the fallen roof.
  vec3 W=way-vP;float wd=length(W);W/=wd;
  float open_=day/(1.+wd*wd*.021)*(1.-smoothstep(16.,34.,wd));
  light+=daylight*open_*max(0.,.25+.75*dot(N,W))*1.7;
  shine+=daylight*open_*pow(max(0.,dot(N,normalize(W+V))),60.)*wet*1.6;
  if(hole.z>0.){
    float sun=beam(vP);
    light+=vec3(1.,.87,.66)*sun*max(0.,dot(N,ray))*5.*day;
    vec3 K=vec3(hole.x,hole.w,hole.y)-vP;float kd=length(K);K/=kd;
    light+=daylight*day*26./(12.+kd*kd)*max(0.,.2+.8*dot(N,K));
    vec3 G=vec3(hole.x-ray.x/ray.y*hole.w,.2,hole.y-ray.z/ray.y*hole.w)-vP;float gd=length(G);
    light+=vec3(.55,.62,.36)*day*4.6/(5.+gd*gd)*max(0.,.3+.7*dot(N,G/gd));
    shine+=daylight*day*pow(max(0.,dot(N,normalize(K+V))),70.)*wet*18./(12.+kd*kd);
    // Moss and small ferns live where the light falls.
    float green=smoothstep(8.5,2.5,gd)*smoothstep(.05,.7,N.y+.6*b);
    green=max(green,smoothstep(hole.z*2.1,hole.z*.9,length(vP.xz-hole.xy))*smoothstep(4.,8.,vP.y)*(.3+b*1.6));
    col=mix(col,vec3(.05,.078,.030)*(.5+2.6*b),clamp(green,0.,1.)*.8*smoothstep(.04,.2,vP.y));
  }
  light+=firelight(vP,N);
  // Light thrown up from the pools.
  for(int i=0;i<3;i++){
    if(pools[i].z<=0.)continue;
    vec2 q=pools[i].xy-vP.xz;
    float r=length(q);
    float lie=smoothstep(pools[i].z+5.5,pools[i].z*.4,r);
    if(lie<=0.)continue;
    vec2 c=vP.xz*1.55+vP.y*.5+vec2(time*.21,-time*.16);
    float web=pow(1.-abs(sin(c.x+1.5*sin(c.y*.9+time*.3))*sin(c.y*1.2+1.4*sin(c.x*.8-time*.23))),7.);
    vec3 up=normalize(vec3(q.x,.25-vP.y,q.y));
    float lit=(near*3.+open_*.7+beam(vec3(pools[i].x,0.,pools[i].y))*1.3)*max(0.,.3+.7*dot(N,up));
    light+=vec3(.42,.86,.78)*web*lit*lie*.55*smoothstep(-.05,.3,vP.y+.35);
    light+=plankton*living*lie*pools[i].w*max(0.,.35+.65*dot(N,up))*.16/(1.+.10*vP.y*vP.y);
  }
  light+=vec3(.020,.027,.034)*(.6+.4*N.y);
  light*=mix(ao,1.,.12);
  vec3 lum=col*light;

  // Crystals in the lime catch the lantern one at a time as you move.
  if(far<9.&&run>.15){
    vec3 g=floor(vP*70.);
    float h=hash(g);
    vec3 tilt=normalize(vec3(hash(g+7.),hash(g+13.),hash(g+29.))-.5);
    float spark=pow(max(0.,dot(normalize(N+tilt*.75),H)),190.)*step(.72,h);
    shine+=vec3(1.,.86,.62)*spark*near*46.*run*(1.-smoothstep(4.,9.,far));
  }
  lum+=shine*ao;

  // What the lime keeps of the light, and gives back when the lantern has gone.
  // It is brightest along the folds and at the tips, where the lime is purest.
  float kept=memory(vP.xz).r;
  float bright=dot(light,vec3(.3,.55,.15));
  float crest=vR.w;
  float vein=1.-abs(2.*cloud3(vec3(vP.x*1.9,vP.y*.34,vP.z*1.9)+broad)-1.);
  float seam=pow(max(0.,crest),2.2)*1.25+.55*pow(vein,5.)*run+.05*run;
  float glow=kept*kept*seam*(.55+.75*fineCloud)*mix(ao,1.,.35);
  vec3 hue=mix(after,afterDeep,smoothstep(.42,.72,cloud3(vP*.16+20.)));
  glow*=1.-.85*panel;
  lum+=hue*glow*(1.-smoothstep(.10,.9,bright))*(.22+.78*smoothstep(-.1,1.,dot(N,V)));

  float haze=1.-exp(-far*.019);
  vec3 air=mix(vec3(.0035,.0075,.0115),daylight*.10*day,smoothstep(26.,2.,wd)*.8);
  lum=mix(lum,air,haze);
  if(!(lum.r+lum.g+lum.b<1e4))lum=vec3(0.);
  gl_FragColor=vec4(lum,1.);
}`

// One set of values for everything in a cave that is lit this way.
function lighting(c, look) {
  const stone = stoneOf(look.stone)
  const xs = c.rooms.map((r) => [r.x - r.r - 3, r.x + r.r + 3]).flat(),
    zs = c.rooms.map((r) => [r.z - r.r - 3, r.z + r.r + 3]).flat()
  const x0 = min(...xs),
    x1 = max(...xs),
    z0 = min(...zs),
    z1 = 20
  const memory = new T.DataTexture(new Uint8Array(64 * 64 * 4), 64, 64)
  memory.magFilter = memory.minFilter = T.LinearFilter
  memory.needsUpdate = true
  const ray = new T.Vector3(0.3, 1, 0.16).normalize()
  return {
    stone: { value: swatch('rock') },
    mem: { value: memory },
    base: { value: lin(stone.base) },
    low: { value: lin(stone.low) },
    flowing: { value: lin(stone.flow) },
    pits: { value: handheld ? stone.pits * 0.7 : stone.pits },
    bands: { value: stone.bands },
    after: { value: lin(look.after ?? '#4df0c4', 1.5) },
    fire: { value: new T.Vector4(0, 0, 0, 0) },
    walker: { value: new T.Vector3(0, -50, 0) },
    afterDeep: { value: lin(look.afterDeep ?? '#3f6dff', 1.7) },
    plankton: { value: lin(look.plankton ?? '#1fb4ff') },
    living: { value: look.living ?? 0 },
    daylight: { value: lin(look.daylight ?? '#cfe6ff') },
    day: { value: 1 },
    lamp: { value: new T.Vector3(0, 1.3, 3) },
    power: { value: 1 },
    time: { value: 0 },
    ray: { value: ray },
    way: { value: new T.Vector3(c.mouth.x, 2.6, c.mouth.z + 5) },
    hole: { value: c.sky ? new T.Vector4(c.sky.x, c.sky.z, c.sky.r, roofOf(c)) : new T.Vector4() },
    box: { value: new T.Vector4(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)) },
    posts: {
      value: Array.from({ length: 6 }, (_, k) => new T.Vector3(...(c.pillars[k] ?? [0, 0, 0]))),
    },
    panels: {
      value: Array.from({ length: 2 }, (_, k) => {
        const q = look.panels?.[k]
        return q ? new T.Vector4(q.x, q.y, q.z, q.wide * (q.dark ? -0.62 : 0.62)) : new T.Vector4()
      }),
    },
    pools: {
      value: Array.from({ length: 3 }, (_, k) => {
        const p = c.pools[k]
        return p ? new T.Vector4(p.x, p.z, p.r, 1) : new T.Vector4()
      }),
    },
    bounds: [x0, x1, z0, z1],
  }
}

// The skin of the rock.
function skin(c, bounds, cell) {
  const [x0, x1, z0, z1] = bounds,
    y0 = -1.5,
    y1 = roofOf(c)
  const nx = Math.ceil((x1 - x0) / cell) + 1,
    ny = Math.ceil((y1 - y0) / cell) + 1,
    nz = Math.ceil((z1 - z0) / cell) + 1
  const D = new Float32Array(nx * ny * nz).fill(-1.5)
  for (let k = 0; k < nz; k++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * cell,
        z = z0 + k * cell
      if (clearance(c, x, z) < -3.4) continue
      const ground = floorAt(c, x, z)
      for (let j = 0; j < ny; j++) D[i + nx * (j + ny * k)] = hollow(c, x, y0 + j * cell, z, ground)
    }
  const rock = []
  const { pos, nor, idx } = net(D, [nx, ny, nz], [x0, y0, z0], cell, (x, y, z, gx, gy, gz, read) => {
    // Corners are darker: how soon the rock closes in again in front of it.
    let shut = 0
    for (const [h, w] of [
      [0.5, 0.42],
      [1.1, 0.3],
      [2.2, 0.2],
      [4, 0.14],
    ])
      shut += w * clamp(1 - read(x + gx * h, y + gy * h, z + gz * h) / (h * 0.62), 0, 1)
    const fold = noise(x * 0.12, 4.4 + c.seed, z * 0.12)
    let run = clamp((fold - 0.36) * 4.2, 0, 1) * c.drip * (gy > 0.75 && y < 1 ? 0.3 : 1)
    for (const [ax, az, r] of c.pillars)
      run = max(run, clamp(1.6 - hypot(x - ax, z - az) / (r + 0.7), 0, 1) * c.drip)
    for (const p of c.pools)
      run = max(
        run,
        c.drip * 0.8 * clamp(1 - abs(hypot(x - p.x, z - p.z) - p.r - 0.6) / 1.6, 0, 1) * (y < 0.6 ? 1 : 0),
      )
    rock.push(clamp(1 - shut, 0.06, 1), run, 0, clamp(run, 0, 1) * foldAt(c, x, y, z) ** 2)
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  geo.setAttribute('rock', new T.Float32BufferAttribute(rock, 4))
  geo.setIndex(idx)
  return geo
}

// A hanging or a standing stone, one long and one wide, for many copies.
function icicle(seed, sides, rows, thin) {
  const r = rng(seed),
    pos = [],
    rock = [],
    idx = []
  const lean = (r() - 0.5) * 0.5,
    turn = r() * 6,
    // Where the drip paused and the stone spread.
    knots = Array.from({ length: 3 }, () => [0.15 + r() * 0.7, 0.1 + r() * 0.2])
  for (let j = 0; j <= rows; j++) {
    const v = (j / rows) ** 0.9
    let w = thin ? 0.8 - 0.1 * v : (1 - v) ** 0.62 * (0.42 + 0.58 * (1 - v) ** 2.2) + 0.06 * (1 - v)
    if (!thin) for (const [at, by] of knots) w *= 1 + by * exp(-(((v - at) / 0.055) ** 2))
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * PI * 2
      const rib = thin ? 1 : 1 + 0.16 * sin(a * 3 + turn + v * 1.4) + 0.09 * sin(a * 5 - turn + v * 3)
      const q = j === rows ? (thin ? 0.7 : 0.05) : w * rib
      const bend = thin ? 0 : lean * sin(v * 2.4 + turn) * 0.5
      pos.push(cos(a) * q + bend, -v, sin(a) * q + bend * 0.6)
      const ridge = thin ? 0.5 : clamp(0.5 + 0.5 * sin(a * 3 + turn + v * 1.4), 0, 1)
      rock.push(
        0.38 + 0.62 * min(1, v * 2.2),
        0.96,
        0,
        clamp(0.1 + 0.42 * ridge * ridge + 0.55 * v ** 3, 0, 1),
      )
      if (j < rows) {
        const n = j * sides + k,
          m = j * sides + ((k + 1) % sides)
        idx.push(n, m, n + sides, m, m + sides, n + sides)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('rock', new T.Float32BufferAttribute(rock, 4))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

// Every stalactite is hung from the roof that is really above it, and the
// stones on the floor stand where the drips would have built them.
// Nothing stands or hangs between a painted wall and whoever looks at it.
const inFront = (panels, x, z) =>
  panels?.some((q) => {
    const dx = x - q.x,
      dz = z - q.z,
      out = -dx * sin(q.yaw) - dz * cos(q.yaw),
      side = abs(dx * cos(q.yaw) - dz * sin(q.yaw))
    return out > -0.8 && out < 5 && side < q.wide * 0.6
  })
function hang(root, c, look, mat, drops) {
  const r = rng(Math.floor(c.seed * 1000) + 77),
    thick = look.drip ?? 0.7
  const lists = { long: [], stub: [], straw: [], stand: [] },
    tips = []
  const o = new T.Object3D()
  const put = (list, x, y, z, w, l, up = false) => {
    o.position.set(x, y, z)
    o.rotation.set(up ? PI : 0, r() * 6.28, 0)
    o.scale.set(w * (0.85 + 0.3 * r()), l, w * (0.85 + 0.3 * r()))
    o.updateMatrix()
    lists[list].push(o.matrix.clone())
  }
  const [x0, x1, z0] = look.bounds
  const goal = Math.round((handheld ? 230 : 860) * thick)
  // They hang in groves: a great one, and lesser ones about it.
  const one = (x, z, great) => {
    const open = clearance(c, x, z)
    if (
      open < 0.2 ||
      inFront(look.panels, x, z) ||
      (c.sky && hypot(x - c.sky.x, z - c.sky.z) < c.sky.r + 0.9)
    )
      return 0
    const ground = floorAt(c, x, z)
    const top = strike(c, x, ground + 1.9, z, 0, 1, 0, 20)
    if (!top || facing(c, x, top[1], z)[1] > -0.42) return 0
    const head = top[1] - ground,
      spare = head - (open < 0.9 ? 1.1 : 2.45)
    if (spare < 0.12) return 0
    const kind = great ? 1 : r()
    if (kind < 0.46) {
      const l = min(spare, 0.15 + r() ** 2 * 1.5)
      put('straw', x, top[1] + 0.05, z, 0.013 + 0.012 * r(), l)
      if (r() < 0.6) tips.push([x, top[1] + 0.05 - l, z])
    } else {
      const l = min(spare, great ? (0.3 + 0.4 * r()) * head : 0.22 + r() ** 2 * head * 0.3),
        w = 0.05 + 0.075 * l + 0.03 * r()
      put(l > 0.9 ? 'long' : 'stub', x, top[1] + 0.3 + w * 0.5, z, w, l + 0.3 + w * 0.5)
      if (r() < 0.5) tips.push([x, top[1] - l * 0.995, z])
      // Something to match it on the ground, where no one walks.
      if (open < 0.95 && l > 0.45)
        put('stand', x, ground - 0.1, z, w * 1.6, min(2.1, l * (0.5 + r() * 0.7)) + 0.1, true)
      if (waterDepth(c, x, z) > 0.1 && drops.length < 9)
        drops.push({ x, z, from: top[1] - l, wait: r() * 5, every: 2.6 + r() * 5 })
    }
    return 1
  }
  for (let n = 0, made = 0; n < 2600 && made < goal; n++) {
    const x = x0 + r() * (x1 - x0),
      z = z0 + r() * (9 - z0)
    if (clearance(c, x, z) < 0.2) continue
    const grove = noise(x * 0.27 + c.seed, 2.2, z * 0.27)
    if (grove < 0.46 && r() > 0.1) continue
    made += one(x, z, r() < 0.5)
    const about = Math.round(r() * 13 * grove * thick),
      wide = 0.5 + r() * 1.5
    for (let k = 0; k < about && made < goal; k++) {
      const a = r() * 6.28,
        d = wide * (0.2 + 0.8 * sqrt(r()))
      made += one(x + cos(a) * d, z + sin(a) * d, r() < 0.07)
    }
  }
  // A fringe of standing stones along the foot of the walls.
  for (let n = 0, made = 0; n < 2600 && made < goal * 0.34; n++) {
    const x = x0 + r() * (x1 - x0),
      z = z0 + r() * (7 - z0),
      open = clearance(c, x, z)
    if (open < 0.05 || open > 0.62 || noise(x * 0.4, 8.8 + c.seed, z * 0.4) < 0.47) continue
    if (waterDepth(c, x, z) > 0.3 || inFront(look.panels, x, z)) continue
    const l = 0.18 + r() ** 2 * 1.5
    put('stand', x, floorAt(c, x, z) - 0.08, z, 0.08 + 0.13 * l, l, true)
    made++
  }
  const n = handheld ? 7 : 12
  const shapes = {
    long: icicle(5, n, handheld ? 7 : 15),
    stub: icicle(9, handheld ? 6 : 9, handheld ? 4 : 7),
    straw: icicle(3, 5, 1, true),
    stand: icicle(14, n, handheld ? 5 : 11),
  }
  for (const [name, list] of Object.entries(lists)) {
    if (!list.length) {
      shapes[name].dispose()
      continue
    }
    const m = new T.InstancedMesh(shapes[name], mat, list.length)
    list.forEach((q, k) => m.setMatrixAt(k, q))
    m.frustumCulled = false
    root.add(m)
  }
  return tips
}

// Thin sheets of lime that hang in folds where water runs along a slope of the
// roof. A lantern behind one shows through it.
function curtains(root, c, look, mat) {
  const r = rng(Math.floor(c.seed * 1000) + 31),
    pos = [],
    rock = [],
    idx = []
  const goal = Math.round((handheld ? 5 : 11) * (look.drip ?? 0.7)),
    rows = handheld ? 4 : 7
  let made = 0
  for (let n = 0; n < 900 && made < goal; n++) {
    const room = c.rooms[Math.floor(r() * c.rooms.length)],
      a = r() * 6.28,
      out = room.r * (0.45 + 0.5 * r())
    let x = room.x + cos(a) * out,
      z = room.z + sin(a) * out
    if (z > 5 || clearance(c, x, z) < 0.5) continue
    let dir = a + PI / 2 + (r() - 0.5) * 1.6
    const long = handheld ? 9 : 16,
      line = []
    for (let k = 0; k <= long; k++) {
      const top = clearance(c, x, z) > 0.1 && strike(c, x, floorAt(c, x, z) + 1.9, z, 0, 1, 0, 20)
      if (!top || (line.length && abs(top[1] - line.at(-1)[1]) > 0.55)) break
      line.push([x, top[1], z, dir])
      dir += (noise(x * 0.5, 5, z * 0.5) - 0.5) * 0.5
      x += cos(dir) * 0.22
      z += sin(dir) * 0.22
    }
    if (line.length < long * 0.7 || line.some(([u, y, v]) => y - floorAt(c, u, v) < 3)) continue
    if (c.sky && hypot(line[0][0] - c.sky.x, line[0][2] - c.sky.z) < c.sky.r + 2.6) continue
    const start = pos.length / 3,
      drop = 0.5 + r() * 1.25,
      phase = r() * 6
    line.forEach(([u, y, v, d], k) => {
      const f = k / (line.length - 1)
      const deep = min(
        y - floorAt(c, u, v) - 2.3,
        drop * (0.25 + 0.85 * sin(f * PI) ** 0.7) * (1 + 0.16 * sin(k * 1.9 + phase)),
      )
      for (let j = 0; j <= rows; j++) {
        const g = j / rows,
          wave = 0.15 * g * sin(k * 1.05 + phase) + 0.07 * g * g * sin(k * 2.3)
        pos.push(u - sin(d) * wave, y + 0.09 - deep * g, v + cos(d) * wave)
        rock.push(0.6 + 0.4 * g, 1, 1, 0.15 + 0.8 * g ** 3)
        if (k && j) {
          const m = start + k * (rows + 1) + j
          idx.push(m, m - 1, m - rows - 2, m, m - rows - 2, m - rows - 1)
        }
      }
    })
    made++
  }
  if (!pos.length) return
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('rock', new T.Float32BufferAttribute(rock, 4))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  root.add(new T.Mesh(geo, mat))
}

const pool =
  shared +
  `
uniform sampler2D mirror;
uniform float mirrored;
uniform vec3 rings[6];
varying vec3 vP;varying float vDeep;varying vec4 vM;
void main(){
  vec3 V=cameraPosition-vP;float far=length(V);V/=far;
  vec2 p=vP.xz;
  vec2 slope=.007*vec2(cos(p.x*2.9+time*.7+sin(p.y*1.7)),cos(p.y*3.3-time*.6+sin(p.x*2.1)))
    +.004*vec2(cos(p.x*7.1-p.y*3.+time*1.3),cos(p.y*8.3+p.x*2.+time*1.1));
  for(int i=0;i<6;i++){
    float age=time-rings[i].z;
    if(age<0.||age>4.)continue;
    vec2 q=p-rings[i].xy;float d=length(q)+.001;
    float w=age*.95;
    slope+=q/d*.16*sin((d-w)*17.)*exp(-abs(d-w)*4.5)*exp(-age*1.1);
  }
  vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
  float nv=max(.02,dot(N,V));
  float fres=.05+.95*pow(1.-nv,3.1);
  vec3 seen;
  if(mirrored>.5){
    vec2 at=vM.xy/vM.w+slope*vec2(1.2,1.2);
    seen=texture2D(mirror,at).rgb*1.12;
  }else{
    vec3 R=reflect(-V,N);
    float kept=memory(p+R.xz*3.).r;
    seen=low*.02+after*kept*.16*(.5+.5*sin(R.x*19.+p.x*2.)*sin(R.z*17.+p.y*2.));
    vec3 W=normalize(way-vP);
    seen+=daylight*day*pow(max(0.,dot(R,W)),14.)*1.2;
    if(hole.z>0.)seen+=daylight*day*2.*smoothstep(hole.z*1.2,hole.z*.7,length(p+R.xz*((hole.w-vP.y)/max(.05,R.y))-hole.xy));
  }
  vec3 L=lamp-vP;float d=length(L);L/=d;
  float near=power*shaded(vP)/(1.7+d*d*.34)*(1.-smoothstep(13.,25.,d));
  vec3 W=way-vP;float wd=length(W);
  float sun=beam(vP);
  float lit=near*2.6+day/(1.+wd*wd*.021)*.5+sun*2.2+.03;
  float murk=1.-exp(-vDeep*1.5/max(.3,nv));
  vec3 body=vec3(.020,.135,.125)*lit;
  vec3 shine=vec3(1.,.7,.4)*near*pow(max(0.,dot(N,normalize(L+V))),1100.)*11.;
  if(hole.z>0.)shine+=vec3(1.,.9,.7)*sun*pow(max(0.,dot(N,normalize(ray+V))),240.)*9.;
  // Life in the water. It flashes where it is stirred and drifts faintly elsewhere.
  float stir=memory(p).g;
  vec2 g=p*13.+vec2(sin(time*.23+p.y),cos(time*.19+p.x))*.6;
  vec2 cell=floor(g);
  float h=hash(vec3(cell,3.));
  vec2 off=g-cell-.2-.6*vec2(hash(vec3(cell,5.)),hash(vec3(cell,9.)));
  float dot_=smoothstep(.17,.0,length(off))*step(.55,h)*pow(.5+.5*sin(time*(1.+h*2.)+h*60.),3.);
  float cloud=smoothstep(.35,.8,.5+.28*sin(p.x*.9+time*.11+sin(p.y*1.1))+.25*sin(p.y*1.3-time*.09+sin(p.x*.7)));
  float edge=smoothstep(.16,.02,vDeep);
  vec3 F=fire.xyz-vP;float fd=length(F);
  if(fire.w>0.)shine+=vec3(1.,.5,.2)*fire.w/(1.+fd*fd*.2)*pow(max(0.,dot(N,normalize(F/fd+V))),260.)*22.;
  vec3 glow=plankton*living*(stir*(.5+3.8*dot_)+.012*cloud+.30*dot_*cloud*cloud+.09*edge*cloud);
  float a=1.-(1.-fres)*(1.-murk);
  float haze=exp(-far*.019);
  float rim=smoothstep(0.,.035,vDeep);
  gl_FragColor=vec4((seen*fres+body*murk*(1.-fres)+shine+glow)*haze*rim,a*rim);
}`

function water(root, c, uniforms) {
  const cell = handheld ? 0.7 : 0.4,
    pos = [],
    deep = [],
    idx = []
  for (const p of c.pools) {
    const n = Math.ceil(((p.r + 2.4) * 2) / cell),
      start = pos.length / 3
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const x = p.x - p.r - 2.4 + i * cell,
          z = p.z - p.r - 2.4 + j * cell
        pos.push(x, 0, z)
        deep.push(max(-0.2, -floorAt(c, x, z)))
        if (i && j) {
          const a = start + j * (n + 1) + i,
            q = [a, a - 1, a - n - 2, a - n - 1]
          if (q.some((k) => deep[k] > 0)) idx.push(q[0], q[2], q[1], q[0], q[3], q[2])
        }
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('deep', new T.Float32BufferAttribute(deep, 1))
  geo.setIndex(idx)
  const own = {
    ...uniforms,
    mirror: { value: null },
    mirrored: { value: 0 },
    view2: { value: new T.Matrix4() },
    rings: { value: Array.from({ length: 6 }, () => new T.Vector3(0, 0, -99)) },
  }
  const m = new T.Mesh(
    geo,
    new LightMaterial({
      uniforms: own,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      vertexShader: `attribute float deep;uniform mat4 view2;varying vec3 vP;varying float vDeep;varying vec4 vM;
      void main(){vP=position;vDeep=deep;vM=view2*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: pool,
    }),
  )
  m.renderOrder = 3
  root.add(m)
  // The still water shows the roof upside down. Phones make do with a guess.
  let target
  const eye = new T.PerspectiveCamera(),
    plane = new T.Plane(),
    corner = new T.Vector4(),
    q = new T.Vector4(),
    bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
  const level = 0
  return {
    mesh: m,
    rings: own.rings.value,
    reflect(renderer, scene, cam, on) {
      own.mirrored.value = on ? 1 : 0
      if (!on || cam.position.y < level + 0.05) return
      renderer.getDrawingBufferSize(q)
      const w = Math.ceil(q.x / 2),
        h = Math.ceil(q.y / 2)
      if (!target || target.width !== w || target.height !== h) {
        target?.dispose()
        target = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 2 })
        own.mirror.value = target.texture
      }
      cam.updateMatrixWorld()
      eye.projectionMatrix.copy(cam.projectionMatrix)
      eye.matrixAutoUpdate = false
      // Turn the world over about the water and look with the same eye.
      const flip = new T.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * level, 0, 0, 1, 0, 0, 0, 0, 1)
      const back = new T.Matrix4().makeScale(1, -1, 1)
      eye.matrix.multiplyMatrices(flip, cam.matrixWorld).multiply(back)
      eye.matrixWorld.copy(eye.matrix)
      eye.matrixWorldInverse.copy(eye.matrixWorld).invert()
      eye.matrixWorldAutoUpdate = false
      own.view2.value.copy(bias).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
      // Cut away what lies under the water.
      plane.set(new T.Vector3(0, 1, 0), 0.14 - level).applyMatrix4(eye.matrixWorldInverse)
      const clip = new T.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant),
        e = eye.projectionMatrix.elements
      corner.set(
        (Math.sign(clip.x) + e[8]) / e[0],
        (Math.sign(clip.y) + e[9]) / e[5],
        -1,
        (1 + e[10]) / e[14],
      )
      clip.multiplyScalar(2 / clip.dot(corner))
      e[2] = clip.x
      e[6] = clip.y
      e[10] = clip.z + 1
      e[14] = clip.w
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      m.visible = false
      inLight(renderer, target, scene, eye)
      m.visible = true
    },
    dispose() {
      target?.dispose()
    },
  }
}

// Drops on the ends of the straws. They catch the lantern first and the glow after.
function beads(root, tips, uniforms) {
  if (!tips.length) return
  const m = new T.InstancedMesh(
    new T.OctahedronGeometry(1, handheld ? 0 : 1),
    new LightMaterial({
      uniforms,
      vertexShader: `varying vec3 vP,vN;void main(){vec3 at=instanceMatrix[3].xyz;vec4 p=vec4(mix(at,(instanceMatrix*vec4(position,1.)).xyz,smoothstep(1.2,2.6,distance(cameraPosition,at))),1.);vP=p.xyz;vN=normalize(position);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:
        shared +
        `varying vec3 vP,vN;void main(){
        vec3 V=normalize(cameraPosition-vP),L=lamp-vP;float d=length(L);
        float near=power*shaded(vP)/(1.2+d*d*.22);
        float twinkle=.5+.5*sin(time*1.7+vP.x*31.+vP.z*17.);
        vec3 c=vec3(1.,.78,.5)*near*(.5+5.*pow(max(0.,dot(vN,normalize(L/d+V))),24.));
        c+=after*memory(vP.xz).r*(.5+1.5*twinkle*twinkle);
        c+=daylight*day*.5/(1.+.03*dot(way-vP,way-vP));
        gl_FragColor=vec4(c*exp(-distance(cameraPosition,vP)*.012),1.);}`,
    }),
    tips.length,
  )
  const o = new T.Object3D()
  tips.forEach(([x, y, z], k) => {
    o.position.set(x, y, z)
    o.scale.set(0.017, 0.024, 0.017)
    o.updateMatrix()
    m.setMatrixAt(k, o.matrix)
  })
  m.frustumCulled = false
  root.add(m)
}

// The shaft of light under a fallen roof, by how far you look through it.
function shaft(root, c, uniforms) {
  if (!c.sky) return
  const top = roofOf(c),
    ray = uniforms.ray.value,
    foot = max(0.05, floorAt(c, c.sky.x - (ray.x / ray.y) * top, c.sky.z - (ray.z / ray.y) * top))
  const geo = new T.CylinderGeometry(c.sky.r, c.sky.r, top - foot, handheld ? 16 : 28, 1, true)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + (top - foot) / 2 + foot
    p.setXYZ(
      i,
      p.getX(i) + c.sky.x - (ray.x / ray.y) * (top - y),
      y,
      p.getZ(i) + c.sky.z - (ray.z / ray.y) * (top - y),
    )
  }
  const m = new T.Mesh(
    geo,
    new LightMaterial({
      uniforms,
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:
        shared +
        `varying vec3 vP;void main(){
        vec3 o=cameraPosition,v=normalize(vP-o);
        vec3 q=o-vec3(hole.x,hole.w,hole.y);
        vec3 a=v-ray*dot(v,ray),b=q-ray*dot(q,ray);
        float A=dot(a,a),B=dot(a,b),C=dot(b,b)-hole.z*hole.z*.86;
        float disc=B*B-A*C;
        if(disc<=0.)discard;
        float r=sqrt(disc),t0=max(0.,(-B-r)/A),t1=min(distance(vP,o),(-B+r)/A);
        if(t1<=t0)discard;
        float sum=0.;
        for(int i=0;i<5;i++){
          vec3 p=o+v*mix(t0,t1,(float(i)+.5)/5.);
          sum+=beam(p)*(.55+.45*smoothstep(0.,9.,p.y));
        }
        float len=(t1-t0)*sum/5.;
        float dust=.86+.14*sin(vP.x*3.+time*.3)*sin(vP.z*2.7-time*.23);
        gl_FragColor=vec4(vec3(1.,.90,.68)*day*(1.-exp(-len*.105))*.62*dust,1.);
        }`,
    }),
  )
  m.renderOrder = 4
  root.add(m)
  // Dust in the light.
  const r = rng(404),
    n = handheld ? 60 : 170,
    spots = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28,
      d = sqrt(r()) * c.sky.r * 0.95,
      y = foot + r() * (top - foot - 1)
    spots.set(
      [
        c.sky.x + cos(a) * d - (ray.x / ray.y) * (top - y),
        y,
        c.sky.z + sin(a) * d - (ray.z / ray.y) * (top - y),
      ],
      i * 3,
    )
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(spots, 3))
  const motes = new T.Points(
    g,
    new LightMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float time;varying vec3 vP;void main(){vec3 p=position;
        p+=.22*vec3(sin(time*.21+p.y*3.),sin(time*.13+p.x*5.),cos(time*.17+p.z*4.));vP=p;
        vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=clamp(26./-e.z,1.4,5.);}`,
      fragmentShader:
        shared +
        `varying vec3 vP;void main(){float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(vec3(1.,.92,.7)*beam(vP)*day*smoothstep(.5,.1,d)*.75,1.);}`,
    }),
  )
  motes.renderOrder = 5
  motes.frustumCulled = false
  root.add(motes)
}

// The world outside, seen from within: bright sky, and sea or hills.
function daylit(root, c, look, uniforms) {
  const m = new T.Mesh(
    new T.PlaneGeometry(30, 18),
    new LightMaterial({
      uniforms: { ...uniforms, sea: { value: look.sea ? 1 : 0 } },
      vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float sea,day,time;uniform vec3 daylight;
      void main(){
        float y=(q.y-.405)*2.4;
        vec3 sky=mix(vec3(.80,.80,.74),vec3(.16,.36,.74),smoothstep(0.,.75,y));
        float line=.012*sin(q.x*31.)+.02*sin(q.x*13.+1.);
        vec3 land=sea>.5
          ?mix(vec3(.05,.34,.42),vec3(.35,.72,.75),smoothstep(-.5,0.,y))+.25*smoothstep(.93,1.,sin(q.x*160.+sin(y*90.+time)*2.)*sin(y*170.-time*1.4))
          :mix(vec3(.42,.36,.20),vec3(.30,.42,.24),smoothstep(-.6,.02,y+.1*sin(q.x*9.)));
        float edge=sea>.5?0.:line*4.;
        gl_FragColor=vec4(mix(land,sky,smoothstep(edge-.012,edge+.012,y))*1.15*day,1.);
      }`,
    }),
  )
  m.position.set(c.passages.at(-1).b.x, 3.4, 19.4)
  m.rotation.y = PI
  root.add(m)
  if (!c.sky) return
  const over = new T.Mesh(
    new T.CircleGeometry(c.sky.r * 2.6, 24),
    new LightMaterial({
      uniforms,
      vertexShader: `varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        shared +
        `varying vec2 q;void main(){
        float a=atan(q.y,q.x),r=length(q);
        float leaf=smoothstep(.0,.09,r-.25-.055*sin(a*7.+time*.11)-.035*sin(a*17.-time*.23)-.02*sin(a*41.));
        vec3 sky=mix(vec3(.62,.86,1.05),vec3(1.1,1.05,.92),smoothstep(.1,.3,r));
        gl_FragColor=vec4(mix(sky,vec3(.03,.075,.02),leaf)*day,1.);}`,
    }),
  )
  over.position.set(c.sky.x, roofOf(c) + 0.6, c.sky.z)
  over.rotation.x = PI / 2
  root.add(over)
}

export function caveRock(scene, c, look) {
  const root = new T.Group()
  scene.add(root)
  const uniforms = lighting(c, look)
  const { bounds, ...u } = uniforms
  const inside = { ...look, bounds }
  const rock = new LightMaterial({ uniforms: u, vertexShader: vertex, fragmentShader: fragment })
  const sheet = new LightMaterial({
    uniforms: u,
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
  })
  const walls = new T.Mesh(skin(c, bounds, handheld ? 0.9 : 0.42), rock)
  root.add(walls)
  const drops = []
  const tips = hang(root, c, inside, rock, drops)
  curtains(root, c, inside, sheet)
  beads(root, tips, u)
  const lake = water(root, c, u)
  shaft(root, c, u)
  daylit(root, c, inside, u)

  // What the stone remembers of the light (r) and the water of a touch (g).
  const N = 64,
    bytes = u.mem.value.image.data,
    kept = new Float32Array(N * N),
    stir = new Float32Array(N * N),
    rest = new Float32Array(N * N)
  const [x0, x1, z0, z1] = bounds
  const cellX = (x1 - x0) / N,
    cellZ = (z1 - z0) / N
  const glowing = look.glow ?? 0.35
  for (let k = 0; k < N * N; k++) {
    const x = x0 + ((k % N) + 0.5) * cellX,
      z = z0 + (floor(k / N) + 0.5) * cellZ
    // Some of it glows without you: near daylight, and faintly in the far room.
    let r = glowing * (0.3 + 0.7 * clamp((noise(x * 0.17 + 3, 6, z * 0.17) - 0.35) * 3, 0, 1))
    if (c.sky) r = max(r, 0.5 * exp(-(((hypot(x - c.sky.x, z - c.sky.z) - c.sky.r - 2) / 3) ** 2)))
    rest[k] = kept[k] = r
  }
  const touch = (list, x, z, far, by) => {
    const i0 = max(0, floor((x - far - x0) / cellX)),
      i1 = min(N - 1, floor((x + far - x0) / cellX)),
      k0 = max(0, floor((z - far - z0) / cellZ)),
      k1 = min(N - 1, floor((z + far - z0) / cellZ))
    for (let k = k0; k <= k1; k++)
      for (let i = i0; i <= i1; i++) {
        const d = hypot(x0 + (i + 0.5) * cellX - x, z0 + (k + 0.5) * cellZ - z) / far
        if (d < 1) list[k * N + i] = min(1, list[k * N + i] + by * (1 - d * d))
      }
  }
  // Falling water.
  const bead = new T.InstancedMesh(
    new T.OctahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: '#cfeeff' }),
    max(1, drops.length),
  )
  bead.count = drops.length
  bead.frustumCulled = false
  root.add(bead)
  const o = new T.Object3D()
  let ring = 0,
    last = 0
  const splash = (x, z, t) => lake.rings[ring++ % 6].set(x, z, t)
  return {
    root,
    walls,
    uniforms: u,
    lake,
    splash,
    stir: (x, z, by = 1, far = 1.3) => touch(stir, x, z, far, by),
    update(t, lamp, power = 1) {
      const dt = clamp(t - last, 0, 0.1)
      last = t
      u.time.value = t
      u.lamp.value.copy(lamp)
      u.power.value = power * (1 + 0.05 * sin(t * 11.3) * sin(t * 7.1) + 0.03 * sin(t * 23))
      const fade = exp(-dt / 6.5),
        calm = exp(-dt / 1.5)
      for (let k = 0; k < N * N; k++) {
        kept[k] = rest[k] + (kept[k] - rest[k]) * fade
        stir[k] *= calm
      }
      if (power > 0) touch(kept, lamp.x, lamp.z, 8.5, dt * 1.5 * power)
      drops.forEach((d, k) => {
        const age = (t + d.wait) % d.every,
          y = d.from - 4.9 * age * age
        const falling = y > 0
        if (!falling && !d.hit) {
          d.hit = true
          if (dt) {
            splash(d.x, d.z, t)
            touch(stir, d.x, d.z, 1.1, 0.5)
          }
        } else if (falling) d.hit = false
        o.position.set(d.x, falling ? y : -5, d.z)
        const s = 0.017
        o.scale.set(s, s * (1 + min(3, age * 5)), s)
        o.updateMatrix()
        bead.setMatrixAt(k, o.matrix)
      })
      bead.instanceMatrix.needsUpdate = true
      for (let k = 0; k < N * N; k++) {
        bytes[k * 4] = kept[k] * 255
        bytes[k * 4 + 1] = stir[k] * 255
        bytes[k * 4 + 3] = 255
      }
      u.mem.value.needsUpdate = true
    },
    dispose() {
      u.mem.value.dispose()
      lake.dispose()
    },
  }
}

// A patch of wall that follows every bump of the rock, to carry a picture. w
// and h are its size in metres. from is a point in the open in front of it.
export function patchOn(c, at, w, h, lift = 0.018) {
  const nx = handheld ? 14 : 30,
    ny = handheld ? 10 : 20,
    pos = [],
    uv = [],
    nor = [],
    idx = [],
    good = []
  const dx = sin(at.yaw),
    dz = cos(at.yaw),
    ox = at.x - dx * 1.5,
    oz = at.z - dz * 1.5
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = (i / nx - 0.5) * w,
        v = (j / ny - 0.5) * h
      const x = ox - dz * u,
        z = oz + dx * u,
        y = at.y + v
      const hit = strike(c, x, y, z, dx, 0, dz, 4)
      const p = hit ?? [x + dx * 1.5, y, z + dz * 1.5]
      const n = facing(c, p[0], p[1], p[2])
      pos.push(p[0] + n[0] * lift - dx * lift, p[1] + n[1] * lift, p[2] + n[2] * lift - dz * lift)
      nor.push(...n)
      uv.push(i / nx, j / ny)
      good.push(!!hit)
      if (i && j) {
        const a = j * (nx + 1) + i,
          b = a - 1,
          d = a - nx - 2,
          e = a - nx - 1
        if (good[a] && good[b] && good[d] && good[e]) idx.push(a, b, d, a, d, e)
      }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  return geo
}
// Paint or cut lines on the wall, lit as the wall is. cut: above zero the
// picture is a groove, below it a raised line, and zero is paint.
export function onWall(rock, geo, map, { cut = 0 } = {}) {
  const m = new T.Mesh(
    geo,
    new LightMaterial({
      uniforms: { ...rock.uniforms, map: { value: map }, cut: { value: cut } },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: `varying vec3 vP,vN;varying vec2 q;void main(){q=uv;vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:
        shared +
        `uniform sampler2D map;uniform float cut;varying vec3 vP,vN;varying vec2 q;
      void main(){
        vec4 ink=texture2D(map,q);
        vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
        // The paint has worn off the high grains of the rock.
        vec3 grain=texture2D(stone,vec2(vP.x+vP.z,vP.y)*.9).rgb;
        float g=dot(grain,vec3(.333));
        float held=ink.a*(cut>0.?1.:smoothstep(.07,.26,g+ink.a*.10));
        if(cut>0.){
          vec2 e=vec2(1./1024.,1./640.)*1.6;
          float gx=texture2D(map,q+vec2(e.x,0.)).a-texture2D(map,q-vec2(e.x,0.)).a;
          float gy=texture2D(map,q+vec2(0.,e.y)).a-texture2D(map,q-vec2(0.,e.y)).a;
          vec3 side=normalize(cross(vec3(0.,1.,0.),N));
          N=normalize(N+cut*(side*gx+vec3(0.,1.,0.)*gy));
          held=clamp(ink.a*.8+abs(gx)+abs(gy),0.,.92);
        }
        if(held<.02)discard;
        vec3 L=lamp-vP;float d=length(L);L/=d;
        float near=power*shaded(vP)/(1.7+d*d*.34)*(1.-smoothstep(13.,25.,d));
        vec3 light=vec3(1.,.70,.40)*near*max(0.,(dot(N,L)+.10)/1.10)*11.5;
        vec3 W=way-vP;float wd=length(W);
        light+=daylight*day/(1.+wd*wd*.021)*max(0.,.25+.75*dot(N,W/wd))*1.7;
        if(hole.z>0.){vec3 K=vec3(hole.x,hole.w,hole.y)-vP;float kd=length(K);light+=daylight*day*26./(12.+kd*kd)*max(0.,.2+.8*dot(N,K/kd));}
        light+=firelight(vP,N);
        light+=vec3(.020,.027,.034);
        vec3 col=ink.rgb*(.55+1.9*g);
        vec3 lum=col*light;
        lum+=after*memory(vP.xz).r*.05*(1.-smoothstep(.05,.5,dot(light,vec3(.333))));
        gl_FragColor=vec4(mix(lum,vec3(.0035,.0075,.0115),1.-exp(-distance(cameraPosition,vP)*.019)),held);
      }`,
    }),
  )
  m.renderOrder = 1
  rock.root.add(m)
  return m
}
