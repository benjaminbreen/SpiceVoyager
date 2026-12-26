// The sky. Heaped monsoon cloud is worked out as a solid: each ray walks
// through it and adds up the sunlight that reaches every part. That is far too
// slow to do for each picture, so the result is kept in a panorama and redrawn
// one small tile at a time while the last one is on show. The screen only
// looks it up.
//
// Squalls stand close by and move with the ship, so they are drawn afresh each
// time, in a small picture that the sky lays over itself. A third picture holds
// the whole sky in little for the sea to reflect.
import * as T from 'three'
import { handheld } from './mesh.js'
import { LightMaterial, lit } from './finish.js'

export const SKY_CELLS = 6
export const CLOUD_BASE = 60
export const CLOUD_TOP = 205
const TILES = [handheld ? 16 : 32, 8]
// The sky works on every second frame, between two reflections in the sea. A
// phone draws no reflections and has less to spare.
const REST = handheld ? 4 : 2

// Four seamless textures in one block of noise. R: soft heaps. G: billows.
// B: finer billows. A: broad smooth hills, for deciding where clouds stand.
const billowShader = `
uniform float slice,size;
uvec3 stir(uvec3 v){
  v=v*1664525u+1013904223u;
  v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;
  v^=v>>16u;
  v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;
  return v;
}
vec3 toss(ivec3 c,int per,uint seed){
  return vec3(stir(uvec3((c%per+per)%per)+uvec3(seed,seed*7u,seed*13u))&0xffffu)/65535.;
}
float hills(vec3 p,int per,uint seed){
  p*=float(per);
  ivec3 i=ivec3(floor(p));
  vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  float n=0.;
  for(int k=0;k<8;k++){
    ivec3 o=ivec3(k&1,(k>>1)&1,(k>>2)&1);
    vec3 w=mix(1.-u,u,vec3(o));
    n+=w.x*w.y*w.z*dot(toss(i+o,per,seed)*2.-1.,f-vec3(o));
  }
  return n;
}
float balls(vec3 p,int per,uint seed){
  p*=float(per);
  ivec3 i=ivec3(floor(p));
  vec3 f=fract(p);
  float m=1.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){
    ivec3 o=ivec3(x,y,z);
    vec3 d=vec3(o)+toss(i+o,per,seed)-f;
    m=min(m,dot(d,d));
  }
  return 1.-sqrt(m);
}
void main(){
  vec3 p=vec3(gl_FragCoord.xy/size,slice);
  float soft=.5+.62*(hills(p,4,1u)+.5*hills(p,8,2u)+.25*hills(p,16,3u));
  float puff=.62*balls(p,6,11u)+.26*balls(p,12,12u)+.12*balls(p,24,13u);
  float curl=.6*balls(p,10,21u)+.28*balls(p,20,22u)+.12*balls(p,40,23u);
  float broad=.5+.75*(hills(p,3,31u)+.5*hills(p,6,32u)+.25*hills(p,12,33u));
  gl_FragColor=vec4(clamp((puff+soft*(1.-puff)-.4)/.55,0.,1.),puff,curl,clamp(broad,0.,1.));
}`
export const billowNoise = 'uniform highp sampler3D billow;\n'

// Bearing across, height up. Taking the root of the height gives most of the
// panorama to the low sky, where the eye spends its time.
export const panorama = `
vec2 panel(vec3 v){return vec2(atan(v.x,-v.z)*.15915494+.5,sqrt(max(v.y,0.)));}
vec3 unpanel(vec2 q){
  float y=q.y*q.y,a=(q.x-.5)*6.2831853,c=sqrt(max(0.,1.-y*y));
  return vec3(sin(a)*c,y,-cos(a)*c);
}
`
// Fair-weather cumulus. Distances are in kilometres and every base stands at
// one level. The panorama keeps, for each direction: R sunlight reaching the
// cloud, G light from the open sky, B how solid it is, A how far off it is.
const cumulus =
  billowNoise +
  panorama +
  `
uniform vec2 size,drift;
uniform vec3 sunDir;
uniform float clouded;
const float LOW=1.15,HIGH=5.4;
float height,standing;
float heap(vec3 p,bool fine){
  float h=height=(p.y-LOW)/(HIGH-LOW);
  standing=-1.;
  if(h<=0.||h>=1.)return 0.;
  vec2 q=p.xz+drift;
  float a=texture(billow,vec3(q*.0173,.21)).a,b=texture(billow,vec3(q*.0531,.67)).a;
  // Where a cloud stands, and how high it has grown. The sky overhead stays
  // open, so the eye sees sunlit sides and not dark bases, and the clouds part
  // before the sun, whose light is always on the water.
  float off=length(p.xz);
  standing=.58*a+.42*b-clouded-.32*(1.-smoothstep(4.,10.,off));
  standing-=.4*smoothstep(.9,.98,dot(p.xz,sunDir.xz)/(off*length(sunDir.xz)))*smoothstep(.1,.24,p.y/off);
  float place=smoothstep(0.,.27,standing);
  if(place<=0.)return 0.;
  float tall=mix(.16,1.,place*smoothstep(.36,.66,b));
  float k=h/tall;
  if(k>=1.)return 0.;
  float form=place*(1.12-k*k)*smoothstep(0.,.035,h);
  vec4 n=texture(billow,vec3(q.x,p.y*1.15,q.y)*.17+vec3(0.,.31,0.));
  float d=form-(1.-n.r)*.62-(1.-n.g)*.3+.16;
  if(d<=0.)return 0.;
  if(fine){
    // Far off, this detail is finer than the panorama can hold.
    float near=1.-smoothstep(5.,19.,off);
    vec4 m=near>0.?texture(billow,vec3(q.x,p.y,q.y)*.71+vec3(.17,0.,.4)):vec4(.5);
    d-=(1.-mix(.5,m.b,near))*.26*(1.-.4*d)+(1.-mix(.5,m.g,near))*.09;
  }
  return clamp(d*5.5,0.,1.);
}
void main(){
  vec3 ray=unpanel(gl_FragCoord.xy/size);
  vec4 sum=vec4(0.);
  float y=max(ray.y,.012),t=LOW/y,end=min(HIGH/y,58.),clear=1.;
  bool outside=true;
  for(int i=0;i<STEPS;i++){
    if(t>end||clear<.012)break;
    float dt=t*STRIDE+.045;
    vec3 p=ray*t;
    float d=heap(p,true);
    // Nothing stands near here: take a long stride.
    if(standing<-.05){t+=dt*1.7+.12;outside=true;continue;}
    if(d>0.&&outside){
      // Find the very edge, so outlines are smooth and not stepped.
      float a=t-dt,b=t;
      for(int j=0;j<4;j++){float m=.5*(a+b);if(heap(ray*m,true)>0.)b=m;else a=m;}
      t=b;p=ray*t;d=heap(p,true);
    }
    outside=d<=0.;
    if(!outside){
      dt=min(dt,.05+t*.006);
      float h=height,over=0.,s=.05;
      for(int j=0;j<LAMPS;j++){
        over+=heap(p+sunDir*(s*1.5),j<2)*s*1.6;
        s*=2.05;
      }
      // Light scatters many times inside a cloud, so the deep parts still glow.
      float sun=.66*exp(-5.4*over)+.34*exp(-.95*over);
      float open=mix(.22,1.,smoothstep(.0,.62,h))*(1.-.42*d*(1.-h));
      float a=1.-exp(-d*dt*13.);
      sum+=vec4(sun,open,1.,smoothstep(3.,46.,t))*a*clear;
      clear*=1.-a;
    }
    t+=dt;
  }
  // Thin high cloud, combed out by the wind aloft.
  if(ray.y>.03){
    vec2 q=ray.xz/(ray.y+.1)*.085+drift*.006;
    float patchy=texture(billow,vec3(q*.42,.77)).a;
    // The threads bend, and lie in a few loose bundles.
    q+=.22*(texture(billow,vec3(q*.8,.12)).ga-.5);
    vec2 along=vec2(q.x*.88+q.y*.47,q.y*.88-q.x*.47);
    float a=texture(billow,vec3(along*vec2(.3,1.1),.43)).a;
    float b=texture(billow,vec3(along*vec2(.7,3.9)+a*.6,.18)).a;
    float c=texture(billow,vec3(along*vec2(1.9,11.)+b*.5,.6)).a;
    float veil=smoothstep(.3,.95,.36*a+.36*b+.28*c)*smoothstep(.5,.74,patchy)*smoothstep(.05,.35,ray.y)*.62*clear;
    sum+=vec4(.86,1.,1.,.2)*veil;
  }
  gl_FragColor=sum;
}`

// Squall clouds stand in the sky itself, far above the roofs. Each has a dark
// heavy base, a heap of towers with sunlit heads, and lightning inside.
const squallSky = `
uniform vec4 skyCells[${SKY_CELLS}];
uniform vec4 skyWays[${SKY_CELLS}];
uniform float squallClear;
const float CB=${CLOUD_BASE}.,CT=${CLOUD_TOP}.;
float fold;
// The broad shape, and then the small billows that eat into it.
float squallMass(vec3 w,vec4 c,vec4 way){
  float h=(w.y-CB)/(CT-CB);
  float k=h/mix(.42,1.,c.w);
  // The head leans the way the wind aloft carries it.
  vec2 o=w.xz-way.xy*c.z*(.45*h);
  float r=length(o)/(c.z*2.2*mix(.8,1.,c.w));
  if(r>1.25||k>1.2)return -1.;
  // A heap of towers. Each place has its own height, and the rim stays low.
  vec2 u=o+way.w*13.;
  float heads=smoothstep(.34,.68,texture(billow,vec3(u*.0047,.3)).a);
  vec4 n=texture(billow,vec3(u.x,w.y*1.1,u.y)*.0062);
  fold=n.g;
  float top=pow(max(0.,1.-r*r),.45)*(.34+.78*heads+.2*n.r);
  // The base hangs in rolls and rags.
  float base=smoothstep(0.,.045,h-.11*(1.-n.r)+.03);
  return min(min((top-k)*2.4,(1.-r)*2.4)+.3-(1.-n.g)*.95,base*3.-1.);
}
float squallDetail(vec3 w,vec4 way){
  vec4 m=texture(billow,vec3(w.x+way.w*13.,w.y,w.z+way.w*13.)*.0215+.4);
  fold=.6*fold+.4*m.g;
  return (1.-m.g)*.5+(1.-m.b)*.24-.3;
}
// Light in rgb with the cover already applied, cover in a.
vec4 squallCloud(vec3 eye,vec3 ray,vec3 air,vec3 sunlight,vec3 skylight,float dither){
  vec4 sum=vec4(0.);
  if(ray.y<.012||squallClear<=0.)return sum;
  float low=max(0.,(CB-eye.y)/ray.y),high=(CT-eye.y)/ray.y;
  if(high<=0.)return sum;
  for(int i=0;i<${SKY_CELLS};i++){
    vec4 c=skyCells[i];
    if(c.w<=.02||sum.a>.985)continue;
    vec4 way=skyWays[i];
    // The part of the ray that can meet this cloud.
    vec2 o=eye.xz-c.xy-way.xy*c.z*.25;
    float dd=dot(ray.xz,ray.xz),R=c.z*2.5;
    float b=dot(o,ray.xz)/max(dd,1e-5),g=b*b-(dot(o,o)-R*R)/max(dd,1e-5);
    if(g<=0.)continue;
    g=sqrt(g);
    float t0=max(low,-b-g),t1=min(high,-b+g);
    if(t1<=t0)continue;
    float dt=max((t1-t0)/float(SQUALL_STEPS),2.4),t=t0+dt*dither;
    vec4 part=vec4(0.);
    float first=0.,strong=smoothstep(.02,.3,c.w);
    for(int j=0;j<SQUALL_STEPS;j++){
      if(t>t1||part.a>.97)break;
      vec3 w=vec3(eye+ray*t)-vec3(c.x,0.,c.y);
      float d=squallMass(w,c,way);
      if(d>-.24)d-=squallDetail(w,way);
      d=clamp(d*3.6,0.,1.)*strong;
      if(d>.003){
        if(first==0.)first=t;
        float lump=fold;
        // Height within this cloud, so a small one has a sunlit top as well.
        float h=clamp((w.y-CB)/((CT-CB)*mix(.42,1.,c.w)),0.,1.);
        float over=.9*d+1.2*clamp(squallMass(w+sunDir*19.,c,way)*3.6,0.,1.)+clamp(squallMass(w+sunDir*54.,c,way)*3.6,0.,1.);
        float sun=(.8*exp(-2.3*over)+.2*exp(-.6*over))*(.12+.88*smoothstep(.05,.5,h));
        // Under the middle it is slate. Light comes in below from the sides.
        float side=smoothstep(.35,1.05,length(w.xz)/(c.z*2.2));
        vec3 col=skylight*mix(.3+.55*side,1.15,smoothstep(.05,.75,h))*(.42+.85*smoothstep(.35,.85,lump))+sunlight*sun;
        // Lightning is brightest near its own channel.
        col+=way.z*${lit('#b9caff', 2.6)}*(.2+.8*(1.-h))*(.4+.6*(1.-d));
        float a=1.-exp(-d*dt*.16);
        part.rgb+=(1.-part.a)*a*col;
        part.a+=(1.-part.a)*a;
      }
      t+=dt;
    }
    if(part.a<=.002)continue;
    // Far clouds take on the colour of the air in front of them.
    part.rgb=mix(part.rgb,air*part.a,.66*smoothstep(150.,560.,max(first,t0)));
    sum+=(1.-sum.a)*part;
  }
  return sum*squallClear;
}
`
// Mist lies on the water and the land. The scene's own fog takes the same
// colour, so that hills fade into the sky behind them.
const misty = { day: '#c3d0d6', dust: '#d8b98c', gold: '#e6ac86', night: '#2b3954' }
const tone = Object.fromEntries(Object.entries(misty).map(([k, c]) => [k, new T.Color(c)]))
export const mistTone = (to, { dust = 0, cloud = 0 }, gold, night) =>
  to
    .copy(tone.day)
    .lerp(tone.dust, dust)
    .lerp(tone.gold, gold * 0.72)
    .lerp(tone.night, night)
    .multiplyScalar(1 - 0.3 * cloud)
// Everything the eye sees above the horizon.
const heaven =
  billowNoise +
  panorama +
  `
uniform sampler2D paneA,paneB;
uniform vec3 sunDir,eye;
uniform vec2 blown;
uniform float blend,ageA,ageB,time,grade,storm,gloom,dusk,darkness,mandovi;
uniform vec2 mist;
float nightfall(){return grade==1.?1.:darkness;}
float evening(){return max(dusk,grade==2.?.46:0.);}
vec3 clearAir(float y,float gold,float night){
  y=max(y,0.);
  vec3 low=mix(${lit('#d3ecf1')},${lit('#ffb25c', 1.3)},gold);
  vec3 near=mix(${lit('#84cbea')},${lit('#ff955a')},gold);
  vec3 mid=mix(${lit('#2f93d3')},${lit('#e09a86')},gold*.72);
  vec3 top=mix(${lit('#12509c')},${lit('#34458c')},gold);
  low=mix(low,${lit('#efe6d6')},mandovi*(1.-gold)*.6);
  low=mix(low,${lit('#46608f')},night);
  near=mix(near,${lit('#304a80')},night);
  mid=mix(mid,${lit('#182c5e')},night);
  top=mix(top,${lit('#070d29')},night);
  vec3 c=mix(low,near,1.-exp(-y*17.));
  c=mix(c,mid,smoothstep(.02,.3,y));
  return mix(c,top,smoothstep(.16,.86,y));
}
vec3 overcast(float y,float gold,float night){
  vec3 c=mix(${lit('#aebbc6')},${lit('#6c7c90')},smoothstep(0.,.5,y));
  c=mix(c,c*vec3(1.08,.8,.78),gold);
  return mix(c,c*vec3(.1,.14,.24),night);
}
vec3 sunColour(float gold,float night){
  return mix(mix(${lit('#fff1d6', 1.3)},${lit('#ff9748', 1.9)},gold),${lit('#93abdf', 0.3)},night);
}
vec3 shadeColour(float gold,float night){
  return mix(mix(${lit('#8db5e2')},${lit('#9c7093')},gold),${lit('#22304f')},night);
}
// The eye looks through a mile of it along the water and a little overhead.
vec3 throughMist(vec3 c,vec3 ray,float gold,float night){
  if(mist.x<=.004)return c;
  float thick=mist.x*.3/(max(ray.y,0.)+.05),facing=max(0.,dot(ray,sunDir));
  vec3 m=mix(mix(${lit(misty.day)},${lit(misty.dust)},mist.y),${lit(misty.gold)},gold*.72);
  m=mix(m,${lit(misty.night)},night)*(1.-.3*storm);
  // The sun makes a pale place in it.
  m+=sunColour(gold,night)*(.12*pow(facing,4.)+.2*pow(facing,40.))*(1.-storm);
  return mix(c,m,1.-exp(-thick));
}
// The inland ridges behind Goa. The western seaward arc stays open.
vec3 distanceSky(vec3 base,vec3 ray,float gold,float night,float rain){
  if(mandovi<.5||ray.y>.19)return base;
  float a=atan(ray.x,-ray.z);
  float openSea=smoothstep(.58,.98,ray.x)*smoothstep(-.4,.04,ray.z);
  float y=ray.y+min(.218,max(eye.y,0.)*.00124);
  float h=.047+.026*sin(7.*a+sin(11.*a))+.018*sin(17.*a)+.014*cos(23.*a+.9*sin(19.*a));
  float k=.008*sin(46.*a+sin(19.*a))+.003*sin(108.*a)+.0014*cos(253.*a);
  float g=.016+.015*sin(6.*a)+.009*sin(21.*a+.6*cos(19.*a))+.008*cos(38.*a);
  vec3 mist=mix(${lit('#c8deE1')},${lit('#ffa078')},gold),ridge=mix(${lit('#448a90')},${lit('#884440')},gold);
  float air=(1.-rain*.86)*(1.-night*.91);
  float far=(1.-smoothstep(h+k-.003,h+k+.001,y))*(1.-openSea);
  float near=(1.-smoothstep(g-.002-k*.56,g+.001-k*.56,y))*(1.-openSea);
  vec3 hill=mix(mist,ridge,(.31*far+.29*near)*smoothstep(-.16,.015,y));
  return mix(base,hill,air*(1.-smoothstep(.095,.186,y)));
}
// The clouds have drifted since this panorama was drawn. Carry the look-up
// back along the wind by the same amount.
vec4 pane(sampler2D s,vec3 ray,float age){
  // Low down the rows lie closer together than the screen can show. Two of them
  // together leave no ragged ends on the clouds.
  vec2 q=panel(normalize(ray+vec3(blown.x,0.,blown.y)*(age*ray.y))),row=vec2(0.,.6/float(textureSize(s,0).y));
  return .5*(textureLod(s,q+row,0.)+textureLod(s,q-row,0.));
}
vec4 cloudbank(vec3 ray){
  vec4 c=pane(paneA,ray,ageA);
  return blend>0.?mix(c,pane(paneB,ray,ageB),blend):c;
}
// Clear air, sun and cloud. The disc is left out of the small copy.
vec3 firmament(vec3 ray,float disc){
  // The evening comes on early in the colour of the light, and lies mostly on
  // the side of the sky where the sun is going down.
  float y=max(ray.y,0.),even=evening(),night=nightfall();
  float sunset=.5+.5*dot(ray.xz,sunDir.xz)/max(.001,length(ray.xz)*length(sunDir.xz));
  float gold=even*(2.-even)*mix(.66,1.,sunset);
  vec3 air=clearAir(y,gold,night);
  vec3 sun=sunColour(gold,night),flare=mix(mix(${lit('#ffeecb')},${lit('#ff9a50')},gold),${lit('#8fa9e0', 0.34)},night);
  float facing=max(0.,dot(ray,sunDir));
  float haze=pow(facing,5.),close=pow(facing,42.);
  air=mix(air,mix(${lit('#cfe9fb')},flare,max(gold,night))*mix(1.,.5,night),(.3*haze+.26*close)*(1.-.6*gold));
  air+=flare*(.24*close+.5*pow(facing,420.))*(1.-.4*night);
  air+=flare*gold*(1.-night)*.5*pow(facing,3.)*exp(-y*9.);
  vec4 bank=cloudbank(ray);
  float cover=bank.b;
  if(disc>0.){
    // The panorama is coarser than the screen. Give the soft rim of each
    // cloud its small torn edge back.
    vec3 q=ray/(y+.22);
    float torn=texture(billow,q*2.1+.3).b-.52;
    cover=smoothstep(.12,.88,cover+torn*1.5*cover*(1.-cover));
    if(night>.02){
      vec2 field=ray.xz/(y+.17)*118.;
      vec3 seed=fract(vec3(floor(field).xyx)*vec3(.1031,.1030,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      seed=fract((seed.xxy+seed.yzz)*seed.zyx);
      float glint=step(.972,seed.x)*(.25+.75*seed.y*seed.y)*(.75+.25*sin(time*(2.+3.*seed.z)+seed.y*40.));
      float river=exp(-pow(dot(ray,vec3(.48,-.31,.82))*3.1,2.))*texture(billow,ray*.9).r;
      air+=night*smoothstep(.04,.35,y)*(glint*1.5*(1.-smoothstep(.02,.3,length(fract(field)-.5)))*mix(${lit('#ffe2c4')},${lit('#cfdcff')},seed.z)
        +river*river*${lit('#6f7fb4', 0.16)});
    }
    float rim=mix(.99955,.9997,night);
    air+=flare*disc*smoothstep(rim-.00006,rim+.00006,facing)*mix(16.,4.,night);
  }
  float shine=bank.r/max(bank.b,.01),open=bank.g/max(bank.b,.01),far=bank.a/max(bank.b,.01);
  // Light comes through the thin edges of a cloud that stands before the sun.
  float thin=4.*cover*(1.-cover);
  vec3 cloud=shadeColour(gold,night)*(.46+.8*open)+sun*shine*(.88+.7*haze+.5*gold)+sun*thin*close*1.3;
  // Low sun reaches in under the clouds and warms their bellies.
  cloud+=${lit('#ff8a58', 0.42)}*gold*(1.-night)*(1.-open)*(.4+.6*sunset);
  cloud=mix(cloud,clearAir(.045,gold,night),.7*far);
  vec3 c=mix(air,cloud,cover*smoothstep(.0,.035,y));
  c=mix(c,overcast(y,gold,night)*(.78+.34*shine*cover+.22*open*cover)*(1.-gloom),storm*.93);
  return c;
}
`
const domeShader =
  heaven +
  squallSky +
  `
uniform vec2 size;
void main(){
  vec3 ray=unpanel(gl_FragCoord.xy/size);
  float gold=evening(),night=nightfall();
  vec3 c=firmament(ray,0.);
  vec4 q=squallCloud(eye,ray,clearAir(.02,gold,night),sunColour(gold,night),shadeColour(gold,night)*.62,dot(mod(floor(gl_FragCoord.xy),2.),vec2(.5,.25))+.125);
  c=c*(1.-q.a)+q.rgb;
  gl_FragColor=vec4(throughMist(distanceSky(c,ray,gold,night,storm),ray,gold,night),1.);
}`
const veilShader =
  heaven +
  squallSky +
  `
uniform vec2 size;
uniform mat4 unproject;
uniform mat3 turned;
void main(){
  vec4 far=unproject*vec4(gl_FragCoord.xy/size*2.-1.,1.,1.);
  vec3 ray=normalize(turned*far.xyz);
  vec2 cell=mod(floor(gl_FragCoord.xy),3.);
  float gold=evening(),night=nightfall();
  gl_FragColor=squallCloud(eye,ray,clearAir(.02,gold,night),sunColour(gold,night),shadeColour(gold,night)*.62,(mod(cell.x*2.+cell.y*5.,9.)+.5)/9.);
}`
const skyShader =
  heaven +
  `
varying vec3 d;
uniform sampler2D veil;
uniform float veiled;
uniform mat4 veilView;
// A smooth curve through the coarse picture in place of straight lines.
vec4 smoothRead(sampler2D s,vec2 uv){
  vec2 n=vec2(textureSize(s,0)),p=uv*n-.5,f=fract(p);
  p-=f;
  vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,e=f*f*f/6.;
  vec2 g=a+b,h=c+e,l=(p-.5+b/g)/n,r=(p+1.5+e/h)/n;
  return g.y*(g.x*textureLod(s,l,0.)+h.x*textureLod(s,vec2(r.x,l.y),0.))+h.y*(g.x*textureLod(s,vec2(l.x,r.y),0.)+h.x*textureLod(s,r,0.));
}
void main(){
  vec3 ray=normalize(d);
  float gold=evening(),night=nightfall();
  vec4 q=vec4(0.);
  if(veiled>0.){
    vec4 at=veilView*vec4(ray,0.);
    q=smoothRead(veil,at.xy/at.w*.5+.5);
  }
  if(q.a>.004&&q.a<.996){
    float torn=texture(billow,ray*3.1).b*.6+texture(billow,ray*7.3).b*.4-.52;
    float a=smoothstep(.1,.9,q.a+torn*1.7*q.a*(1.-q.a));
    q=vec4(q.rgb*(a/q.a),a);
  }
  vec3 c=firmament(ray,(1.-.96*storm)*(1.-q.a)*(1.-q.a));
  c=c*(1.-q.a)+q.rgb;
  c=throughMist(distanceSky(c,ray,gold,night,storm),ray,gold,night);
  // The high-range picture is coarse in the blues. A little noise hides it.
  c*=1.+.022*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5);
  gl_FragColor=vec4(c,1.);
}`

export function heavens(shared) {
  const cells = {
    skyCells: { value: Array.from({ length: SKY_CELLS }, () => new T.Vector4(0, 0, 1, 0)) },
    skyWays: { value: Array.from({ length: SKY_CELLS }, () => new T.Vector4(0, 1, 0, 0)) },
    squallClear: { value: 1 },
  }
  const depthBuffer = false
  const n = handheld ? 64 : 128
  const block = new T.WebGL3DRenderTarget(n, n, n, { depthBuffer })
  block.texture.wrapS = block.texture.wrapT = block.texture.wrapR = T.RepeatWrapping
  block.texture.minFilter = block.texture.magFilter = T.LinearFilter
  const [wide, high] = handheld ? [2560, 400] : [5120, 640]
  const panes = [0, 1].map(() => {
    const p = new T.WebGLRenderTarget(wide, high, { depthBuffer, wrapS: T.RepeatWrapping })
    p.scissorTest = true
    return p
  })
  const [round, up] = [512, 128]
  const dome = new T.WebGLRenderTarget(round, up, {
    depthBuffer,
    type: T.HalfFloatType,
    wrapS: T.RepeatWrapping,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  dome.scissorTest = true
  const veil = new T.WebGLRenderTarget(4, 4, { depthBuffer, type: T.HalfFloatType })
  // How the wind carries the clouds, in kilometres for each second, and what
  // that comes to at the level of their bases.
  const wind = new T.Vector2(0.0085, 0.0046)
  const uniforms = {
    ...shared,
    ...cells,
    billow: { value: block.texture },
    paneA: { value: panes[0].texture },
    paneB: { value: panes[1].texture },
    blown: { value: wind.clone().divideScalar(1.7) },
    ageA: { value: 0 },
    ageB: { value: 0 },
    blend: { value: 0 },
    eye: { value: new T.Vector3() },
    veil: { value: veil.texture },
    veiled: { value: 0 },
    veilView: { value: new T.Matrix4() },
  }
  const quad = (fragmentShader, own = {}, defines = {}) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: { ...uniforms, ...own },
        defines,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader,
      }),
    )
    m.frustumCulled = false
    return m
  }
  const slice = { value: 0 }
  const noise = quad(billowShader, { slice, size: { value: n } })
  const drift = { value: new T.Vector2() },
    clouded = { value: 0.462 },
    paneSize = { value: new T.Vector2(wide, high) }
  const bakeSun = { value: new T.Vector3() }
  const own = { drift, clouded, size: paneSize, sunDir: bakeSun }
  const brush = quad(cumulus, own, {
    STEPS: handheld ? 64 : 110,
    LAMPS: 6,
    STRIDE: handheld ? '.021' : '.0135',
  })
  const small = quad(domeShader, { size: { value: new T.Vector2(round, up) } }, { SQUALL_STEPS: 9 })
  const veilSize = { value: new T.Vector2() },
    unproject = { value: new T.Matrix4() },
    turned = { value: new T.Matrix3() }
  const near = quad(veilShader, { size: veilSize, unproject, turned }, { SQUALL_STEPS: handheld ? 16 : 28 })
  const camera = new T.Camera()
  const screen = new T.Vector2(),
    lens = new T.Matrix4(),
    looking = new T.Vector3(),
    looked = new T.Vector3(),
    done = [new T.Vector3(), new T.Vector3()],
    born = [0, 0]
  let filled = false,
    first = true,
    front = 0,
    tile = 0,
    fading = false,
    frame = 0,
    quarter = 0
  const mesh = new T.Mesh(
    new T.SphereGeometry(405, 40, 24),
    new LightMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: skyShader,
    }),
  )
  mesh.renderOrder = 7
  const paintTile = (renderer, k) => {
    const to = panes[1 - front],
      [across, rows] = TILES,
      w = wide / across,
      h = high / rows
    to.scissor.set((k % across) * w, Math.floor(k / across) * h, w, h)
    renderer.setRenderTarget(to)
    renderer.render(brush, camera)
  }
  const begin = (sun, t) => {
    bakeSun.value.copy(sun)
    // More cloud with drizzle and strong wind, less in light airs.
    clouded.value = 0.462 - shared.heaps.value
    done[1 - front].copy(sun)
    born[1 - front] = t
    drift.value.copy(wind).multiplyScalar(t % 4000)
    tile = 0
  }
  const turnOver = () => {
    front = 1 - front
    uniforms.paneA.value = panes[front].texture
    uniforms.paneB.value = panes[1 - front].texture
    uniforms.blend.value = 0
    fading = false
    tile = -1
  }
  // Called once for each picture, before the scene is drawn. The sky's own
  // pictures take turns with the reflection in the sea. Returns whether this
  // turn went to the sky.
  const refresh = (renderer, view, quality) => {
    const t = shared.time.value,
      sun = shared.sunDir.value,
      light = quality === 'Light'
    const kept = renderer.getRenderTarget(),
      auto = renderer.autoClear
    if (first) {
      first = false
      renderer.domElement.addEventListener('webglcontextrestored', () => (filled = false))
    }
    uniforms.eye.value.copy(view.position)
    view.updateMatrixWorld()
    view.getWorldDirection(looking)
    const stormy = cells.squallClear.value > 0 && cells.skyCells.value.some((c) => c.w > 0.02),
      // A new morning, a new place or a new game: draw the whole sky at once.
      moved = done[front].dot(sun),
      leap = !filled || (moved < 0.9 && shared.darkness.value < 0.3) || Math.abs(t - born[front]) > 60,
      cut = stormy && (!uniforms.veiled.value || looked.dot(looking) < 0.985),
      turn = frame++ % REST === 0
    if (!turn && !leap && !cut) return false
    renderer.autoClear = false
    try {
      if (!filled) {
        for (let k = 0; k < n; k++) {
          slice.value = (k + 0.5) / n
          renderer.setRenderTarget(block, k)
          renderer.render(noise, camera)
        }
        filled = true
      }
      const tiles = TILES[0] * TILES[1]
      if (leap) {
        begin(sun, t)
        for (let k = 0; k < tiles; k++) paintTile(renderer, k)
        turnOver()
      } else if (fading) {
        uniforms.blend.value = Math.min(1, uniforms.blend.value + 1 / 40)
        if (uniforms.blend.value === 1) turnOver()
      } else if (turn) {
        if (tile < 0) begin(sun, t)
        // The clock runs faster at sea. Keep up with the sun.
        const hurry = tiles / 128
        for (let k = moved < 0.9 ? 4 * hurry : moved < 0.996 ? 2 * hurry : 1; k && tile < tiles; k--)
          paintTile(renderer, tile++)
        fading = tile === tiles
      }
      uniforms.ageA.value = t - born[front]
      uniforms.ageB.value = t - born[1 - front]
      uniforms.veiled.value = stormy ? 1 : 0
      if (stormy) {
        const k = light ? 0.22 : quality === 'Fine' ? 0.3 : 0.25
        renderer.getDrawingBufferSize(screen)
        const w = Math.ceil(screen.x * k),
          h = Math.ceil(screen.y * k)
        if (veil.width !== w || veil.height !== h) veil.setSize(w, h)
        veilSize.value.set(w, h)
        // A little wider than the view, to have something in hand as it turns.
        lens.copy(view.projectionMatrix)
        for (const i of [0, 1, 4, 5, 8, 9, 12, 13]) lens.elements[i] /= 1.07
        unproject.value.copy(lens).invert()
        turned.value.setFromMatrix4(view.matrixWorld)
        uniforms.veilView.value.multiplyMatrices(lens, view.matrixWorldInverse)
        looked.copy(looking)
        renderer.setRenderTarget(veil)
        renderer.render(near, camera)
      }
      // A quarter of the little sky at each turn.
      if (turn) quarter = (quarter + 1) % 4
      dome.scissor.set(leap ? 0 : quarter * (round / 4), 0, leap ? round : round / 4, up)
      renderer.setRenderTarget(dome)
      renderer.render(small, camera)
    } finally {
      renderer.setRenderTarget(kept)
      renderer.autoClear = auto
    }
    // A fast turn of the head may call for the storm out of turn. The sea still
    // gets its reflection then.
    return turn || leap
  }
  return { mesh, refresh, cells, billow: uniforms.billow, dome: { value: dome.texture } }
}
