import * as T from 'three'
import { handheld, swatch } from './mesh.js'
import { habitat } from './habitat.js'
import { rng } from './world.js'
import { paving, soil } from './streetArt.js'
const { cos, sin, PI } = Math

// A low-frequency plan gives each lane its colour. A second, metre-scale
// map holds grit, broken edges and small fragments that survive a close camera.
export const rainFilm = { value: 0 }
let grit
function gravel() {
  if (grit) return grit
  const c = document.createElement('canvas'),
    N = 512
  c.width = c.height = N
  const g = c.getContext('2d'),
    R = rng(6318)
  g.fillStyle = '#aaa6a1'
  g.fillRect(0, 0, N, N)
  for (let j = 0; j < 27000; j++) {
    const x = R() * N,
      y = R() * N
    g.fillStyle = R() > 0.47 ? '#ffefcd62' : '#26111e44'
    g.fillRect(x, y, 0.65 + R() * 1.48, 0.6 + R() * 1.26)
  }
  for (let j = 0; j < 530; j++) {
    const x = 6 + R() * (N - 12),
      y = 6 + R() * (N - 12),
      r = 0.48 + R() ** 4 * 4.4
    g.save()
    g.translate(x, y)
    g.rotate(R() * 1.95 - 0.96)
    g.fillStyle = '#40272188'
    g.beginPath()
    g.ellipse(-r * 0.26, r * 0.29, r * 1.27, r * 0.78, 0, 0, PI * 2)
    g.fill()
    g.fillStyle = R() < 0.45 ? '#80635b' : '#dbbc91'
    g.beginPath()
    g.moveTo(-r, 0)
    g.lineTo(-r * 0.45, -r * 0.69)
    g.lineTo(r * 0.61, -0.54 * r)
    g.lineTo(r, r * 0.31)
    g.lineTo(0, r * 0.63)
    g.fill()
    g.fillStyle = '#fff5dbb5'
    g.fillRect(-r * 0.57, -r * 0.54, 1.29 * r, 0.4 * r)
    g.restore()
  }
  grit = new T.CanvasTexture(c)
  grit.wrapS = grit.wrapT = T.RepeatWrapping
  grit.anisotropy = handheld ? 1 : 4
  return grit
}

export function marketWear(g, plan) {
  const R = rng(plan.i * 133)
  const env = habitat(plan.i, !!plan.country)
  // Soft ground contact survives even with real-time shadows disabled.
  function shade(x, z, w, d, c) {
    g.save()
    g.translate(x, z)
    g.scale(w, d)
    const v = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    v.addColorStop(0, c + 'b4')
    v.addColorStop(0.47, c + '66')
    v.addColorStop(1, c + '00')
    g.fillStyle = v
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
  for (const q of [...env.edges, ...env.gardens]) {
    shade(q.x, q.z, 3.6 * q.scale, 3.3 * q.scale, '#231e12')
    for (let k = 0; k < 7; k++) {
      const x = q.x + R() * 6 - 3,
        z = q.z + R() * 6 - 3
      shade(x, z, 0.51 + R(), 0.36 + R(), k % 3 ? '#4b531f' : '#b88a58')
    }
  }
  for (const q of plan.stones ?? []) shade(q.x, q.z, q.w * 0.86, q.d * 0.85, '#341d18')
  for (const q of env.sheds) {
    shade(q.x, q.z + 2 * q.turn, 6, 5, '#ab7142')
    shade(q.x, q.z, 4.7, 3.6, '#271318')
  }
  for (const [x, z] of plan.trees) shade(x, z, 2.83, 2.9, '#33341b')
  for (const q of plan.blocks) {
    shade(q.x, q.z, q.w * 0.84, q.d * 0.89, '#291820')
    for (const k of [-1, 1]) shade(q.x + k * q.w * 0.39, q.z, q.w * 0.31, q.d * 0.7, '#392018')
  }
  for (const q of plan.stops.slice(0, 3)) {
    g.save()
    g.translate(q.x, q.z + 3)
    const shade = g.createRadialGradient(0, 0, 0, 0, 0, 5.6)
    shade.addColorStop(0, '#271b20be')
    shade.addColorStop(0.55, '#37222184')
    shade.addColorStop(1, '#4b281500')
    g.fillStyle = shade
    g.fillRect(-6, -6, 12, 12)
    g.restore()
  }
  for (const [x, z] of plan.trees) {
    if (Math.abs(x) > plan.width || z > plan.depth) continue
    for (let j = 0; j < 15; j++) {
      const a = R() * PI * 2,
        r = R() * 2.4
      g.fillStyle = j % 3 ? '#63342062' : '#fbbc5648'
      g.beginPath()
      g.ellipse(x + r * cos(a), z + r * sin(a), 0.05 + 0.21 * R(), 0.052, a, 0, PI * 2)
      g.fill()
    }
  }
}
// Fitted paving at each stall fades into earth at the outside edge.
// Keep the seams stable in world space as the camera orbits.
export function roadFinish(mat, plan) {
  const dry = [5, 6].includes(plan.i)
  const sites = Array.from({ length: 3 }, (_, j) => {
    const q = plan.stops[j]
    return new T.Vector2(q?.x ?? -750, q ? q.z + 1.26 : -750)
  })
  const hue = paving[plan.i]
  mat.onBeforeCompile = (s) => {
    s.uniforms.rainFilm = rainFilm
    s.uniforms.soil = { value: swatch(dry ? 'clay' : 'sand') }
    s.uniforms.herb = { value: swatch('grass') }
    s.uniforms.gravel = { value: gravel() }
    s.uniforms.yards = { value: sites }
    s.uniforms.stone = { value: new T.Color(hue) }
    s.uniforms.beach = { value: new T.Vector3(...soil[plan.i][2]) }
    s.vertexShader =
      'attribute float shore;varying float strandHeight,inland;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       strandHeight=position.y;
       inland=shore;
    `,
      )
    s.fragmentShader =
      'varying float strandHeight,inland;uniform float rainFilm; uniform sampler2D soil,gravel,herb; uniform vec2 yards[3]; uniform vec3 stone,beach;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
    #include <map_fragment>
    vec2 worldRoad=vMapUv*684.-vec2(342.,180.);
    float yard=50.;
    for(int i=0;i<3;i++){
      vec2 edge=abs(worldRoad-yards[i])-vec2(4.95,4.65);
      yard=min(yard,max(edge.x,edge.y));
    }
    vec3 dust=texture2D(soil,worldRoad*.22).rgb;
    vec3 fleck=texture2D(gravel,worldRoad*.219).rgb;
    vec3 bits=texture2D(gravel,vec2(worldRoad.x*.47+worldRoad.y*.28,worldRoad.y*.47-worldRoad.x*.28)).rgb;
    vec3 broad=texture2D(soil,worldRoad*.039+dust.xy*.31).rgb;
    float fade=1.-smoothstep(.035,.2,length(fwidth(worldRoad)));
    float wear=.5+.38*cos(1.71*worldRoad.x+sin(worldRoad.y*3.3))+.13*sin(worldRoad.y*4.5);
    vec2 v=worldRoad*vec2(1.61,2.78)+.06*(dust.xy-.5)+.09*(fleck.xy-.65);
    float row=floor(v.y);
    v.x+=.44*mod(row,2.)+.12*sin(row*2.53);
    vec2 cell=floor(v);
    float chip=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
    float side=1.-smoothstep(-1.28,.62,yard+.67*(chip-.5)+.42*wear);
    vec2 d=(.5-abs(fract(v)-.5))*vec2(1.,.62);
    float seam=min(d.x,d.y);
    float aa=min(.046,.36*length(fwidth(v)));
    float mortar=smoothstep(.008-aa,.017+aa,seam);
    float bevel=(1.-smoothstep(.021,.058,seam))*sign(fract(v.y)-.5);
    vec3 dressed=stone*(.66+.32*chip+.1*dust.r)*mix(1.,mix(.53,1.+bevel*.19,mortar),fade);
    vec3 earth=diffuseColor.rgb*(.42+.54*dust.r+.35*broad.g)*(.91+.085*wear);
    vec3 blade=texture2D(herb,worldRoad*.28+broad.rg*.07).rgb;
    float green=smoothstep(.69,1.14,diffuseColor.g/max(.018,diffuseColor.r)+.19*(dust.r-.5));
    float stain=texture2D(herb,worldRoad*.065+blade.rg*.1).g;
    float verdure=smoothstep(.08,.36,stain+.14*wear-.12);
    vec3 grass=earth*vec3(.63,.83,.78)*(.62+.58*blade.g+.52*stain);
    grass+=blade*vec3(.46,.49,.38)*(.61+.55*verdure);
    earth=mix(earth*(.83+.17*verdure+.27*stain),grass,green);
    diffuseColor.rgb=mix(earth,dressed,side*.9);
    diffuseColor.rgb*=1.+fade*((fleck-.65)*(.55+wear*.82)+(bits-.65)*.61);
    // The strand. The sea leaves firm wet sand, a line of wrack at the top of
    // its reach, then ripples and loose dry sand that drifts in towards the
    // houses. Creeping plants hold it in patches.
    float swerve=sin(worldRoad.x*.29+worldRoad.y*.17+1.9*sin(worldRoad.y*.13+worldRoad.x*.071));
    float patchy=broad.r+.6*(dust.g-.5);
    float low=1.-smoothstep(1.3,6.4,inland+3.4*(patchy-.62)+1.2*swerve);
    float level=strandHeight+.05*swerve+.16*(broad.r-.6);
    float damp=1.-smoothstep(.2,.74,level);
    float relief=0.;
    if(low>.001){
      float near=1.-smoothstep(.05,.3,length(fwidth(worldRoad)));
      float ribs=sin(dot(worldRoad,vec2(.9,7.3))+2.6*swerve+3.*dust.r);
      vec3 sandColour=beach*vec3(.93,.88,.8)*(.6+.26*dust.r+.34*broad.r);
      sandColour*=1.+.5*(fleck-.67)+.05*ribs*near*(1.-damp);
      // Fine bands lie along each height the water has stood at.
      sandColour*=1.+.06*sin(level*61.+4.*patchy)*(1.-damp)*(1.-smoothstep(1.2,1.33,strandHeight));
      sandColour*=mix(vec3(1.),vec3(.5,.455,.43),damp);
      // Weed and husks, dropped in heaps and gaps at the last high water.
      float heaps=texture2D(soil,worldRoad*vec2(.137,.137)+.61).g+.3*swerve;
      float wrack=(1.-smoothstep(.01,.075,abs(level-.88+.13*(dust.g-.6))-.05*smoothstep(.55,.8,heaps)))*smoothstep(.5,.72,heaps+.35*(bits.g-.6));
      sandColour=mix(sandColour,vec3(.15,.1,.055)*(.5+1.1*bits.r),wrack*.66);
      ${
        dry
          ? ''
          : `float creeper=smoothstep(.6,.74,texture2D(soil,worldRoad*.061+.37).g+.22*swerve+.2*(stain-.4))*smoothstep(.92,1.2,level)*(1.-smoothstep(2.6,5.4,inland));
      sandColour=mix(sandColour,vec3(.1,.2,.05)*(.45+1.5*blade.g),creeper*smoothstep(.06,.3,blade.g+.35*creeper));`
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,sandColour,low);
      float shine=pow(clamp(1.-dot(normalize(vViewPosition),viewMatrix[1].xyz),.0,1.),2.5);
      totalEmissiveRadiance+=low*damp*damp*shine*.34*mix(fogColor,vec3(.35,.6,.85),.35);
      relief=low*near*.007*ribs*(1.-damp);
    }
    // Uneven soil and the joints of the paving take the light too. Relief on
    // anything finer would sparkle as the player walks.
    relief+=(1.-low)*fade*mix(.01*dust.r,.02*mortar,side);
    // The wet lanes darken first. Pooled water catches the sky at a
    // grazing angle. Keep the reflection in the ground pass on mobile.
    float film=rainFilm*(1.-.73*green);
    float splashMask=smoothstep(.35,.51,1.-broad.r*.63-stain*.31+bits.r*.086);
    float sheen=pow(clamp(1.-dot(normalize(vViewPosition),viewMatrix[1].xyz),.0,1.),3.);
    diffuseColor.rgb*=1.-film*vec3(.36,.34,.28);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.61,.72),film*splashMask*(.036+.68*sheen)*(.8+.25*fleck.g));
    `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
    #include <normal_fragment_begin>
    {
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
      vec3 r1=cross(sy,normal),r2=cross(normal,sx);
      float det=dot(sx,r1);
      normal=normalize(abs(det)*normal-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2));
    }`,
        )
  }
}
