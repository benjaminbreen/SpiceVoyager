import * as T from 'three'
import { handheld } from './mesh.js'

// The picture is drawn with more range than a screen can show, so sunlit sand,
// white walls and glitter keep their form. One curve brings it back to the
// screen. Colours below the knee are left as they are. Above it brightness
// closes slowly on white.
const curve = (name, knee) => `
vec3 ${name}(vec3 c){
  return min(c,${knee})+${(1 - knee).toFixed(3)}*(1.-exp(-max(c-${knee},0.)/${(1 - knee).toFixed(3)}));
}
`
const KNEE = 0.56
// Phones and Light quality draw straight to the screen and use the same curve.
export const screenCurve = T.CustomToneMapping
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  curve('CustomToneMapping', KNEE),
)

// Haze takes light from the sun, so the air is brighter on that side. It lies
// low, and hills stand up out of it.
T.ShaderChunk.lights_pars_begin = '#define SUNLIT\n' + T.ShaderChunk.lights_pars_begin
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  float fogFactor = 1. - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  vec3 haze = fogColor;
  #ifdef SUNLIT
  #if NUM_DIR_LIGHTS > 0
    float sunward = max( 0., - dot( normalize( vViewPosition ), directionalLights[ 0 ].direction ) );
    haze += fogColor * directionalLights[ 0 ].color * .09 * pow( sunward, 5. );
    fogFactor *= 1. - .4 * smoothstep( 12., 95., cameraPosition.y - dot( vViewPosition, viewMatrix[ 1 ].xyz ) );
  #endif
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, haze, fogFactor );
#endif`

// Game shaders paint in display colours, and may go past white for the sun and
// its glitter. Standard materials already produce linear light for render
// targets. Decode the painted ones in the same pass.
const linear = { value: false }
export class PaintedMaterial extends T.ShaderMaterial {
  constructor(options) {
    super(options)
    this.uniforms.linearFrame = linear
    this.fragmentShader =
      'uniform bool linearFrame;\n' +
      curve('paintedCurve', 0.78) +
      this.fragmentShader.replace(/void\s+main\s*\(\s*\)/, 'void paint()') +
      `
void main(){
  paint();
  if(linearFrame)gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  else gl_FragColor.rgb=paintedCurve(gl_FragColor.rgb);
}`
  }
}

// The sky and the sea are worked out in light rather than in paint, so they
// hand over linear values and only need the curve when they draw to the screen.
export class LightMaterial extends T.ShaderMaterial {
  constructor(options) {
    super(options)
    this.uniforms.linearFrame = linear
    this.fragmentShader =
      'uniform bool linearFrame;\n' +
      curve('screenCurve', KNEE) +
      this.fragmentShader.replace(/void\s+main\s*\(\s*\)/, 'void shine()') +
      `
void main(){
  shine();
  if(linearFrame)return;
  float cover=1.;
  #ifdef PREMULTIPLIED_ALPHA
  cover=max(gl_FragColor.a,.002);
  #endif
  gl_FragColor=vec4(sRGBTransferOETF(vec4(screenCurve(gl_FragColor.rgb/cover),1.)).rgb*cover,gl_FragColor.a);
}`
  }
}
// Draw a scene into a picture of its own, in light rather than in paint, such
// as the roof of a cave seen in still water.
export function inLight(renderer, target, scene, camera) {
  const was = linear.value,
    to = renderer.getRenderTarget(),
    reset = renderer.info.autoReset
  linear.value = true
  renderer.info.autoReset = false
  renderer.setRenderTarget(target)
  renderer.clear()
  renderer.render(scene, camera)
  renderer.setRenderTarget(to)
  linear.value = was
  renderer.info.autoReset = reset
}
// Let part of a surface melt away, by an amount from 0 to 1. Four samples in
// each pixel make a smooth fade, and a little noise hides the steps between
// them. Phones have one sample, and make do with the noise.
export const dissolve = (amount) => `{
  float seen=${amount},grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  ${
    handheld
      ? 'if(seen<=grain)discard;'
      : 'diffuseColor.a*=clamp(seen*1.25-.125+(grain-.5)*.25,0.,1.);if(diffuseColor.a<.03)discard;'
  }
}`
// A display colour as a linear light value for a shader.
export const lit = (colour, gain = 1) => {
  const c = new T.Color(colour)
  return `vec3(${[c.r, c.g, c.b].map((v) => (v * gain).toFixed(4)).join(',')})`
}

const vertexShader = 'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}'
const depthReader = `
varying vec2 tex;
uniform sampler2D depth;
uniform vec2 pixel, clipRange;
float distanceAt(vec2 p){
  float d=texture2D(depth,p).x;
  return clipRange.x/(1.-d*(1.-clipRange.x/clipRange.y));
}
`
// Half resolution: how much sky each point can see (R), how much of the ray in
// front of it is in sunlight (G), and how far off it is (B). The last pass
// spreads the four by four pattern of samples and keeps to the same surface.
const air =
  depthReader +
  `
uniform highp sampler2DShadow sunMap;
uniform mat3 direction;
uniform vec3 origin;
uniform float focus, scattering;
// Integrate both directions of the horizon in each slice. On a tilted
// surface the two slopes cancel. Reject foreground silhouettes far away
// from the surface being shaded.
float slice(vec2 dir,float z,float reach){
  vec2 offset=dir*reach*pixel;
  vec2 dz=z-vec2(distanceAt(tex+offset),distanceAt(tex-offset));
  float radius=max(.0001,z*reach*pixel.y*focus);
  vec2 w=1.-smoothstep(2.2,8.,abs(dz)/radius);
  vec2 s=dz*inversesqrt(dz*dz+radius*radius);
  return clamp(dot(w,s)-.06,0.,1.);
}
void main(){
  float d=distanceAt(tex);
  // Sixteen different samples in every block of four by four.
  vec2 cell=mod(floor(gl_FragCoord.xy),4.),odd=mod(cell,2.),half2=floor(cell*.5);
  float turn=(4.*(2.*abs(odd.x-odd.y)+odd.y)+2.*abs(half2.x-half2.y)+half2.y+.5)/16.;
  float occlusion=0.;
  if(d<clipRange.y*.9){
    float r=clamp(.3/(d*pixel.y*focus),2.6,17.);
    float angle=turn*1.571;
    vec2 a=vec2(cos(angle),sin(angle)),b=vec2(-a.y,a.x);
    float spread=.7+.9*fract(turn*4.+.13);
    occlusion=.9*(slice(a,d,2.)+slice(b,d,2.));
    occlusion+=1.65*(slice(a,d,r*spread)+slice(b,d,r*spread));
    occlusion=min(.87,occlusion*.205)*(1.-.72*smoothstep(33.,99.,d));
  }
  float light=1.;
  if(scattering>0.){
    float range=min(26.,d);
    vec3 stride=(direction*vec3(tex*2.-1.,1.))*range/8.;
    vec3 p=origin+stride*turn;
    light=0.;
    for(int i=0;i<8;i++){
      float edge=max(abs(p.x-.5),abs(p.y-.5));
      light+=mix(texture(sunMap,p),.55,smoothstep(.42,.5,edge));
      p+=stride;
    }
    light/=8.;
  }
  gl_FragColor=vec4(occlusion,light,d,1.);
}`
// The bright part of the picture spreads through three smaller copies of it.
// Weighting by brightness stops one glinting pixel from flickering.
const bright = `
varying vec2 tex;uniform sampler2D source;uniform vec2 texel;
vec3 tap(vec2 o){vec3 c=min(texture2D(source,tex+o*texel).rgb,vec3(9.));return c/(1.+dot(c,vec3(.24,.68,.08)));}
void main(){
  vec3 c=.25*(tap(vec2(-1.))+tap(vec2(1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.)));
  c/=max(.05,1.-dot(c,vec3(.24,.68,.08)));
  gl_FragColor=vec4(c*smoothstep(.62,1.7,max(c.r,max(c.g,c.b))),1.);
}`
const spread = `
varying vec2 tex;uniform sampler2D source,finer;uniform vec2 texel;uniform float keep;
void main(){
  vec3 c=texture2D(source,tex).rgb*.25;
  for(int i=0;i<4;i++){
    float a=float(i)*1.5708+.45;
    vec2 o=vec2(cos(a),sin(a));
    c+=.125*texture2D(source,tex+o*1.35*texel).rgb+.0625*texture2D(source,tex+vec2(o.x-o.y,o.x+o.y)*1.7*texel).rgb;
  }
  gl_FragColor=vec4(keep>0.?c*.62+texture2D(finer,tex).rgb*keep:c,1.);
}`
const screen =
  depthReader +
  curve('screenCurve', KNEE) +
  `
uniform sampler2D picture, airField, glow;
uniform float scattering, focus, weight;
uniform vec3 toSun;
void main(){
  float d=distanceAt(tex);
  vec3 light=texture2D(picture,tex).rgb;
  // Take back the softness of drawing at less than the screen's own resolution.
  vec3 n=texture2D(picture,tex+vec2(0.,pixel.y)).rgb,s=texture2D(picture,tex-vec2(0.,pixel.y)).rgb;
  vec3 e=texture2D(picture,tex+vec2(pixel.x,0.)).rgb,w=texture2D(picture,tex-vec2(pixel.x,0.)).rgb;
  vec3 low=min(light,min(min(n,s),min(e,w))),high=max(light,max(max(n,s),max(e,w)));
  light=clamp(light+.32*(light-.25*(n+s+e+w)),low*.9,high*1.06);
  // Four reads on the corners of the small picture cover one whole block.
  vec2 field=vec2(0.),grain=vec2(textureSize(airField,0)),corner=floor(tex*grain+.5);
  float sum=0.;
  for(int i=0;i<4;i++){
    vec4 q=texture2D(airField,(corner+vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.))/grain);
    float k=.02+max(0.,1.-abs(q.z-d)/(.035*d+.04));
    field+=q.xy*k;sum+=k;
  }
  field/=sum;
  light*=1.-vec3(.84,.775,.682)*field.x*weight;
  if(scattering>0.){
    float reach=min(1.,d/26.);
    vec3 ray=normalize(vec3((tex-.5)*focus*vec2(pixel.y/pixel.x,1.),-1.));
    float sunward=pow(max(.0,dot(ray,toSun)),4.);
    float shaft=field.y*reach*scattering;
    light+=vec3(1.,.779,.457)*shaft*(.037+.159*sunward)*(1.-.85*smoothstep(35.,150.,d));
    light*=1.-reach*scattering*vec3(.088,.047,.017)*(1.-field.y);
  }
  light+=texture2D(glow,tex).rgb*vec3(.115,.105,.092);
  vec3 c=sRGBTransferOETF(vec4(screenCurve(light),1.)).rgb;
  float l=dot(c,vec3(.24,.68,.08));
  c+=vec3(.006,.022,.044)*(1.-smoothstep(.07,.52,l));
  c+=.077*(c-l);
  c+=.125*c*(1.-c)*(c-.43)*3.;
  vec2 q=tex-.5;
  c*=1.-.47*dot(q,q)*dot(q,q);
  // Half a step of noise hides the bands in a clear sky.
  c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.;
  gl_FragColor=vec4(c,1.);
}`

export function finishingPass(renderer) {
  renderer.toneMapping = screenCurve
  let target
  const deep = renderer.extensions.has('EXT_color_buffer_float')
  const buffer = (options) =>
    new T.WebGLRenderTarget(1, 1, {
      depthBuffer: false,
      type: deep ? T.HalfFloatType : T.UnsignedByteType,
      ...options,
    })
  const field = buffer({ type: T.HalfFloatType })
  // Quarter, eighth, sixteenth, and the way back up to an eighth.
  const copies = [4, 8, 16, 8].map((by) => ({ by, to: buffer() }))
  const transform = new T.Matrix4(),
    scale = new T.Vector3()
  const size = new T.Vector2()
  const uniforms = {
    picture: { value: null },
    airField: { value: field.texture },
    glow: { value: copies[3].to.texture },
    source: { value: null },
    finer: { value: null },
    texel: { value: new T.Vector2() },
    keep: { value: 0 },
    sunMap: { value: null },
    scattering: { value: 0 },
    origin: { value: new T.Vector3() },
    direction: { value: new T.Matrix3() },
    toSun: { value: new T.Vector3() },
    depth: { value: null },
    pixel: { value: new T.Vector2() },
    clipRange: { value: new T.Vector2() },
    focus: { value: 1 },
    weight: { value: 1 },
  }
  const square = new T.PlaneGeometry(2, 2)
  const [airPass, brightPass, spreadPass, screenPass] = [air, bright, spread, screen].map(
    (fragmentShader) => {
      const m = new T.Mesh(
        square,
        new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader, fragmentShader }),
      )
      m.frustumCulled = false
      return m
    },
  )
  const eye = new T.Camera()
  const draw = (pass, to, from) => {
    if (from) {
      uniforms.source.value = from.texture
      uniforms.texel.value.set(1 / from.width, 1 / from.height)
    }
    renderer.setRenderTarget(to)
    renderer.render(pass, eye)
  }
  return (scene, camera, strength = 1) => {
    if (!renderer.shadowMap.enabled) {
      if (target) {
        target.dispose()
        field.dispose()
        for (const { to } of copies) to.dispose()
        target = null
        uniforms.picture.value = uniforms.depth.value = null
      }
      renderer.render(scene, camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    const w = size.x,
      h = size.y
    if (!target || target.width !== w || target.height !== h) {
      target?.dispose()
      target = new T.WebGLRenderTarget(w, h, {
        ...(deep ? { format: T.RGBFormat, type: T.UnsignedInt101111Type } : { colorSpace: T.SRGBColorSpace }),
        samples: Math.min(4, renderer.capabilities.maxSamples),
        depthTexture: new T.DepthTexture(w, h),
        generateMipmaps: false,
      })
      field.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
      for (const { by, to } of copies) to.setSize(Math.ceil(w / by), Math.ceil(h / by))
      uniforms.picture.value = target.texture
      uniforms.depth.value = target.depthTexture
      // Indoors there is no sun to read. The shader still needs a shadow map of
      // the right kind, or the whole pass is refused.
      if (!uniforms.sunMap.value) {
        const none = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
        none.depthTexture.compareFunction = T.LessEqualCompare
        renderer.initRenderTarget(none)
        uniforms.sunMap.value = none.depthTexture
      }
      uniforms.pixel.value.set(1 / w, 1 / h)
    }
    uniforms.clipRange.value.set(camera.near, camera.far)
    uniforms.focus.value = 2 / camera.projectionMatrix.elements[5]
    uniforms.weight.value = strength
    const reset = renderer.info.autoReset
    try {
      renderer.setRenderTarget(target)
      linear.value = true
      renderer.render(scene, camera)
      linear.value = false
      renderer.info.autoReset = false
      const sun = scene.fog && scene.children.find((light) => light.isDirectionalLight && light.castShadow)
      const map = sun?.shadow?.map?.depthTexture
      uniforms.scattering.value = map
        ? T.MathUtils.smoothstep(sun.intensity, 1.35, 2.89) *
          (1 - T.MathUtils.smoothstep(camera.position.y, 25, 62)) *
          strength
        : 0
      if (uniforms.scattering.value > 0) {
        const projection = camera.projectionMatrix.elements
        scale.set(1 / projection[0], 1 / projection[5], -1)
        transform.multiplyMatrices(sun.shadow.matrix, camera.matrixWorld).scale(scale)
        uniforms.direction.value.setFromMatrix4(transform)
        uniforms.origin.value.setFromMatrixPosition(transform)
        uniforms.toSun.value
          .subVectors(sun.position, sun.target.position)
          .transformDirection(camera.matrixWorldInverse)
        uniforms.sunMap.value = map
      }
      draw(airPass, field)
      // A picture cannot be read while it is drawn into, so the eighth-size one
      // is only offered on the way back up.
      uniforms.keep.value = 0
      uniforms.finer.value = null
      draw(brightPass, copies[0].to, target)
      draw(spreadPass, copies[1].to, copies[0].to)
      draw(spreadPass, copies[2].to, copies[1].to)
      uniforms.keep.value = 0.7
      uniforms.finer.value = copies[1].to.texture
      draw(spreadPass, copies[3].to, copies[2].to)
      draw(screenPass, null)
    } finally {
      renderer.setRenderTarget(null)
      renderer.info.autoReset = reset
      linear.value = false
    }
  }
}
