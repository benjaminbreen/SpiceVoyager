import * as T from 'three'
import { asset } from './assets.js'
import { clearance } from './caves.js'
import { PaintedMaterial } from './finish.js'
import { handheld, swatch } from './mesh.js'
import { skyFragment, puffs } from './sky.js'
import { ripples } from './surf.js'
import { clamp, rng } from './world.js'
import { workYards } from './expeditionArt.js'

const { sin, cos, min, max, floor } = Math

// The inspection yards in Goa are paved. The tide reaches the edges of
// the pearl banks and the mudflats, leaving a dry route between stations.
function tide(port, x, z, bank) {
  if (port === 1) return -2
  return (port === 0 ? 1.24 : 0.97) - bank + 0.33 * sin(z * 1.08 + x * 0.49) + 0.16 * cos(x * 2.37 - z * 0.74)
}
export function poolDepth(layout, x, z) {
  return tide(layout.port, x, z, clearance(layout, x, z))
}

const daylight = [
  {
    dir: [-0.73, 0.92, -0.37],
    sun: 0xffe6b9,
    sky: 0xfff7ec,
    bounce: 0xd2a078,
    power: 2.32,
    fill: 1.56,
    fog: 0xd9eef0,
    dusk: 0.018,
  },
  {
    dir: [0.94, 0.67, -0.34],
    sun: 0xffdd9b,
    sky: 0xffebe3,
    bounce: 0xcf8870,
    power: 2.62,
    fill: 1.59,
    fog: 0xf4d6ae,
    dusk: 0.27,
  },
  {
    dir: [-0.6, 0.185, -0.91],
    sun: 0xffbc78,
    sky: 0xfbe0e4,
    bounce: 0xcf9983,
    power: 3.7,
    fill: 1.52,
    fog: 0xf6b38a,
    dusk: 0.79,
  },
]

// Both sides of a shared triangle edge use its lower index to interpolate
// the boundary. This gives a joined line to run rope or masonry along.
function contour(points, indices) {
  const lines = new Map()
  function cut(a, b) {
    if (a > b) [a, b] = [b, a]
    const p = points[a],
      q = points[b],
      t = (0.16 - p.d) / (q.d - p.d)
    return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, key: a * points.length + b }
  }
  for (let i = 0; i < indices.length; i += 3) {
    let first
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j],
        b = indices[i + ((j + 1) % 3)]
      if (points[a].d > 0.16 === points[b].d > 0.16) continue
      const cross = cut(a, b)
      if (!first) first = cross
      else {
        if (!lines.has(first.key)) lines.set(first.key, [])
        if (!lines.has(cross.key)) lines.set(cross.key, [])
        lines.get(first.key).push(cross)
        lines.get(cross.key).push(first)
      }
    }
  }
  const loops = []
  while (lines.size) {
    const line = []
    let p = lines.values().next().value[0]
    while (p && lines.has(p.key)) {
      line.push(p)
      const pair = lines.get(p.key)
      lines.delete(p.key)
      p = lines.has(pair[0].key) ? pair[0] : pair[1]
    }
    if (line.length > 5) loops.push(line)
  }
  return loops
}

// Sample the shore once. The ground, tide and edging follow these same
// vertices. Only a handful of extra rows are needed beyond the working yard.
function shore(layout) {
  const { port, rooms } = layout
  const step = handheld ? 0.84 : 0.62
  const edge = (axis) => {
    const start = floor(min(...rooms.map((r) => r[axis] - r.r)) - 7)
    const stop = max(...rooms.map((r) => r[axis] + r.r)) + 7
    const list = [start - 381, start - 92, start - 32, start - 12, start - 4]
    for (let x = start; x < stop; x += step) list.push(x)
    list.push(stop + 4, stop + 12, stop + 32, stop + 92, stop + 381)
    return list
  }
  const xs = edge('x'),
    zs = edge('z'),
    points = [],
    ground = [],
    sea = [],
    height = [],
    mark = [],
    triangles = [],
    wet = []
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i],
        z = zs[j],
        d = clearance(layout, x, z)
      const reach = tide(port, x, z, d)
      let focus = 0
      for (const r of rooms) {
        const dx = r.x - x,
          dz = r.z - z
        focus = max(focus, 1 - (dx * dx + dz * dz) / 4.1)
      }
      const bed =
        port === 1 ? 0 : -0.012 * clamp(reach + 0.7, 0, 2) - 0.07 * max(0, reach) - 0.18 * max(0, -d)
      const y = max(-2, bed)
      const k = points.length
      points.push({ x, z, d })
      ground.push(x, y, z)
      mark.push(d, reach, focus)
      if (port !== 1) {
        sea.push(x, -0.011, z)
        height.push(reach)
      }
      if (!i || !j) continue
      const a = k - xs.length - 1,
        b = a + 1,
        c = k - 1
      if (port === 1 || max(d, points[a].d, points[b].d, points[c].d) > -3) triangles.push(a, c, b, b, c, k)
      if (port !== 1 && min(d, points[a].d, points[b].d, points[c].d) < 2.8) wet.push(a, c, b, b, c, k)
    }
  function sheet(coords, indices, name, array, n) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geo.setAttribute(name, new T.Float32BufferAttribute(array, n))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }
  return {
    ground: sheet(ground, triangles, 'bank', mark, 3),
    water: sea.length ? sheet(sea, wet, 'depth', height, 1) : null,
    fence: contour(points, triangles),
  }
}

function earth(port, feet) {
  const material = new T.MeshStandardMaterial({ roughness: 0.91 })
  material.customProgramCacheKey = () => 'work-yard-' + port
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      sand: { value: swatch('sand') },
      grit: { value: swatch(port === 1 ? 'masonry' : port === 2 ? 'clay' : 'rock') },
      feet,
    })
    shader.vertexShader =
      'attribute vec3 bank;varying vec3 station;varying vec2 yard;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       yard=position.xz;
       station=bank;
      `,
      )
    shader.fragmentShader =
      `
      varying vec3 station; varying vec2 yard;
      uniform sampler2D sand,grit;
      uniform vec2 feet;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.0671,.00584))));}
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 q=yard+vec2(2.13,-.16);
      vec2 skew=mat2(.84,.55,-.55,.84)*q;
      float wet=smoothstep(-1.1,.31,station.y);
      float dust=texture2D(sand,skew*.42).g;
      float dirt=texture2D(grit,skew*.263+.019*sin(q*.96)).g;
      float fleck=texture2D(grit,skew*.71).r;
      float ripple=.5+.5*cos(q.y*13.+q.x*4.+sin(q.x*1.36)*2.+sin(q.y*2.11));
      float path=smoothstep(.23,3.46,station.x+.16*sin(q.x*3.));
      vec3 earth;
      ${
        port === 1
          ? `
      vec2 row=q*vec2(1.53,2.95);
      row.x+=.5*mod(floor(row.y),2.);
      vec2 edge=abs(fract(row)-.5);
      float brick=hash(floor(row));
      float seam=smoothstep(.441,.505,max(edge.x+.013,edge.y)+.025*dirt);
      vec3 paving=mix(vec3(.342,.144,.085),vec3(.614,.345,.202),brick);
      earth=mix(paving,vec3(.184,.095,.048),seam*.79)*( .82+dirt*.92+.38*(dust-.5) );
      earth=mix(earth,vec3(.54,.334,.181),path*.35+.12*ripple);
      earth=mix(earth,vec3(.24,.13,.068)*(.54+1.53*dirt),1.-smoothstep(-4.2,-1.8,station.x));
      `
          : port === 2
            ? `
      vec3 silt=mix(vec3(.25,.135,.075),vec3(.6,.352,.193),path);
      earth=silt*(.44+dust*.62+dirt*.81+.39*fleck+.062*ripple);
      earth=mix(earth,earth*vec3(.48,.49,.54),wet);
      `
            : `
      vec3 grain=texture2D(sand,skew*.42).rgb;
      vec3 coral=vec3(.79,.612,.372)*(.56+dirt*1.34+.38*fleck+.07*ripple);
      earth=mix(coral,grain,.47+.42*path)*vec3(1.,1.15,1.37);
      earth*=1.+.066*cos(.79*q.x-.63*q.y)+ripple*.051;
      earth=mix(earth,earth*vec3(.59,.64,.74),wet);
      `
      }
      // Coarse shell and salt fragments in sandy soil, and a worn margin
      // where dry mud meets the water.
      if(${port !== 1 ? 'true' : 'false'}){
        vec2 cells=skew*vec2(3.3,4.8);
        float seed=hash(floor(cells));
        vec2 d=fract(cells)-.5-.24*sin(vec2(29.,67.)*seed);
        float speck=length(d);
        float presence=smoothstep(.87,.99,seed)*(1.-smoothstep(5.,9.,station.x));
        earth*=1.-.45*presence*(1.-smoothstep(.16,.26,speck));
        earth=mix(earth,vec3(.91,.8,.53),presence*(1.-smoothstep(.1,.17,length(d+vec2(.038,.024)))));
      }
      diffuseColor.rgb=earth;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec2 foot=yard-feet;
      float contact=.61*exp(-dot(foot,foot)*7.)+.32*smoothstep(.0,.82,station.z);
      outgoingLight*=1.-contact;
      #include <opaque_fragment>
    `,
        )
  }
  return material
}

const waterVertex = `
  attribute float depth;
  varying float bank;
  varying vec3 point;
  uniform float time;
  void main(){
    point=position;
    bank=depth;
    float wave=sin(position.x*1.28+position.z*1.6+time*1.76);
    point.y+=smoothstep(1.48,4.,depth)*(.05*wave+.025*sin(position.z*3.1-time*1.31));
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
  }`
const waterFragment = `
  varying vec3 point;
  varying float bank;
  uniform sampler2D chop,mirror,sand;
  uniform float time,reflections,delta;
  uniform mat4 reflected;
  uniform vec3 sunDir,horizon,stepAt;
  void main(){
    vec2 q=point.xz;
    float range=length(cameraPosition-point);
    vec3 eye=normalize(cameraPosition-point);
    vec4 a=texture2D(chop,q*vec2(.054,.119)+time*vec2(.024,-.017));
    vec4 b=texture2D(chop,q.yx*vec2(.088,.125)+time*vec2(.021,-.011));
    float depth=max(0.,bank+(a.b-.5)*.46+.086*sin(time*1.55+q.x*2.));
    vec2 slopes=(a.rg+b.gr-1.)*(.16+.06*(1.-delta));
    float age=time-stepAt.z;
    float ripple=abs(length(stepAt.xy-q)-age*1.96);
    float ring=(1.-smoothstep(.01,.10,ripple))*max(0.,1.-age);
    slopes+=ring*.07;
    vec3 n=normalize(vec3(slopes.x,1.,slopes.y));
    vec3 ray=reflect(-eye,n);
    float fresnel=.12+.7*pow(1.-clamp(dot(n,eye),0.,1.),3.);
    vec3 sky=horizon;
    if(reflections>.5){
      vec4 pos=reflected*vec4(point,1.);
      vec2 uv=pos.xy/pos.w*.5+.5+slopes*.168;
      sky=sRGBTransferOETF(texture2D(mirror,clamp(uv,.001,.999))).rgb;
    }
    float grain=texture2D(sand,q*.33+slopes*.049).g;
    vec3 bed=mix(vec3(.68,.755,.625),vec3(.565,.402,.28),delta)*(.58+.81*grain);
    vec3 deep=mix(vec3(.029,.328,.405),vec3(.124,.307,.306),delta);
    vec3 shallow=mix(vec3(.075,.701,.676),vec3(.285,.402,.316),delta);
    vec3 color=mix(bed,mix(shallow,deep,smoothstep(1.,12.,depth)),smoothstep(.12,2.65,depth));
    color+=vec3(.38,.44,.39)*a.a*b.a*(1.-smoothstep(.83,3.,depth));
    color=mix(color,sky,clamp(fresnel+.22*delta,.06,.86));
    float shore=1.-smoothstep(.0,.24,depth);
    float foam=sin(depth*7.+a.b*4.-time*2.)*.5+.5;
    color+=vec3(.84,.93,.79)*(.41*shore+.12*foam*foam*a.a+ring*.17)*(1.-.54*delta);
    float alignment=max(0.,dot(sunDir,ray));
    color+=mix(vec3(1.,.99,.85),vec3(1.,.59,.19),delta)*(.32*pow(alignment,40.)+1.36*pow(alignment,520.));
    gl_FragColor=vec4(mix(color,horizon,smoothstep(80.,292.,range)),1.);
  }`

// Reflect the same sky, moored vessels and buildings in the rippled surface.
// Light mode uses sky colour and the sun glint without a second scene pass.
function reflection(scene, water, uniforms, light) {
  const target = new T.WebGLRenderTarget(496, 286, { colorSpace: T.SRGBColorSpace })
  const mirror = new T.PerspectiveCamera(),
    direction = new T.Vector3()
  uniforms.mirror.value = target.texture
  scene.onBeforeRender = (renderer, _, camera) => {
    if (camera === mirror) return
    // Wait for the first main pass to allocate the comparison sampler.
    uniforms.reflections.value = renderer.shadowMap.enabled && !handheld && light.shadow.map ? 1 : 0
    if (!uniforms.reflections.value) return
    mirror.copy(camera, false)
    mirror.position.y = -camera.position.y - 0.022
    camera.getWorldDirection(direction)
    direction.y *= -1
    mirror.lookAt(direction.add(mirror.position))
    mirror.updateMatrixWorld()
    uniforms.reflected.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    const previous = renderer.getRenderTarget(),
      auto = renderer.shadowMap.autoUpdate
    water.visible = false
    try {
      renderer.shadowMap.autoUpdate = false
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
    } finally {
      renderer.shadowMap.autoUpdate = auto
      renderer.setRenderTarget(previous)
      water.visible = true
    }
  }
  return () => {
    scene.onBeforeRender = T.Scene.prototype.onBeforeRender
    target.dispose()
  }
}

export function grotto(layout) {
  const { port } = layout
  const sun = daylight[port]
  const scene = new T.Scene()
  scene.background = new T.Color(sun.fog)
  scene.fog = new T.FogExp2(sun.fog, port === 0 ? 0.012 : port === 1 ? 0.016 : 0.014)
  const dir = new T.Vector3(...sun.dir).normalize()
  const light = new T.DirectionalLight(sun.sun, sun.power)
  light.castShadow = true
  light.shadow.mapSize.set(handheld ? 768 : 1536, handheld ? 768 : 1536)
  Object.assign(light.shadow.camera, { left: -22, right: 22, bottom: -22, top: 22, near: 1, far: 103 })
  light.shadow.normalBias = 0.029
  light.shadow.bias = -0.00022
  light.shadow.radius = 2.2
  const fill = new T.HemisphereLight(sun.sky, sun.bounce, sun.fill)
  const rim = new T.DirectionalLight(0xbce1f1, port === 2 ? 0.52 : 0.31)
  rim.position.set(-dir.x, 0.43, -dir.z)
  scene.add(light, light.target, fill, rim)
  const atlas = new T.TextureLoader().load(asset('monsoon-clouds.webp'))
  atlas.wrapS = T.RepeatWrapping
  const chop = ripples()
  const uniforms = {
    mandovi: { value: port === 1 ? 1 : 0 },
    grade: { value: 0 },
    time: { value: 0 },
    storm: { value: 0 },
    chop: { value: chop },
    dusk: { value: sun.dusk },
    darkness: { value: 0 },
    clouds: { value: atlas },
    puff: { value: puffs() },
    sunDir: { value: dir },
    delta: { value: port === 2 ? 1 : 0 },
    reflected: { value: new T.Matrix4() },
    reflections: { value: 0 },
    mirror: { value: null },
    horizon: { value: scene.background.clone().convertLinearToSRGB() },
    sand: { value: swatch('sand') },
    feet: { value: new T.Vector2() },
    stepAt: { value: new T.Vector3(0, 0, -10) },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(380, 40, 24),
    new PaintedMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d,1.);}',
      fragmentShader: skyFragment,
    }),
  )
  sky.renderOrder = 7
  sky.frustumCulled = false
  const terrain = shore(layout)
  const base = new T.Mesh(terrain.ground, earth(port, uniforms.feet))
  base.receiveShadow = true
  scene.add(sky, base)
  let water, stop
  if (terrain.water) {
    water = new T.Mesh(
      terrain.water,
      new PaintedMaterial({ uniforms, vertexShader: waterVertex, fragmentShader: waterFragment }),
    )
    scene.add(water)
    stop = reflection(scene, water, uniforms, light)
  }
  const yard = workYards(scene, layout, terrain.fence, rng(layout.seed))
  return {
    scene,
    update(t, player) {
      uniforms.time.value = t
      const { x, z } = player
      uniforms.feet.value.set(x, z)
      const step = uniforms.stepAt.value
      if (t - step.z > 0.25 && (x - step.x) ** 2 + (z - step.y) ** 2 > 0.74) step.set(x, z, t)
      light.target.position.set(x, 0, z)
      light.position.copy(light.target.position).addScaledVector(dir, 51)
      yard.update(t, player)
    },
    dispose() {
      stop?.()
      yard.dispose()
      light.shadow.dispose()
      atlas.dispose()
      chop.dispose()
      for (const item of [sky, base, water])
        if (item) {
          scene.remove(item)
          item.geometry.dispose()
          item.material.dispose()
        }
      scene.remove(light, light.target, fill, rim)
    },
  }
}
