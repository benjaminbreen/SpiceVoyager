import * as T from 'three'
import { shape } from './hulls.js'

// A red line round a hull that has just been hurt, gone in under a second. It is
// drawn from the back of a plain copy of the hull's outer skin, a little larger
// than the hull, so only the rim shows and none of the rigging or the deck.
const LAST = 1.1
function skin({ half, rail, aft, fore }) {
  const long = 30,
    high = 4,
    at = [],
    faces = []
  for (const side of [-1, 1])
    for (let j = 0; j <= long; j++)
      for (let k = 0; k <= high; k++) {
        const u = j / long,
          up = k / high,
          y = 0.04 + (rail((aft(0) + (fore(0) - aft(0)) * u)) - 0.04) * up, // prettier-ignore
          z = aft(y) + (fore(y) - aft(y)) * u
        at.push(side * half(z, y), y, z)
      }
  const w = high + 1,
    n = (long + 1) * w
  for (const side of [0, 1])
    for (let j = 0; j < long; j++)
      for (let k = 0; k < high; k++) {
        const a = side * n + j * w + k,
          q = [a, a + 1, a + w + 1, a, a + w + 1, a + w]
        faces.push(...(side ? q : q.reverse()))
      }
  // The bottom, so that the line also runs along the water's edge.
  for (let j = 0; j < long; j++) {
    const a = j * w,
      b = n + j * w
    faces.push(a, b, a + w, b, b + w, a + w)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
const forms = new Map()
function formOf(key, make) {
  if (!forms.has(key)) forms.set(key, skin(make()))
  return forms.get(key)
}
export const shipForm = (type) =>
  formOf(type, () => {
    const s = shape(type)
    return { half: (z, y) => s.half(z, y), rail: (z) => s.railY(z), aft: (y) => s.sternAt(y), fore: (y) => s.stemAt(y) } // prettier-ignore
  })
export const boatForm = (type, B, L, height) =>
  formOf('boat-' + type, () => ({
    half: (z) => B * Math.max(0, 1 - Math.abs(z / L) ** 2.6),
    rail: () => height,
    aft: () => -L,
    fore: () => L,
  }))
export function hurtLine() {
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: { wide: { value: 0 }, glow: { value: 0 }, size: { value: new T.Vector2(1, 1) } },
    vertexShader: `
      uniform float wide; uniform vec2 size;
      void main(){
        vec4 at=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*at;
        // By the water it is drawn nearer the eye, so the swell does not cover it.
        // Along the rail it is drawn farther off, behind the planking.
        float lift=mix(.45,-.35,smoothstep(.04,.5,position.y));
        vec4 near=projectionMatrix*vec4(at.xyz*(1.-lift/length(at.xyz)),1.);
        gl_Position.z=near.z/near.w*gl_Position.w;
        gl_Position.xy+=normalize((normalMatrix*normal).xy+vec2(1e-5))*wide*2./size*gl_Position.w;
      }`,
    fragmentShader: `
      uniform float glow;
      void main(){ gl_FragColor=vec4(.9,.07,.035,glow);
        #include <colorspace_fragment>
      }`,
  })
  const line = new T.Mesh(new T.BufferGeometry(), mat)
  line.visible = line.castShadow = line.receiveShadow = false
  line.renderOrder = 3
  line.frustumCulled = false
  return (game, root, form, renderer) => {
    const j = game.jar,
      t = j ? game.s.time - j.at : -1
    line.visible = !!root && !!j?.hurt && t >= 0 && t < LAST
    if (!line.visible) return
    line.geometry = form
    if (line.parent !== root) root.add(line)
    const k = t / LAST
    renderer.getDrawingBufferSize(mat.uniforms.size.value)
    mat.uniforms.wide.value = (mat.uniforms.size.value.y / 900) * (5 + 3 * k)
    mat.uniforms.glow.value = (1 - k) ** 1.1 * (0.74 + 0.26 * Math.cos(t * 21)) * (0.65 + 0.35 * j.force)
  }
}
