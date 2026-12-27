import { rustlingGrass } from './plantContact.js'
import { plantShader, bendPlane } from './plantMotion.js'
import { stands } from './solids.js'
import * as T from 'three'
import { handheld, swatch } from './mesh.js'
import { rng, clearOfBuildings } from './world.js'
import { site, height, trail, cave, defile, camp, solid } from './coasts.js'
import { reserve } from './velha.js'
import { breeze } from './ground.js'
const { sin, cos, abs, hypot, PI } = Math

// The dark base lets groups of wind-blown grass read as a continuous patch.
function seedHeads(dry) {
  const R = rng(dry ? 288 : 408)
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const c = canvas.getContext('2d')
  for (let clump = 0; clump < 5; clump++) {
    const cx = 141 + R() * 230,
      h = 85 + R() * 136
    for (let j = 0; j < 32; j++) {
      const x = cx + (R() - 0.5) * 61,
        reach = (R() - 0.42) * 175
      const length = (0.31 + R() * 0.69) * h * (1 - 0.0023 * abs(reach))
      const y = 256 - length,
        w = 1.25 + R() * (dry ? 2.3 : 3.1)
      const bend = x + reach * 0.39
      const pigment = c.createLinearGradient(0, 256, 0, y)
      pigment.addColorStop(0, dry ? '#674637' : '#524727')
      pigment.addColorStop(0.52, dry ? '#ae733a' : '#839135')
      pigment.addColorStop(1, dry ? '#ffe6ab' : '#dfdc62')
      c.fillStyle = pigment
      c.beginPath()
      c.moveTo(x - w, 256)
      c.quadraticCurveTo(bend - w, y - 11, x + reach, y)
      c.quadraticCurveTo(bend + w, y - 7, x + w, 256)
      c.fill()
      if (j % 11 === 0) {
        c.fillStyle = dry ? '#ffedba' : '#ffdf86'
        c.beginPath()
        c.ellipse(x + reach, y, 2.1, 7.1, Math.atan(reach / 45), 0, 2 * PI)
        c.fill()
      }
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function grasses(root, i, spots) {
  if (!spots.length) return
  const mat = new T.MeshLambertMaterial({
    map: seedHeads(i === 2),
    side: T.DoubleSide,
    alphaTest: 0.38,
    alphaToCoverage: !handheld,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.wind = breeze
    s.vertexShader = s.vertexShader.replace(
      '#include <defaultnormal_vertex>',
      '#include <defaultnormal_vertex>\n transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);',
    )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal*=faceDirection;',
    )
    s.vertexShader =
      plantShader(s) +
      'uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 location=instanceMatrix[3].xz;
      float sway=sin(wind*1.63+.89*location.x+.7*location.y)+.31*sin(wind*3.57-location.y*.72);
      transformed.x+=uv.y*uv.y*.121*sway;
      ${bendPlane}
    `,
      )
  }
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 1, 2).translate(0, 0.415, 0),
    mat,
    spots.length,
  )
  const o = new T.Object3D()
  const tint = new T.Color()
  spots.forEach(([x, y, z, h, a, f], j) => {
    o.position.set(x, y, z)
    o.rotation.set(-0.15 - 0.31 * sin(j * 1.7), a, 0.14 * sin(j), 'YXZ')
    o.scale.set(1.67 * h, h, 1)
    o.updateMatrix()
    mesh.setMatrixAt(j, o.matrix)
    mesh.setColorAt(j, tint.setRGB(f * 0.92, f, i === 2 ? f * 0.84 : f * 0.69))
  })
  mesh.receiveShadow = true
  root.add(mesh)
}

// Broken strata on steep faces, each shelf wedged into the actual slope.
function crags(root, i, faces, R) {
  if (!faces.length) return
  const geo = new T.CylinderGeometry(0.79, 1, 1, 7, 2, false)
  const v = geo.attributes.position
  for (let j = 0; j < v.count; j++) {
    const x = v.getX(j),
      y = v.getY(j),
      z = v.getZ(j)
    v.setXYZ(j, x + y * 0.24, y + sin(x * 7 + z * 3) * 0.06, z + 0.08 * cos(x * 9 + y * 2))
  }
  geo.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ map: swatch('rock'), flatShading: true })
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 rockPlace;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nrockPlace=(instanceMatrix*vec4(position,1.)).xyz;',
      )
    s.fragmentShader =
      'varying vec3 rockPlace;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float band=rockPlace.y*3.4+sin(dot(rockPlace.xz,vec2(.53,.23)))+.24*sin(rockPlace.z*2.);
      diffuseColor.rgb*=1.21+.18*sin(band)-.18*smoothstep(.8,.93,sin(3.*band));
    `,
      )
  }
  const stones = new T.InstancedMesh(geo, mat, faces.length)
  const o = new T.Object3D()
  faces.forEach(([x, y, z, r], j) => {
    o.position.set(x, y - 0.53 * r, z)
    o.scale.set(r, r * (1.34 + R() * 0.58), r * (0.67 + R() * 0.45))
    o.rotation.set(0.14 * R(), R() * PI, -0.25 * R())
    o.updateMatrix()
    stones.setMatrixAt(j, o.matrix)
    const c = new T.Color(i === 2 ? 0xffb584 : 0xb29b87)
    stones.setColorAt(j, c.multiplyScalar(0.74 + R() * 0.58))
  })
  stones.castShadow = stones.receiveShadow = true
  root.add(stones)
}

export function margins(i) {
  const R = rng(23441 + i),
    root = stands(new T.Group()),
    spots = [],
    faces = []
  const dry = i === 2
  const count = handheld ? 570 : 1530
  for (let j = 0; j < count; j++) {
    const u = R() * 179 - 13,
      v = R() * 130 - 55
    const y = height(i, u, v)
    if (y < 0.96 || hypot(u, v) < 16 || abs(v - trail(i, u)) < 2.25 || (u > 150 && abs(v - 6) < 23))
      continue
    if (
      [cave, defile].some((q) => hypot(u - q[i][0], v - q[i][1]) < 12) ||
      hypot(u - camp[i][0], v - camp[i][1]) < 7 ||
      (i === 1 && reserve(-u, v, 1))
    )
      continue
    const incline = hypot(
      height(i, u + 0.9, v) - height(i, u - 0.9, v),
      height(i, u, v + 0.9) - height(i, u, v - 0.9),
    )
    const q = site(i, u, v)
    if (incline > 2.07 && i > 0 && y > 3 && abs(v - trail(i, u)) > 4.6) {
      if (i !== 1 || u > 82) faces.push([q.x, y, q.z, 0.94 + R() * 1.36])
      continue
    }
    if (incline > 1.31 || R() > (dry ? 0.51 : 0.84)) continue
    const s = (dry ? 0.25 : 0.23) + R() ** 2 * (dry ? 0.67 : 0.62),
      tint = 0.58 + R() * 0.6
    for (let k = 0; k < (handheld ? 3 : 7); k++) {
      const a = u + s * (R() - 0.5) * 4,
        b = v + s * (R() - 0.5) * 3.2
      const H = height(i, a, b)
      const { x, z } = site(i, a, b)
      if (H < 0.84 || abs(H - y) > 0.56 || solid(i, a, b) || !clearOfBuildings(i, x, z, 0.63)) continue
      spots.push([x, H, z, s * (0.61 + 0.55 * R()), R() * PI, tint])
    }
  }
  rustlingGrass(i,spots,true)
  grasses(root, i, spots)
  crags(root, i, faces, R)
  return root
}
