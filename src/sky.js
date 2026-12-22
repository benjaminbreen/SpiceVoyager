import * as T from 'three'
// Shared sun direction keeps the reflected light path under the visible disc.
export const atmosphere = `
uniform float time;uniform sampler2D clouds;
uniform vec3 sunDir; uniform float mandovi;
vec2 skyUV(vec3 v) {
  return vec2(atan(v.x,-v.z)*.15915494+.225+time*.00016,clamp(v.y*1.63+.025,0.,1.));
}
// The picture wraps behind the watcher. Measured straight across the join, the
// step looks a whole picture wide, and one column of the sky turns to a blur.
vec3 cloudAt(vec2 uv) {
  vec2 across=dFdx(uv),down=dFdy(uv);
  across.x-=floor(across.x+.5);
  down.x-=floor(down.x+.5);
  return texture2DGradEXT(clouds,uv,across,down).rgb;
}
vec3 skyline(float light, float night, float wet){
  vec3 pearl=mix(vec3(.813,.916,.929),vec3(1.,.54,.33),light);
  pearl=mix(pearl,vec3(.934,.866,.761),mandovi*(1.-light));
  return mix(mix(pearl,vec3(.262,.35,.54),night),vec3(.53,.635,.691),wet*.94);
}
// The skyline is shared with the last band of water, including the
// irregular edge of the inland ridges. The western seaward arc stays open.
vec3 distanceSky(vec3 base, vec3 ray, float gold, float night, float rain) {
  if(mandovi<.5 || ray.y>.19)return base;
  float a=atan(ray.x,-ray.z);
  float openSea=smoothstep(.58,.98,ray.x)*smoothstep(-.4,.04,ray.z);
  float drop=min(.218,max(cameraPosition.y,0.)*.00124);
  float y=ray.y+drop;
  float h=.047+.026*sin(7.*a+sin(11.*a))+.018*sin(17.*a)+.014*cos(23.*a+.9*sin(19.*a));
  float k=.008*sin(46.*a+sin(19.*a))+.003*sin(108.*a)+.0014*cos(253.*a);
  float g=.016+.015*sin(6.*a)+.009*sin(21.*a+.6*cos(19.*a))+.008*cos(38.*a);
  vec3 mist=mix(vec3(.784,.869,.884),vec3(1.,.626,.47),gold);
  vec3 ridge=mix(vec3(.265,.541,.566),vec3(.532,.266,.249),gold);
  float air=(1.-rain*.86)*(1.-night*.91);
  float far=(1.-smoothstep(h+k-.003,h+k+.001,y))*(1.-openSea);
  float near=(1.-smoothstep(g-.002-k*.56,g+.001-k*.56,y))*(1.-openSea);
  vec3 hill=mix(mist,ridge,(.31*far+.29*near)*smoothstep(-.16,.015,y));
  return mix(base,hill,air*(1.-smoothstep(.095,.186,y)));
}
`
// Squall clouds stand in the sky itself, far above the roofs. Each pixel walks
// through the cloud and adds up what the eye would see: soft edges, a dark
// heavy base, lit heads and the glow of lightning inside.
export const SKY_CELLS = 6
export const CLOUD_BASE = 60
export const CLOUD_TOP = 205
// One texture read gives a smooth value in three dimensions: the green channel
// is the red one shifted, so two layers come back together.
export function puffs() {
  const n = 256,
    v = new Uint8Array(n * n),
    data = new Uint8Array(n * n * 4)
  let h = 90217
  for (let i = 0; i < n * n; i++) {
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) ^ (i * 0x9e3779b1)
    v[i] = (h ^ (h >>> 12)) & 255
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = 4 * (y * n + x)
      data[k] = v[y * n + x]
      data[k + 1] = v[((y + 17) & 255) * n + ((x + 37) & 255)]
      data[k + 3] = 255
    }
  const map = new T.DataTexture(data, n, n, T.RGBAFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
export const puffNoise = `
uniform sampler2D puff;
float puffAt(vec3 x){
  vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  vec2 v=texture2D(puff,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg;
  return mix(v.r,v.g,f.z);
}
`
const squallSky =
  puffNoise +
  `
#ifndef CLOUD_STEPS
#define CLOUD_STEPS 12
#endif
uniform vec4 skyCells[${SKY_CELLS}];
uniform vec4 skyWays[${SKY_CELLS}];
uniform float squallClear,cloudSteps;
const float CB=${CLOUD_BASE}.,CT=${CLOUD_TOP}.;
// How much cloud there is at a point, measured from the middle of one cell.
// The head leans the way the wind aloft carries it.
float crease;
float cloudMass(vec3 w,vec4 c,vec4 way,float fine){
  float h=(w.y-CB)/(CT-CB);
  float k=h/mix(.42,1.,c.w);
  vec2 o=w.xz-way.xy*c.z*(.45*h);
  float r=length(o)/(c.z*2.3*mix(.8,1.,c.w));
  if(r>1.1||k>1.15)return 0.;
  // A heap of towers. Each place has its own height, and the rim stays low.
  vec2 u=o+way.w*13.;
  float heads=smoothstep(.22,.8,puffAt(vec3(u*.0195,3.)));
  float top=pow(max(0.,1.-r*r),.5)*(.26+.6*heads+.26*puffAt(vec3(u*.047,7.)));
  // Rounded billows, small ones riding on larger ones, with creases between.
  vec3 q=vec3(u.x,w.y,u.y);
  float n=1.-abs(2.*puffAt(q*.052+3.1)-1.);
  float m=.5;
  if(fine>.5)m=.55*(1.-abs(2.*puffAt(q*.115+7.7)-1.))+.3*(1.-abs(2.*puffAt(q*.25+1.3)-1.))+.15*puffAt(q*.55);
  crease=n*.6+m*.4;
  float d=min((top-k)*2.3,(1.-r)*2.)+.2-.5*n*n-.42*m;
  return clamp(d*5.5,0.,1.)*smoothstep(-.01,.03,h-.025*n+.02*heads)*smoothstep(.02,.3,c.w);
}
vec4 squallSky(vec3 ray,vec3 air,float gold,float night){
  vec4 sum=vec4(0.);
  if(ray.y<.012||squallClear<=0.)return sum;
  vec3 eye=cameraPosition;
  float low=max(0.,(CB-eye.y)/ray.y),high=(CT-eye.y)/ray.y;
  if(high<=0.)return sum;
  vec3 shade=mix(vec3(.33,.41,.53),vec3(.3,.19,.31),gold);
  vec3 slate=mix(vec3(.15,.185,.255),vec3(.17,.115,.18),gold);
  vec3 lit=mix(vec3(1.,.965,.87),vec3(1.,.63,.4),gold);
  float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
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
    // Long strides through clear air, then short ones from just before the edge.
    float n=min(cloudSteps,float(CLOUD_STEPS)),wide=(t1-t0)/max(5.,n*.55),dt=wide*.34;
    vec4 part=vec4(0.);
    float first=0.,t=t0+wide*(.3+.4*dither),gap=0.;
    bool within=false;
    for(int j=0;j<CLOUD_STEPS;j++){
      if(float(j)>=n||t>t1)break;
      vec3 w=vec3(eye+ray*t)-vec3(c.x,0.,c.y);
      if(!within){
        if(cloudMass(w,c,way,0.)<=.0)t+=wide;
        else{within=true;gap=0.;t=max(t0,t-wide*.9);}
        continue;
      }
      float d=cloudMass(w,c,way,1.);
      if(d<=.004){
        gap+=1.;
        t+=dt;
        if(gap>4.)within=false;
        continue;
      }
      gap=0.;
      float fold=crease;
      if(first==0.)first=t;
      // Height within this cloud, so a small one has a sunlit top as well.
      float h=clamp((w.y-CB)/((CT-CB)*mix(.42,1.,c.w)),0.,1.);
      // Light that still reaches this point through the cloud above it.
      float over=part.a>.7?.9:.42*cloudMass(w+sunDir*8.,c,way,0.)+.55*cloudMass(w+sunDir*28.,c,way,0.);
      float sun=exp(-1.9*over)*(.35+.65*smoothstep(.02,.5,h));
      float edge=1.-d;
      vec3 col=mix(slate,shade,smoothstep(.0,.42,h)*.75+.3*edge);
      col=mix(col,shade*1.3,.4*(1.-c.w));
      col=mix(col,lit,sun*smoothstep(.04,.34,h+.12*edge));
      col*=1.12-.5*smoothstep(.3,.82,fold);
      col=mix(col,mix(vec3(.055,.075,.145),vec3(.15,.19,.29),sun*h),night);
      // Lightning is brightest near its own channel.
      col+=way.z*vec3(.7,.78,.98)*(.25+.75*(1.-h));
      float a=1.-exp(-d*dt*.17);
      part.rgb+=(1.-part.a)*a*col;
      part.a+=(1.-part.a)*a;
      t+=dt*(1.+2.*part.a);
      if(part.a>.985)break;
    }
    if(part.a<=.002)continue;
    // Far clouds take on the colour of the air in front of them.
    float far=smoothstep(150.,560.,max(first,t0));
    part.rgb=mix(part.rgb,air*part.a,.62*far);
    sum+=(1.-sum.a)*part;
  }
  return sum*squallClear;
}
`
export const skyFragment =
  `
varying vec3 d;
uniform float grade,storm,dusk,darkness;
uniform sampler2D chop;
` +
  atmosphere +
  squallSky +
  `
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
  vec3 p=normalize(d);
  float y=max(0.,p.y);
  float night=grade==1.?1.:darkness;
  float gold=max(dusk,grade==2.?.46:0.);
  float facing=max(0.,dot(p,sunDir));
  float halo=length(p-sunDir);
  vec2 uv=skyUV(p);
  vec2 wind=vec2(puffAt(vec3(p.xz*17.,time*.004)),puffAt(vec3(p.zx*19.,time*.004+9.)))-.5;
  vec3 layer=cloudAt(uv+.006*wind);
  vec3 bank=cloudAt(vec2(uv.x*2.+.49-.00009*time,clamp(y*4.7+.09,.0,1.)));
  vec3 wisps=cloudAt(vec2(uv.x-.19+.00024*time,clamp(y*.96,.0,1.)));
  float veil=wisps.b*smoothstep(.06,.4,y);
  float edge=layer.r;
  float shade=smoothstep(.087,.93,layer.g);
  vec3 top=mix(vec3(.07,.287,.541),vec3(.249,.156,.352),gold);
  vec3 mid=mix(vec3(.182,.594,.804),vec3(.864,.358,.32),gold);
  vec3 horizon=skyline(gold,night,storm);
  vec3 col=mix(mid,top,smoothstep(.09,.72,y));
  col+=vec3(.48,.28,.17)*veil*.31;
  col=mix(col,mix(vec3(.265,.34,.539),vec3(.018,.043,.14),smoothstep(0.,.54,y)),night);
  vec2 stars=p.xz/(y+.17)*118.;
  float sparkle=hash(floor(stars));
  col+=night*vec3(.76,.9,1.)*smoothstep(.976,1.,sparkle)*(1.-smoothstep(.025,.28,length(fract(stars)-.5)))*smoothstep(.06,.4,y);
  vec3 shadow=mix(vec3(.40,.59,.755),vec3(.27,.156,.324),gold);
  vec3 lit=mix(vec3(1.,.958,.804),vec3(1.,.611,.346),gold);
  vec3 cumulus=mix(shadow,lit,shade);
  cumulus+=pow(facing,8.)*vec3(.39,.223,.127)*(.46+shade);
  float silver=4.*edge*(1.-edge);
  cumulus+=silver*vec3(.39,.32,.206)*(.37+pow(facing,4.));
  cumulus=mix(cumulus,vec3(.079,.116,.245)+shade*vec3(.23,.269,.32),night);
  col=mix(col,lit,.18*wisps.r*smoothstep(.22,.68,y)*(1.-night));
  col=mix(col,cumulus,edge*smoothstep(.014,.086,y)*(1.-smoothstep(.44,.68,y)));
  vec3 distant=mix(shadow*.85,lit,.39+.54*bank.g);
  col=mix(col,distant,.77*bank.r*smoothstep(.0,.049,y)*(1.-smoothstep(.1,.19,y))*(1.-night));
  vec3 flare=mix(vec3(1.,.771,.397),vec3(.61,.706,1.),night);
  float h=exp(-halo*4.3)+.46*exp(-halo*11.);
  col+=flare*h*(.69-.46*edge);
  col=mix(col,mix(vec3(.54,.58,.706),vec3(.087,.14,.265),smoothstep(.01,.51,y))*(.74+.44*shade),storm*.89);
  col=mix(horizon,col,smoothstep(-.003,.068,y));
  float disc=mix(.041,.027,night);
  col+=flare*(1.-smoothstep(disc-.002,disc+.002,halo))*(1.-.92*storm)*1.27;
  col+=flare*(.19*exp(-abs(p.y-sunDir.y)*69.)+.64*exp(-halo*24.))*pow(facing,14.)*(1.-storm);
  vec4 squall=squallSky(p,mix(horizon,vec3(.46,.53,.6)*(1.-.75*night),storm*.6),gold,night);
  col=mix(col*(1.-squall.a)+squall.rgb,col,1.-smoothstep(.0,.05,y));
  col=distanceSky(col,p,gold,night,storm);
  col+=.0035*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(col,1.);
}
`
