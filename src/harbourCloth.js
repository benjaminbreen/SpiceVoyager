import * as T from 'three'
import { handheld, swatch } from './mesh.js'
import { breeze, bluster, downwind } from './ground.js'
import { kit } from './landmarkArt.js'
import { consignments } from './consignments.js'

// cut.xy gives the dimensions of a piece, cut.z the rise to the far rail
// (zero on free cloth, negative on a backed sample), cut.w the phase of its folds. The same deformation
// goes into the depth pass, so the moving hem casts a moving shadow.
const wind = `
attribute vec4 cut;
uniform float breeze, bluster;
uniform vec2 downwind;
vec3 drape(vec2 st) {
  float u=st.x, v=st.y, x=position.x+(u-uv.x)*cut.x;
  float phase=cut.w+.85*x;
  float gust=bluster*(.68+.27*sin(breeze*2.1-phase-v*2.8)+.11*sin(breeze*4.7-.53*phase-v*5.));
  if(cut.z>0.){
    // A shade is lashed to crossbars. Its belly can lift between them.
    float slack=4.*v*(1.-v);
    float belly=slack*(-.63+.29*gust+.065*sin(x*5.4+v*2.+gust));
    return vec3(x,position.y+cut.z*(v-uv.y)+belly,position.z+(v-uv.y)*cut.y);
  }
  // The crosswind turns the corners, the wind normal to the sheet fills it.
  float fold=sin(u*16.+phase+v*1.9+gust)+.36*sin(u*29.-phase-v*2.);
  float curl=.058*sin(u*7.+breeze*3.-v*4.+phase);
  float lean=.29*downwind.y*gust+curl*bluster;
  // A short swatch rests against the end of the display stand.
  float drop=cut.y*v;
  if(cut.z<0.) lean=min(lean,.03-.05*fold);
  float draw=drop*(.05*downwind.x*gust+.021*sin(phase+v*3.+breeze*1.7));
  float lift=drop*(.53*lean*lean+.021*fold+.026*v);
  return vec3(x+draw,position.y-cut.y*(v-uv.y)+lift,position.z+drop*(lean+.05*fold));
}
`
function wave(shader) {
  Object.assign(shader.uniforms, { breeze, bluster, downwind })
  shader.vertexShader =
    wind + shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=drape(uv);')
}
const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
depth.onBeforeCompile = wave
const fabrics = new Map()
function fabric(print) {
  if (fabrics.has(print)) return fabrics.get(print)
  const mat = new T.MeshLambertMaterial({ vertexColors: true, map: swatch(print), side: T.DoubleSide })
  mat.userData.shared = true
  mat.onBeforeCompile = (s) => {
    wave(s)
    // Light the changing folds. U follows the rail and V runs down to the hem.
    s.vertexShader =
      'varying vec2 border;\n' +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      vec3 p=drape(uv);
      vec3 objectNormal=normalize(cross(drape(uv+vec2(.005,0.))-p,drape(uv+vec2(0.,.005))-p));
      border=min(uv,1.-uv)*cut.xy;
    `,
        )
        .replace(
          '#include <uv_vertex>',
          `
      #include <uv_vertex>
      vMapUv=uv*cut.xy*${print === 'canvas' ? '1.6' : '.68'};
    `,
        )
    s.fragmentShader =
      'varying vec2 border;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      float d=min(border.x,border.y),aa=max(.002,fwidth(d)*.5);
      float ink=1.-smoothstep(.037-aa,.037+aa,abs(d-.056));
      float edge=1.-smoothstep(.012-aa,.012+aa,abs(d-.12));
      vec3 thread=mix(vec3(.094,.04,.043),vec3(.96,.67,.31),step(d,.045));
      diffuseColor.rgb=mix(diffuseColor.rgb,thread,.87*ink);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.72,.39),.88*edge);
    `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
      #include <lights_fragment_end>
      // Sun through the cotton also lights the shaded face.
      #if NUM_DIR_LIGHTS > 0
        float through=max(0.,-dot(normal,directionalLights[0].direction));
        reflectedLight.directDiffuse+=.106*through*directionalLights[0].color*diffuseColor.rgb;
      #endif
    `,
        )
  }
  mat.customProgramCacheKey = () => (print === 'canvas' ? 'plain-cotton' : 'printed-cotton')
  fabrics.set(print, mat)
  return mat
}

export function clothBatch(root) {
  const bins = new Map()
  function panel(print, color, x, y, z, w, h, phase, rise = 0, far = false) {
    if (!bins.has(print)) bins.set(print, { position: [], color: [], uv: [], cut: [], index: [] })
    const g = bins.get(print)
    const cols = far ? (handheld ? 5 : 9) : handheld ? 10 : 18,
      rows = far ? (handheld ? 3 : 5) : handheld ? 6 : 11
    const tint = new T.Color(color)
    for (let a = 0; a <= rows; a++)
      for (let b = 0; b <= cols; b++) {
        const u = b / cols,
          v = a / rows,
          k = g.position.length / 3
        g.position.push(x + (u - 0.5) * w, y + (rise > 0 ? rise : -h) * v, z + (rise > 0 ? h * v : 0))
        g.uv.push(u, v)
        g.color.push(tint.r, tint.g, tint.b)
        g.cut.push(w, h, rise, phase)
        if (a && b) g.index.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
      }
  }
  function finish() {
    for (const [print, g] of bins) {
      const geo = new T.BufferGeometry()
      for (const [key, size] of [
        ['position', 3],
        ['uv', 2],
        ['color', 3],
        ['cut', 4],
      ])
        geo.setAttribute(key, new T.Float32BufferAttribute(g[key], size))
      geo.setIndex(g.index)
      geo.computeBoundingSphere()
      geo.boundingSphere.radius += 2
      const mesh = new T.Mesh(geo, fabric(print))
      mesh.castShadow = mesh.receiveShadow = true
      mesh.customDepthMaterial = depth
      mesh.userData.soft = true
      root.add(mesh)
    }
  }
  return { panel, finish }
}

// Keep all the cuts of each print in one draw, including the drying grounds.
export function harbourCloth(root, m, plan) {
  const { i } = plan,
    { dye, trim } = consignments[i]
  const { panel, finish } = clothBatch(root)
  const k = kit(m, 0, 0, 0)
  const teak = '#764329',
    rope = '#e9b96e',
    ivory = '#fff4db'
  function rail(x, y, z, half, tall) {
    m.cell(x, z)
    for (const side of [-1, 1]) {
      const a = x + side * half
      m.box(teak, a, 1.32, z, 0.15, y - 1.11, 0.15, 'teak')
      if (tall) k.rod(teak, [a, y - 0.91, z], [a - side * 0.65, y, z], 0.055)
      for (const v of [-0.125, 0.085]) m.box(rope, a, y + v, z, 0.183, 0.053, 0.182)
    }
    m.box('#aa6939', x, y - 0.056, z, half * 2 + 0.54, 0.113, 0.108, 'teak')
  }
  function rack(x, z, far) {
    const half = far ? 3 : 2.6,
      y = far ? 4.13 : 5.76
    rail(x, y, z, half, !far)
    for (let j = -1; j <= 1; j++) {
      const phase = x * 2.61 + j * 5.4,
        cx = x + j * half * 0.634,
        w = half * (0.537 + 0.026 * Math.sin(phase))
      const h = (far ? 1.82 : 2.38) + 0.2 * Math.cos(phase)
      let print = 'canvas',
        tint = j ? dye : ivory
      if (i === 8) {
        print = j === 0 ? 'chintz' : j === 1 ? 'madder' : 'siamese'
        tint = ivory
        if (x < 0 && j === 1) {
          print = 'canvas'
          tint = trim
        }
      } else if (i === 7) {
        print = j === 0 ? 'check' : 'canvas'
        tint = j === 1 ? dye : ivory
      } else if (i === 10) {
        print = j === 0 ? 'ikat' : 'canvas'
        tint = j === 1 ? trim : j === -1 ? dye : ivory
      }
      panel(print, tint, cx, y, z - 0.056, w, h, phase, 0, far)
      if (!far)
        for (const s of [-1, 1]) m.box(rope, cx + s * (w / 2 - 0.058), y - 0.109, z, 0.052, 0.205, 0.156)
    }
  }
  for (const { x, z } of plan.veils) rack(x, z, false)
  for (const q of plan.strandGoods) if (q.rack) rack(q.x, q.z, true)
  if (i === 5 || i === 7) {
    const half = i === 5 ? 6 : 4.45,
      height = i === 5 ? 6 : 6.64,
      rise = i === 5 ? 2.7 : 0.62
    rail(0, height, -2, half, true)
    rail(0, height + rise, 5, half, true)
    const width = half / 3
    for (let j = -3; j < 3; j++) {
      const color = j % 2 ? (i === 5 ? '#b74427' : dye) : ivory
      const x = (j + 0.5) * width
      panel('canvas', color, x, height, -2, width, 7, 0, rise)
      // Wrap over the near pole. A short free edge shades the landing.
      panel('canvas', color, x, height, -2.06, width, i === 5 ? 0.5 : 0.68, j, 0, true)
    }
  }
  finish()
}
