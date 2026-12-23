import { weave } from './loom.js'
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
const solidColors = new Map(),
  swatches = new WeakMap()
export function material(color) {
  if (color?.isMaterial) return color
  const cache = color?.isColor ? swatches : solidColors
  if (!cache.has(color)) {
    const mat = new T.MeshStandardMaterial({ color, roughness: 0.95, side: T.DoubleSide })
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.celWeight = toon
      shader.vertexShader =
        'varying vec3 brush;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\n brush=position;',
        )
      shader.fragmentShader =
        'uniform float celWeight; varying vec3 brush;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec2 uvB=vec2(brush.x+brush.z*.75,brush.y+brush.z*.43);
 vec2 b=floor(uvB*vec2(22.,65.));
 float n=fract(52.982*fract(dot(b,vec2(.0671,.00584))));
 float d=sin(uvB.y*27.+sin(uvB.x*11.))*sin(uvB.x*37.+sin(uvB.y*55.));
 float detail=1.-smoothstep(.012,.057,length(fwidth(uvB)));
 diffuseColor.rgb*=1.004+detail*(.076*(n-.5)+.025*d);`,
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
    }
    cache.set(color, mat)
  }
  return cache.get(color)
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, handheld ? 9 : 12, handheld ? 6 : 9),
  smallBall = new T.SphereGeometry(1, 7, 5),
  rock = new T.DodecahedronGeometry(1, 0),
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
  let o = mesh(g, flat ? rock : g.userData.street ? smallBall : ball, c, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function cyl(g, c, x, y, z, w, r, h, n = 12) {
  return mesh(g, new T.CylinderGeometry(w, r, h, g.userData.street ? Math.min(n, 10) : n), c, x, y, z)
}
export function ring(g, c, x, y, z, r, t = 0.03) {
  return mesh(
    g,
    new T.TorusGeometry(
      r,
      t,
      g.userData.street ? 3 : handheld ? 4 : 6,
      g.userData.street ? 12 : handheld ? 16 : 28,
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
export function path(g, c, pts, r = 0.03) {
  return mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((a) => new V(...a))),
      pts.length * (g.userData.street || handheld ? 1 : 3),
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
    const tile = ['rosette', 'ikat', 'pinstripe'].includes(name)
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
    paints.set(key, m)
  }
  return paints.get(key)
}
// The rock picture repeats by mirror image, which shows as faces and ink blots
// on a large cliff. Two turns of it, chosen between by a slow wander, hide that.
export const brokenRock = `
vec3 brokenRock(sampler2D m,vec2 p){
 vec2 q=mat2(.79,-.61,.61,.79)*p*.87+vec2(3.7,1.3);
 float k=smoothstep(.38,.62,.5+.27*sin(p.x*2.1+1.9*sin(p.y*1.7))+.23*sin(p.y*2.6+1.5*sin(p.x*1.2+2.)));
 return mix(texture2D(m,p).rgb,texture2D(m,q).rgb,k);
}
`
function finish(name) {
  if (!finishes.has(name)) {
    const mat = material(new T.Color(0xffffff))
    mat.vertexColors = true
    if (name === 'glaze' || name === 'brass') {
      mat.roughness = name === 'glaze' ? 0.21 : 0.31
      mat.metalness = name === 'glaze' ? 0.04 : 0.39
    } else if (name) {
      mat.map = swatch(name)
      if (!handheld) mat.bumpMap = mat.map
      mat.bumpScale =
        { teak: 0.012, masonry: 0.025, tile: 0.023, plaster: 0.012, rock: 0.018, cane: 0.006 }[name] ?? 0.002
      mat.roughness = name === 'teak' ? 0.62 : 0.91
      if (name === 'rock') {
        const before = mat.onBeforeCompile
        mat.onBeforeCompile = (shader, renderer) => {
          before?.call(mat, shader, renderer)
          shader.fragmentShader =
            brokenRock +
            shader.fragmentShader.replace(
              '#include <map_fragment>',
              // One grain size on every face, whichever way it is turned.
              `vec3 lie=abs(normalize(cross(dFdx(brush),dFdy(brush))));lie=pow(lie,vec3(4.));lie/=dot(lie,vec3(1.));
              diffuseColor.rgb*=brokenRock(map,brush.zy*.27)*lie.x+brokenRock(map,brush.xz*.27)*lie.y+brokenRock(map,brush.xy*.27)*lie.z;`,
            )
        }
        mat.customProgramCacheKey = () => 'broken rock'
      }
    }
    finishes.set(name, mat)
  }
  return finishes.get(name)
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
    if (cut && !['glaze', 'brass'].includes(kind)) {
      const { u, v, plane, offset } = cut
      const uv = geom.attributes.uv || new T.BufferAttribute(new Float32Array(n * 2), 2)
      for (let i = 0; i < n; i++) {
        const a = plane[0] ? p.getComponent(i, 'xyz'.indexOf(plane[0])) : uv.getX(i)
        const b = plane[1] ? p.getComponent(i, 'xyz'.indexOf(plane[1])) : uv.getY(i)
        uv.setXY(i, u < 0 ? 1 + a * u : a * u, b * v + offset)
      }
      geom.setAttribute('uv', uv)
    } else geom.deleteAttribute('uv')
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    for (let k in geom.attributes) if (!['position', 'normal', 'uv'].includes(k)) geom.deleteAttribute(k)
    let colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) m.material.color.toArray(colors, i * 3)
    geom.setAttribute('color', new T.BufferAttribute(colors, 3))
    if (!batches.has(kind)) batches.set(kind, [])
    batches.get(kind).push(geom)
  })
  if (!batches.size) return
  g.clear()
  for (const [name, list] of batches) mesh(g, mergeGeometries(list), finish(name))
}
export const gold = '#efae38',
  brass = '#a05622',
  wood = '#6a3425',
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
