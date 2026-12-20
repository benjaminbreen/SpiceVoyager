// Shared sun direction keeps the reflected light path under the visible disc.
export const atmosphere = `
uniform float time;uniform sampler2D clouds;
uniform vec3 sunDir; uniform float mandovi;
vec2 skyUV(vec3 v) {
  return vec2(atan(v.x,-v.z)*.15915494+.225+time*.00087,clamp(v.y*1.63+.025,0.,1.));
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
export const skyFragment =
  `
varying vec3 d;
uniform float grade,storm,dusk,darkness;
uniform sampler2D chop;
` +
  atmosphere +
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
  vec2 wind=texture2D(chop,p.xz*.41+vec2(time*.0007,0.)).rg-.5;
  vec3 layer=texture2D(clouds,uv+.006*wind).rgb;
  vec3 bank=texture2D(clouds,vec2(uv.x*2.+.49-.00054*time,clamp(y*4.7+.09,.0,1.))).rgb;
  vec3 wisps=texture2D(clouds,vec2(uv.x-.19+.0013*time,clamp(y*.96,.0,1.))).rgb;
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
  col=distanceSky(col,p,gold,night,storm);
  col+=.0035*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(col,1.);
}
`
