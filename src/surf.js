import { tideShader, swellField } from './tide.js'
import * as T from 'three'
import { panorama } from './sky.js'
import { lit } from './finish.js'
import { rng } from './world.js'
import { handheld } from './mesh.js'
// A periodic height field and the distance to cell boundaries share one mip chain.
// RG stores the slopes. B breaks up the wake, A traces sun patterns on the bottom.
export function ripples() {
  const n = 256,
    R = rng(6743)
  const data = new Uint8Array(n * n * 4),
    h = new Float32Array(n * n)
  const ease = (x) => x * x * (3 - 2 * x)
  const mix = (x, y, a) => x + (y - x) * a
  for (let k = 4; k <= 64; k *= 2) {
    const grid = Float32Array.from({ length: k * k }, () => R() - 0.5)
    const at = (x, y) => grid[(x % k) + k * (y % k)]
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * k) / n,
          v = (y * k) / n,
          a = Math.floor(u),
          b = Math.floor(v)
        h[x + y * n] +=
          Math.pow(4 / k, 0.77) *
          mix(
            mix(at(a, b), at(a + 1, b), ease(u - a)),
            mix(at(a, b + 1), at(a + 1, b + 1), ease(u - a)),
            ease(v - b),
          )
      }
  }
  const cells = Array.from({ length: 256 }, () => [R() * 0.82 + 0.09, R() * 0.82 + 0.09])
  const at = (x, y) => h[(x & 255) + n * (y & 255)]
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = (x + y * n) * 4
      data[k] = T.MathUtils.clamp(128 + 1800 * (at(x + 1, y) - at(x - 1, y)), 0, 255)
      data[k + 1] = T.MathUtils.clamp(128 + 1800 * (at(x, y + 1) - at(x, y - 1)), 0, 255)
      data[k + 2] = T.MathUtils.clamp(128 + 175 * at(x, y), 0, 255)
      let near = 10,
        second = 10
      const u = x / 16 + 0.26 * at(x, y),
        v = y / 16 + 0.28 * at(y, x)
      for (let j = Math.floor(v) - 1; j <= Math.floor(v) + 1; j++)
        for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
          const point = cells[(i & 15) + 16 * (j & 15)]
          const d = (u - i - point[0]) ** 2 + (v - j - point[1]) ** 2
          if (d < near) {
            second = near
            near = d
          } else if (d < second) second = d
        }
      data[k + 3] = 255 * Math.exp(-12 * (second - near))
    }
  const tex = new T.DataTexture(data, n, n)
  tex.anisotropy = 4
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}
export function grid(steps) {
  const water = new T.PlaneGeometry(2, 2, steps, steps).rotateX(-Math.PI / 2)
  const coords = water.attributes.position
  const bend = (x) => x * (23 + 34 * x * x + 270 * x ** 8)
  for (let i = 0; i < coords.count; i++) coords.setXYZ(i, bend(coords.getX(i)), 0, bend(coords.getZ(i)))
  return water
}

// Two seamless pictures of the surface, drawn once by the graphics card.
// Small waves: slope in xy, the square of the slope in z, height in w. As the
// picture shrinks with distance the slopes average away, and what z has over
// their square is the roughness that was lost. That is what spreads the sun's
// glitter into a broad path far off and leaves it sharp near by.
const wavePicture = `
uniform float size;
float chance(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){
  vec2 p=gl_FragCoord.xy/size*6.2831853;
  vec2 slope=vec2(0.);
  float level=0.;
  for(int i=0;i<72;i++){
    float n=float(i)+1.,k=3.*pow(19.,chance(n));
    // Most run within sixty degrees of the wind. A few cross it.
    float a=(chance(n+91.)+chance(n+37.)+chance(n+53.)-1.5)*2.1;
    vec2 v=floor(vec2(cos(a),sin(a))*k+.5);
    float q=length(v);
    if(q<1.)continue;
    // Sharp at the crest and flat in the trough.
    float w=dot(v,p)+chance(n+17.)*6.2831853,e=exp(sin(w)-1.);
    float s=.079*pow(q/12.,-.12);
    slope+=v/q*s*cos(w)*e*1.6;
    level+=s*(e-.47)*9./q;
  }
  slope=clamp(slope,-1.,1.);
  gl_FragColor=vec4(slope*.5+.5,dot(slope,slope)*.5,clamp(.5+level,0.,1.));
}`
// Foam: R a net of threads that tears open as it thins, G its bubbles, B broad
// patches. A is sunlight drawn into lines on the bottom by the waves above.
const frothPicture = `
uniform float size;
vec2 toss(vec2 c,float per){c=mod(c,per);return fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);}
// Nearest and next nearest seed: their difference is nought on a cell wall.
vec2 cells(vec2 p,float per){
  p*=per;
  vec2 i=floor(p),f=p-i,m=vec2(9.);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
    vec2 o=vec2(x,y),d=o+toss(i+o,per)-f;
    float r=dot(d,d);
    m=r<m.x?vec2(r,m.x):vec2(m.x,min(m.y,r));
  }
  return sqrt(m);
}
float hills(vec2 p,float per){
  p*=per;
  vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f);
  return mix(mix(toss(i,per).x,toss(i+vec2(1.,0.),per).x,u.x),mix(toss(i+vec2(0.,1.),per).x,toss(i+1.,per).x,u.x),u.y);
}
void main(){
  vec2 p=gl_FragCoord.xy/size;
  float broad=.5*hills(p,4.)+.27*hills(p+.3,8.)+.15*hills(p+.7,16.)+.08*hills(p,32.);
  vec2 bent=p+.028*vec2(hills(p,9.)-.5,hills(p+.5,9.)-.5)+.011*vec2(hills(p,27.)-.5,hills(p+.5,27.)-.5);
  vec2 a=cells(bent,9.),b=cells(bent+.37,21.),c=cells(p,54.);
  float net=1.-smoothstep(0.,.3,a.y-a.x),fine=1.-smoothstep(0.,.34,b.y-b.x);
  float grain=hills(p,64.)*.6+hills(p+.2,128.)*.4;
  float lace=clamp(.44*net+.3*fine*(.45+.55*net)+.34*broad+.2*grain-.06,0.,1.);
  vec2 q=mod(p*6.2831853,6.2831853)-250.,v=q;
  float light=1.;
  for(int n=0;n<5;n++){
    float t=3.7*(1.-3.5/float(n+1));
    v=q+vec2(cos(t-v.x)+sin(t+v.y),sin(t-v.y)+cos(t+v.x));
    light+=1./length(vec2(q.x/(sin(v.x+t)/.005),q.y/(cos(v.y+t)/.005)));
  }
  light=pow(abs(1.17-pow(light/5.,1.4)),7.);
  gl_FragColor=vec4(lace,.35+.65*(1.-c.x)*(.6+.4*grain),broad,clamp(light,0.,1.));
}`
export function seaPictures() {
  const make = (size, type) =>
    new T.WebGLRenderTarget(size, size, {
      depthBuffer: false,
      type,
      wrapS: T.RepeatWrapping,
      wrapT: T.RepeatWrapping,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
  const n = handheld ? 256 : 512
  const waves = make(n, T.HalfFloatType),
    froth = make(n, T.UnsignedByteType)
  const draw = (renderer) => {
    const eye = new T.Camera(),
      kept = renderer.getRenderTarget()
    for (const [to, fragmentShader] of [
      [waves, wavePicture],
      [froth, frothPicture],
    ]) {
      const m = new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms: { size: { value: to.width } },
          depthTest: false,
          depthWrite: false,
          vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader,
        }),
      )
      m.frustumCulled = false
      renderer.setRenderTarget(to)
      renderer.render(m, eye)
      m.geometry.dispose()
      m.material.dispose()
    }
    renderer.setRenderTarget(kept)
  }
  let drawn = false
  return {
    size: n + '.',
    waves: { value: waves.texture },
    froth: { value: froth.texture },
    ready(renderer) {
      if (drawn) return
      drawn = true
      draw(renderer)
      renderer.domElement.addEventListener('webglcontextrestored', () => (drawn = false))
    },
  }
}
export const surf =
  tideShader +
  swellField +
  panorama +
  `
uniform vec2 track[8];
uniform float time,grade,velocity,reflectOn,storm,dusk,darkness,mandovi;
uniform sampler2D shores,reflected,rocks,waves,froth,dome;
uniform mat4 mirrorView;
uniform vec4 tenders[5];
uniform vec2 sizeHull;
uniform vec3 sunDir;
uniform float sediment,portBank;
uniform vec4 sandbar;
uniform vec4 hull,boxSea,swimmer,splashes[6],cetacean;
uniform vec4 squallCells[3];
uniform vec2 squallDirs[3];
varying vec3 wp,gradient;
// x: shade under the cloud. y: wind on the water along the gust front.
vec2 squallShade(vec2 q){
  vec2 s=vec2(0.);
  for(int i=0;i<3;i++){
    vec4 c=squallCells[i];
    if(c.w<=0.)continue;
    vec2 d=q-c.xy;
    float r=length(d)/c.z;
    float ahead=dot(d/max(length(d),.001),squallDirs[i]);
    float under=1.-smoothstep(.8,1.55,r);
    float band=smoothstep(.3,.95,r)*(1.-smoothstep(1.2,2.,r))*(.3+.7*smoothstep(-.35,.55,ahead));
    s=max(s,c.w*vec2(under,band));
  }
  return s;
}
// How much of the surface one pixel covers. Far water is seen edge on, and
// the pictures are read at a size between the long and short side of that patch.
float patchSize;
vec4 look(sampler2D s,vec2 uv,float scale){return textureLod(s,uv,patchSize+log2(scale*PICTURE));}
// One sheet of small waves, turned and carried along at its own speed.
// xy slope, z roughness lost to distance, w height.
vec4 sheet(vec2 p,float width,vec2 turn,float pace){
  vec2 q=vec2(dot(p,turn),dot(p,vec2(-turn.y,turn.x)));
  // Read a little coarser than the rest. Thin bright streaks flash as they pass.
  vec4 s=look(waves,vec2(q.x-pace*time,q.y)/width,1.74/width);
  vec2 g=s.xy*2.-1.;
  return vec4(turn*g.x+vec2(-turn.y,turn.x)*g.y,max(0.,s.z*2.-dot(g,g)),s.w-.5);
}
float sq(float a){return a*a;}
// How much mud the water carries: the Mandovi and the Indus, and the river ports.
float river(){return max(sediment,max(step(500.,wp.z),1.-step(-500.,wp.z)));}
void main(){
 vec2 p=wp.xz;
 float t=time;
 vec3 eye=cameraPosition-wp;
 float len=length(eye);eye/=len;
 vec2 px=dFdx(p),py=dFdy(p);
 patchSize=.25*log2(max(dot(px,px),dot(py,py))+1e-9)+.25*log2(abs(px.x*py.y-px.y*py.x)+1e-9);
 float night=grade==1.?1.:darkness,gold=grade==2.?max(.47,dusk):dusk;
 vec2 gale=squallShade(p);
 float gloom=max(storm,.92*gale.x);
 // The light that falls on the water: straight from the sun, and from the sky.
 vec3 sunlight=mix(mix(${lit('#fff0d2', 1.15)},${lit('#ffa463', 0.95)},gold),${lit('#8ea8e0', 0.2)},night)*(1.-.9*gloom);
 vec3 skylight=mix(mix(${lit('#9cc6ea')},${lit('#c79aa8', 0.8)},gold),${lit('#4a64a0', 0.16)},night)*mix(1.,.52,gloom);

 // How deep it is. The nine district shores have a short dry slope above a
 // gently shelving apron. Match the drawn sand at the waterline.
 float depth=(191.-texture2D(shores,(p-boxSea.xy)/boxSea.zw).r*255.)/7.;
 float still=mix(depth*.24,.32*(depth-.97),portBank);
 // The chart ends a stone's throw from the beach. There the bottom drops away.
 float offing=smoothstep(12.,26.,depth);
 still+=16.*offing*offing;
 vec2 stones=texture2D(rocks,(p-vec2(.0,945.*step(500.,p.y))+256.5)/512.).rg;
 float bar=mix(stones.r,stones.g,step(500.,p.y));
 // The chart of rocks only reaches a few paces out from each. Past that it is open.
 float shelf=(.537-bar)*12.75+30.*(1.-smoothstep(0.,.09,bar));
 float waterDepth=still+wp.y,thick=max(0.,waterDepth);

 vec4 patchwork=look(froth,p*.0113+vec2(.0031,-.0017)*t,.0113);
 // Gusts darken the sea in patches and leave slicks between them.
 float gust=smoothstep(.3,.68,patchwork.b)*(1.+.7*storm+1.1*gale.y)+.2*storm;
 float calm=mix(.5,1.,smoothstep(0.,1.6,thick));
 vec4 a=sheet(p,2.9,vec2(.86,.51),.36),b=sheet(p,7.7,vec2(.51,.86),.66),c=sheet(p,24.,vec2(.97,.24),1.25);
 float ka=.34*(.45+.9*gust)*calm,kb=.3*(.6+.6*gust)*calm,kc=.3*(1.+.6*storm);
 vec2 small=a.xy*ka+b.xy*kb+c.xy*kc;
 float rough=a.z*ka*ka+b.z*kb*kb+c.z*kc*kc;
 #ifndef COAST_LITE
 vec4 e=sheet(p,81.,vec2(.71,.7),2.5);
 float ke=.26*(1.+.6*storm)*smoothstep(4.,18.,depth);
 small+=e.xy*ke;rough+=e.z*ke*ke;
 #endif

 // The swell. Interpolating its short ridges over the mesh would shimmer, so
 // work it out again here. Close in, the mesh knows about the breakers.
 vec2 swell=-gradient.xz;
 float level=wp.y;
 #ifndef COAST_LITE
 vec3 field=waveField(p,time,length(eye.xz)*len)*amplitude(wp.z,depth,storm);
 float open=smoothstep(3.,10.,depth);
 swell=mix(swell,field.xz,open);
 level=mix(level,field.y,open);
 #endif

 // Foam: how much of the surface is broken (froth), and how many bubbles the
 // water below still holds (milk).
 float foam=0.,milk=0.;
 float ragged=patchwork.b-.5,torn=a.w*1.4+b.w;
 vec2 rel=p-hull.xy;
 float aft=-dot(rel,hull.zw),side=abs(dot(rel,vec2(hull.w,-hull.z)));
 float speed=smoothstep(.2,10.,velocity),shade=0.;
 float keel=length(vec2(side,aft*.315)/sizeHull);
 if(dot(rel,rel)<900.){
   float offset=side,along=max(0.,aft);
   if(speed>.001){
     float d2=1e4;
     for(int j=0;j<7;j++){
       vec2 ab=track[j+1]-track[j],ap=p-track[j];
       float u=clamp(dot(ap,ab)/max(dot(ab,ab),.01),0.,1.);
       vec2 gap=ap-u*ab;
       float d=dot(gap,gap);
       if(d<d2){d2=d;along=(float(j)+u)*4.;}
     }
     offset=sqrt(d2);
     // The bow throws a feathered V. Measure along the old track, so the
     // water behind follows a turn and does not swing with the hull.
     float reach=(1.-smoothstep(13.,28.,along))*(1.-smoothstep(23.,29.9,length(rel)));
     float trail=smoothstep(.05,1.6,along)*reach*speed;
     float arm=offset-.94*sizeHull.x-.31*along+torn*(.3+.05*along);
     float wall=exp(-sq(arm/(.2+.035*along)));
     float inner=exp(-sq((arm+.75+.11*along)/(.25+.05*along)));
     vec2 out2=sign(dot(rel,vec2(hull.w,-hull.z)))*vec2(hull.w,-hull.z);
     small+=trail*out2*(arm*wall*1.1-(arm+.75+.11*along)*inner*.45);
     foam+=trail*wall*(.95-.045*along)+trail*inner*.34*(1.-smoothstep(3.,14.,along));
     // Churned water straight behind, white at the rudder and thinning out.
     float churn=(1.-smoothstep(.35,.75+.085*along,offset+torn*.5))*smoothstep(1.7,3.4,along);
     foam+=trail*churn*(1.02*exp(-max(0.,along-3.)*.115)+.1);
     milk+=trail*(1.-smoothstep(.3,1.5+.14*along,offset))*smoothstep(1.2,4.,along)*exp(-along*.055)*.95;
     small*=1.-.5*trail*churn;
   }
   float bow=1.-smoothstep(.02,.34,abs(keel-1.05+torn*.16));
   foam+=bow*(.16+.95*speed*(1.-.75*smoothstep(.2,2.8,aft)))*mix(.6,1.,smoothstep(.3,1.,sizeHull.x));
   shade=(1.-smoothstep(.6,1.7,keel))*.62;
 }
 // Moorings disturb the surface even when the player is ashore.
 for(int k=0;k<5;k++){
   vec4 craft=tenders[k];
   vec2 gap=p-craft.xy;
   float beam=length(craft.zw);
   if(beam>.01&&dot(gap,gap)<324.){
     vec2 axis=craft.zw/beam;
     float back=-dot(gap,axis),across=abs(dot(gap,vec2(axis.y,-axis.x)));
     float near=length(vec2(across/min(1.,beam),back*.366));
     shade=max(shade,(1.-smoothstep(.5,1.6,near))*.6);
     foam+=.42*(1.-smoothstep(.01,.2,abs(near-1.06+torn*.15+.05*sin(t*3.+back*2.))));
     if(beam>1.4){
       float wash=smoothstep(.12,2.,back)*(1.-smoothstep(6.,16.,back));
       foam+=wash*(.85*exp(-sq((across-.75-back*.29+torn*.4)/.3))+.45*(1.-smoothstep(.2,1.5,across+torn*.4)));
       milk+=wash*.5*(1.-smoothstep(.3,2.4,across));
     }
   }
 }
 vec2 toWhale=p-cetacean.xy;
 if(cetacean.w>.5&&dot(toWhale,toWhale)<42.){
   vec2 axis=vec2(sin(cetacean.z),cos(cetacean.z));
   float edge=length(vec2(abs(dot(toWhale,vec2(-axis.y,axis.x))),dot(toWhale,axis)*.315));
   float boil=1.-smoothstep(.05,.5,abs(edge-1.15+.4*torn));
   foam+=boil*.8+.35*(1.-smoothstep(.005,.19,abs(edge-1.86+.2*torn)));
   milk+=.6*(1.-smoothstep(.9,2.4,edge));
   small+=toWhale*.065*boil;
 }
 vec2 contact=p-swimmer.xy;
 float reach=length(contact);
 if(reach<12.&&swimmer.z>0.){
   float deepIn=smoothstep(0.,.36,swimmer.z);
   float rim=reach-mix(.2,.44,deepIn)+torn*.16;
   foam+=deepIn*(1.-smoothstep(.01,.17,abs(rim)))*(.3+.5*smoothstep(0.,4.,swimmer.w));
   // Slow rings spread from anyone standing or swimming in it.
   float ring=reach*7.5-t*4.2;
   small+=contact/max(reach,.05)*deepIn*cos(ring)*.13*exp(-reach*.85)*smoothstep(.2,.5,reach);
   shade=max(shade,.3*deepIn*(1.-smoothstep(.15,.95,reach)));
   for(int j=0;j<6;j++){
     vec4 pulse=splashes[j];
     float age=t-pulse.z;
     if(pulse.w<=0.||age<0.||age>1.55)continue;
     vec2 q=p-pulse.xy;
     float r=length(q),spread=.075+age*(1.91-.47*age)*(.76+.36*pulse.w),gap=r-spread+.2*torn;
     float force=pulse.w*(1.-smoothstep(0.,1.55,age)),arc=exp(-sq(gap/(.07+.08*age)));
     small+=q/max(r,.01)*force*arc*(.4*sin(gap*24.)+.1);
     foam+=force*(arc*.75+(1.-smoothstep(0.,.39,r))*(1.-smoothstep(0.,.5,age)));
   }
 }
 // Breakers. The crest comes in on this phase; the water behind it has just
 // been broken and the lace on it drains and tears until the next one.
 float shoreward=1.-smoothstep(1.2,8.4,depth);
 if(shoreward>0.){
   float phase=crestPhase(p,t,depth),crest=sin(phase),since=mod(phase-1.45,6.2832);
   float force=shoreward*(.62+.95*(patchwork.b-.22)+.2*sin(p.x*.13+p.y*.17+t*.11));
   foam+=force*(1.25*smoothstep(.5,.98,crest+torn*.5+.22*ragged)+.86*exp(-since*.52)*step(.02,since));
   milk+=force*(.55*smoothstep(.0,1.,crest)+.6*exp(-since*.4));
   // The thin sheet runs up the sand with a white lip and leaves a net behind.
   float lip=thick+.05*torn;
   foam+=(1.-smoothstep(.012,.075,lip))*.92+(1.-smoothstep(.05,.42,lip))*.36*(.6+.4*cos(phase+.7));
 }
 float surfing=smoothstep(.29,.5,bar+.05*ragged+.02*sin(t*.9+patchwork.b*19.));
 if(surfing>0.){
   // It breaks here and there round a rock, and drains between.
   float broken=look(froth,p*.047+vec2(.011,.017)*t,.047).b;
   foam+=surfing*(.3+1.15*smoothstep(.3,.72,broken)+.22*sin(t*1.1+p.x*.4+p.y*.31+ragged*12.))*(1.-smoothstep(.62,.8,bar));
 }
 milk+=smoothstep(.2,.45,bar)*.45;
 // White horses, where the wind steepens a crest until it falls.
 float ridge=level/(1.+storm*.63)+.34*dot(swell,vec2(.72,.69));
 float aa=min(.16,fwidth(ridge)*.7);
 float cap=smoothstep(.4-aa,.62+aa,ridge+.3*torn+.24*ragged+.13*storm+.09*gale.y)*smoothstep(3.,11.,depth);
 cap*=1.-.85*smoothstep(170.,460.,len);
 foam+=cap*(.62+.3*storm+.3*gale.y);
 milk+=cap*.4;
 if(sandbar.y>0.&&abs(wp.z-sandbar.z)<32.){
   float rim=min(2.5,max(0.,abs(wp.x-sandbar.x)-9.)*.32);
   float over=sandbar.y-rim+max(0.,abs(wp.z-sandbar.z)-6.)*.58;
   float shoal=(1.-smoothstep(4.,11.,over))*smoothstep(.05,1.85,rim);
   float roll=smoothstep(.1,.9,sin(wp.z*.94-t*1.57+1.7*sin(wp.x*.28)+.5*sin(wp.x*.92)+ragged*2.));
   foam+=shoal*roll*.92;milk+=shoal*.75;
   shelf=min(shelf,mix(12.,1.1,shoal));
 }
 if(sandbar.w>0.){
   float beach=(1.-smoothstep(1.,7.,abs(wp.z+51.)))*sandbar.w;
   foam+=beach*smoothstep(-.35,.84,cos(wp.z*1.83-t*2.4+ragged*4.))*.9;
 }

 vec2 tilt=swell+small;
 // A slope that leans away from the eye shows little of itself. Drawn at its
 // full width it would mirror far too much of the sky.
 float run=length(eye.xz);
 vec2 toEye=eye.xz/max(.02,run);
 float away=max(0.,dot(tilt,toEye)),steep=4.5*away*run/max(.02,eye.y);
 vec2 facing=tilt-toEye*away*steep/(1.+steep);
 vec3 n=normalize(vec3(-facing.x,1.,-facing.y));
 float cosine=max(dot(eye,n),.02);
 // Slopes that change faster than the picture can follow count as roughness.
 vec2 dx=dFdx(small),dy=dFdy(small);
 rough=clamp(rough+.22*(dot(dx,dx)+dot(dy,dy))+.0011+.004*storm,.0011,.2);
 float sigma=sqrt(rough);
 float fresnel=.02+.98*pow(1.-cosine,5.*exp(-2.69*sigma))/(1.+22.7*rough*sqrt(sigma));

 // Down to the bottom. The bent ray lands to one side of the point above it,
 // so the sand slides and wavers under the surface.
 float bottom=max(0.,min(still,.3+max(0.,shelf)*.62)+wp.y);
 float silt=river(),focus=0.;
 vec3 absorb=mix(vec3(.5,.118,.06),vec3(.62,.55,.72),silt),bed=vec3(0.),through=vec3(0.),lightBelow=vec3(0.);
 if(bottom<16.){
   vec3 down=refract(-eye,normalize(vec3(-tilt.x*.7,1.,-tilt.y*.7)),.75);
   vec2 q=p+down.xz/max(.3,-down.y)*bottom;
   vec4 ground=look(froth,q*.021+.31,.021),grit=look(froth,q*.137,.137);
   float weed=smoothstep(.47,.63,ground.b+.16*(grit.b-.5))*smoothstep(1.1,2.8,bottom)*(1.-silt);
   bed=mix(${lit('#efdcab')},${lit('#cdb482')},grit.b)*(.86+.2*grit.g);
   bed=mix(bed,mix(${lit('#2f5a3a')},${lit('#6b6a3c')},grit.r),weed*.86);
   if(bottom<7.){
     float netting=min(look(froth,q*.171+vec2(.031,.017)*t,.171).a,look(froth,q*.133-vec2(.023,.027)*t,.133).a);
     focus=netting*smoothstep(.06,.7,bottom)*(1.-smoothstep(3.,7.,bottom))*(1.-gloom);
   }
   lightBelow=sunlight*(.66+3.6*focus)*max(.35,sunDir.y*1.6)+skylight*.72;
   through=exp(-absorb*bottom*(1.+1./max(.42,-down.y))*.86)*(1.-smoothstep(11.,16.,bottom));
 }
 // What the sea itself sends back: deep blue, green where it is thin and lit
 // from behind, brown-green where a river carries its mud.
 vec3 deep=mix(${lit('#0a4a80')},${lit('#0f7fa6')},smoothstep(.3,.75,patchwork.b)*.24+.7*(1.-smoothstep(9.,26.,depth)));
 deep=mix(deep,mix(${lit('#5d8f78')},${lit('#93946a')},1.-step(-500.,wp.z)),silt*.92);
 vec3 mood=sunlight*.8+skylight*.62;
 float behind=pow(max(0.,dot(eye,-normalize(vec3(sunDir.x,.05,sunDir.z)))),3.);
 float thin=smoothstep(-.05,.62,level+.35*length(swell));
 vec3 glow=mix(${lit('#1fb3b4')},${lit('#7fae7c')},silt)*thin*(.05+.24*behind*(1.-.5*gold))*(1.-.7*night);
 // Slopes that face the light are paler. Those that lean away are deep.
 vec3 water=(deep*(.9+clamp(dot(tilt,-sunDir.xz)*1.5+level*.42,-.5,.8))+glow)*mood;
 water=water*(1.-through)+bed*lightBelow*through;
 vec3 cream=mix(${lit('#4fd0c9')},${lit('#b8c49a')},silt)*mood*.72;
 water=mix(water,cream,min(.72,milk*(.42+.5*patchwork.b)));
 water*=1.-.72*shade;

 // The sky as the waves see it. Rough water far off tips its mirrors up and
 // reflects the darker blue above the haze. Ripples too small to draw blur the
 // clouds, and the brightest are held back so that they do not glare.
 vec3 ray=reflect(-eye,n);
 ray.y=sqrt(ray.y*ray.y+.006+rough*.4);
 ray=normalize(ray);
 vec3 mirror=textureLod(dome,panel(ray),clamp(2.6+sigma*8.,2.6,4.8)).rgb;
 mirror*=(1.-.32*gale.y)/(1.+.45*max(0.,mirror.r-.25));
 #ifndef COAST_LITE
 vec4 clip=mirrorView*vec4(p.x,0.,p.y,1.);
 vec2 uv=clip.xy/max(.001,clip.w)*.5+.5;
 // Near by, each wave bends the picture. Far off a pixel holds many waves, and
 // they smear it up and down.
 float sway=.12+.88*(1.-smoothstep(9.,62.,len));
 uv+=(n.xz*vec2(.11,.26)+small*.06)*sway;
 vec2 rim=min(uv,1.-uv),smear=vec2(0.,.012+.05*sigma+.02*(1.-sway));
 float soft2=clamp(log2(1.+260.*sigma*sway)-1.,.6,3.2);
 vec4 land=.44*textureLod(reflected,uv,soft2)+.28*(textureLod(reflected,uv+smear,soft2+.7)+textureLod(reflected,uv-smear,soft2+.7));
 mirror=mix(mirror,land.rgb/max(.05,land.a),smoothstep(0.,.08,min(rim.x,rim.y))*reflectOn*land.a);
 #endif

 // Sunlight off the facets: how many of them face halfway between the eye
 // and the sun.
 vec3 h=normalize(eye+sunDir);
 vec2 miss=-h.xz/h.y-tilt;
 float facets=exp(-.5*dot(miss,miss)/rough)/(6.2832*rough);
 float glint=facets*(.02+.98*pow(1.-max(0.,dot(eye,h)),5.))/(4.*max(.12,cosine)*sq(sq(h.y)));
 // Far off, the path of light is made of separate flashes.
 float path=smoothstep(14.,70.,len)*(1.-smoothstep(160.,420.,len))*.85;
 if(glint*path>.002){
   float twinkle=textureLod(waves,p*.61+vec2(.31,-.23)*t,2.).w*textureLod(waves,p*.43-vec2(.19,.27)*t,2.).w*4.;
   glint*=mix(1.,pow(twinkle,9.)*2.1,path);
 }
 vec3 dazzle=min(sunlight*2.5*glint*(1.-.95*gloom),vec3(9.));

 // Foam. As it thins, holes open between the threads of the net.
 foam=clamp(foam*(1.+.35*ragged),0.,1.25);
 float cover=0.;
 vec3 white=vec3(0.);
 if(foam>.03){
   vec2 drift=vec2(.8,.6)*t*.05;
   vec4 f1=look(froth,(p-drift+small*.12)*.19,.19),f2=look(froth,(p-drift).yx*.61+small*.06,.61);
   float net=mix(f1.r,f2.r,.38),soft=.1+.16*smoothstep(12.,90.,len);
   cover=smoothstep(.92-foam*.86-soft,.92-foam*.86+soft,net)*smoothstep(.03,.18,foam);
   cover=max(cover,smoothstep(.93,1.2,foam)*.96);
   float relief=clamp(.68+.44*f2.g+.5*(net-.5),.4,1.12);
   white=(sunlight*(.5+.42*max(0.,dot(n,sunDir)))+skylight*.62)*relief*mix(vec3(.93,.97,.97),${lit('#d8cfae')},silt*.6);
   white+=night*${lit('#6fd0f4', 0.2)}*foam*(.3+.7*net);
 }

 vec3 colour=water*(1.-fresnel)+mirror*fresnel*(1.-.55*shade)+dazzle*(1.-shade);
 colour=mix(colour,white,cover*.95);

 // Rain. Each drop leaves one ring.
 if(storm>.02&&len<34.){
   vec2 grid=mat2(.79,.613,-.613,.79)*p*1.9,cell=floor(grid);
   float seed=fract(52.982*fract(dot(cell,vec2(.0671,.00584)))),clock=t*(1.42+seed)+seed*18.,k=fract(clock);
   vec2 centre=.27+.46*fract(vec2(27.75,71.23)*(seed+floor(clock)*.1176));
   float off=length(fract(grid)-centre)-k*.3;
   colour+=skylight*storm*(1.-smoothstep(.006,.034,abs(off)))*(1.-k)*.8*(1.-smoothstep(12.,34.,len));
 }

 // Air between here and there. It takes the colour of the sky behind.
 float height=smoothstep(8.,158.,cameraPosition.y);
 float haze=mix(1.-exp(-sq(len*mix(.0034,.0025,silt))),smoothstep(330.,1080.,len)*.9,height)*.78;
 if(haze>.004)colour=mix(colour,textureLod(dome,panel(normalize(vec3(-eye.x,.012,-eye.z))),1.5).rgb*vec3(.86,.95,.99),haze);

 // In the last pace of depth the real sand shows through.
 float painted=smoothstep(.3,1.15,bottom);
 float clear=(1.-fresnel)*(1.-cover*.95)*dot(through,vec3(.3,.4,.3))*(1.-painted);
 float alpha=clamp(1.-clear,0.,1.);
 vec3 shown=mix(mirror*fresnel*(1.-.55*shade)+dazzle+(1.-fresnel)*(water*(1.-(1.-painted)*dot(through,vec3(.3,.4,.3)))+(1.-painted)*sunlight*focus*2.2*through*bed),colour,max(painted,cover));
 float edge=smoothstep(-.012,.05,waterDepth+.05*torn);
 if(edge<.004)discard;
 gl_FragColor=vec4(shown*edge,alpha*edge);
}`
