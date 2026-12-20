import * as T from 'three'
import { handheld } from './mesh.js'
import { ports } from './coasts.js'

// An orthographic depth pass captures the permanent buildings and trees
// once per port. Index each map in its own sheared ground coordinates.
export const morning = new T.Vector3(-14, 29, 31)
export const tradeSun = new T.Vector3(21, 28, -26)
const frame = { value: new T.Vector4() }
const shadow = { value: null }
const frameOrigin = { value: new T.Vector4() }
const slope = { value: new T.Vector2() }
const project = `
uniform vec4 frameOrigin;
uniform vec2 sunSlope;
vec3 toSun(vec3 p) {
  vec2 xy = (p.xz - frameOrigin.xy - p.y*sunSlope)/frameOrigin.zw;
  return vec3(xy,(96.-p.y)/104.);
}`

function bakePort(renderer, region, groups) {
  const p = ports[region],
    sun = region === 1 ? morning : tradeSun
  const origin =
    region === 1
      ? new T.Vector4(p.x - 302, p.z - 327, 640, 384)
      : region === 0
        ? new T.Vector4(p.x - 132, p.z - 145, 448, 304)
        : new T.Vector4(p.x - 132, p.z - 306, 256, 368)
  const direction = new T.Vector2(sun.x / sun.y, sun.z / sun.y)
  const scale = handheld ? 2 : 4
  const w = origin.z * scale,
    h = origin.w * scale
  const depth = new T.DepthTexture(w, h)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const target = new T.WebGLRenderTarget(w, h, { format: T.RedFormat, depthTexture: depth })
  const camera = new T.Camera()
  const stage = new T.Scene()
  const cast = new T.ShaderMaterial({
    side: T.DoubleSide,
    colorWrite: false,
    uniforms: { cut: { value: null }, frameOrigin: { value: origin }, sunSlope: { value: direction } },
    vertexShader:
      project +
      `
    varying vec2 tex;
    void main(){
      vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      tex=uv;
      gl_Position=vec4(toSun((modelMatrix*p).xyz)*2.-1.,1.);
    }`,
    fragmentShader: `
    varying vec2 tex;
    uniform sampler2D cut;
    void main(){
      #ifdef FOLIAGE
        if(texture2D(cut,tex).a<.42) discard;
      #endif
      gl_FragColor=vec4(1.);
    }`,
  })
  const leaves = new Map()
  for (const group of groups) {
    group.updateMatrixWorld()
    group.traverse((m) => {
      if (!m.isMesh || m.userData.skipBake || m.material.transparent) return
      const map = m.material.alphaTest > 0 ? m.material.map : null
      if (map && !leaves.has(map)) {
        const mat = cast.clone()
        mat.defines = { FOLIAGE: 1 }
        mat.uniforms.cut.value = map
        leaves.set(map, mat)
      }
      const mat = leaves.get(map) || cast
      const copy = m.isInstancedMesh ? new T.InstancedMesh(m.geometry, mat, 0) : new T.Mesh(m.geometry, mat)
      if (m.isInstancedMesh) {
        copy.instanceMatrix = m.instanceMatrix
        copy.count = m.count
      }
      copy.frustumCulled = false
      copy.matrixAutoUpdate = false
      copy.matrix.copy(m.matrixWorld)
      stage.add(copy)
    })
  }
  const bake = () => {
    const old = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(target)
      renderer.render(stage, camera)
    } finally {
      renderer.setRenderTarget(old)
    }
  }
  bake()
  renderer.domElement.addEventListener('webglcontextrestored', bake)
  return { depth, origin, direction }
}
export function sunMaps(renderer) {
  const maps = []
  return (region, groups, s, wide, light, cloud) => {
    const map = (maps[region] ??= bakePort(renderer, region, groups))
    shadow.value = map.depth
    frameOrigin.value = map.origin
    slope.value = map.direction
    frame.value.set(s.x, s.z, light ? 1 : T.MathUtils.smoothstep(wide, 0.25, 0.36), cloud)
  }
}
export function receiveSun(shader, bias = 0.89) {
  shader.uniforms.cityDepth = shadow
  shader.uniforms.sunSlope = slope
  shader.uniforms.frameOrigin = frameOrigin
  shader.uniforms.streetFocus = frame
  shader.vertexShader =
    'varying vec3 streetPoint;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    vec4 here=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      here=instanceMatrix*here;
    #endif
    streetPoint=(modelMatrix*here).xyz;
    #include <project_vertex>`,
    )
  shader.fragmentShader =
    project +
    `
    varying vec3 streetPoint;
    uniform highp sampler2DShadow cityDepth;
    uniform vec4 streetFocus;
    float shadowCity(vec3 p){
      vec3 q=toSun(p);
      vec2 margin=min(q.xy,1.-q.xy);
      float edge=smoothstep(.002,.065,min(margin.x,margin.y));
      if(edge<.001)return 0.;
      vec2 px=1./vec2(textureSize(cityDepth,0));
      q.z-=${bias}*px.x*frameOrigin.z/104.*2.5;
      float outside=max(streetFocus.z,smoothstep(7.,17.,length(p.xz-streetFocus.xy)));
      vec2 k=px*.64;
      float sun=texture(cityDepth,q+vec3(k,0.))+texture(cityDepth,q-vec3(k,0.))
        +texture(cityDepth,q+vec3(k.x,-k.y,0.))+texture(cityDepth,q+vec3(-k.x,k.y,0.));
      return edge*(1.-.25*sun)*mix(.27,1.,outside);
    }
    ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float shadowWeight=shadowCity(streetPoint)*(1.-.68*streetFocus.w);
      outgoingLight*=mix(vec3(1.),vec3(.19,.305,.485),shadowWeight);
      vec2 skyPos=streetPoint.xz*.032;
      float overcast=sin(skyPos.x+sin(skyPos.y*1.2))+cos(skyPos.y-.47*skyPos.x)+.33*sin(skyPos.y*3.4+skyPos.x);
      outgoingLight*=mix(vec3(1.05,1.025,.998),vec3(.51,.67,.81),smoothstep(.38,1.93,overcast));
      #include <opaque_fragment>`,
    )
}
