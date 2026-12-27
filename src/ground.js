import { rustlingGrass } from './plantContact.js'
import { plantShader, bendPlane } from './plantMotion.js'
import { receiveSun } from './goaLight.js'
import * as T from 'three'
import { clearOfBuildings, homes, rng, TAU } from './world.js'
import { mesh, swatch, handheld } from './mesh.js'

// Paint in ground coordinates once. A separate mask keeps the paving inside the streets.
export function ground(base, p, i) {
  const R = rng(570 + i * 242),
    size = handheld ? 512 : 1024,
    r = p.r - 5,
    scale = size / (2 * r)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  c.setTransform(scale, 0, 0, scale, size / 2, size / 2)
  function dot(x, z, w, d, angle, color) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, z, w, d, angle, 0, TAU)
    c.fill()
  }
  c.fillStyle = ['#a3ac4b', '#698a43', '#d69756'][i]
  c.fillRect(-r, -r, 2 * r, 2 * r)
  for (let n = 0; n < 5500; n++) {
    let k = R() ** 3
    dot(
      R() * 2 * r - r,
      R() * 2 * r - r,
      0.045 + k * 0.94,
      0.027 + k * 0.32,
      R() - 0.5,
      R() > 0.44 ? '#542b0f13' : '#fff58b20',
    )
  }
  for (let j = 0; j < 24000; j++) {
    let x = R() * 2 * r - r,
      z = R() * 2 * r - r
    c.fillStyle = R() < 0.5 ? '#fff9ad42' : '#542e2140'
    c.fillRect(x, z, 0.018 + R() * 0.062, 0.027)
  }
  let roads = new Path2D()
  let ends = [
    [0, p.sign * (r + 2)],
    [p.market.x - p.x, p.market.z - p.z],
    [p.tower.x - p.x, p.tower.z - p.z],
    ...homes[i].map(([a, b]) => [a, b]),
    ...(i === 0
      ? [
          [0, 16],
          [-5, 2],
          [5, -6],
          [-7, -10],
          [-16, 3],
        ]
      : i === 1
        ? [
            [4, 5],
            [6, -1],
            [-3, 0],
          ]
        : [
            [3, -11],
            [10, 0],
          ]),
  ]
  for (let [x, z] of ends) {
    roads.moveTo(0, 0)
    roads.quadraticCurveTo(x * 0.47 + R() - 0.5, z * 0.43 + R() - 0.5, x, z)
  }
  c.lineCap = 'round'
  for (let step = 0; step < 9; step++) {
    c.strokeStyle = ['#e7bd75', '#bd8859', '#edb96e'][i] + (step === 8 ? 'ff' : '35')
    c.lineWidth = 3.25 - step * 0.177
    c.stroke(roads)
  }
  for (let [x, z] of ends)
    for (let j = 0; j < 310; j++) {
      let f = R(),
        a = R() * TAU
      dot(
        f * x + 1.33 * Math.cos(a),
        f * z + 1.33 * Math.sin(a),
        0.061 + R() * 0.18,
        0.037 + R() * 0.075,
        a,
        i === 2 ? '#bd742824' : '#6f652223',
      )
    }
  let mask = document.createElement('canvas')
  mask.width = mask.height = size
  const b = mask.getContext('2d')
  b.setTransform(scale, 0, 0, scale, size / 2, size / 2)
  if (i === 1) {
    for (let row = -48; row < 48; row++)
      for (let col = -29; col < 29; col++) {
        let x = col * 0.56 + 0.28 * (row % 2),
          z = row * 0.33
        b.fillStyle = ['#e7c497', '#ddb688', '#d6a377', '#e0b687', '#d3aa84'][Math.floor(R() * 5)]
        b.beginPath()
        b.roundRect(x, z, 0.53, 0.307, R() * 0.06 + 0.017)
        b.fill()
        b.fillStyle = '#fff1bd69'
        b.fillRect(x + 0.035, z + 0.272, 0.43, 0.023)
      }
  } else {
    b.fillStyle = i === 2 ? '#efc07c' : '#e7bc7b'
    b.fillRect(-r, -r, 2 * r, 2 * r)
  }
  for (let j = 0; j < 32000; j++) {
    b.fillStyle = R() > 0.44 ? '#482b151c' : '#fff8ce40'
    b.fillRect(R() * 30 - 15, R() * 30 - 15, 0.04 + R() ** 4 * 0.27, 0.035)
  }
  b.globalCompositeOperation = 'destination-in'
  b.lineWidth = 1.99
  b.lineCap = 'round'
  b.strokeStyle = '#fff'
  b.stroke(roads)
  c.drawImage(mask, -r, -r, 2 * r, 2 * r)
  for (let [x, z, w, d, a] of [
    ...homes[i],
    [p.market.x - p.x, p.market.z - p.z, 4, 2, 0],
    [p.tower.x - p.x, p.tower.z - p.z, 6, 6, 0],
  ]) {
    for (let j = 0; j < 10; j++) dot(x, z, w * 0.84 - j * 0.091, d * 0.87 - j * 0.084, -a, '#43250c12')
  }
  grow(base, c, p, i, scale, r)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const geo = new T.CircleGeometry(r, 96).rotateX(-Math.PI / 2)
  const m = mesh(base, geo, new T.MeshStandardMaterial({ map, roughness: 1 }), 0, 1.231, 0)
  // Blend the street mask with fine painted detail at two different scales.
  m.material.onBeforeCompile = (shader) => {
    shader.uniforms.turf = { value: swatch('grass') }
    shader.uniforms.gravel = { value: swatch(i === 2 ? 'clay' : 'sand') }
    shader.fragmentShader =
      'uniform sampler2D turf, gravel;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 st=vMapUv*9.6;
      st+=.06*sin(st.yx*3.4+sin(st.xy*2.));
      vec3 base=diffuseColor.rgb;
      vec3 grit=texture2D(gravel,st).rgb;
      vec3 herb=texture2D(turf,st*1.23).rgb;
      float leafy=smoothstep(.64,1.13,base.g/max(.01,base.r));
      vec3 street=base*mix(vec3(1.),grit*vec3(1.34,2.,3.3),${i === 1 ? '.28' : i === 2 ? '.44' : '.69'});
      diffuseColor.rgb=mix(street, mix(base,herb,.64)*(.77+.58*texture2D(turf,st*.293+.23*herb.xy).g),leafy);
    `,
      )
    receiveSun(shader, 0.55)
  }
  m.material.customProgramCacheKey = () => 'soil' + i
  m.castShadow = false
}

// The clock that leaves, grass and awnings move by, and how far they swing. It
// runs faster in a wind. Adding it up keeps it from jumping when the wind changes.
export const breeze = { value: 0 },
  bluster = { value: 1 },
  downwind = { value: new T.Vector2(0, -1) },
  walker = { value: new T.Vector2() }
export function blow(dt, { force = 1, angle = 0 }) {
  breeze.value += dt * (0.55 + 0.45 * Math.min(2.2, force))
  bluster.value += (0.35 + 0.65 * Math.min(2.6, force) - bluster.value) * Math.min(1, dt * 1.4)
  downwind.value.set(Math.sin(angle), -Math.cos(angle))
}
// Use the road paint as a planting mask. Clusters are crossed and pitched to
// keep a full silhouette when the camera orbits or looks down from the tower.
function grow(root, c, p, i, scale, r) {
  if (i === 2) return
  const R = rng(i + 16),
    pic = c.getImageData(0, 0, c.canvas.width, c.canvas.height),
    n = pic.width
  const blades = new T.PlaneGeometry(1, 1, handheld ? 1 : 3, handheld ? 2 : 3).translate(0, 0.47, 0)
  const m = new T.MeshLambertMaterial({
    map: swatch('leaves'),
    side: T.DoubleSide,
    alphaTest: 0.44,
    alphaToCoverage: !handheld,
  })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze
    shader.uniforms.bluster = bluster
    shader.vertexShader =
      plantShader(shader) +
      'uniform float breeze,bluster;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 place=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;
      float wind=bluster*(sin(breeze*2.36+place.x*1.6+place.y*.42)+.52*sin(breeze*3.7+place.y*2.5));
      transformed.x+=uv.y*uv.y*wind*.082;
      transformed.y-=uv.y*wind*.022;
      ${bendPlane}`,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      diffuseColor.rgb*=.51+.85*smoothstep(.04,.95,vMapUv.y);`,
    )
  }
  const grass = []
  const bush = new T.InstancedMesh(blades, m, 2400)
  const q = new T.Object3D()
  let count = 0
  for (let j = 0; j < 1800; j++) {
    const x = (R() * 2 - 1) * r,
      z = (R() * 2 - 1) * r
    if (x * x + z * z > r * r || !clearOfBuildings(i, x + p.x, z + p.z, 0.46)) continue
    const k = 4 * (Math.floor(n / 2 + x * scale) + Math.floor(n / 2 + z * scale) * n)
    if (pic.data[k] > pic.data[k + 1] * 1.06) continue
    const h = (0.14 + 0.83 * R() ** 2.81) * (i === 1 ? 1.56 : 1)
    if (h > 0.44) grass.push([x + p.x, 1.207, z + p.z, h])
    for (let a of [-1, 1]) {
      q.position.set(x, 1.207, z)
      q.rotation.set(-0.14 - R() * 0.23, a * 0.785 + R() * 0.37, R() * 0.35 - 0.18, 'YXZ')
      q.scale.set(h * (1.23 + R() * 0.58), h, 1)
      q.updateMatrix()
      bush.setMatrixAt(count, q.matrix)
      bush.setColorAt(count++, new T.Color().setHSL(0.19 + R() * 0.11, 0.31, 0.61 + R() * 0.21))
    }
    if (count >= 2400) break
  }
  rustlingGrass(i, grass)
  bush.receiveShadow = true
  bush.count = count
  root.add(bush)
}
