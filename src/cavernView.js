// 3D renderer for glowing subterranean sea caves (inspired by Lantern Reef /
// Star Chamber) and sunlit uncharted desert islands.
import * as T from 'three'
import { group, cyl, oval, box } from './mesh.js'
import { PaintedMaterial } from './finish.js'
import { caveRooms, caveClearance, caveWaterDepth, wildHeight, wildSpots } from './caverns.js'
import { fightArt } from './fightArt.js'
import { floatHull, playerShip } from './vessels.js'
import { hullOf } from './hulls.js'
import { dyes } from './passage.js'
import { clamp, rng } from './world.js'
import { impact, sway } from './impact.js'
import { cloth, bake, cream } from './mesh.js'

const { sin, cos, PI } = Math

function makeSparkles(scene, origin) {
  const count = 48
  const ambientCount = 68
  const geos = []
  const mats = []
  const items = []
  const spores = []
  const mat = new T.MeshBasicMaterial({
    color: 0xffe066,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.95,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })
  const sporeMat = new T.MeshBasicMaterial({
    color: 0x9cfff8,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.88,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })
  mats.push(mat, sporeMat)
  const geo = new T.PlaneGeometry(0.18, 0.18)
  const sporeGeo = new T.PlaneGeometry(0.21, 0.21)
  geos.push(geo, sporeGeo)
  const r = rng(7331)
  for (let i = 0; i < count; i++) {
    const m = new T.Mesh(geo, mat)
    const ang = r() * PI * 2,
      rad = 0.6 + r() * 2.5,
      h = 0.4 + r() * 2.8,
      spd = 0.6 + r() * 1.1
    m.visible = false
    scene.add(m)
    items.push({ m, ang, rad, h, spd, phase: r() * 6.28 })
  }
  for (let i = 0; i < ambientCount; i++) {
    const room = caveRooms[i % caveRooms.length]
    const ang = r() * PI * 2
    const rad = r() * (room.r * 0.85)
    const bx = room.x + cos(ang) * rad
    const bz = room.z + sin(ang) * rad
    const m = new T.Mesh(sporeGeo, sporeMat)
    scene.add(m)
    spores.push({
      m,
      bx,
      bz,
      h: 2.2 + r() * 3.4,
      spd: 0.18 + r() * 0.24,
      drift: 0.35 + r() * 0.55,
      phase: r() * 6.28,
    })
  }
  return {
    update(t, open) {
      for (const s of spores) {
        const lift = ((t * s.spd + s.phase) % 1) * s.h
        s.m.position.set(
          s.bx + sin(t * 0.65 + s.phase) * s.drift,
          0.45 + lift,
          s.bz + cos(t * 0.55 + s.phase * 1.3) * s.drift,
        )
        const pulse = 0.55 + 0.45 * sin(t * 2.4 + s.phase)
        s.m.scale.setScalar(pulse)
        s.m.rotation.set(t * 0.8 + s.phase, t * 1.1, 0)
      }
      for (const p of items) {
        p.m.visible = open
        if (!open) continue
        const a = p.ang + t * 0.45 * p.spd
        const lift = ((t * 0.55 * p.spd + p.phase) % 1) * p.h
        p.m.position.set(
          origin.x + cos(a) * p.rad * (0.65 + 0.35 * sin(t + p.phase)),
          origin.y + 0.55 + lift,
          origin.z + sin(a) * p.rad * (0.65 + 0.35 * sin(t + p.phase)),
        )
        p.m.rotation.set(t * 2 + p.phase, t * 2.6, 0)
      }
    },
    dispose() {
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
    },
  }
}

function makeIslandBirds(scene) {
  const birds = Array.from({ length: 6 }, (_, i) => {
    const g = group(scene)
    for (const s of [-1, 1])
      cloth(
        g,
        cream,
        [
          [0, 0, 0.18],
          [0, 0, -0.18],
          [s * 0.66, 0.25, 0],
          [s * 1.18, 0.07, -0.2],
        ],
        [[0, 1, 2, 0, 2, 3]],
      )
    bake(g)
    const pos = g.children[0].geometry.attributes.position
    g.userData.flap = (t) => {
      const amp = 0.42 * sin(t * 5.8 + i * 4.3) * Math.max(0, sin(t * 1.35 + i * 1.7))
      for (let k = 0; k < pos.count; k++) {
        const l = Math.abs(pos.getX(k))
        pos.setY(k, (l > 0.9 ? 0.07 : l > 0.35 ? 0.25 : 0) + amp * l)
      }
      pos.needsUpdate = true
    }
    return {
      g,
      rad: 10 + (i % 3) * 5.5,
      spd: 0.24 + i * 0.028,
      y: 6.2 + (i % 4) * 1.45,
      ph: i * 1.05,
      dir: i % 2 ? 1 : -1,
    }
  })
  return (t) => {
    for (const b of birds) {
      const a = b.ph + t * b.spd * b.dir
      b.g.position.set(sin(a) * b.rad, b.y + 0.95 * sin(a * 1.7), cos(a) * b.rad - 6)
      b.g.rotation.y = (b.dir > 0 ? PI / 2 : -PI / 2) + a
      b.g.rotation.z = b.dir * 0.22 * (0.6 + 0.4 * sin(a))
      b.g.userData.flap(t)
    }
  }
}

function makeCrystalCluster(parent, x, y, z, color, scale = 1, seed = 1) {
  const r = rng(seed)
  const g = group(parent, x, y, z)
  const mat = new T.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0.08,
    transparent: true,
    opacity: 0.92,
  })
  for (let i = 0; i < 5; i++) {
    const h = (0.7 + r() * 1.45) * scale,
      rad = (0.12 + r() * 0.16) * scale
    const crystal = new T.Mesh(new T.ConeGeometry(rad, h, 5), mat)
    crystal.position.set((r() - 0.5) * 0.55 * scale, h * 0.45, (r() - 0.5) * 0.55 * scale)
    crystal.rotation.set((r() - 0.5) * 0.55, r() * PI, (r() - 0.5) * 0.55)
    g.add(crystal)
  }
  return { g, mat, phase: r() * PI * 2 }
}

function makeMushroomPatch(parent, x, y, z, seed = 1) {
  const r = rng(seed)
  const g = group(parent, x, y, z)
  for (let i = 0; i < 4; i++) {
    const ox = (r() - 0.5) * 0.8,
      oz = (r() - 0.5) * 0.8,
      h = 0.22 + r() * 0.22,
      cap = 0.16 + r() * 0.14
    cyl(g, '#c9a67c', ox, h * 0.5, oz, 0.04, 0.055, h, 7)
    const m = new T.Mesh(
      new T.SphereGeometry(cap, 10, 7, 0, PI * 2, 0, PI * 0.58),
      new T.MeshStandardMaterial({
        color: '#d95b2b',
        emissive: '#6e2108',
        emissiveIntensity: 0.45,
        roughness: 0.5,
      }),
    )
    m.position.set(ox, h, oz)
    g.add(m)
  }
  return g
}

function makeVaultChest(parent, x, y, z) {
  const root = group(parent, x, y, z)
  // Stepped turquoise-and-gold pedestal
  cyl(root, '#1b4752', 0, 0.16, 0, 1.55, 1.72, 0.32, 24)
  cyl(root, '#c89b44', 0, 0.34, 0, 1.48, 1.48, 0.07, 24)
  cyl(root, '#266d78', 0, 0.44, 0, 1.32, 1.36, 0.16, 24)
  // Chest base
  box(root, '#5e2c1c', 0, 0.92, 0, 1.9, 0.86, 1.12)
  // Brass trim bands
  box(root, '#d8a948', -0.82, 0.92, 0, 0.14, 0.9, 1.18)
  box(root, '#d8a948', 0.82, 0.92, 0, 0.14, 0.9, 1.18)
  box(root, '#d8a948', 0, 0.52, 0, 1.96, 0.1, 1.18)
  box(root, '#d8a948', 0, 1.33, 0, 1.96, 0.1, 1.18)
  // Cyan & rose jewel medallions on front
  const jewel = (ox, col) => {
    const m = new T.Mesh(
      new T.OctahedronGeometry(0.24, 0),
      new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.75, roughness: 0.15 }),
    )
    m.position.set(ox, 0.92, 0.59)
    m.scale.set(1, 1, 0.45)
    root.add(m)
  }
  jewel(-0.42, 0x3ef0e8)
  jewel(0.42, 0xf25287)
  // Gold coin hoard inside with shimmering gems
  const hoard = new T.Mesh(
    new T.CylinderGeometry(0.76, 0.84, 0.34, 14),
    new T.MeshStandardMaterial({
      color: '#ffd24d',
      emissive: '#c98818',
      emissiveIntensity: 0.72,
      metalness: 0.72,
      roughness: 0.24,
    }),
  )
  hoard.position.set(0, 1.38, 0)
  hoard.scale.set(1.08, 1, 0.6)
  root.add(hoard)
  for (const [gx, gz, col] of [
    [-0.4, 0.14, 0x4df5f0],
    [0.32, -0.08, 0xff6b9d],
    [0.02, 0.2, 0xffe478],
    [-0.22, -0.18, 0xffe478],
  ]) {
    const gem = new T.Mesh(
      new T.OctahedronGeometry(0.14, 0),
      new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.85, roughness: 0.12 }),
    )
    gem.position.set(gx, 1.56, gz)
    root.add(gem)
  }
  // Hinged lid
  const lid = group(root, 0, 1.36, -0.56)
  box(lid, '#6e3220', 0, 0.22, 0.56, 1.94, 0.44, 1.14)
  box(lid, '#d8a948', -0.82, 0.22, 0.56, 0.16, 0.48, 1.2)
  box(lid, '#d8a948', 0.82, 0.22, 0.56, 0.16, 0.48, 1.2)
  return {
    root,
    update(t, open) {
      lid.rotation.x = open ? -1.18 : 0
    },
  }
}

function buildCaveScene(w) {
  const scene = new T.Scene()
  scene.background = new T.Color('#092230')
  scene.fog = new T.FogExp2('#092230', 0.015)

  scene.add(new T.HemisphereLight('#6bd0e6', '#214554', 1.6))
  const key = new T.DirectionalLight('#9ceaff', 1.8)
  key.position.set(-8, 18, 10)
  scene.add(key)
  // Warm golden spotlight over the Star Chamber vault
  const vaultLight = new T.PointLight('#ffd882', 44, 26, 1.25)
  vaultLight.position.set(0, 5.2, -37)
  scene.add(vaultLight)
  // Luminous cyan glow from waterfall and crystal hall
  const waterGlow = new T.PointLight('#38f5f0', 36, 28, 1.2)
  waterGlow.position.set(5, 3.6, -44.5)
  scene.add(waterGlow)
  const hallGlow = new T.PointLight('#5ce4f2', 24, 24, 1.3)
  hallGlow.position.set(0, 4.5, -17)
  scene.add(hallGlow)

  // Sculpted floor mesh covering all rooms (-28..20 x, -52..14 z)
  const xs = [],
    zs = []
  for (let x = -27; x <= 18; x += 0.9) xs.push(x)
  for (let z = -51; z <= 14; z += 0.9) zs.push(z)
  const pos = [],
    col = [],
    idx = []
  const cSand = new T.Color('#a4947e'),
    cWet = new T.Color('#3b6a78'),
    cWall = new T.Color('#193a4a'),
    tmp = new T.Color()
  for (let j = 0; j < zs.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i],
        z = zs[j]
      const cl = caveClearance(x, z)
      const wd = caveWaterDepth(x, z)
      let y = wd > 0 ? -wd * 0.45 : 0.04 + 0.06 * sin(x * 0.6) * cos(z * 0.6)
      if (cl < 0.8) y += clamp((0.8 - cl) * 1.15, 0, 7.5) + 0.35 * sin(x * 0.7 + z * 0.5)
      pos.push(x, y, z)
      if (cl < 0.8) tmp.copy(cWall)
      else if (wd > -0.05) tmp.copy(cWet)
      else tmp.copy(cSand)
      col.push(tmp.r, tmp.g, tmp.b)
      if (i > 0 && j > 0) {
        const k = j * xs.length + i
        idx.push(k - xs.length - 1, k - 1, k - xs.length, k - xs.length, k - 1, k)
      }
    }
  }
  const floorGeo = new T.BufferGeometry()
  floorGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  floorGeo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  floorGeo.setIndex(idx)
  floorGeo.computeVertexNormals()
  scene.add(new T.Mesh(floorGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })))

  // Unified vaulted subterranean ceiling canopy spanning all chambers without bisecting sightlines
  const ceilMat = new T.MeshStandardMaterial({ color: '#0c1f29', roughness: 0.96, side: T.BackSide })
  const dome = new T.Mesh(new T.SphereGeometry(1, 28, 16, 0, PI * 2, 0, PI * 0.56), ceilMat)
  dome.position.set(-4, 0.2, -19)
  dome.scale.set(29, 10.5, 39)
  scene.add(dome)

  // Luminous bioluminescent turquoise water plane with glowing shoreline edge
  const waterUni = { uTime: { value: 0 } }
  const waterMat = new PaintedMaterial({
    uniforms: waterUni,
    transparent: true,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      varying vec3 vW;
      uniform float uTime;
      void main(){
        float dVault = length(vW.xz - vec2(0., -37.));
        float edge = smoothstep(6.2, 4.35, dVault) * smoothstep(3.75, 4.35, dVault);
        float halo = smoothstep(7.8, 4.4, dVault) * 0.45;
        float rip = 0.5 + 0.5 * sin(vW.x * 2.2 + uTime * 2.1) * cos(vW.z * 2.0 - uTime * 1.7);
        float caust = smoothstep(0.65, 0.96, 0.5 + 0.5 * sin(vW.x * 3.8 - vW.z * 2.7 + uTime * 2.4));
        vec3 deep = vec3(0.06, 0.38, 0.50);
        vec3 glow = vec3(0.32, 0.98, 1.0);
        vec3 col = mix(deep, glow, clamp(edge * 1.15 + halo + rip * 0.25 + caust * 0.18, 0., 1.));
        float alpha = dVault < 4.15 ? 0.0 : 0.82 + edge * 0.18;
        gl_FragColor = vec4(col, alpha);
      }`,
  })
  const water = new T.Mesh(new T.PlaneGeometry(54, 70), waterMat)
  water.rotation.x = -PI / 2
  water.position.set(-4, -0.01, -19)
  scene.add(water)

  // Cascading glowing blue waterfall on Star Chamber north-east wall
  const fallMat = new PaintedMaterial({
    uniforms: waterUni,
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main(){
        float streak = 0.5 + 0.5 * sin(vUv.x * 32. + sin(vUv.y * 7. + uTime * 4.5));
        float flow = 0.5 + 0.5 * sin(vUv.y * 22. + uTime * 8.5);
        float sideFade = smoothstep(0., 0.14, vUv.x) * smoothstep(1., 0.86, vUv.x);
        float mist = smoothstep(0.38, 0., vUv.y);
        vec3 c = mix(vec3(0.28, 0.82, 0.98), vec3(0.90, 1.0, 1.0), clamp(streak * 0.5 + flow * 0.35 + mist * 0.72, 0., 1.));
        gl_FragColor = vec4(c, sideFade * (0.76 + mist * 0.24));
      }`,
  })
  const waterfall = new T.Mesh(new T.PlaneGeometry(4.6, 9.2), fallMat)
  waterfall.position.set(5.2, 4.3, -45.8)
  waterfall.rotation.y = -0.35
  scene.add(waterfall)
  // Glowing splash foam pool beneath waterfall + atmospheric shaft above vault
  const splash = new T.Mesh(
    new T.CircleGeometry(2.7, 20),
    new T.MeshBasicMaterial({ color: '#7cfaff', transparent: true, opacity: 0.42, depthWrite: false }),
  )
  splash.rotation.x = -PI / 2
  splash.position.set(4.9, 0.03, -44.6)
  scene.add(splash)
  const vaultShaft = new T.Mesh(
    new T.CylinderGeometry(1.7, 3.2, 9, 18, 1, true),
    new T.MeshBasicMaterial({
      color: '#7ee6f8',
      transparent: true,
      opacity: 0.08,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  vaultShaft.position.set(0, 4.4, -37)
  scene.add(vaultShaft)

  // Glowing crystals & amber mushrooms around the grotto
  const crystals = [
    makeCrystalCluster(scene, -5.8, 0, -40.2, '#5ef8f4', 1.35, 11),
    makeCrystalCluster(scene, 6.4, 0, -37.2, '#6c8aff', 1.55, 19),
    makeCrystalCluster(scene, -4.2, 0, -43.5, '#59e8ff', 1.05, 53),
    makeCrystalCluster(scene, -5.8, 0, -15.5, '#4ee3e8', 1.15, 23),
    makeCrystalCluster(scene, 6.4, 0, -19.2, '#7d8eff', 1.25, 29),
    makeCrystalCluster(scene, -19.5, 0, -18.5, '#46e8d4', 1.2, 37),
  ]
  makeMushroomPatch(scene, -6.4, 0.05, -35.8, 41)
  makeMushroomPatch(scene, 4.4, 0.05, -43.5, 43)
  makeMushroomPatch(scene, -4.8, 0.05, -2.5, 47)

  // Cave exit sunbeam shaft at south mouth (0, 8)
  const exitBeam = new T.Mesh(
    new T.CylinderGeometry(1.4, 2.8, 8, 16, 1, true),
    new T.MeshBasicMaterial({
      color: '#c4f2ff',
      transparent: true,
      opacity: 0.16,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  exitBeam.position.set(0, 3.8, 8.0)
  scene.add(exitBeam)

  // Alcove spice crate
  const alcoveCrate = group(scene, -16, 0.05, -17)
  box(alcoveCrate, '#8a5832', 0, 0.42, 0, 1.1, 0.78, 0.8)
  box(alcoveCrate, '#d8a948', 0, 0.42, 0, 1.16, 0.12, 0.84)

  // Ornate Star Chamber Vault Chest + golden sparkles
  const vault = makeVaultChest(scene, 0, 0.02, -37)
  const sparkles = makeSparkles(scene, { x: 0, y: 0.4, z: -37 })

  // Idle guardian markers in Crystal Hall before fight
  const guards = group(scene, 0, 0.04, -17)
  for (const [gx, gz] of [
    [-1.4, -0.5],
    [1.5, 0.4],
  ]) {
    cyl(guards, '#8a2d24', gx, 0.85, gz, 0.28, 0.34, 1.35, 10)
    oval(guards, '#c78a5e', gx, 1.72, gz, 0.22, 0.25, 0.22)
    oval(guards, '#d9a441', gx, 1.88, gz, 0.26, 0.12, 0.26)
  }

  const rivals = fightArt(scene)

  return {
    key: 'cave-' + w.key,
    scene,
    rivals,
    update(game, t) {
      waterUni.uTime.value = t
      vaultLight.intensity = 42 + 6 * sin(t * 2.1)
      waterGlow.intensity = 34 + 5 * sin(t * 1.7 + 1.1)
      for (const c of crystals) c.mat.emissiveIntensity = 0.92 + 0.42 * sin(t * 1.55 + c.phase)
      vault.update(t, !!game.s.wild?.vaultOpen)
      sparkles.update(t, !!game.s.wild?.vaultOpen)
      alcoveCrate.visible = !game.s.wild?.caveLooted?.includes('alcove')
      guards.visible = !game.s.wild?.caveFought && !game.fight
      rivals(game, t)
    },
    dispose(keep) {
      sparkles.dispose()
      disposeScene(scene, keep)
    },
  }
}

function makePalmOrDragonTree(parent, x, y, z, biome, seed) {
  const r = rng(seed)
  const g = group(parent, x, y, z)
  const h = 3.6 + r() * 2.2
  const lean = (r() - 0.5) * 0.24
  if (biome === 'dragon') {
    // Socotra Dracaena cinnabari umbrella dragon tree!
    cyl(g, '#7c6556', 0, h * 0.45, 0, 0.32, 0.46, h * 0.9, 9)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2
      const br = cyl(g, '#7c6556', cos(a) * 0.65, h * 0.88, sin(a) * 0.65, 0.1, 0.18, 1.4, 7)
      br.rotation.set(sin(a) * 0.65, 0, -cos(a) * 0.65)
    }
    const crown = new T.Mesh(
      new T.SphereGeometry(2.35, 14, 9, 0, PI * 2, 0, PI * 0.5),
      new T.MeshStandardMaterial({ color: '#396342', roughness: 0.85 }),
    )
    crown.position.y = h * 0.92
    crown.scale.set(1.15, 0.48, 1.15)
    g.add(crown)
  } else {
    const trunk = cyl(g, '#7c5c3e', 0, h * 0.5, 0, 0.18, 0.32, h, 8)
    trunk.rotation.z = lean
    const top = group(g, -sin(lean) * h * 0.5, h, 0)
    const leafCol = biome === 'jungle' ? '#24663a' : '#3a8248'
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2 + r() * 0.3
      const frond = oval(top, leafCol, cos(a) * 1.2, 0.1, sin(a) * 1.2, 1.45, 0.14, 0.42)
      frond.rotation.y = -a
      frond.rotation.z = -0.35
    }
  }
  return g
}

function buildIslandScene(w, s) {
  const scene = new T.Scene()
  scene.background = new T.Color('#82d4f0')
  scene.fog = new T.FogExp2('#b5e4f5', 0.0042)

  // Warm tropical sky dome so the horizon gleams sunlit turquoise-azure
  const skyDome = new T.Mesh(
    new T.SphereGeometry(220, 24, 16),
    new PaintedMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec3 vDir; void main(){
        float h = clamp(vDir.y, 0., 1.);
        vec3 horizon = vec3(0.82, 0.94, 0.97);
        vec3 zenith = vec3(0.24, 0.64, 0.88);
        gl_FragColor = vec4(mix(horizon, zenith, pow(h, 0.55)), 1.);
      }`,
    }),
  )
  scene.add(skyDome)

  scene.add(new T.HemisphereLight('#f2fbff', '#e4c287', 2.15))
  const sun = new T.DirectionalLight('#fff5d8', 3.2)
  sun.position.set(22, 32, 18)
  scene.add(sun)
  const bounce = new T.DirectionalLight('#6ee8ee', 0.95)
  bounce.position.set(-16, 10, -18)
  scene.add(bounce)

  // Sculpted golden desert island terrain
  const xs = [],
    zs = []
  for (let x = -30; x <= 30; x += 1.25) xs.push(x)
  for (let z = -30; z <= 30; z += 1.25) zs.push(z)
  const pos = [],
    col = [],
    idx = []
  const cSand = new T.Color(w.biome === 'jungle' ? '#dec28d' : '#f4db9f'),
    cGrass = new T.Color(w.biome === 'dragon' ? '#b89b6e' : '#5e9e56'),
    cRock = new T.Color('#806c5d'),
    tmp = new T.Color()
  for (let j = 0; j < zs.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i],
        z = zs[j],
        y = wildHeight(w, x, z)
      pos.push(x, y, z)
      if (z < -13 && y > 1.7) tmp.copy(cRock)
      else if (y > 1.45 && Math.hypot(x, z) < 16) tmp.copy(cGrass).lerp(cSand, 0.45)
      else tmp.copy(cSand)
      col.push(tmp.r, tmp.g, tmp.b)
      if (i > 0 && j > 0) {
        const k = j * xs.length + i
        idx.push(k - xs.length - 1, k - 1, k - xs.length, k - xs.length, k - 1, k)
      }
    }
  }
  const landGeo = new T.BufferGeometry()
  landGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  landGeo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  landGeo.setIndex(idx)
  landGeo.computeVertexNormals()
  scene.add(new T.Mesh(landGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })))

  // Sparkling turquoise lagoon & shallow foam ring around the island
  const seaMat = new T.MeshPhysicalMaterial({
    color: '#1da9bf',
    emissive: '#0a4859',
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 0.85,
  })
  const sea = new T.Mesh(new T.CircleGeometry(180, 48), seaMat)
  sea.rotation.x = -PI / 2
  sea.position.y = -0.08
  scene.add(sea)
  const foam = new T.Mesh(
    new T.RingGeometry(22.2, 26.8, 48),
    new T.MeshBasicMaterial({ color: '#9cf5f2', transparent: true, opacity: 0.46, depthWrite: false }),
  )
  foam.rotation.x = -PI / 2
  foam.position.y = -0.02
  scene.add(foam)

  // Rocky cliff & glowing cave mouth arch at (0, -19.5)
  const cliff = group(scene, 0, wildHeight(w, 0, -19), -19.5)
  oval(cliff, '#78655a', -4.2, 2.2, -1.2, 3.6, 3.8, 3.2)
  oval(cliff, '#78655a', 4.2, 2.2, -1.2, 3.6, 3.8, 3.2)
  oval(cliff, '#66564d', 0, 4.8, -1.5, 5.4, 2.4, 3.6)
  // Dark mysterious glowing blue cavern interior portal + flanking braziers
  const portal = new T.Mesh(new T.CircleGeometry(2.35, 18), new T.MeshBasicMaterial({ color: '#0d4759' }))
  portal.position.set(0, 1.9, 0.9)
  cliff.add(portal)
  const portalGlow = new T.PointLight('#3cf5ed', 22, 16)
  portalGlow.position.set(0, 2.2, 1.9)
  cliff.add(portalGlow)
  for (const bx of [-2.8, 2.8]) {
    cyl(cliff, '#594238', bx, 0.7, 2.1, 0.24, 0.32, 1.4, 8)
    const flame = new T.Mesh(new T.OctahedronGeometry(0.28, 0), new T.MeshBasicMaterial({ color: '#ffcf66' }))
    flame.position.set(bx, 1.65, 2.1)
    cliff.add(flame)
  }

  // Trees & rocks around the island
  const r = rng(w.id * 997 + 17)
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * PI * 2 + r() * 0.4,
      rad = 11 + r() * 7.5
    const tx = cos(a) * rad,
      tz = sin(a) * rad
    if (tz > 14 && Math.abs(tx) < 6) continue
    if (tz < -13 && Math.abs(tx) < 6) continue
    makePalmOrDragonTree(scene, tx, wildHeight(w, tx, tz) - 0.1, tz, w.biome, i * 31 + w.id)
  }

  // Weathered shipwreck ribs on east shore (12.5, 2)
  const wreck = group(scene, 13.8, wildHeight(w, 13.8, 2.2), 2.2)
  wreck.rotation.y = 0.65
  for (let i = 0; i < 5; i++) {
    const rib = box(wreck, '#5c3c28', -1.8 + i * 0.9, 0.75, 0, 0.16, 1.6, 0.24)
    rib.rotation.z = 0.25 - i * 0.05
  }

  // Foraging / salvage caches
  const caches = {}
  for (const spot of wildSpots(w).filter((q) => q.kind === 'cache')) {
    const c = group(scene, spot.x, wildHeight(w, spot.x, spot.z), spot.z)
    box(c, '#8f5932', 0, 0.42, 0, 1.15, 0.76, 0.82)
    box(c, '#e6b85c', 0, 0.42, 0, 1.2, 0.12, 0.86)
    caches[spot.id] = c
  }

  // Idle corsairs in center-north clearing (0, -4)
  const corsairs = group(scene, 0, wildHeight(w, 0, -4), -4)
  for (const [gx, gz] of [
    [-1.4, 0.3],
    [1.3, -0.5],
  ]) {
    cyl(corsairs, '#9e3528', gx, 0.85, gz, 0.28, 0.34, 1.35, 10)
    oval(corsairs, '#c78a5e', gx, 1.72, gz, 0.22, 0.25, 0.22)
    oval(corsairs, '#235e5c', gx, 1.88, gz, 0.26, 0.12, 0.26)
  }

  // Player's anchored ship moored in the lagoon offshore, clear of the landing camera
  const shipMesh = playerShip(scene),
    dye = dyes[s.ship.dye]
  shipMesh.userData.fit(hullOf(s).type)
  shipMesh.userData.wear({ band: dye[1], cloth: dye[2], paint: dye[3] })
  shipMesh.position.set(12.5, 0.05, 32.5)

  const birds = makeIslandBirds(scene)
  const rivals = fightArt(scene)

  return {
    key: 'island-' + w.key,
    scene,
    rivals,
    update(game, t) {
      floatHull(shipMesh, t, PI * 0.35, 0, 0)
      birds(t)
      for (const [id, mesh] of Object.entries(caches)) mesh.visible = !game.s.wild?.looted?.includes(id)
      corsairs.visible = !game.s.wild?.fought && !game.fight
      rivals(game, t)
    },
    dispose(keep) {
      disposeScene(scene, keep)
    },
  }
}

function disposeScene(scene, keep = []) {
  const skip = new Set(keep.filter(Boolean))
  for (const node of skip) node.removeFromParent()
  const geos = new Set(),
    mats = new Set()
  scene.traverse((m) => {
    if (m.geometry) geos.add(m.geometry)
    const list = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
    for (const mat of list) if (!mat.userData?.shared) mats.add(mat)
  })
  geos.forEach((g) => g.dispose())
  mats.forEach((m) => m.dispose())
}
export function leaveWild(view) {
  if (!view.wildScene) return
  const actors = view.people ? Object.values(view.people).map((p) => p.actor) : []
  view.wildScene.dispose(actors)
  for (const actor of actors) if (actor && view.scene && actor.parent !== view.scene) view.scene.add(actor)
  view.wildScene = null
}
export function drawWild(view, game, t, dt) {
  const s = game.s,
    w = s.wild
  const wantKey = w.mode + '-' + w.key
  if (view.wildScene?.key !== wantKey) {
    leaveWild(view)
    view.wildScene = w.mode === 'cave' ? buildCaveScene(w) : buildIslandScene(w, s)
  }
  const ws = view.wildScene,
    hero = view.people[s.id],
    cam = view.cam
  ws.update(game, t)
  ws.scene.add(hero.actor)
  hero.actor.visible = true
  hero.actor.position.set(s.x, s.y + 0.03, s.z)
  hero.actor.rotation.set(0, PI - s.heading, 0, 'YXZ')
  view.phase += dt * (game.speed || 0) * 2.15
  hero.animate(
    t,
    view.phase,
    Math.min(1, (game.speed || 0) / 6),
    !!game.jumpCount,
    game.swing || 0,
    game.roll || 0,
    false,
    { game },
  )

  // Smooth third-person camera (closer inside caves, wider on sunlit islands)
  const fx = sin(s.yaw),
    fz = -cos(s.yaw)
  const reach = (w.mode === 'cave' ? 4.4 : 6.2) * (view.zoom || 1)
  let arm = reach
  if (w.mode === 'cave') {
    arm = 0.8
    for (let d = 0.8; d < reach; d += 0.2) {
      if (caveClearance(s.x - fx * d, s.z - fz * d) < 0.6) break
      arm = d
    }
  }
  const pitch = clamp(view.pitch ?? 0.22, -0.05, 0.88)
  const camY = s.y + 1.85 + pitch * arm * 0.78
  cam.position.set(s.x - fx * arm, w.mode === 'cave' ? Math.min(4.8, camY) : camY, s.z - fz * arm)
  const duel = game.fight
  if (duel?.shake && impact.level) {
    cam.position.y += 0.055 * sin(duel.shake * 17) * duel.shake * impact.level
    cam.position.x += 0.064 * sin(duel.shake * 22) * duel.shake * impact.level
  }
  cam.lookAt(s.x + fx * 1.4, s.y + 1.35 - pitch * 0.4, s.z + fz * 1.4)
  sway(cam, t)
  cam.fov = (cam.aspect < 1 ? 66 : 56) + (game.dash ? game.dash * 10 : 0) - 6.5 * (duel?.finishZoom || 0)
  cam.updateProjectionMatrix()
  view.paint(ws.scene, cam, game.dialog ? 0.64 : 1)
  view.scene.add(hero.actor)
}
