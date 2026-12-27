import { treeShader, plantShader } from './plantMotion.js'
import { rustlingGrass } from './plantContact.js'
import { plantStem } from './roots.js'
import { breeze } from './ground.js'
import * as T from 'three'
import { habitat, species, reedClumps } from './habitat.js'
import { botanicalAtlas } from './botanicalAtlas.js'
import { rng } from './world.js'
import { handheld } from './mesh.js'
import { sprays, leafLight } from './groves.js'
import { dissolve } from './finish.js'

const { sin, cos, hypot, PI } = Math
const timber = '#9e704e',
  bark = '#a58665',
  ivory = '#ffeecd'

// Batch the cutouts, solid joinery and ground fragments together. Retain
// ranges in the index so moving the camera never rebuilds the vertex data.
function build(env, low) {
  const plantIds = []
  const grass = []
  const pos = [],
    uv = [],
    col = [],
    flex = [],
    ind = [],
    spans = [],
    rounded = []
  // A pair of signed shorts ties the vertices of each plant to its
  // own root. The other geometry shares the batch but stays rigid.
  let base
  const offsets = []
  const color = new T.Color()
  const vertex = (tile, p, u, v, k, motion) => {
    pos.push(...p)
    uv.push(((tile % 4) + 0.025 + 0.95 * u) * 0.25, 1 - ((tile >> 2) + 0.975 - 0.95 * v) * 0.25)
    col.push(color.r * k, color.g * k, color.b * k)
    flex.push(motion)
    offsets.push(
      base ? Math.round((base.x - p[0]) * 2048) : 32767,
      base ? Math.round((base.z - p[2]) * 2048) : 32767,
    )
  }
  function quad(tile, tint, a, b, c, d, wind = 0, base = 1, v0 = 0, v1 = 1) {
    const n = pos.length / 3
    color.set(tint)
    vertex(tile, a, 0, v0, base + (1 - base) * v0, wind * v0)
    vertex(tile, b, 1, v0, base + (1 - base) * v0, wind * v0)
    vertex(tile, c, 1, v1, base + (1 - base) * v1, wind * v1)
    vertex(tile, d, 0, v1, base + (1 - base) * v1, wind * v1)
    ind.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  function pole(x, y, z, tx, ty, tz, r, tint, rt = r, tile = 10, n = 4) {
    const ring = (x, y, z, r, j) => [
      x + cos(((j + 0.5) * PI * 2) / n) * r,
      y,
      z + sin(((j + 0.5) * PI * 2) / n) * r,
    ]
    for (let j = 0; j < n; j++)
      quad(
        tile,
        tint,
        ring(x, y, z, r, j),
        ring(x, y, z, r, j + 1),
        ring(tx, ty, tz, rt, j + 1),
        ring(tx, ty, tz, rt, j),
        0,
        0.55,
      )
  }
  function panel(tile, tint, x, y, z, w, h, angle = 0, motion = 0, base = 1) {
    const u = w * 0.5 * cos(angle),
      v = w * 0.5 * sin(angle)
    quad(
      tile,
      tint,
      [x - u, y, z - v],
      [x + u, y, z + v],
      [x + u, y + h, z + v],
      [x - u, y + h, z - v],
      motion,
      base,
    )
  }
  function tuft(x, y, z, h, a, dry) {
    if (!base && h > 0.29) grass.push([x, y, z, h])
    const c = dry ? '#ebbb82' : a < 3 ? '#bed568' : '#7bb87d'
    for (let j = 0; j < 2; j++) panel(5, c, x, y - 0.065, z, 1.9 * h, h, a + j * 1.44, 0.34, 0.17)
  }
  function plant(q) {
    const { x, y, z, rot: a, scale: k, type } = q
    const dry = [2, 5, 6].includes(env.i)
    const R = rng(Math.floor(9101 * a))
    const salt = type === 'mangrove',
      thorn = type === 'acacia',
      fine = type === 'tamarisk'
    if (type === 'reed') {
      reedClumps(q, (u, v, h) => tuft(u, y, v, h, a, dry))
    } else if (salt || thorn || fine || type === 'neem') {
      const { h, r } = plantStem(q)
      pole(x, y - 0.24, z, x + 0.19 * k, y + h * 0.67, z, r, bark, 0.13 * k)
      const n = low ? 4 : 6
      const tint = thorn ? '#b4ba6d' : fine ? '#bdd39f' : salt ? '#86b98c' : '#8fbd5d'
      const tips = [{ p: [x + 0.19 * k, y + h * (thorn ? 1.06 : 1.16), z], r: k * (thorn ? 1.2 : 1.12) }]
      for (let j = 0; j < n; j++) {
        const b = a + j * 2.4,
          w = k * (thorn ? 2.17 : 1.25)
        const u = x + w * cos(b),
          v = z + w * sin(b),
          top = y + h + k * ((j % 3) * 0.32 - 0.1)
        pole(x + 0.13 * k, y + h * 0.48, z, u, top, v, 0.12 * k, bark, 0.036 * k, 0, 3)
        tips.push({ p: [u, top + 0.1 * k, v], r: k * (thorn ? 1.15 : 1.02) * (0.85 + 0.3 * R()) })
        if (salt && !low)
          pole(
            x + cos(b) * k * 0.8,
            y - 0.12,
            z + sin(b) * k * 0.8,
            x,
            y + 0.69 * k,
            z,
            0.057,
            bark,
            0.1,
            0,
            3,
          )
      }
      for (const q of sprays(R, tips, low ? 5 : 7, low ? 1.6 : 1.38, thorn ? 0.45 : 1)) {
        const base = pos.length / 3
        color.set(tint)
        q.corners.forEach((p, n) => vertex(4, p, n === 1 || n === 2 ? 1 : 0, n > 1 ? 1 : 0, q.light, -0.5))
        ind.push(base, base + 1, base + 2, base, base + 2, base + 3)
        rounded.push([base, q.normal])
      }
    } else {
      const nipa = type === 'nipa',
        fan = type === 'fan',
        banana = type === 'banana',
        date = type === 'date'
      const { h, r, dx, dz } = plantStem(q)
      if (!nipa) {
        pole(
          x,
          y - 0.29,
          z,
          x + dx,
          y + h + 0.06,
          z + dz,
          r,
          banana ? '#96ae54' : bark,
          r * 0.8,
          10,
          low ? 4 : 7,
        )
        if (!low && !banana)
          pole(
            x + dx * 0.92,
            y + h * 0.902,
            z + dz * 0.92,
            x + dx,
            y + h + 0.04,
            z + dz,
            r * 0.88,
            date ? '#80523a' : '#b1b647',
            r * 1.13,
            0,
            6,
          )
      }
      const n = low ? 8 : 15
      const cuts = low ? 2 : 3
      for (let j = 0; j < n; j++) {
        const angle = a + j * 2.399,
          u = cos(angle),
          v = sin(angle),
          f = j / n
        const len =
          k * (0.66 + R() * 0.53) * (nipa ? 3.16 : banana ? 2.34 : date ? 3.15 : fan ? 2.07 : 2.46)
        const tilt = f * 1.3 + (nipa ? 0.05 : -0.45)
        const width = len * (fan ? 0.39 : banana ? 0.26 : 0.14)
        const edge = (t, side) => {
          const reach = t * len * cos(tilt),
            lift = t * len * (sin(tilt) + (1 - t) * (fan ? 0.21 : 1.23))
          return [
            x + dx + u * reach - side * v * width,
            y + h + lift,
            z + dz + v * reach + side * u * width,
          ]
        }
        const c =
          f < 0.12
            ? dry
              ? '#c79551'
              : '#588750'
            : f > 0.71
              ? '#b5cd62'
              : date
                ? '#75ad8a'
                : j % 2
                  ? '#79ae4b'
                  : '#4c9a63'
        for (let l = 0; l < cuts; l++) {
          const v0 = l / cuts,
            v1 = (l + 1) / cuts
          quad(
            fan ? 2 : banana ? 3 : 1,
            c,
            edge(v0, -1),
            edge(v0, 1),
            edge(v1, 1),
            edge(v1, -1),
            k,
            0.33,
            v0,
            v1,
          )
        }
      }
      if (type === 'areca' || date)
        for (let j = -1; j < 2; j++) {
          panel(
            13,
            date ? '#ffb96c' : ivory,
            x + dx + 0.23 * j,
            y + h - 0.78,
            z + dz + 0.22,
            0.6,
            0.94,
            a + j,
            0.23,
          )
        }
    }
    const count = low ? 3 : 7
    for (let j = 0; j < count; j++) {
      const b = a + 2.39 * j,
        r = R() * 1.2 + 0.22
      tuft(x + r * cos(b), y, z + r * sin(b), (0.24 + 0.5 * R()) * k, b, dry)
    }
  }
  function store(b) {
    const { x, y, z, turn: d, type } = b
    const dry = type === 'coffee' || type === 'dates'
    const point = (u, v, w) => [x + u, y + v, z + w * d]
    const wall = (tile, tint, u, v, w, width, height) => panel(tile, tint, ...point(u, v, w), width, height)
    const high = (dry ? 3.28 : 4.14) + b.scale * 0.6
    for (const k of [-1, 1]) {
      for (const end of [-1, 1]) {
        const u = 2.46 * k,
          w = 1.55 * end
        pole(...point(u, -0.38, w), ...point(u, 2.93, w), 0.154, timber)
        pole(...point(u, 2.01, w), ...point(k * 1.61, 2.76, w), 0.075, timber)
        wall(0, ivory, u, 1.86, w + 0.116, 0.24, 0.11)
      }
      quad(
        8,
        dry ? '#ffd994' : '#ddb98b',
        point(-3.07, 2.69, k * 2.31),
        point(3.07, 2.69, k * 2.31),
        point(3.07, high, 0),
        point(-3.07, high, 0),
      )
      wall(10, timber, 0, 2.54, k * 2.25, 6.1, 0.17)
      if (!low)
        for (let j = -5; j <= 5; j++) {
          const u = j * 0.542
          const start = point(u, 2.54, k * 2.23)
          const end = point(u, high - 0.13, 0)
          quad(0, '#5d3924', start, point(u + 0.115, 2.54, k * 2.23), point(u + 0.115, high - 0.13, 0), end)
        }
      wall(10, timber, 0, 2.55, k * 1.57, 5.4, 0.23)
      wall(9, env.color, k * 2.01, 2.13, 1.62, 0.72, 0.43)
    }
    wall(10, timber, 0, high - 0.11, 0, 6.28, 0.19)
    for (let j = -1; j <= 1; j++) wall(12, '#bda786', j * 1.64, 0.08, -1.56, 1.65, 2.46)
    for (const k of [-1, 1]) {
      wall(10, timber, k * 0.82, 0, -1.53, 0.13, 2.62)
      const u = k * 2.48
      quad(
        12,
        '#beaa78',
        point(u, 0.09, -1.49),
        point(u, 0.09, -0.08),
        point(u, 2.53, -0.08),
        point(u, 2.53, -1.49),
      )
    }
    wall(10, timber, 0, 0.05, -0.76, 4.82, 0.72)
    quad(
      10,
      '#d19863',
      point(-2.41, 0.77, -0.76),
      point(2.41, 0.77, -0.76),
      point(2.41, 0.77, -1.53),
      point(-2.41, 0.77, -1.53),
    )
    if (['cloth', 'dye', 'sail'].includes(type)) {
      for (let j = -2; j <= 2; j++)
        wall(9, j % 2 ? '#edd09f' : env.color, j * 0.88, 0.67 + 0.17 * cos(j), -1.1, 0.84, 1.86)
    } else if (type === 'fish') {
      wall(7, ivory, 0, 0.61, -1, 4.8, 1.91)
      for (let j = -6; j <= 6; j++) {
        const u = j * 0.34,
          h = 2.3 - 0.2 * cos(j * 3)
        quad(
          0,
          '#c7d3bc',
          point(u, h - 0.69, -0.9),
          point(u + 0.115, h - 0.32, -0.9),
          point(u, h, -0.9),
          point(u - 0.12, h - 0.32, -0.9),
        )
      }
    } else if (type === 'saw' || type === 'tin') {
      for (let j = 0; j < 5; j++)
        wall(
          type === 'saw' ? 10 : 0,
          type === 'saw' ? '#dbb68a' : '#8b959c',
          0,
          0.78 + 0.163 * j,
          -1.12,
          4.53 - j * 0.46,
          0.154,
        )
    } else {
      for (let j = -2; j <= 2; j++) {
        const u = j * 0.86
        pole(...point(u, 0.776, -1.1), ...point(u, 1.27, -1.1), 0.28, '#f5cc9d', 0.406, 12, 8)
        const grain = type === 'dates' ? '#9d4724' : type === 'coffee' ? '#613f2b' : '#43382a'
        const rim = (a) => point(u + 0.386 * cos(a), 1.273, -1.1 + 0.386 * sin(a))
        for (let j = 0; j < 8; j++) {
          const peak = point(u, 1.46, -1.1)
          quad(0, grain, rim((j + 0.5) * PI * 0.25), rim((j + 1.5) * PI * 0.25), peak, peak, 0, 0.7)
        }
      }
      if (type === 'pepper')
        for (const k of [-1, 1])
          for (let j = 0; j < 4; j++)
            panel(13, '#ccdc98', ...point(k * 2.51, j * 0.55, 1.72), 0.89, 1.28, j * 0.39, 0.35)
      if (type === 'press') pole(...point(0, 0.72, -1), ...point(0.52, 2.8, -1), 0.15, timber)
    }
  }
  function groundCover(q) {
    const { x, y, z, rot, scale, type } = q
    const R = rng(Math.floor(rot * 99653))
    const dry = env.i === 5 || env.i === 6
    if (type === 'scree') {
      for (let j = 0; j < (low ? 4 : 9); j++) {
        const a = rot + j * 2.4,
          r = R() * 1.7,
          sz = (0.13 + R() * 0.35) * scale
        const u = x + cos(a) * r,
          v = z + sin(a) * r
        const top = [u + 0.23 * sz, y + sz * 0.73, v - 0.19 * sz]
        const pt = (k) => [u + sz * cos(k * 1.571 + a), y - 0.19, v + 0.74 * sz * sin(k * 1.571 + a)]
        const tone = j % 3 ? '#b5805b' : '#7f5346'
        for (let n = 0; n < 4; n++) quad(0, tone, pt(n), pt(n + 1), top, top, 0, 0.38)
      }
    }
    for (let j = 0; j < (low ? 3 : 6); j++) {
      const a = rot + 2.4 * j,
        r = R() * 1.32
      tuft(x + cos(a) * r, y - 0.03, z + sin(a) * r, (0.15 + R() * 0.58) * scale, a, dry)
    }
    if (!dry) {
      for (let n = 0; n < 5; n++) {
        const a = rot + 2.4 * n,
          dx = 0.24 * cos(a),
          dz = 0.24 * sin(a)
        const reach = scale * (0.42 + 0.62 * R())
        quad(
          3,
          n % 2 ? '#82b951' : '#5d9a68',
          [x + dz, y - 0.1, z - dx],
          [x - dz, y - 0.1, z + dx],
          [x - dz + dx * reach * 3, y + reach * 0.76, z + dx + dz * reach * 3],
          [x + dz + dx * reach * 3, y + reach * 0.76, z - dx + dz * reach * 3],
          0.26,
          0.19,
        )
      }
    }
  }
  function litter(q) {
    const { x, y, z, rot: a, type } = q,
      k = q.scale * 0.77
    const corner = (r, v, h = 0) => [
      x + k * (cos(a) * r - sin(a) * v),
      y - 0.011 + h,
      z + k * (sin(a) * r + cos(a) * v),
    ]
    const leaf = type === 'leaf'
    quad(
      leaf ? 6 : 11,
      ivory,
      corner(-0.89, -0.68),
      corner(0.89, -0.68),
      corner(0.89, 0.68),
      corner(-0.89, 0.68),
    )
    if (leaf) return
    const w = type === 'thread' || type === 'reed' ? 0.28 : 0.087
    const tint = { thread: env.color, reed: '#e0b775', tile: '#ae4928', clay: '#c0744d', shell: '#f5ecd9' }[
      type
    ]
    for (let j = 0; j < (low ? 1 : 3); j++) {
      const r = j * 0.18,
        v = 0.21 * sin(j * 9)
      quad(
        0,
        tint,
        corner(r - w, v),
        corner(r + 0.057, v - 0.046, 0.023),
        corner(r + w * 0.8, v + 0.04, 0.035),
        corner(r - 0.033, v + 0.061),
      )
    }
  }
  function batch(list, make, range) {
    for (const q of list) {
      const start = ind.length
      base = make === plant ? q : null
      make(q)
      if (make === plant) plantIds.push({ q, from: ind[start], until: pos.length / 3 })
      spans.push({ x: q.x, z: q.z, start, end: ind.length, range })
    }
  }
  batch(env.sheds, store, low ? 96 : 196)
  batch(env.edges, plant, low ? 42 : 101)
  batch(env.gardens, plant, low ? 43 : 111)
  batch(env.understory, groundCover, low ? 32 : 66)
  rustlingGrass(env, grass)
  batch(env.scatter, litter, low ? 18 : 31)
  const geo = new T.BufferGeometry()
  for (const [name, arr, size] of [
    ['position', pos, 3],
    ['color', col, 3],
    ['uv', uv, 2],
    ['flex', flex, 1],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, size))
  geo.setAttribute('toRoot', new T.Int16BufferAttribute(offsets, 2))
  geo.setIndex(ind)
  geo.computeVertexNormals()
  for (const [n, way] of rounded) for (let j = 0; j < 4; j++) geo.attributes.normal.setXYZ(n + j, ...way)
  const index = geo.index,
    full = index.array.slice()
  index.setUsage(T.DynamicDrawUsage)
  return {
    geo,
    plantIds,
    focus(x, z, high) {
      let n = 0
      for (const q of spans) {
        if (hypot(x - q.x, z - q.z) > q.range * (high ? (q.range >= 90 ? 2 : 0.75) : 1)) continue
        index.array.set(full.subarray(q.start, q.end), n)
        n += q.end - q.start
      }
      geo.setDrawRange(0, n)
      index.clearUpdateRanges()
      index.addUpdateRange(0, Math.max(1, n))
      index.needsUpdate = true
    },
  }
}

export function detailArt(root, i) {
  const wind = { value: 0 },
    walker = { value: new T.Vector3() }
  const mat = new T.MeshLambertMaterial({
    map: botanicalAtlas(),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.37,
    alphaToCoverage: !handheld,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.gust = wind
    s.uniforms.foot = walker
    s.vertexShader =
      treeShader(s) +
      plantShader(s) +
      'attribute float flex; attribute vec2 toRoot; uniform float gust; uniform vec3 foot; varying float leaf;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      leaf=flex;
      if(shakeCount>0 && toRoot.x<32766.)transformed+=shiver(position.xz+toRoot/2048.,position,min(1.,abs(flex)*1.55),.01);
      if(flex!=0.){
        float give=abs(flex);
        vec3 bend=partLeaves(position,1.35);
        transformed.xz+=give*(.11*sin(gust*1.84+position.z*.7+position.x*.48)*vec2(1.,.46)+bend.xz*1.39);
        transformed.y+=bend.y*.69*give;
      }
    `,
      )
    s.fragmentShader =
      'varying float leaf; uniform vec3 foot;\n' +
      s.fragmentShader
        .replace(
          '#include <alphatest_fragment>',
          `
      #include <alphatest_fragment>
      vec3 eyeToHero=(viewMatrix*vec4(foot,1.)).xyz;
      float sight=length(eyeToHero);
      if(sight<18.){
        float u=dot(-vViewPosition,eyeToHero)/max(.1,sight*sight);
        float spread=length(vViewPosition+u*eyeToHero);
        float visibility=smoothstep(.86,1.56,spread)+smoothstep(.86,1.,u);
        ${dissolve('min(1.,visibility)')}
      }
    `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
      #include <normal_fragment_begin>
      // The crowns of trees carry the light of their own shape.
      normal=leaf<0.?normalize(vNormal):normalize(mix(normal,viewMatrix[1].xyz,.79*smoothstep(.0,.12,leaf)));
    `,
        )
    leafLight(s, 'min(1.,abs(leaf)*4.)', 'leaf<0.')
  }
  const ray = new T.Raycaster(),
    mouse = new T.Vector2()
  let batch, m, env, light, cx, cz, high
  function identify(cam, x, y) {
    if (!m?.visible || high || !root.visible) return
    mouse.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
    ray.setFromCamera(mouse, cam)
    ray.far = 31
    for (const hit of ray.intersectObject(m, false)) {
      // A cutout is transparent between the individual leaflets.
      const u = hit.uv
      if (!solid(mat.map.image, u)) continue
      const entry = batch.plantIds.find((b) => b.from <= hit.face.a && hit.face.a < b.until)
      if (!entry) return
      const plant = entry.q
      return [...species[plant.type], env.edges.includes(plant) ? 'Water’s edge' : 'Garden']
    }
  }
  return {
    identify,
    update(s, wide, low, t, storm) {
      if (!batch || env.country !== !!s.country || low !== light) {
        env = habitat(i, !!s.country)
        light = low
        if (m) {
          root.remove(m)
          batch.geo.dispose()
        }
        batch = build(env, low)
        m = new T.Mesh(batch.geo, mat)
        m.receiveShadow = true
        m.castShadow = !low
        root.add(m)
        cx = undefined
      }
      wind.value = breeze.value
      walker.value.set(s.x, s.y + 1.19, s.z)
      const x = Math.round(s.x / 8) * 8,
        z = Math.round(s.z / 8) * 8,
        h = wide > 0.43
      if (cx !== x || cz !== z || high !== h) {
        cx = x
        cz = z
        high = h
        batch.focus(x, z, h)
      }
    },
    dispose() {
      mat.dispose()
    },
  }
}

let mask
function solid(image, uv) {
  if (!mask) {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const g = c.getContext('2d')
    g.drawImage(image, 0, 0, 512, 512)
    mask = g.getImageData(0, 0, 512, 512).data
  }
  return mask[4 * (Math.floor(uv.x * 512) + 512 * Math.floor((1 - uv.y) * 512)) + 3] > 100
}
