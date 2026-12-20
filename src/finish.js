import * as T from 'three'

// Game shaders paint in display colours. Standard materials already produce
// linear light for render targets. Decode the painted ones in the same pass.
const linear = { value: false }
export class PaintedMaterial extends T.ShaderMaterial {
  constructor(options) {
    super(options)
    this.uniforms.linearFrame = linear
    this.fragmentShader =
      'uniform bool linearFrame;\n' +
      this.fragmentShader.replace(/void\s+main\s*\(\s*\)/, 'void paint()') +
      `
void main(){
  paint();
  if(linearFrame)gl_FragColor=sRGBTransferEOTF(gl_FragColor);
}`
  }
}

// Integrate the sunlit portion of the camera ray at quarter resolution.
// Reuse the depth comparison sampler from the directional light.
const rays = `
varying vec2 tex;
uniform sampler2D depth;
uniform highp sampler2DShadow sunMap;
uniform vec2 clipRange;
uniform mat3 direction;
uniform vec3 origin;
void main(){
 float d=texture2D(depth,tex).r;
 float range=min(26.,clipRange.x/(1.-d*(1.-clipRange.x/clipRange.y)));
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 vec3 stepLight=(direction*vec3(tex*2.-1.,1.))*range/12.;
 vec3 p=origin+stepLight*jitter;
 float light=0.;
 for(int i=0;i<12;i++){
   float edge=max(abs(p.x-.5),abs(p.y-.5));
   light+=mix(texture(sunMap,p),.55,smoothstep(.42,.5,edge));
   p+=stepLight;
 }
 gl_FragColor=vec4(light/12.,range/26.,0.,1.);
}`
const shade = `
varying vec2 tex;
uniform sampler2D picture, depth, lightField;
uniform float scattering;
uniform vec3 toSun;
uniform vec2 pixel, clipRange;
uniform float focus, weight;
float distanceAt(vec2 p){
  float d=texture2D(depth,p).x;
  return clipRange.x/(1.-d*(1.-clipRange.x/clipRange.y));
}
// Integrate both directions of the horizon in each slice. On a tilted
// surface the two slopes cancel. Reject foreground silhouettes far away
// from the surface being shaded.
float slice(vec2 dir,float z,float lengthInPixels) {
  vec2 offset=dir*lengthInPixels*pixel;
  vec2 dz=z-vec2(distanceAt(tex+offset),distanceAt(tex-offset));
  float radius=max(.0001,z*lengthInPixels*pixel.y*focus);
  vec2 w=1.-smoothstep(2.2,8.,abs(dz)/radius);
  vec2 s=dz*inversesqrt(dz*dz+radius*radius);
  return clamp(dot(w,s)-.06,0.,1.);
}
vec3 highlights(vec2 offset){
  vec3 c=texture2D(picture,tex+offset*pixel).rgb;
  return c*smoothstep(.57,.96,dot(c,vec3(.24,.66,.10)));
}
void main(){
  float d=distanceAt(tex);
  vec3 daylight=texture2D(picture,tex).rgb;
  float occlusion=0.;
  if(d<clipRange.y*.97){
    float r=clamp(.26/(d*pixel.y*focus),2.3,13.);
    float angle=fract(dot(floor(gl_FragCoord.xy),vec2(.25,.625)))*.78;
    vec2 a=vec2(cos(angle),sin(angle));
    vec2 b=vec2(-a.y,a.x);
    occlusion=slice(a,d,1.86)+slice(b,d,1.86);
    occlusion+=slice((a+b)*.707,d,r)+slice((b-a)*.707,d,r);
    occlusion+=.65*(slice(a,d,r*1.72)+slice(b,d,r*1.72));
    occlusion=min(.87,occlusion*.205)*(1.-.72*smoothstep(33.,99.,d));
  }
  vec3 air=vec3(0.);
  for(int k=0;k<8;k++){
    float i=float(k);
    float n=i*2.4;
    air+=highlights(vec2(cos(n),sin(n))*(1.4+.216*i*i));
  }
  daylight*=1.-vec3(.84,.775,.682)*occlusion*weight;
  daylight+=air*.017*vec3(1.,.899,.74);
  if(scattering>0.){
    vec2 airLight=texture2D(lightField,tex).rg*.4;
    vec2 o=pixel*3.83;
    airLight+=.15*(texture2D(lightField,tex+o).rg+texture2D(lightField,tex-o).rg+
                     texture2D(lightField,tex+vec2(o.x,-o.y)).rg+texture2D(lightField,tex+vec2(-o.x,o.y)).rg);
    float falloff=min(min(1.,d/26.),airLight.y+.08);
    vec3 ray=normalize(vec3((tex-.5)*focus*vec2(pixel.y/pixel.x,1.),-1.));
    float sunward=pow(max(.0,dot(ray,toSun)),4.);
    float glow=airLight.r*falloff*scattering;
    daylight+=vec3(1.,.779,.457)*glow*(.037+.159*sunward)*(1.-.85*smoothstep(35.,150.,d));
    daylight*=1.-falloff*scattering*vec3(.088,.047,.017)*(1.-airLight.x);
  }
  vec3 c=sRGBTransferOETF(vec4(daylight,1.)).rgb;
  float l=dot(c,vec3(.24,.68,.08));
  c+=vec3(.006,.022,.044)*(1.-smoothstep(.07,.52,l));
  c+=.077*(c-l);
  c+=.125*c*(1.-c)*(c-.43)*3.;
  vec2 q=tex-.5;
  c*=1.-.47*dot(q,q)*dot(q,q);
  gl_FragColor=vec4(c,1.);
}`

export function finishingPass(renderer) {
  let target
  const field = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const transform = new T.Matrix4(),
    scale = new T.Vector3()
  const size = new T.Vector2()
  const uniforms = {
    picture: { value: null },
    lightField: { value: field.texture },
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
  const pass = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: shade,
    }),
  )
  pass.frustumCulled = false
  const mist = new T.Mesh(
    pass.geometry,
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: pass.material.vertexShader,
      fragmentShader: rays,
    }),
  )
  mist.frustumCulled = false
  const screen = new T.Camera()
  return (scene, camera, strength = 1) => {
    if (!renderer.shadowMap.enabled) {
      if (target) {
        target.dispose()
        field.dispose()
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
        colorSpace: T.SRGBColorSpace,
        samples: Math.min(4, renderer.capabilities.maxSamples),
        depthTexture: new T.DepthTexture(w, h),
        generateMipmaps: false,
      })
      field.setSize(Math.ceil(w * 0.25), Math.ceil(h * 0.25))
      uniforms.picture.value = target.texture
      uniforms.depth.value = target.depthTexture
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
        renderer.setRenderTarget(field)
        renderer.render(mist, screen)
      }
      renderer.setRenderTarget(null)
      renderer.render(pass, screen)
    } finally {
      renderer.setRenderTarget(null)
      renderer.info.autoReset = reset
      linear.value = false
    }
  }
}
