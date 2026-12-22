import { handheld, group, surface, box, cyl, path, rod, cloth, ring, bake } from './mesh.js'
import { waveHeight } from './ocean.js'
import { fleetBerths } from './world.js'

const sum = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k)
const rope = '#674530',
  line = '#b29360',
  gunwale = '#4f2920'
function panel(g, a, b, c) {
  for (let j = 0; j < a.length - 1; j++) cloth(g, c, [a[j], a[j + 1], b[j + 1], b[j]], [[0, 1, 2, 0, 2, 3]])
}
// The head stays laced to the mast. A travelling fold opens out towards the tail.
export function pennant(g, color, start, end, height, clock) {
  const pts = [],
    faces = []
  const steps = handheld ? 8 : 16
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      p = sum(start, end, t)
    pts.push(p, [p[0], p[1] - height * (1 - 0.95 * t), p[2]])
    const j = i * 2
    if (i) faces.push([j - 2, j - 1, j, j, j - 1, j + 1])
  }
  const m = cloth(g, color, pts, faces)
  const base = m.material
  const mat = (m.material = base.clone())
  mat.customProgramCacheKey = () => 'streamer'
  mat.onBeforeCompile = (shader) => {
    base.onBeforeCompile(shader)
    shader.uniforms.gust = clock
    shader.vertexShader =
      'uniform float gust;varying float run;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      run=floor(float(gl_VertexID)*.5)/${steps}.;
      float phase=run*9.-gust*6.4+position.y*.8;
      transformed.x+=run*(.16*sin(phase)+.13*sin(.7*phase));
      transformed.y+=run*(.075*cos(phase)+.049*sin(2.*phase)-.11);
    `,
      )
    shader.fragmentShader =
      'varying float run;uniform float gust;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.69,.32),1.-smoothstep(.015,.027,abs(run-.127)));
      diffuseColor.rgb*=1.+.27*run*sin(run*9.-gust*6.4);
    `,
      )
  }
  m.castShadow = false
}
export function boat(root, scale = 1, style = 0) {
  let frame = group(root),
    h = group(frame)
  frame.scale.setScalar(scale)
  // Each strake follows the same stations from raised stern to fine stem.
  function section(t, v, side) {
    const z = t * 8 - 3.85
    const beam = 0.54 * (1 - t) + 0.87 * Math.sin(Math.PI * t) ** 0.84
    const sheer = 0.78 + 0.57 * (Math.abs(t - 0.48) * 2) ** 3 + 0.39 * t ** 7
    return [
      side * beam * (0.13 + 1.05 * Math.sin(v * 1.47)),
      0.5 * (v - 1) + sheer * v - 0.13,
      z + (t - 0.42) * v * 0.85,
    ]
  }
  const segments = handheld ? 10 : 22
  let stations = (f) => Array.from({ length: segments + 1 }, (_, i) => f(i / segments))
  for (let s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      let v = i * 0.1
      let a = stations((t) => section(t, v, s)),
        b = stations((t) => section(t, v + 0.1, s))
      panel(
        h,
        a,
        b,
        i < 4
          ? '#3f211a'
          : i === 7
            ? ['#1b5550', '#853721', '#234660'][style]
            : surface('teak', ['#b49885', '#efc5a3', '#ae8972'][i % 3], 0.34, 0.81, 'zy'),
      )
      if (i === 6 || i === 8 || i === 9) path(h, i === 9 ? gunwale : '#dfb779', b, i === 9 ? 0.067 : 0.024)
    }
    for (let k = 1; k < 16; k++) {
      const t = k / 16,
        a = section(t, 0.92, s)
      rod(h, a[2] < -2 ? '#713521' : gunwale, a, [a[0], a[1] + 0.3, a[2]], 0.035)
    }
    path(
      h,
      gunwale,
      stations((t) => {
        let a = section(t, 0.93, s)
        a[1] += 0.289
        return a
      }),
      0.039,
    )
  }
  for (let j = 0; j < 38; j++) {
    let v = j / 38,
      w = (j + 0.965) / 38
    let deck = (t, s) => {
      let p = section(t, 0.93, s)
      p[1] = 0.607 + Math.max(0, 0.25 - t) * 1.84 + 0.27 * t ** 6
      return p
    }
    cloth(
      h,
      surface('teak', j % 3 ? '#f1cfa7' : '#e6c8b4', 0.38, 0.65, 'xz'),
      [deck(v, -1), deck(v, 1), deck(w, 1), deck(w, -1)],
      [[0, 1, 2, 0, 2, 3]],
    )
  }
  for (let v = 0; v < 0.99; v += 0.1)
    panel(
      h,
      [section(0, v, 1), section(0, v + 0.1, 1)],
      [section(0, v, -1), section(0, v + 0.1, -1)],
      '#63331f',
    )
  rod(h, gunwale, [0, -0.51, -3.88], [0, 1.46, -4.25], 0.111)
  rod(h, gunwale, [0, -0.58, 4.12], [0, 2.07, 4.86], 0.071, 0.126)
  box(h, '#995531', 0, 0.132, -4.19, 0.108, 1.57, 0.53).rotation.x = -0.19
  rod(h, gunwale, [0, 0.96, -4.21], [0, 1.18, -2.09], 0.064, 0.034)
  for (let z of [-2.38, 1.05, 2.2]) box(h, '#6b331e', 0, 0.786, z, z > 1 ? 1.69 : 2.1, 0.135, 0.33)
  for (let j = 0; j < 3; j++) {
    let x = -0.75 + j * 0.32
    cyl(h, '#ad6634', x, 0.936, 1.45, 0.166, 0.151, 0.54)
    for (let k of [-1, 1]) cyl(h, gunwale, x, 0.94 + k * 0.15, 1.45, 0.172, 0.172, 0.04)
    ring(h, line, 0.76, 1.01 + j * 0.031, -2.26, 0.214, 0.021).rotation.x = Math.PI / 2
  }
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++)
      box(h, j === 1 ? '#863e2a' : line, s * 0.33, 1.22 + j * 0.081, -4.033, 0.39, 0.061, 0.063)
  let mast = [0, 6.23, 0.86],
    a = [-0.67, 1.39, 3.82],
    b = [1.44, 7.54, -2.54],
    c = [2.77, 1.67, -2.66]
  rod(h, '#69321d', [0, 0.2, 0.48], mast, 0.116, 0.068)
  rod(h, '#532c1b', a, b, 0.059, 0.044)
  for (let s of [-1, 1]) for (let z of [-1.65, -0.86, 1.15]) rod(h, rope, [s * 1.215, 0.86, z], mast, 0.013)
  for (let j = 0; j < 7; j++)
    rod(
      h,
      line,
      [-1.215 + j * 0.136, 0.86 + j * 0.6, -1.65 + j * 0.28],
      [-1.215 + j * 0.136, 0.86 + j * 0.6, -0.86 + j * 0.19],
      0.014,
    )
  for (let k of [[0, 1.79, 4.61], a, b, c]) rod(h, rope, mast, k, 0.014)
  for (let j = 0; j < 5; j++)
    rod(h, line, sum(a, b, 0.697 + j * 0.007), [0.028, 0.83, 0.498 + j * 0.011], 0.012)
  rod(h, rope, c, [1, 1, -2.72], 0.024)
  // Curved gores with stretched edges and a deep belly.
  let sail = group(frame)
  function sample(u, v) {
    let p = sum(sum(a, b, u), c, v)
    p[0] += 1.06 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * (0.95 - v * 0.35)
    return p
  }
  for (let j = 0; j < 14; j++) {
    let u = j / 14,
      w = (j + 1) / 14
    let l = stations((t) => sample(u, t)),
      r = stations((t) => sample(w, t))
    panel(
      sail,
      l,
      r,
      j === 1 || j === 12
        ? ['#a74829', '#744432', '#31525c'][style]
        : surface('linen', ['#fff9f6', '#f5e7d5', '#fff7ef'][j % 3], 0.53, 0.32, 'zy'),
    )
    if (!handheld || j % 3 === 0) path(sail, '#b59970', l, 0.008)
    let p = sample(u, 0)
    if (!handheld || j % 3 === 0) ring(h, line, ...p, 0.073, 0.011).rotation.y = 1.24
  }
  for (let p of [a, b]) rod(sail, '#bca17a', p, c, 0.028)
  bake(h)
  bake(sail)
  // The yard and foot stay pinned. Weight each vertex by its distance from
  // the three edges so the panels and seam cords move together.
  const clock = { value: 0 },
    reef = (frame.userData.reef = { value: 0 })
  pennant(frame, '#b43724', b, [1.8, 7.55, -4.44], 0.39, clock)
  sail.children.forEach((m) => {
    m.receiveShadow = false
    const base = m.material
    const mat = (m.material = base.clone())
    mat.customProgramCacheKey = () => 'lateen'
    mat.onBeforeCompile = (shader) => {
      base.onBeforeCompile(shader)
      shader.uniforms.gust = clock
      shader.uniforms.reef = reef
      shader.vertexShader =
        'uniform float gust,reef; varying vec3 canvas;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        vec2 d=position.yz-vec2(1.39,3.82);
        float v=dot(d,vec2(6.36,6.15))/(-39.852);
        float u=(d.x-.28*v)/6.15;
        float w=max(0.,27.*u*v*(1.-u-v));
        canvas=vec3(u,v,1.-u-v);
        // Gather the loose corner up towards the spar, leaving the laced edge pinned.
        transformed+=v*reef*vec3(-2.39,2.795,3.30);
        transformed.x+=w*(.12*sin(gust*2.6+d.y)+.058*sin(gust*4.7+d.y*2.8+d.x*1.6));
        transformed.x+=.031*sin(23.*v-gust*4.1)*sqrt(w);
      `,
        )
      // Paired seams on each gore, doubled corners, and backlit cotton.
      shader.fragmentShader =
        'varying vec3 canvas;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        float gore=canvas.x*14./max(.01,1.-canvas.y);
        float widthG=min(.5,fwidth(gore));
        float hem=min(min(canvas.x,canvas.y),canvas.z);
        float seam=abs(fract(gore+.5)-.5);
        float stitch=1.-smoothstep(.011,.024+widthG,seam);
        float tuck=1.-smoothstep(.013,.019+fwidth(hem),hem);
        float doubler=smoothstep(.87,.875,max(canvas.x,max(canvas.y,canvas.z)));
        diffuseColor.rgb*=1.+(.049*cos(6.283*gore+.44)-.31*stitch)*(1.-smoothstep(.09,.42,widthG));
        diffuseColor.rgb*=1.-.16*doubler-.19*tuck;
        `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
        float through=(1.-.8*doubler)*(1.-tuck)*(.28+.67*max(0.,canvas.x));
        outgoingLight+=diffuseColor.rgb*vec3(1.,.805,.524)*through*min(.39,dot(outgoingLight,vec3(.6)));
        #include <opaque_fragment>
        `,
          )
    }
  })
  frame.userData.gust = clock
  frame.userData.sail = sail
  return frame
}
export function floatHull(h, t, yaw, heel = 0, storm = 0, coast) {
  let { x, z } = h.position,
    l = h.scale.x,
    dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  let at = (a, b) => waveHeight(x + l * (dx * a + dz * b), z + l * (dz * a - dx * b), t, storm, coast)
  let fore = at(2.51, 0),
    aft = at(-2.51, 0),
    star = at(0, 1),
    port = at(0, -1)
  h.position.y = (fore + aft + star + port) * 0.25
  h.rotation.order = 'YXZ'
  h.rotation.set(Math.atan2(aft - fore, 5 * l), yaw, Math.atan2(star - port, 2 * l) * 0.71 + heel)
  h.userData.gust.value = t + 0.021 * x
}
// From shore the small ropes and deck fittings are subpixel. Use the same
// lateen triangle, sheer and fleet colours on a single mesh in the distance.
function distantLateen(scene, scale, style) {
  const hull = group(scene)
  hull.scale.setScalar(scale)
  hull.userData.gust = { value: 0 }
  for (const side of [-1, 1]) {
    const keel = [],
      rail = [],
      stripe = []
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        z = 8 * t - 3.85
      const x = side * 1.18 * (0.54 * (1 - t) + 0.87 * Math.sin(Math.PI * t) ** 0.84)
      const y = 0.78 + 0.57 * (Math.abs(t - 0.48) * 2) ** 3 + 0.39 * t ** 7
      rail.push([x, y, z])
      stripe.push([x * 0.96, y - 0.17, z])
      keel.push([x * 0.39, -0.4, z])
    }
    panel(hull, keel, stripe, '#703721')
    panel(hull, stripe, rail, '#c3844e')
  }
  const a = [-0.67, 1.39, 3.82],
    b = [1.44, 7.54, -2.54],
    c = [2.77, 1.67, -2.66]
  rod(hull, gunwale, [0, 0.2, 0.48], [0, 6.23, 0.86], 0.13, 0.067, 4)
  rod(hull, gunwale, a, b, 0.073, 0.065, 4)
  for (let j = 0; j < 6; j++)
    cloth(
      hull,
      j === 1 ? ['#a74829', '#744432', '#31525c'][style] : '#fff2d9',
      [sum(a, b, j / 6), sum(a, b, (j + 1) / 6), c],
      [[0, 1, 2]],
    )
  bake(hull)
  return hull
}
export function shipping(scene) {
  const fleet = fleetBerths.map(([x, z, l, i]) => {
    const h = boat(scene, l, i)
    h.position.set(x, 0, z)
    const proxy = handheld ? distantLateen(scene, l, i) : null
    proxy?.position.copy(h.position)
    return { h, proxy }
  })
  return (s, t, storm, background) =>
    fleet.forEach(({ h, proxy }, j) => {
      const d = Math.hypot(s.x - h.position.x, s.z - h.position.z)
      const visible = background && d < (h.position.z > 500 ? 391 : 85)
      const far = proxy && d > 23
      if (proxy) proxy.visible = visible && far
      h.visible = visible && !far
      if (visible) floatHull(far ? proxy : h, t, 1.22 + j * 1.34 + 0.038 * Math.sin(t * 0.51 + j), 0, storm)
    })
}
