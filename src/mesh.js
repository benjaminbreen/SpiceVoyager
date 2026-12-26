import { bolt, weave } from './loom.js'
import { grains } from './sand.js'
import { thatch } from './thatch.js'
import { asset } from './assets.js'
import { proud } from './proud.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng } from './world.js'
export const handheld = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches
export const rand = rng(1679),
  V = T.Vector3
export function group(parent, x = 0, y = 0, z = 0) {
  let o = new T.Group()
  o.position.set(x, y, z)
  if (parent.userData.street) o.userData.street = true
  parent.add(o)
  return o
}
export const toon = { value: 0 }
// What age, weather and daylight do to a made thing, for every solid surface in
// the game. A flat face of a box may carry `trim`: how far each point lies from
// two of its sides, and how wide and tall the face is, all in metres. From that
// the shader rounds the corners to the light and rubs them pale, at no cost in
// triangles. A width below zero is an opening, and is shaded as a recess.
const worn = !handheld
const depth = `
#ifdef USE_BUMPMAP
uniform sampler2D bumpMap;uniform float bumpScale;
// bumpScale is the true depth of the relief in metres, near or far.
vec2 dHdxy_fwd(){
 vec2 a=dFdx(vBumpMapUv),b=dFdy(vBumpMapUv);
 float h=texture2D(bumpMap,vBumpMapUv).g;
 return bumpScale*vec2(texture2D(bumpMap,vBumpMapUv+a).g-h,texture2D(bumpMap,vBumpMapUv+b).g-h);
}
vec3 perturbNormalArb(vec3 at,vec3 n,vec2 dh,float side){
 vec3 px=dFdx(at),py=dFdy(at),a=cross(py,n),b=cross(n,px);
 float det=dot(px,a)*side;
 return normalize(abs(det)*n-sign(det)*(dh.x*a+dh.y*b));
}
#endif
`
// `rub` names the uniform that says how readily the edges rub.
export function age(shader, rub) {
  if (!worn) return
  shader.vertexShader =
    'attribute vec4 trim;varying vec4 vTrim;varying vec3 vGrain;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvTrim=trim;vGrain=position;',
    )
  shader.fragmentShader =
    `varying vec4 vTrim;varying vec3 vGrain;
float speck(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float mottle(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(speck(i),speck(i+vec3(1,0,0)),f.x),mix(speck(i+vec3(0,1,0)),speck(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(speck(i+vec3(0,0,1)),speck(i+vec3(1,0,1)),f.x),mix(speck(i+vec3(0,1,1)),speck(i+vec3(1,1,1)),f.x),f.y),f.z);}
` +
    shader.fragmentShader
      .replace('#include <bumpmap_pars_fragment>', depth)
      .replace(
        '#include <normal_fragment_begin>',
        `
 vec2 inset=min(vTrim.xy,abs(vTrim.zw)-vTrim.xy);
 float arris=clamp(.13*min(vTrim.z,vTrim.w),.004,.04);
 float grainSize=max(length(dFdx(vGrain)),length(dFdy(vGrain)));
 float near=vTrim.z>0.?1.-smoothstep(.45*arris,1.7*arris,grainSize):0.;
 {
  float fine=1.-smoothstep(.02,.11,grainSize);
  float patches=mottle(vGrain*1.9);
  diffuseColor.rgb*=.93+.14*patches;
  if(vTrim.z<0.){
   float in_=min((vTrim.w-vTrim.y)*.8,min(vTrim.x,-vTrim.z-vTrim.x)*1.7);
   diffuseColor.rgb*=mix(.4,1.,smoothstep(0.,.26,in_));
  }else if(fine>0.){
   float chips=mottle(vGrain*13.)*.6+mottle(vGrain*41.)*.4;
   float bare=near*(1.-smoothstep(.1,.62+1.5*chips*chips,min(inset.x,inset.y)/arris))*smoothstep(.3,.62,chips)*(1.-.75*smoothstep(.7,2.4,min(vTrim.z,vTrim.w)));
   float g=dot(diffuseColor.rgb,vec3(.3,.55,.15));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(g*1.25+.055)*vec3(1.07,1.,.87),bare*${rub}*.62);
   diffuseColor.rgb*=1.+fine*.11*(chips-.5);
  }
 }
#include <normal_fragment_begin>`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
 if(near>0.){
  vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
  vec2 tx=dFdx(vTrim.xy),ty=dFdy(vTrim.xy);
  float det=tx.x*ty.y-tx.y*ty.x;
  if(abs(det)>1e-12){
   vec3 tu=normalize((px*ty.y-py*tx.y)/det),tv=normalize((py*tx.x-px*ty.x)/det);
   vec2 lean=clamp(1.-inset/arris,0.,1.)*sign(vTrim.xy*2.-vTrim.zw);
   normal=normalize(normal+near*(tu*lean.x+tv*lean.y));
  }
 }`,
      )
}
// Weaving, which does not rub pale at the edges as wood and stone do.
export const woven = new Set(['cane', 'canvas', 'linen', 'ajrak', 'madder', 'ikat', 'rosette', 'pinstripe'])
const solidColors = new Map(),
  swatches = new WeakMap()
export function material(color) {
  if (color?.isMaterial) return color
  const cache = color?.isColor ? swatches : solidColors
  if (!cache.has(color)) {
    const mat = new T.MeshStandardMaterial({ color, roughness: 0.95, side: T.DoubleSide })
    // How much of the colour is kept, how readily the edges rub, how much sky
    // it mirrors.
    mat.userData.craft = new T.Vector3(1, 1, 0.3)
    mat.userData.shared = true
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.celWeight = toon
      shader.uniforms.craft = { value: mat.userData.craft }
      shader.vertexShader =
        'varying vec3 brush;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\n brush=position;',
        )
      shader.fragmentShader =
        'uniform float celWeight;uniform vec3 craft;varying vec3 brush;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 vec2 uvB=vec2(brush.x+brush.z*.75,brush.y+brush.z*.43);
 vec2 b=floor(uvB*vec2(22.,65.));
 float n=fract(52.982*fract(dot(b,vec2(.0671,.00584))));
 float d=sin(uvB.y*27.+sin(uvB.x*11.))*sin(uvB.x*37.+sin(uvB.y*55.));
 float detail=1.-smoothstep(.012,.057,length(fwidth(uvB)));
 diffuseColor.rgb*=1.004+detail*(.076*(n-.5)+.025*d);
 diffuseColor.rgb=mix(dot(diffuseColor.rgb,vec3(.33,.54,.13))*vec3(1.52,1.25,.88),diffuseColor.rgb,craft.x);`,
          )
          // The sky and the ground, seen in whatever is smooth enough to show them.
          .replace(
            '#include <lights_fragment_maps>',
            `#include <lights_fragment_maps>
#if NUM_HEMI_LIGHTS > 0
 {
  vec3 m=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);
  float soft=.05+.62*material.roughness;
  vec3 above=hemisphereLights[0].skyColor*mix(1.5,.72,smoothstep(0.,.75,m.y));
  radiance+=RECIPROCAL_PI*craft.z*mix(hemisphereLights[0].groundColor*.42,above,smoothstep(-soft,soft,m.y-.09));
 }
#endif`,
          )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        if(celWeight>0.){
         float lightLevel=dot(outgoingLight/(diffuseColor.rgb+.013),vec3(.30,.55,.15));
         float band=.41+.31*smoothstep(.56,.61,lightLevel)+.36*smoothstep(.80,.86,lightLevel)+.33*smoothstep(1.18,1.26,lightLevel);
         float rim=smoothstep(.045,.30,abs(dot(normal,normalize(vViewPosition))));
         outgoingLight=mix(outgoingLight,mix(vec3(.032,.014,.02),diffuseColor.rgb*band,rim),celWeight);
        }
        #include <opaque_fragment>`,
      )
      age(shader, 'craft.y')
    }
    cache.set(color, mat)
  }
  return cache.get(color)
}
// A nut, a pebble or a piece of ore: rounded, and not quite a ball.
function lump() {
  const geo = new T.SphereGeometry(1, 9, 6),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const r = 1 + 0.09 * Math.sin(4.1 * x + 2.3 * y) + 0.08 * Math.cos(5.3 * z - 3.1 * y)
    p.setXYZ(i, x * r, y * r, z * r)
  }
  geo.computeVertexNormals()
  return geo
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, handheld ? 9 : 12, handheld ? 6 : 9),
  smallBall = new T.SphereGeometry(1, handheld ? 7 : 11, handheld ? 5 : 8),
  rock = handheld ? new T.DodecahedronGeometry(1, 0) : lump(),
  unit = new V(0, 1, 0)
export function mesh(g, geo, col, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(geo, material(col))
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  g.add(o)
  return o
}
export function box(g, c, x, y, z, w, h, d, rot = 0) {
  let o = mesh(g, cube, c, x, y, z)
  const [a, b, e] = proud(w, h, d, x + y * 3 + z * 7)
  o.scale.set(w + 2 * a, h + 2 * b, d + 2 * e)
  o.rotation.y = rot
  return o
}
export function oval(g, c, x, y, z, w, h = w, d = w, flat = false) {
  // Nobody can count the sides of a button on a phone.
  const small = g.userData.street || (handheld && w < 0.02 && h < 0.02)
  let o = mesh(g, flat ? rock : small ? smallBall : ball, c, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function cyl(g, c, x, y, z, w, r, h, n = 12) {
  return mesh(
    g,
    new T.CylinderGeometry(w, r, h, g.userData.street ? Math.min(n, handheld ? 10 : 16) : n),
    c,
    x,
    y,
    z,
  )
}
export function ring(g, c, x, y, z, r, t = 0.03) {
  return mesh(
    g,
    new T.TorusGeometry(
      r,
      t,
      handheld ? (g.userData.street ? 3 : 4) : 6,
      handheld ? (g.userData.street ? 12 : 16) : g.userData.street ? 20 : 28,
    ),
    c,
    x,
    y,
    z,
  )
}
export function rod(g, c, a, b, r = 0.03, r2 = r, n = 7) {
  let v = new V(...b).sub(new V(...a)),
    o = cyl(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r2, r, v.length(), n)
  o.quaternion.setFromUnitVectors(unit, v.normalize())
  return o
}
// A turned thing: [radius, height] from the foot up.
export function lathe(g, c, x, y, z, profile, n = 14) {
  return mesh(
    g,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      n,
    ),
    c,
    x,
    y,
    z,
  )
}
export function path(g, c, pts, r = 0.03) {
  return mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((a) => new V(...a))),
      pts.length * (handheld ? 1 : g.userData.street ? 2 : 3),
      r,
      g.userData.street || handheld ? 4 : 6,
    ),
    c,
  )
}
export function cloth(g, c, points, faces) {
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  geo.setIndex(faces.flat())
  geo.computeVertexNormals()
  return mesh(g, geo, c)
}
const textures = new Map(),
  paints = new Map(),
  finishes = new Map()
export function swatch(name) {
  if (!textures.has(name)) {
    const tile =
      ['rosette', 'ikat', 'pinstripe', 'canvas'].includes(name) || bolt(name)
        ? new T.CanvasTexture(weave(name))
        : name === 'sand'
          ? new T.CanvasTexture(grains(handheld ? 256 : 512))
          : name === 'thatch'
            ? new T.CanvasTexture(thatch())
            : new T.TextureLoader().load(asset(name + '.webp'))
    tile.wrapS = tile.wrapT = T.MirroredRepeatWrapping
    tile.anisotropy = handheld ? 1 : 4
    tile.colorSpace = T.SRGBColorSpace
    textures.set(name, tile)
  }
  return textures.get(name)
}
// Store the cut of fabric or timber until we know the final vertex positions.
export function surface(name, color = '#ffffff', u = 1, v = 1, plane = '', offset = 0) {
  const key = [name, color, u, v, plane, offset].join(':')
  if (!paints.has(key)) {
    const m = new T.MeshStandardMaterial({ color })
    m.userData.cut = { name, u, v, plane, offset }
    m.userData.shared = true
    paints.set(key, m)
  }
  return paints.get(key)
}
// Cloth cut to wear. Plain linen is woven far finer than sailcloth.
export const garment = (name, color, u = 1, v = 1, plane = '') =>
  name === 'canvas' ? surface(name, color, u * 3, v * 3, plane) : surface(name, color, u, v, plane)
// The rock picture repeats by mirror image, which shows as faces and ink blots
// on a large cliff. Two turns of it, chosen between by a slow wander, hide that.
export const brokenRock = `
vec3 brokenRock(sampler2D m,vec2 p){
 vec2 q=mat2(.79,-.61,.61,.79)*p*.87+vec2(3.7,1.3);
 float k=smoothstep(.38,.62,.5+.27*sin(p.x*2.1+1.9*sin(p.y*1.7))+.23*sin(p.y*2.6+1.5*sin(p.x*1.2+2.)));
 return mix(texture2D(m,p).rgb,texture2D(m,q).rgb,k);
}
`
// On a whole hillside the two are not enough. This lays the picture in patches,
// each turned its own way, and softens the joins.
const patchedRock = handheld
  ? brokenRock.replace('brokenRock(', 'patchedRock(')
  : `
vec2 lot(vec2 v){vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.xx+p.yz)*p.zy);}
vec3 patchedRock(sampler2D m,vec2 p){
 vec2 dx=dFdx(p),dy=dFdy(p),g=mat2(1.,0.,-.57735,1.1547)*p*1.5,b=floor(g),f=g-b;
 float z=1.-f.x-f.y,s=step(z,0.),k=2.*s-1.;
 vec3 w=pow(vec3(-z*k,s-f.y*k,s-f.x*k),vec3(5.)),c=vec3(0.);
 w/=w.x+w.y+w.z;
 vec2 at[3];at[0]=b+s;at[1]=b+vec2(s,1.-s);at[2]=b+vec2(1.-s,s);
 for(int i=0;i<3;i++){vec2 r=lot(at[i]+40.);float a=r.x*6.28;mat2 t=mat2(cos(a),sin(a),-sin(a),cos(a));
  c+=w[i]*textureGrad(m,t*p+r*9.,t*dx,t*dy).rgb;}
 return c;
}
`
// The teak and cane pictures are strongly coloured. These two take only the
// grain from them, given how light each picture is, and leave the colour alone.
const bare = { timber: ['teak', '.36'], wicker: ['cane', '.618'], crag: ['rock'] }
export function finish(name) {
  if (!finishes.has(name)) {
    const mat = material(new T.Color(0xffffff))
    mat.vertexColors = true
    mat.userData.finish = name
    if (name === 'glaze' || name === 'brass') {
      mat.roughness = name === 'glaze' ? 0.17 : 0.27
      mat.metalness = name === 'glaze' ? 0.04 : 0.72
      mat.userData.craft.set(1, 0, name === 'glaze' ? 2.1 : 1.9)
    } else if (name) {
      const [picture, light] = bare[name] ?? [name]
      mat.map = swatch(picture)
      if (!handheld) mat.bumpMap = mat.map
      mat.bumpScale =
        {
          teak: 0.007,
          timber: 0.007,
          masonry: 0.03,
          tile: 0.03,
          plaster: 0.012,
          rock: 0.03,
          crag: 0.05,
          cane: 0.011,
          wicker: 0.011,
          canvas: 0.0012,
        }[name] ?? 0.004
      mat.roughness = name === 'teak' || name === 'timber' ? 0.7 : 0.91
      if (name === 'teak') mat.userData.craft.set(0.46, 1, 0.3)
      else if (woven.has(name) || bolt(name)) mat.userData.craft.y = 0
      if (light) {
        const before = mat.onBeforeCompile
        mat.onBeforeCompile = (shader, renderer) => {
          before.call(mat, shader, renderer)
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `float grain=pow(texture2D(map,vMapUv).r/${light},.8);
            diffuseColor.rgb*=mix(1.,grain,.8)*mix(vec3(1.05,.96,.88),vec3(1.),min(1.,grain));`,
          )
        }
        mat.customProgramCacheKey = () => name
      }
      if (name === 'rock' || name === 'crag') {
        const laid = name === 'crag' ? 'patchedRock' : 'brokenRock'
        const before = mat.onBeforeCompile
        mat.onBeforeCompile = (shader, renderer) => {
          before?.call(mat, shader, renderer)
          shader.fragmentShader =
            (name === 'crag' ? patchedRock : brokenRock) +
            shader.fragmentShader.replace(
              '#include <map_fragment>',
              // One grain size on every face, whichever way it is turned.
              `vec3 lie=abs(normalize(cross(dFdx(brush),dFdy(brush))));lie=pow(lie,vec3(4.));lie/=dot(lie,vec3(1.));
              diffuseColor.rgb*=${laid}(map,brush.zy*.27)*lie.x+${laid}(map,brush.xz*.27)*lie.y+${laid}(map,brush.xy*.27)*lie.z;`,
            )
        }
        mat.customProgramCacheKey = () => laid
      }
    }
    finishes.set(name, mat)
  }
  return finishes.get(name)
}
// A box is one cube, stretched. Its faces come in pairs along x, y and z.
const sides = [
    [2, 1],
    [0, 2],
    [0, 1],
  ],
  size = new T.Vector3()
// The width and height, in metres, of the face each corner of a box belongs to.
function faces(m, g) {
  size.copy(m.scale)
  for (let o = m.parent; o && o !== g; o = o.parent) size.multiply(o.scale)
  return sides.map((pair) => pair.map((k) => Math.abs(size.getComponent(k))))
}
function arrises(uv, spans) {
  const out = new Float32Array(uv.count * 4)
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = spans[Math.floor(i / 8)]
    out.set([uv.getX(i) * a, uv.getY(i) * b, a, b], i * 4)
  }
  return new T.BufferAttribute(out, 4)
}
// Merge by surface. Preserve the source UVs before baking each local transform.
export function bake(g) {
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert(),
    batches = new Map()
  g.traverse((m) => {
    if (!m.isMesh) return
    const geom = m.geometry.clone()
    if (!geom.index) geom.setIndex(Array.from({ length: geom.attributes.position.count }, (_, i) => i))
    const cut = m.material.userData.cut,
      kind = cut?.name || ''
    const p = geom.attributes.position,
      n = p.count
    const spans = m.geometry === cube && faces(m, g)
    if (worn && spans) geom.setAttribute('trim', arrises(geom.attributes.uv, spans))
    if (cut && !['glaze', 'brass'].includes(kind)) {
      const { u, v, plane, offset } = cut
      const uv = geom.attributes.uv || new T.BufferAttribute(new Float32Array(n * 2), 2)
      for (let i = 0; i < n; i++) {
        const a = plane[0] ? p.getComponent(i, 'xyz'.indexOf(plane[0])) : uv.getX(i)
        const b = plane[1] ? p.getComponent(i, 'xyz'.indexOf(plane[1])) : uv.getY(i)
        // The grain runs the length of a post, as it does along a beam.
        const [w, h] = ((kind === 'teak' || kind === 'timber') &&
          !plane &&
          spans &&
          spans[Math.floor(i / 8)]) || [1, 1]
        if (h > w * 1.4) uv.setXY(i, b * u, a * v + offset)
        else uv.setXY(i, u < 0 ? 1 + a * u : a * u, b * v + offset)
      }
      geom.setAttribute('uv', uv)
    } else geom.deleteAttribute('uv')
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    for (let k in geom.attributes)
      if (!['position', 'normal', 'uv', 'trim'].includes(k)) geom.deleteAttribute(k)
    let colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) m.material.color.toArray(colors, i * 3)
    geom.setAttribute('color', new T.BufferAttribute(colors, 3))
    if (!batches.has(kind)) batches.set(kind, [])
    batches.get(kind).push(geom)
  })
  if (!batches.size) return
  g.clear()
  for (const [name, list] of batches) {
    if (list.some((geom) => geom.attributes.trim))
      for (const geom of list)
        if (!geom.attributes.trim)
          geom.setAttribute(
            'trim',
            new T.BufferAttribute(new Float32Array(geom.attributes.position.count * 4), 4),
          )
    mesh(g, mergeGeometries(list), finish(name))
  }
}
export const gold = '#efae38',
  brass = '#a05622',
  wood = '#6d4530',
  dark = '#361d26',
  cream = '#ffedbb'

// Before each picture three works out where every object in the scene stands,
// shown or not, and most of a world is hidden at any one time. Leave a hidden
// branch alone until it is shown.
export function restHidden(scene) {
  scene.updateMatrixWorld = () => {
    for (const o of scene.children) if (o.visible) o.updateMatrixWorld(true)
  }
  return scene
}

// The order in which solid things are drawn. Three goes by material and then by
// distance. But one material needs a different shader for repeated things and for
// things that change shape, and it is slow to go back and forth between them.
const kind = (o) => (o.isInstancedMesh ? 2 : 0) + (o.geometry.morphAttributes.position ? 1 : 0)
export const likeWithLike = (a, b) =>
  a.groupOrder - b.groupOrder ||
  a.renderOrder - b.renderOrder ||
  a.material.id - b.material.id ||
  kind(a.object) - kind(b.object) ||
  a.z - b.z ||
  a.id - b.id
