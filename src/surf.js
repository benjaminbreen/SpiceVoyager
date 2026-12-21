import { tideShader, swellField } from './tide.js'
import { atmosphere } from './sky.js'
import * as T from 'three'
import { rng } from './world.js'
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
export const surf =
  atmosphere +
  tideShader +
  swellField +
  `
uniform vec2 track[8];
uniform float grade,velocity,reflectOn,storm,dusk,darkness;
uniform sampler2D shores,chop,reflected,rocks;
uniform mat4 mirrorView;
uniform vec4 tenders[5];
uniform vec2 sizeHull;
uniform float sediment,portBank;
uniform vec4 sandbar;
uniform vec4 hull,boxSea,swimmer,splashes[6],cetacean;
uniform vec4 squallCells[3];
uniform vec2 squallDirs[3];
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
varying vec3 wp,gradient;
float sq(float a){return a*a;}
void main(){
 vec2 p=wp.xz;
 vec3 eye=cameraPosition-wp;
 float len=length(eye);eye/=len;
 float distFade=.33+.67*(1.-smoothstep(9.,128.,len));
 float t=time;
 float depth=(191.-texture2D(shores,(p-boxSea.xy)/boxSea.zw).r*255.)/7.;
 vec2 wind=mat2(.8,-.6,.6,.8)*p;
 wind+=.18*sin(wind.yx*.71+t*.43)+.087*sin(p*1.6+t*.68);
 vec4 flow=texture2D(chop,wind*vec2(.038,.085)-t*vec2(.024,.009));
 vec4 lace=texture2D(chop,p.yx*vec2(.094,-.136)+t*vec2(.016,-.037)+flow.rg*.021);
 vec4 shoal=texture2D(chop,p*.008+flow.rg*.008);
 // Wind combs short ridges across the longer, crossing swell.
 vec4 blades=texture2D(chop,wind*vec2(.018,.154)-vec2(.009,.063)*t+.016*flow.gb);
 // Interrupt the fine wind streaks where two swells run across one another.
 float gust=smoothstep(.12,.81,shoal.b*.78+.22*flow.b);
 vec2 slopes=(flow.rg-.5)*.16+(lace.gr-.5)*.102+vec2(.6,.8)*(blades.g-.5)*(.075+.066*gust);
 #ifndef COAST_LITE
 vec4 chop2=texture2D(chop,wind*vec2(.251,.17)-vec2(.052,-.018)*t);
 slopes+=(chop2.rg-.5)*.092;
 #endif
 vec2 rel=p-hull.xy;float aft=-dot(rel,hull.zw);
 float side=abs(dot(rel,vec2(hull.w,-hull.z)));
 float speed=smoothstep(.2,10.,velocity);
 float froth=.7*lace.b+.3*flow.b;
 float broken=(flow.b-.5)*.95+(lace.b-.5)*.53;
 float offset=side;
 float along=max(0.,aft);
 if(speed>.001&&dot(rel,rel)<900.){
   float d2=1e4;
   for(int j=0;j<7;j++){
     vec2 ab=track[j+1]-track[j],ap=p-track[j];
     float u=clamp(dot(ap,ab)/max(dot(ab,ab),.01),0.,1.);
     vec2 gap=ap-u*ab;
     float d=dot(gap,gap);
     if(d<d2){d2=d;along=(float(j)+u)*4.;}
   }
   offset=sqrt(d2);
 }
 // Bow wave splits into a feathered V. Use arclength along the old
 // track so its inner turbulence follows a turn instead of pivoting.
 float trail=smoothstep(.06,2.1,along)*(1.-smoothstep(12.,27.,along))*speed*(1.-smoothstep(23.,29.9,length(rel)));
 float fan=offset-.91*sizeHull.x-.292*along+broken*(.42+.076*along);
 float crest=1.-smoothstep(.07,.52+.023*along,abs(fan));
 float frothBand=1.-smoothstep(.18,1.15+.168*along,offset+broken*.75);
 float thread=1.-smoothstep(.014,.23,abs(fan+.57+.071*along+.34*broken));
 float boil=sin(1.94*along-2.65*offset-4.05*t+flow.b*9.+blades.b*6.);
 float turbulent=frothBand*(.65+.14*boil+.47*broken+.12*lace.a)*smoothstep(2.6,5.3,along);
 float foamBreak=smoothstep(.18,.73,froth+.14*boil);
 float wake=trail*(crest*(.22+.46*blades.b)*(.52+.6*foamBreak)+.262*thread+turbulent*.92);
 float keel=length(vec2(side,aft*.315)/sizeHull);
 float bow=(1.-smoothstep(.04,.47,abs(keel-1.09+broken*.24)))*(.12+speed);
 bow*=mix(.67,1.,smoothstep(.3,1.,sizeHull.x))*(1.-.68*smoothstep(.51,3.12,aft));
 float contacts=0.;
 // Moorings disturb the surface even when the player is ashore.
 for(int k=0;k<5;k++){
   vec4 craft=tenders[k];
   vec2 deltaP=p-craft.xy;
   float beam=length(craft.zw);
   if(beam>.01&&dot(deltaP,deltaP)<324.){
     vec2 axis=craft.zw/beam;
     float back=-dot(deltaP,axis), across=abs(dot(deltaP,vec2(axis.y,-axis.x)));
     float distanceHull=length(vec2(across/min(1.,beam),back*.366));
     contacts=max(contacts,(1.-smoothstep(.48,1.65,distanceHull))*.63);
     float band=distanceHull+.104*broken+.061*sin(t*3.+back*2.);
     bow+=.34*(1.-smoothstep(.013,.18,abs(band-1.08)))*(.42+lace.b);
     if(beam>1.4){
       float wash=smoothstep(.12,2.,back)*(1.-smoothstep(6.,16.,back));
       float wave=across-.71-back*.29+.58*broken;
       wake+=wash*(1.-smoothstep(.0,.54,abs(wave))+.28*foamBreak*(1.-smoothstep(.3,1.9,across)));
     }
   }
 }
 slopes+=trail*sign(dot(rel,vec2(hull.w,-hull.z)))*vec2(hull.w,-hull.z)*(.19*sin(fan*5.)*crest+.11*thread);
 vec2 toWhale=p-cetacean.xy;
 if(cetacean.w>.5 && dot(toWhale,toWhale)<42.){
    vec2 axis=vec2(sin(cetacean.z),cos(cetacean.z));
    float nose=dot(toWhale,axis);
    float flank=abs(dot(toWhale,vec2(-axis.y,axis.x)));
    float edge=length(vec2(flank,nose*.315));
    float boilLine=1.-smoothstep(.05,.51,abs(edge-1.15+.29*broken));
    wake+=boilLine*(.41+.43*lace.b)+.25*(1.-smoothstep(.005,.19,abs(edge-1.86+.17*broken)));
    slopes+=toWhale*.065*boilLine;
 }
 float nearCoast=1.-smoothstep(.45,8.2,depth);
 // The nine district shores have a short dry slope above a gently
 // shelving intertidal apron. Match the rendered sand at the waterline.
 float stillDepth=mix(depth*.24,.32*(depth-.97),portBank);
 float waterDepth=stillDepth+wp.y;
 float thickness=max(0.,waterDepth);
 float phase=crestPhase(p,t,depth);
 float shoreWave=sin(phase);
 float rush=0.;
 vec2 contact=p-swimmer.xy;
 float reach=length(contact);
 if(reach<12.){
    float swell=smoothstep(.0,.36,swimmer.z);
    float rad=mix(.19,.36,swell);
    float front=reach-rad+broken*.22;
    rush=(.21+.71*lace.b)*swell*(1.-smoothstep(.01,.22,abs(front)))*(.42+.48*smoothstep(0.,4.,swimmer.w));
    for(int j=0;j<6;j++){
      vec4 pulse=splashes[j];
      float age=t-pulse.z;
      if(pulse.w<=0. || age<0. || age>1.55)continue;
      vec2 q=p-pulse.xy;
      float r=length(q);
      float spread=.075+age*(1.91-.47*age)*(.76+.36*pulse.w);
      float gap=r-spread+.116*broken;
      float force=pulse.w*(1.-smoothstep(.0,1.55,age));
      float arc=1.-smoothstep(.0,.12+.11*age,abs(gap));
      float ridge=arc+.52*(1.-smoothstep(.01,.085,abs(gap+.19)));
      slopes+=q/max(r,.01)*force*ridge*(.16*sin(gap*24.)+.058);
      rush+=force*(ridge*.43+(1.-smoothstep(.0,.39,r))*(1.-smoothstep(.0,.5,age)));
    }
 }
 // Reconstruct specular normals in world space. A moving mesh can
 // interpolate height, but interpolating the short ridges causes shimmer.
 vec2 waveSlope=gradient.xz;
 float level=wp.y;
 #ifndef COAST_LITE
 vec3 surface=waveField(p,time,length(eye.xz)*len)*amplitude(wp.z,depth,storm);
 float wet=smoothstep(3.,10.,depth);
 waveSlope=mix(waveSlope,-surface.xz,wet);
 level=mix(wp.y,surface.y,wet);
 #endif
 float high=smoothstep(22.,119.,cameraPosition.y);
 float river=max(sediment,step(500.,wp.z));
 float delta=1.-step(-500.,wp.z);
 vec3 n=normalize(vec3(waveSlope.x,1.,waveSlope.y)+vec3(slopes.x,0.,slopes.y)*distFade*(.94+storm*.82+wake*.57));
 n=normalize(mix(n,vec3((flow.r-.5)*.17,1.,(blades.g-.5)*.23),high));
 vec3 ray=reflect(-eye,n);
 float viewCos=clamp(dot(eye,n),0.,1.);
 float fres=.026+.91*sq(sq(1.-viewCos))*(1.-viewCos);
 float night=grade==1.?1.:darkness;
 float gold=grade==2.?max(.47,dusk):dusk;
 vec2 current=vec2(p.x+.17*p.y,p.y+2.6*sin(.052*p.x)+shoal.b*2.7);
 vec4 run=texture2D(chop,current*vec2(.0039,.027)+vec2(.009,-.001)*t);
 vec4 facets=texture2D(chop,current*vec2(.021,.127)+t*vec2(.032,.012));
 float streaks=run.b*.59+shoal.b*.41;
 // Clear sand, seagrass, an opal shelf, then open water. Look through
 // a longer column on grazing rays. The delta carries more sediment.
 float sand=max(0.,depth+(shoal.b-.5)*4.8+broken*.47);
 float column=sand*(1.14-.34*viewCos);
 vec3 bed=mix(vec3(.88,.842,.625),vec3(.17,.812,.727),smoothstep(.0,4.7,column));
 float reef=smoothstep(.51,.69,streaks+.22*(lace.b-.52))*smoothstep(1.7,5.,depth)*(1.-smoothstep(8.,17.,depth));
 bed=mix(bed,vec3(.08,.446,.387),reef*.72);
 float caustic=smoothstep(.31,.94,flow.a*.72+lace.a*.54);
 float glimmer=caustic*(.6+.54*blades.b);
 bed+=glimmer*vec3(.245,.21,.164)*smoothstep(.09,.7,thickness);
 vec3 shelf=mix(vec3(.021,.599,.594),vec3(.018,.342,.459),smoothstep(5.,16.,column));
 vec3 sea=mix(vec3(.029,.329,.492),vec3(.012,.16,.329),.24+.68*streaks);
 vec3 water=mix(mix(bed,shelf,smoothstep(1.4,10.,column)),sea,smoothstep(7.,24.,column));
 // A long ground swell carries light through its thin crest. Shadow the
 // back of the wave with its actual normal, not with the noise texture.
 float ridgeHeight=level/(1.+storm*.63);
 float lip=smoothstep(.02,.62,ridgeHeight+broken*.044);
 float lightFace=dot(n.xz,normalize(sunDir.xz));
 float peak=smoothstep(.13,.68,ridgeHeight+.68*lightFace);
 float deep=smoothstep(3.,17.,sand);
 float basin=smoothstep(1.,24.,column);
 vec3 silt=mix(vec3(.231,.557,.448),vec3(.053,.276,.324),basin);
 silt+=vec3(.151,.168,.122)*(streaks-.39)+.043*(facets.b-.49);
 silt*=1.-.43*(1.-smoothstep(.1,4.8,depth));
 vec3 indus=mix(vec3(.58,.585,.394),vec3(.076,.324,.351),smoothstep(1.,17.,column));
 indus+=vec3(.196,.132,.057)*(run.b-.37);
 water=mix(water,silt,.89*river);
 water=mix(water,indus,delta*(1.-.54*deep));
 water*=clamp(1.+lightFace*.71+.19*ridgeHeight,.54,1.27);
 water+=vec3(.019,.237,.193)*(.41*lip+peak)*(.35+.65*deep)*(1.-river*.63);
 water+=vec3(.009,.037,.05)*(blades.b-.5);
 vec2 gale=squallShade(wp.xz);
 water*=mix(vec3(1.),vec3(.48,.69,.79),max(storm,.9*gale.x));
 // Wind on the water: a darker, close ripple ahead of the rain.
 water*=1.-gale.y*(.16+.1*sin(dot(wp.xz,vec2(1.7,2.3))+time*3.));
 water=mix(water,water*vec3(.73,.5,.69)+vec3(.048,.018,.049),gold*.94);
 water=mix(water,water*vec3(.135,.236,.34)+vec3(.008,.014,.047),night);
 vec3 sky=skyline(gold,night,storm);
 // Use the same cloud bearings as the sky, with a softer horizon
 // and a little more blue at low angles to retain the water's colour.
 float elevation=max(ray.y,0.);
 vec3 skyTint=mix(vec3(.20,.568,.814),vec3(.089,.281,.548),smoothstep(.14,.83,elevation));
 skyTint=mix(skyTint,vec3(.57,.343,.348),gold);
 skyTint=mix(skyTint,vec3(.057,.095,.207),night);
 skyTint=mix(skyTint,vec3(.227,.352,.45),storm*.84);
 vec3 reflection=mix(sky*vec3(.69,.858,.965),skyTint,smoothstep(-.02,.335,elevation));
 vec3 cloud=texture2D(clouds,skyUV(vec3(ray.x,elevation,ray.z)),.8).rgb;
 reflection=mix(reflection,sky*(.54+.55*cloud.g),cloud.r*.69*smoothstep(.015,.085,elevation));
 // A ray on the back face of a crest sees blue water.
 reflection=mix(reflection,water*vec3(.86,.94,1.06),.74*(1.-smoothstep(-.105,.035,ray.y)));
 #ifndef COAST_LITE
 vec4 clip=mirrorView*vec4(p.x,0.,p.y,1.);
 vec2 uv=clip.xy/max(.001,clip.w)*.5+.5;
 float blur=1.-smoothstep(13.,91.,len);
 uv+=(n.xz*vec2(.122,.231)+slopes*.083)*(.28+.72*blur);
 vec2 edge=min(uv,1.-uv);
 float fade=smoothstep(.0,.1,min(edge.x,edge.y))*reflectOn;
 vec4 mirror=texture2D(reflected,uv);
 vec3 shoreLight=sRGBTransferOETF(vec4(mirror.rgb/max(.05,mirror.a),1.)).rgb;
 reflection=mix(reflection,shoreLight*vec3(.81,.913,.975),fade*mirror.a*.84);
 #endif
 float glass=1.-smoothstep(.03,1.39,thickness);
 float facing=clamp(dot(ray,sunDir),0.,1.);
 float lane=pow(max(0.,dot(normalize(-eye.xz+.00001),normalize(sunDir.xz))),32.);
 float polish=mix(870.,135.,smoothstep(9.,104.,len));
 float roughness=clamp(length(fwidth(n))*.73,.0,1.);
 float filtered=polish/(1.+polish*.24*roughness*roughness);
 float sun=facing;
 float reflectivity=clamp(.046+fres*.79+.056*glass+.032*storm,0.,.866);
 vec3 col=mix(water,reflection,reflectivity);
 vec3 sunCol=mix(mix(vec3(1.,.923,.741),vec3(1.,.549,.217),gold),vec3(.45,.692,1.),night);
 float flash=smoothstep(.704,.89,facets.r*.55+run.g*.29+facets.b*.27);
 float glitter=pow(sun,filtered)*sqrt(filtered/polish);
 col+=sunCol*(1.-storm*.92)*(.93-night*.38)*(
   (1.-high)*(.135*pow(sun,19.)+2.37*glitter+lane*(.018+.134*lip))+
   flash*(.23*high+.47*lane+.19*peak));
 float shade=max(contacts,(1.-smoothstep(.34,1.77,keel))*.64);
 col*=1.-shade;
 // A thin advancing tongue, the broken lace left behind it and a second spilling crest.
 vec4 fizz=texture2D(chop,p*vec2(.41,.59)+.027*flow.gr+.018*lace.rg+vec2(.028,-.023)*t);
 float tongue=.22*sin(dot(p,vec2(.79,.48))+.81*sin(p.y*.85-t*.35)+.41*t)*sin(.92*p.y-1.26*p.x+.31*t);
 float edgeDepth=waterDepth+.28*broken+.104*(fizz.b-.5)+tongue*.61;
 float draining=.58+.35*cos(phase+.66);
 float lipFoam=(1.-smoothstep(.018,.183,abs(edgeDepth-.08)))*(.28+.38*fizz.a+.51*fizz.b+.23*lace.b);
 float backwash=(1.-smoothstep(.08,.61,edgeDepth))*draining*(.32+.49*flow.b);
 float spilling=shoreWave+.48*broken;
 float roller=smoothstep(.59,1.16,spilling)*nearCoast*smoothstep(.04,.34,thickness);
 float curl=shoreWave+.31*broken+.44*cos(phase)+.14*(lace.b-.5);
 float spill=smoothstep(.73,1.19,curl)*smoothstep(.08,.64,thickness)*nearCoast;
 float bubble=smoothstep(.12,.71,.48*flow.b+.34*fizz.b+.55*lace.a);
 float fringe=smoothstep(.28,.77,spilling)*smoothstep(.36,.89,cos(phase))*nearCoast;
 float laceEdge=1.-smoothstep(.018,.113,abs(edgeDepth-.16-.041*lace.g));
 float foam=lipFoam+backwash+roller*1.15+wake+bow*.88+rush;
 vec2 shoals=texture2D(rocks,(p-vec2(.0,945.*step(500.,p.y))+256.5)/512.).rg;
 float bar=mix(shoals.r,shoals.g,step(500.,p.y));
 float ridge=bar+broken*.19-.034*shoreWave;
 float breakers=smoothstep(.33,.55,ridge)*(1.-smoothstep(.55,.72,ridge));
 breakers*=.09+.91*smoothstep(.24,.72,run.r*.46+flow.b*.39+lace.b*.24);
 col=mix(col,vec3(.186,.619,.604)*(.91-.56*night),smoothstep(.04,.48,bar)*.56);
 col*=1.-.48*smoothstep(.50,.78,bar);
 foam+=breakers*(.19+.69*fizz.b+.49*lace.a);
 float cellular=.17*max(lace.a,flow.a)+.83*blades.b;
 float textureFoam=.32*froth+.36*fizz.b+.25*cellular+.21*fizz.b;
 float white=smoothstep(.53,1.08,foam*(.27+.77*textureFoam)+.53*(textureFoam-.24))*smoothstep(.0,.35,foam);
 white+=breakers*.22+.26*lipFoam+.25*roller*fizz.a+.37*rush;
 white+=spill*(.29+.69*bubble)+.16*nearCoast*lace.a*draining;
 white+=.22*laceEdge*draining+.43*fringe*(.21+fizz.a)+(.36*crest*foamBreak+.22*thread)*trail*(.17+.56*lace.b);
 white+=trail*frothBand*(.08+.23*flow.b)*smoothstep(1.1,3.4,along);
 white*=.78+.21*fizz.b+.12*fizz.a;
 white+=.29*nearCoast*draining*smoothstep(.31,.86,fizz.a+.28*fizz.b)*smoothstep(.14,.51,lace.b);
 col+=vec3(.028,.15,.123)*roller+vec3(.09,.16,.14)*rush;
 col*=1.-.21*smoothstep(.0,.1,swimmer.z)*(1.-smoothstep(.1,.91,reach));
 // The wind peels foam off the steep upper part of a wave. Use a
 // softer footprint in the distance so narrow white crests don't flicker.
 float pressure=ridgeHeight+.47*dot(waveSlope,vec2(.72,.69))+.11*storm+.03*gale.x;
 float scallop=broken*.29+(facets.b-.5)*.21;
 float aa=min(.19,fwidth(pressure)*.65);
 float lifting=smoothstep(.36-aa,.57+aa,pressure+scallop);
 float curling=smoothstep(.034,.156,length(waveSlope)+.17*scallop);
 float fringeFoam=smoothstep(.25,.62,.31*flow.b+.45*lace.b+.37*fizz.b+.46*scallop);
 float whitecaps=lifting*curling*(.18+.74*fringeFoam)*(1.-high)*smoothstep(2.,10.,depth);
 white+=whitecaps*(.72+.25*storm+.45*gale.y);
 col+=vec3(.045,.152,.135)*lifting*(1.-.77*night)*(1.-.46*river);
 float spark=smoothstep(.64,.91,blades.r*.41+facets.g*.33+lace.g*.31);
 col+=sunCol*spark*(.12+.27*lip)*(.44+.56*fres)*(1.-max(storm,gale.x))*(1.-.82*night)*(1.-high);
 vec3 frothColor=mix(mix(vec3(.98,.998,.946),vec3(1.,.784,.684),gold),vec3(.46,.662,.795),night);
 vec3 scatter=mix(vec3(.021,.228,.205),vec3(.021,.354,.478),night);
 col+=scatter*(foam*.38+trail*.21*flow.b)*(1.-white*.48)*(1.-.65*river);
 if(sandbar.y>0.&&abs(wp.z-sandbar.z)<32.){
   float rim=min(2.5,max(0.,abs(wp.x-sandbar.x)-9.)*.32);
   float bankDepth=sandbar.y-rim+max(0.,abs(wp.z-sandbar.z)-6.)*.58;
   float shoal=(1.-smoothstep(4.,11.,bankDepth))*smoothstep(.05,1.85,rim);
   float surfLip=smoothstep(.22,.91,sin(wp.z*.94-time*1.57+cellular*3.+1.7*sin(wp.x*.28)+.5*sin(wp.x*.92)));
   surfLip*=smoothstep(.23,.79,lace.g*.48+facets.g*.33+fizz.a*.54);
   col=mix(col,vec3(.048,.438,.402)*(.95-.7*night),shoal*(.72+.2*cellular));
   white+=shoal*surfLip*(.16+.47*fringeFoam);
 }
 if(sandbar.w>0.){
   float beach=(1.-smoothstep(1.,7.,abs(wp.z+51.)))*sandbar.w;
   white+=beach*smoothstep(-.35,.84,cos(wp.z*1.83-time*2.4+cellular*2.))*(.48+.61*fringeFoam);
 }
 col=mix(col,frothColor,min(1.,white)*(.96-.16*trail));
 col+=night*vec3(.012,.208,.28)*(.28*foam+.54*whitecaps)*(.35+.65*cellular);
 col*=1.-.41*shade;
 if(storm>.02){
   vec2 rain=mat2(.79,.613,-.613,.79)*p*1.68;
   vec2 cell=floor(rain);
   float seed=fract(52.982*fract(dot(cell,vec2(.0671,.00584))));
   float clock=time*(1.42+seed)+seed*18.;
   vec2 center=.27+.46*fract(vec2(27.75,71.23)*(seed+floor(clock)*.1176));
   float k=fract(clock);
   float drop=abs(length(fract(rain)-center)-k*.27);
   float ring=(1.-smoothstep(.004,.028,drop))*(1.-k);
   col+=storm*ring*.29*(1.-smoothstep(10.,32.,len));
 }
 float overview=smoothstep(8.,158.,cameraPosition.y);
 float mist=smoothstep(46.+river*56.,282.+river*87.,len);
 float edgeFog=smoothstep(207.,668.,len);
 vec3 horizon=distanceSky(sky,-eye,gold,night,storm);
 float haze=mix(mist,mix(smoothstep(352.,1030.,len)*.84,edgeFog,river),overview);
 float horizonMist=smoothstep(115.,264.,len)*(1.-overview);
 col=mix(col,horizon*vec3(.58,.86,.94),.47*horizonMist);
 vec3 horizonLight=horizon*mix(vec3(.604,.828,.932),vec3(.86,.918,.965),storm);
 col=mix(col,horizonLight,.79*haze);
 // The submerged legs and sand below the sheet of water stay visible in the shallows.
 float opacity=mix(.21,.995,smoothstep(.0,1.71-river*.84,thickness));
 opacity=max(opacity,smoothstep(.55,1.14,thickness));
 opacity=mix(opacity,1.,clamp(white+fres+.32*glimmer+2.*pow(sun,polish),0.,1.));
 float coverage=smoothstep(-.029,.134,waterDepth+.12*broken+.041*fizz.a+.28*tongue);
 if(coverage<.005)discard;
 gl_FragColor=vec4(col,opacity*coverage);
}`
