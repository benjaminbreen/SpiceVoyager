// A shared clock for the cooking pots, reed blinds and room lights. The
// intervals overlap so the neighbours don't all sit down at the same instant.
import * as T from 'three'
import { PaintedMaterial } from './finish.js'
import { breeze, bluster, downwind } from './ground.js'
import { handheld } from './mesh.js'
import { homes, ports } from './world.js'
import { lampGlow } from './lamplight.js'
import { site, height, lanes, lodge, camp } from './coasts.js'
import { lots } from './velha.js'
import { portRoof } from './roofline.js'

const { sin, cos, PI, hypot, max } = Math
const tau = 2 * PI
const rooms = new WeakMap()
const palettes = [
  ['#a44226', '#246355'],
  ['#205c54', '#ab4e2d'],
  ['#913728', '#274764'],
  ['#297268', '#bf6539'],
  ['#624131', '#978335'],
  ['#7a3430', '#60452c'],
  ['#913322', '#833e25'],
  ['#243e62', '#a33926'],
  ['#9b291d', '#287166'],
  ['#a23523', '#8d571e'],
  ['#255954', '#9a3d2f'],
  ['#873128', '#306149'],
]
const seedAt = (x, z) => {
  const n = sin(x * 12.4 + z * 0.47) * 481.79
  return n - Math.floor(n)
}
const step = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
export function kitchenHour(hour, seed = 0.5) {
  const t = hour + (seed - 0.5) * 1.47
  const lit = (a, b) => step(a - 0.84, a, t) * (1 - step(b, b + 0.94, t))
  return max(lit(5.98, 8.85), 0.84 * lit(11.57, 13.1), lit(17.49, 20.12))
}

// Soft edges with a little internal structure, made once and shared by
// every plume. The textures repeat neither with wind direction nor screen size.
let vapour
function cloud() {
  if (vapour) return vapour
  const n = 128,
    field = new Uint8Array(n * n)
  for (let j = 0; j < n; j++)
    for (let k = 0; k < n; k++) {
      const x = (2 * (k + 0.5)) / n - 1,
        y = (2 * (j + 0.5)) / n - 1
      const a = x + 0.17 * sin(5 * y + 1.15 * sin(4 * x)),
        b = y + 0.15 * sin(6 * x - 1.7 * sin(5 * y))
      const puff = 0.48 + 0.24 * sin(a * 8 + b * 4) + 0.17 * cos(b * 12 - a * 5) + 0.09 * sin(a * 29 + b * 37)
      const core = 1 - step(0.08, 1, hypot(x, y))
      field[j * n + k] = 255 * core * (0.15 + 0.84 * step(0.02, 0.92, puff + 0.13 * core))
    }
  vapour = new T.DataTexture(field, n, n, T.RedFormat)
  vapour.magFilter = T.LinearFilter
  vapour.minFilter = T.LinearMipmapLinearFilter
  vapour.generateMipmaps = vapour.needsUpdate = true
  return vapour
}

// A ribbon of rotating, overlapping wisps. Each one starts out narrow,
// rises almost vertically and is then carried off by the prevailing breeze.
function smoke(root, sources, uniforms) {
  const n = handheld ? 13 : 20,
    limit = handheld ? 14 : 29
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const origin = new T.InstancedBufferAttribute(new Float32Array(4 * limit * (n + 1)), 4).setUsage(
    T.DynamicDrawUsage,
  )
  const age = new T.InstancedBufferAttribute(new Float32Array(4 * limit * (n + 1)), 4).setUsage(
    T.DynamicDrawUsage,
  )
  geo.setAttribute('origin', origin)
  geo.setAttribute('wisp', age)
  const material = new PaintedMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...uniforms, puff: { value: cloud() } },
    vertexShader: `
      uniform float time,bluster,night,gold;
      uniform vec2 downwind;
      attribute vec4 origin,wisp;
      varying vec2 tex;
      varying vec4 tone;varying float coal;
      void main(){
        float k=wisp.x;
        coal=step(1.5,wisp.z);
        if(coal>.5){
          vec4 p=modelViewMatrix*vec4(origin.xyz,1.);
          p.xy+=position.xy*.61;
          p.z+=.196;
          gl_Position=projectionMatrix*p;
          tone=vec4(1.48,.45,.069,wisp.w*(.78+.13*sin(time*9.+23.*k)+.09*cos(time*13.)));
          tex=position.xy*vec2(.99,1.55);
          return;
        }
        float run=time*(.139+(.32-k*.13)*wisp.z*.48+.035*k);
        float life=fract(run+wisp.y);
        float turn=k*43.+wisp.y*23.;
        float plume=k*13.+time*1.33-life*7.5;
        float eddy=sin(plume)+.53*cos(plume*1.7+turn*.09);
        float wind=clamp(bluster,.21,1.91);
        float size=origin.w;
        float spread=life*(.76+life*.69);
        vec3 at=origin.xyz;
        at.y+=size*(life-.21*wind*life*life);
        at.xz+=size*life*(downwind*(.055+.93*wind*life)+vec2(eddy,cos(plume*.77))*(.084+.046*sin(turn)));
        vec4 p=modelViewMatrix*vec4(at,1.);
        float angle=turn+life*(1.7+sin(turn)*1.77);
        float c=cos(angle),s=sin(angle);
        float rad=size*(.065+.245*spread)*(.84+.23*cos(turn));
        p.xy+=position.xy*vec2(rad,rad*1.27);
        gl_Position=projectionMatrix*p;
        tex=.5+.5*mat2(c,s,-s,c)*position.xy;
        vec3 morning=mix(vec3(.87,.84,.78),vec3(1.,.95,.88),wisp.z);
        morning=mix(morning,vec3(.97,.67,.49),gold*.57);
        vec3 tint=mix(morning,vec3(.44,.49,.64),night);
        float fade=smoothstep(1.3,3.7,-p.z)*(1.-smoothstep(45.,102.,-p.z));
        float curl=.89+.11*cos(time*2.3-8.*life+k*27.);
        tone=vec4(tint,wisp.w*fade*curl*smoothstep(0.,.088,life)*(1.-smoothstep(.24,1.,life)));
      }`,
    fragmentShader: `uniform sampler2D puff;
      varying vec2 tex;varying vec4 tone;varying float coal;
      void main(){
        float mask=coal>.5?pow(max(0.,1.-length(tex)),2.24):texture2D(puff,tex).r;
        gl_FragColor=vec4(tone.rgb,tone.a*mask);
      }`,
  })
  const m = new T.Mesh(geo, material)
  m.name = 'Kitchen smoke'
  m.frustumCulled = false
  root.add(m)
  let cx = Infinity,
    cz = Infinity
  return (s, hour, rain, wide) => {
    if (hypot(s.x - cx, s.z - cz) > 6) {
      cx = s.x
      cz = s.z
      for (const q of sources) q.dist = hypot(q.x - cx, q.z - cz)
      sources.sort((a, b) => a.dist - b.dist)
    }
    let count = 0
    for (const q of sources) {
      if (count >= limit * n || q.dist > 103) break
      const meal = kitchenHour(hour, q.seed)
      const on = q.camp
        ? 1
        : q.steam
          ? max(meal, 0.24 * step(6, 8, hour) * (1 - step(16.5, 18.5, hour)))
          : meal
      if (on < 0.014) continue
      const opacity =
        on * (1 - rain * 0.75) * (1 - wide * 0.66) * (handheld ? 0.49 : 0.33) * (q.steam ? 0.9 : 1.18)
      if (q.steam && meal > 0.018) {
        origin.setXYZW(count, q.x, q.y - 0.389, q.z, 0)
        age.setXYZW(count, q.seed, 0, 2, meal * (0.21 + 0.63 * uniforms.lamps.value))
        count++
      }
      for (let j = 0; j < n; j++) {
        origin.setXYZW(count, q.x, q.y, q.z, q.size)
        age.setXYZW(count, q.seed, j / n, q.steam ? 1 : 0, opacity)
        count++
      }
    }
    m.visible = count > 0
    geo.instanceCount = count
    if (count) origin.needsUpdate = age.needsUpdate = true
  }
}

// Shade cloth, window recesses and earthenware use the same material.
// kind 0: clay and wood, 1: reed mat, 2: cotton, 3: window, 4: live coals.
function fabric(root, uniforms) {
  const xyz = [],
    rgb = [],
    uv = [],
    cuts = [],
    index = []
  const quad = (color, points, kind = 0, seed = 0, drop = 0, turn = 0, top = 0, end = 1) => {
    const c = new T.Color(color),
      j = xyz.length / 3
    for (const p of points) {
      xyz.push(...p)
      rgb.push(c.r, c.g, c.b)
      cuts.push(kind, seed, drop, turn)
    }
    uv.push(0, top, 1, top, 1, end, 0, end)
    index.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  function screen(x, y, z, turn, w, drop, c, kind = 1) {
    const a = cos(turn) * w * 0.5,
      b = -sin(turn) * w * 0.5
    const key = seedAt(x, z)
    const pt = (s, t) => [x + s * a, y - t * drop, z + s * b]
    const n = kind === 3 ? 1 : handheld ? 3 : 6
    if (kind !== 3) {
      const hem = (s, v, out) => [x + a * s + sin(turn) * out, y - drop + v, z + b * s + cos(turn) * out]
      quad(
        '#916039',
        [hem(-1, 0.041, 0.024), hem(1, 0.041, 0.024), hem(1, -0.038, 0.026), hem(-1, -0.038, 0.026)],
        kind,
        key,
        drop,
        turn,
        1,
        1,
      )
      if (!handheld) {
        quad(
          '#63452d',
          [hem(-1, -0.038, 0.026), hem(1, -0.038, 0.026), hem(1, -0.039, -0.038), hem(-1, -0.039, -0.038)],
          kind,
          key,
          drop,
          turn,
          1,
          1,
        )
      }
    }
    for (let j = 0; j < n; j++) {
      const u = j / n,
        v = (j + 1) / n
      quad(c, [pt(-1, u), pt(1, u), pt(1, v), pt(-1, v)], kind, key, drop, turn, u, v)
    }
  }

  // Three stones carry the blackened pot over the clay fire bowl. The
  // lighter line near the lip and the ring of coals remain visible on foot.
  function pot(x, y, z, seed) {
    const n = handheld ? 8 : 14
    const ring = (r, a, h) => [x + cos(a) * r, y + h, z + sin(a) * r]
    // Thin soot under the fire bowl, slightly above its supporting surface.
    quad(
      '#422920',
      [
        [x - 0.421, y + 0.019, z - 0.421],
        [x + 0.421, y + 0.019, z - 0.421],
        [x + 0.421, y + 0.019, z + 0.421],
        [x - 0.421, y + 0.019, z + 0.421],
      ],
      5,
    )
    const contour = [
      [0.285, 0, '#713728'],
      [0.35, 0.12, '#ae5033'],
      [0.37, 0.232, '#ec9a54'],
      [0.32, 0.26, '#733126'],
      [0.28, 0.177, '#281e1a'],
      [0.04, 0.245, '#8c3017', 4],
      [0, 0.246, '#291d18'],
      [0.164, 0.343, '#2d201b'],
      [0.29, 0.462, '#382824'],
      [0.24, 0.63, '#764131'],
      [0.196, 0.67, '#9f6438'],
      [0.21, 0.693, '#c9955b'],
      [0.16, 0.702, '#543329'],
      [0, 0.667, '#34201d'],
    ]
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        b = (tau * (j + 1)) / n
      for (let l = 1; l < contour.length; l++) {
        const [r, h] = contour[l - 1],
          [u, v, c, k] = contour[l]
        if (l === 7) {
          quad('#2c1e1b', [ring(0.04, a, 0.342), ring(0.04, b, 0.342), ring(u, b, v), ring(u, a, v)])
          continue
        }
        quad(c, [ring(r, a, h), ring(r, b, h), ring(u, b, v), ring(u, a, v)], k, seed)
      }
    }
    for (let j = 0; j < 11; j++) {
      const a = (tau * j) / 11
      const radius = 0.208 + 0.039 * cos(j * 2.13)
      const y = 0.252 + 0.034 * sin(j * 1.14)
      quad(j % 3 ? '#201921' : '#6f291a', [
        ring(0.085, a, 0.254),
        ring(radius, a - 0.27, 0.228),
        ring(radius, a + 0.03, y + 0.046),
        ring(radius, a + 0.27, 0.234),
      ])
    }
    for (let j = 0; j < 3; j++) {
      const a = (tau * j) / 3
      const stone = (u, t) => ring(0.29 - 0.078 * t, a + u, 0.202 + 0.211 * t)
      for (const s of [-1, 1])
        quad('#94492c', [stone(s * 0.33, 0), stone(0, 0), stone(0, 1), stone(s * 0.24, 1)])
      quad('#6d412c', [stone(-0.25, 1), stone(0.25, 1), stone(0.33, 0), stone(-0.33, 0)])
      for (const end of [-1, 1]) {
        const edge = ring(0.113, a + end * 0.51, 0.268)
        quad('#452924', [stone(0.31 * end, 0), stone(0.24 * end, 1), ring(0.115, a, 0.36), edge])
      }
    }
  }
  function finish() {
    if (!index.length) return
    const geo = new T.BufferGeometry()
    for (const [k, v, n] of [
      ['position', xyz, 3],
      ['color', rgb, 3],
      ['uv', uv, 2],
      ['cut', cuts, 4],
    ])
      geo.setAttribute(k, new T.Float32BufferAttribute(v, n))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader =
        `
        attribute vec4 cut;
        uniform float breeze,bluster,hour,wet,time,night,lamps;
        uniform vec2 downwind;
        varying vec4 weave;
        varying float heat;
        float burn(float t,float a,float b){
          return smoothstep(a-.84,a,t)*(1.-smoothstep(b,b+.94,t));
        }
        ` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        vec3 transformed=position;
        float type=cut.x,key=cut.y;
        float t=hour+(key-.5)*1.47;
        heat=0.;
        weave=vec4(uv,type,1.);
        if(type>.5&&type<2.5){
          float noon=smoothstep(8.12,10.7,t)*(1.-smoothstep(14.43,17.67,t));
          float closed=smoothstep(18.8,20.23,t)+1.-smoothstep(5.3,6.83,t);
          float show=.15+.21*key+.58*max(max(noon,wet),type<1.5?closed*.97:0.);
          vec2 outwards=vec2(sin(cut.w),cos(cut.w));
          float air=bluster*dot(downwind,outwards);
          float u=uv.y,phase=2.23*breeze+key*71.-u*3.1;
          float ripple=sin(phase)+.25*sin(phase*1.91);
          float move=(type<1.5?.052:.16)*u*show*(.53+air+.55*bluster*ripple);
          transformed.xz+=outwards*move;
          transformed.y+=cut.z*u*(1.-show)+.18*abs(move);
          weave.w=show;
        }else if(type>4.5){heat=0.;}else if(type>3.5){
          heat=max(burn(t,5.98,8.85),max(.84*burn(t,11.57,13.1),burn(t,17.49,20.12)));
          heat*=1.08+.17*sin(10.*time+key*31.)+.18*cos(15.*time+position.z*5.);
        }else if(type>2.5){
          heat=lamps*smoothstep(.18,.87,key+.22)*(.93+.07*sin(6.1*time+key*74.));
        }
      `,
        )
      shader.fragmentShader =
        `
        varying vec4 weave;
        varying float heat;
        ` +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        if(weave.z>4.5){
          if(length(weave.xy-.5)>.5)discard;
        }else if(weave.z>.5&&weave.z<2.5){
          float u=weave.x, v=(1.-weave.y)*weave.w;
          float edge=min(u,1.-u);
          float course=v*24.;
          float keep=1.-smoothstep(.33,.96,fwidth(course));
          float seam=1.-smoothstep(.02,.07,abs(edge-.093));
          float band=smoothstep(.08,.09,v)*(1.-smoothstep(.2,.21,v));
          float stripe=step(.037,v)*(1.-step(.052,v));
          float diamond=abs(fract((u-.01)*10.)-.5)+abs(v-.145)*8.1;
          vec3 dye=diffuseColor.rgb;
          vec3 mat=weave.z<1.5?mix(vec3(.75,.44,.17),dye,.17):mix(dye,vec3(.92,.69,.36),.1);
          mat=mix(mat,dye*.5,band);
          mat=mix(mat,vec3(.95,.72,.39),max(stripe,band*(1.-smoothstep(.22,.31,diamond))));
          mat*=.88+.12*keep*cos(course*6.28);
          mat*=1.-.45*step(edge,.024)-.32*step(v,.025)-.2*seam;
          mat*=.71+.32*smoothstep(0.,.41,weave.y);
          mat*=.93+.09*cos(u*18.)+.05*cos(u*42.+.2*v);
          mat=mix(mat,vec3(.16,.068,.026),1.-smoothstep(.008,.017,abs(edge-.059)));
          diffuseColor.rgb=mat;
        }
      `,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `
        if(weave.z>3.5)totalEmissiveRadiance+=vec3(2.3,.24,.018)*heat;
        else if(weave.z>2.5){
          vec2 q=weave.xy-.5;
          float core=1.-smoothstep(.03,.74,length(q));
          totalEmissiveRadiance+=vec3(1.,.34,.062)*(.18+.71*core)*heat;
        }
      `,
          )
    }
    const m = new T.Mesh(geo, mat)
    m.name = 'Reed shades and cooking pots'
    root.add(m)
  }
  return { screen, pot, finish }
}
function build(scene, i, plan, area) {
  const root = new T.Group()
  root.name = 'Household hours'
  scene.add(root)
  const uniforms = {
    breeze,
    bluster,
    downwind,
    hour: { value: 0 },
    wet: { value: 0 },
    time: { value: 0 },
    night: { value: 0 },
    gold: { value: 0 },
    lamps: lampGlow,
  }
  const { screen, pot, finish } = fabric(root, uniforms)
  const dyes = palettes[i]
  const sources = []
  const vent = (x, y, z, size, steam = false, camp = false) => {
    sources.push({ x, y, z, size, steam, camp, seed: seedAt(x, z) })
  }
  const kitchen = (x, y, z) => {
    pot(x, y, z, seedAt(x, z))
    vent(x, y + 0.68, z, 2.89, true)
  }
  const window = (x, y, z, turn, w, h) => screen(x, y, z, turn, w, h, '#271d19', 3)
  if (plan) {
    if (!plan.country)
      for (const [j, q] of plan.stops.slice(0, 3).entries()) {
        // Each vendor can lower the sides without covering the trade counter.
        for (const k of [-1, 1]) {
          screen(q.x + 2.53 * k, 4.61, q.z + 3.74, (k * PI) / 2, 3.68, 2.18, dyes[j % 2])
          screen(q.x + 2.12 * k, 4.13, q.z + 1.28, PI, 0.77, 1.28, dyes[j % 2], 2)
        }
        if (!j) kitchen(q.x - 2.074, 1.35, q.z + 0.932)
      }
    for (const [j, b] of plan.blocks.entries()) {
      const { x, z, w, d, side, shade } = b
      const shape = portRoof(i, b, plan.country)
      const { timber, parapet } = shape
      const y = 1.33 + (timber ? 1.42 : 0)
      const front = z + (side * d) / 2
      const s = shade < 0.5 ? 1 : -1
      if (b.croft) {
        const floor = 1.34 + (timber ? 1.4 : 0.16)
        for (const k of [-1, 1]) {
          window(x + w * k * 0.322, floor + 1.725, front + side * 0.061, side > 0 ? 0 : PI, 0.782, 0.69)
          if (b.croft < 3 || !handheld)
            screen(
              x + w * k * 0.286,
              floor + 1.957,
              front + side * (timber ? 0.22 : 1.332),
              side > 0 ? 0 : PI,
              w * 0.233,
              1.21,
              dyes[j % 2],
              (j % 2) + 1,
            )
        }
        if (b.croft <= 2) kitchen(x - side * s * w * 0.29, 1.34, front + side * 1.03)
      } else if (shade > 0.23 || hypot(x, z) < 42) {
        // The centre casement faces the lane along the short wall.
        for (const k of [-1, 1]) {
          screen(x + k * (w / 2 + 0.36), y + 2.32, z, (k * PI) / 2, 1.5, 1.42, dyes[j % 2], j % 3 ? 1 : 2)
        }
      }
      if (shade < 0.42 && hypot(x, z) > 39) continue
      // Hot air leaves beneath a roof's end, or behind the parapet of a
      // courtyard kitchen. No chimney is added through a palm roof.
      if (parapet) vent(x - w * 0.256, shape.eave + 0.105, z - side * d * 0.287, 5.16 + shade * 2.8)
      else vent(x + s * (w / 2 + shape.pad + 0.018), shape.eave - 0.19, z, 5.23 + shade * 2.17)
    }
  } else {
    const p = ports[i]
    if (area === 'town') {
      const market = p.market
      kitchen(market.x + 2.34, 1.24, market.z - 0.91)
      for (const [j, [cx, cz, w, d, turn]] of homes[i].entries()) {
        const pt = (a, h, b) => [
          p.x + cx + a * cos(turn) + b * sin(turn),
          1.16 + h,
          p.z + cz - a * sin(turn) + b * cos(turn),
        ]
        for (const k of [-1, 1]) {
          window(...pt(w * 0.326 * k, 2.264, d / 2 + 0.134), turn, 0.752, 1.165)
          const gallery = i === 1
          screen(
            ...pt(w * 0.312 * k, gallery ? 5.089 : 2.637, d / 2 + (gallery ? 0.78 : 0.88)),
            turn,
            w * 0.253,
            gallery ? 1.36 : 1.52,
            dyes[j % 2],
            j % 3 ? 1 : 2,
          )
        }
        const k = j % 2 ? 1 : -1
        if (i === 2) vent(...pt(w * 0.242 * k, 3.88, -0.87), 5.06)
        else vent(...pt(k * (w / 2 + 0.37), i ? 5.84 : 4.13, 0.12), 4.8)
      }
    }
    if (area === 'village') {
      const ground = height(i, 174, 6)
      const world = (x, y, z) => {
        const p = site(i, x, z)
        return [p.x, y + ground, p.z]
      }
      for (const [j, [x, z, w, d]] of lanes.slice(0, 5).entries()) {
        if (j === 3) continue
        const high = j === 1 ? 3.98 : j === 4 ? 3.35 : 2.85
        const sign = j < 3 ? 1 : -1
        const front = z + (sign * d) / 2
        const turn = (i === 2 ? PI / 2 : 0) + (sign === 1 ? 0 : PI)
        for (const k of [-1, 1]) {
          window(...world(x + k * w * 0.32, 2.14, front + sign * 0.144), turn, 1.075, 1.258)
          screen(
            ...world(x + k * w * 0.32, j === 1 ? 3.23 : high - 0.22, front + sign * (j === 1 ? 2.09 : 0.73)),
            turn,
            w * 0.247,
            1.55,
            dyes[j % 2],
            j === 1 ? 2 : 1,
          )
        }
        vent(
          ...world(
            x - 0.26 * w,
            high + (i === 2 ? 0.386 : i === 1 ? 1.61 : 1.14),
            z + sign * (j === 1 ? 1.11 : 0.422),
          ),
          5.45,
        )
      }
      kitchen(...world(171.77, 0.06, -1.94))
    }
    if (area === 'camp') {
      const [u, v] = camp[i],
        c = site(i, u, v)
      vent(c.x, height(i, u, v) + 0.741, c.z, 4.12, false, true)
    }
    if (i === 1 && area !== 'village') {
      // Existing Goan chimney caps, transformed exactly as the house walls.
      for (const b of lots) {
        if (Math.floor(b.detail * 107) % 3 !== 1) continue
        vent(
          p.x + b.x + b.w * 0.29 * b.c - 0.95 * b.s,
          height(1, -b.x, b.z) + b.h + 1.96,
          p.z + b.z - b.w * 0.29 * b.s - 0.95 * b.c,
          6.92,
        )
      }
    }
  }
  finish()
  const lift = smoke(root, sources, uniforms)
  return {
    i,
    area,
    root,
    update(s, day, air, time, wide) {
      uniforms.hour.value = day.hour
      uniforms.time.value = time
      uniforms.wet.value = air.rain
      uniforms.gold.value = day.gold * (1 - day.night)
      uniforms.night.value = day.night
      lift(s, day.hour, air.rain, wide)
    },
    dispose() {
      for (const o of root.children) {
        o.geometry.dispose()
        o.material.dispose()
      }
      root.removeFromParent()
    },
  }
}

// Keep the scene independent of the game state and replace only the visible
// district. Old town views share one local scene. The nine others share a second.
export function household(scene, i, s, day, air, time, wide, light, plan) {
  let active = rooms.get(scene)
  let area = plan
  if (!plan) {
    const { x, z } = ports[i],
      v = lodge(i),
      f = site(i, ...camp[i])
    if (hypot(s.x - x, s.z - z) < (light ? 30 : 76) && wide < 0.42) area = 'town'
    else if (hypot(s.x - v.x, s.z - v.z) < (light ? 54 : 89)) area = 'village'
    else if (hypot(s.x - f.x, s.z - f.z) < (handheld ? 36 : 53)) area = 'camp'
    else if (i === 1) area = 'city'
  }
  if (!area || wide > 0.6) {
    if (active) active.root.visible = false
    return
  }
  if (active?.i !== i || active.area !== area) {
    active?.dispose()
    active = build(scene, i, plan, area)
    rooms.set(scene, active)
  }
  active.root.visible = true
  active.update(s, day, air, time, wide)
}
