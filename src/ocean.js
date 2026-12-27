import { feet, surfStrength, barZ } from './landfall.js'
import { LightMaterial } from './finish.js'
import { reefs } from './trade.js'
import { currents } from './world.js'
import { greatSea, sandBank, tideShader, swellField } from './tide.js'
export { waveHeight } from './tide.js'
import { wakes, touch, plop } from './wake.js'
import { seaPictures, grid, surf } from './surf.js'
import { coastMask, seaBounds } from './coasts.js'
import * as T from 'three'
import { heavens } from './sky.js'
import { handheld } from './mesh.js'
import { seaCells, skyCells } from './squallArt.js'
// Stamp the same hazard radii the pilot uses. Foam can then wrap the
// outcrops without a mesh or a fragment loop for every rock.
function reefMask(groups = reefs.slice(0, 3)) {
  const size = 512
  const pixels = new Uint8Array(2 * size * size)
  for (const group of groups)
    for (const q of group) {
      const x = q.x + 256,
        y = q.z - (q.z > 500 ? 945 : 0) + 256
      const R = q.r + 7
      for (let v = Math.floor(y - R); v < y + R; v++)
        for (let u = Math.floor(x - R); u < x + R; u++) {
          if (u < 0 || v < 0 || u >= size || v >= size) continue
          const angle = Math.atan2(v - y, u - x) + q.x
          const d =
            Math.hypot(x - u, y - v) -
            q.r * (0.95 + 0.088 * Math.cos(angle * 4) + 0.074 * Math.sin(angle * 7))
          const k = 2 * (v * size + u) + (q.z > 500 ? 1 : 0)
          pixels[k] = Math.max(pixels[k], Math.min(255, 137 - 20 * d))
        }
    }
  const map = new T.DataTexture(pixels, size, size, T.RGFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
// The reflected camera is below the beach. Make the water plane its near
// plane, so submerged triangles cannot reflect the underside of an island.
export function clipMirror(camera) {
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -0.022).applyMatrix4(camera.matrixWorldInverse)
  const c = new T.Vector4(...plane.normal.toArray(), plane.constant)
  const far = new T.Vector4(Math.sign(c.x), Math.sign(c.y), 1, 1).applyMatrix4(camera.projectionMatrixInverse)
  c.multiplyScalar(2 / c.dot(far))
  const m = camera.projectionMatrix.elements
  m[2] = c.x
  m[6] = c.y
  m[10] = c.z + 1
  m[14] = c.w
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

export function ocean(scene) {
  const pictures = seaPictures(),
    PICTURE = pictures.size
  const mandovi = { value: 0 }
  let ashore = false,
    mirrored = null,
    // How wide a piece of water shows its wakes, and the middle of it.
    wide = 32,
    haste = 1
  const middle = new T.Vector2(),
    hands = [{}, {}]
  const sunDir = { value: new T.Vector3() }
  const dusk = { value: 0 },
    darkness = { value: 0 },
    grade = { value: 0 },
    // How far the swell is raised, which cloud and rain no longer decide alone.
    storm = { value: 0 },
    cover = { value: 0 },
    gloom = { value: 0 },
    mist = { value: new T.Vector2() },
    heaps = { value: 0 },
    time = { value: 0 }
  const above = heavens({ time, sunDir, dusk, darkness, grade, storm: cover, gloom, mist, heaps, mandovi })
  const sky = above.mesh
  scene.add(sky)
  // The central grid follows the eye. Its edges spread out towards the horizon.
  const water = grid(150),
    compact = grid(84),
    inland = grid(56)
  const reflected = new T.WebGLRenderTarget(640, 360, {
    colorSpace: T.SRGBColorSpace,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const clear = new T.Color()
  const mirror = new T.PerspectiveCamera(),
    projection = new T.Matrix4()
  const mask = coastMask()
  const shores = new T.DataTexture(mask.data, mask.w, mask.h, T.RedFormat)
  shores.minFilter = shores.magFilter = T.LinearFilter
  shores.needsUpdate = true
  const stirred = wakes()
  const uniforms = {
    mandovi,
    rocks: { value: reefMask() },
    wake: stirred.shown,
    wakeAt: stirred.place,
    cetacean: { value: new T.Vector4(0, 0, 0, 0) },
    swimmer: { value: new T.Vector4() },
    sunDir,
    dusk,
    darkness,
    waves: pictures.waves,
    froth: pictures.froth,
    dome: above.dome,
    shores: { value: shores },
    boxSea: { value: new T.Vector4(seaBounds[0] - 0.5, seaBounds[2] - 0.5, mask.w, mask.h) },
    storm,
    cloudy: cover,
    mist,
    falling: { value: 0 },
    // The way the wind blows, and how much of a gale it is.
    blowing: { value: new T.Vector3(0, 1, 0) },
    // Cat's paws: where a puff of wind ruffles the water. x, z, strength.
    paws: { value: Array.from({ length: 3 }, () => new T.Vector3()) },
    grade,
    time,

    greatSea: { value: new T.Vector4(0, 0, 0, 1) },
    greatHigh: { value: 0 },
    tenders: { value: Array.from({ length: 5 }, () => new T.Vector4(0, 0, 0, 0)) },
    sizeHull: { value: new T.Vector2(1, 1) },
    sediment: { value: 0 },
    portBank: { value: 0 },
    sandbar: { value: new T.Vector4() },
    hull: { value: new T.Vector4() },
    velocity: { value: 0 },
    anchor: { value: new T.Vector2() },
    mirrorView: { value: projection },
    reflected: { value: reflected.texture },
    reflectOn: { value: 0 },
    squallCells: { value: Array.from({ length: 3 }, () => new T.Vector4(0, 0, 1, 0)) },
    squallDirs: { value: Array.from({ length: 3 }, () => new T.Vector2(0, 1)) },
  }
  const sea = new T.Mesh(
    water,
    new LightMaterial({
      uniforms,
      defines: { PICTURE },
      transparent: true,
      premultipliedAlpha: true,
      vertexShader: `
   uniform vec4 boxSea; uniform float time,storm; uniform vec2 anchor;
   uniform sampler2D shores,wake;uniform vec4 wakeAt;
   ${tideShader}
   float offshore(vec2 uv){return (191.-texture2D(shores,uv).r*255.)/7.;}
   varying vec3 wp;varying vec3 gradient;
   ${swellField}
   void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    float radius=length(wp.xz-cameraPosition.xz);
    wp.xz+=anchor*(1.-smoothstep(22.,106.,radius));
    vec2 uvSea=(wp.xz-boxSea.xy)/boxSea.zw;
    float d=offshore(uvSea);
    vec3 field=waveField(wp.xz,time,radius)*amplitude(wp.z,d,storm)+greatField(wp.xz).xyz;
    wp.y=field.y;
    vec2 slope=field.xz;
    if(d<10.){
      float f=smoothstep(2.,10.,d);
      float a=crestPhase(wp.xz,time,d),w=sin(a);
      wp.y=wp.y*(.18+.82*f)+(1.-f)*washLevel(wp.xz,time,w);
      vec2 shoreDir=vec2(offshore(uvSea+vec2(.6/boxSea.z,0.)),offshore(uvSea+vec2(0.,.6/boxSea.w)))-d;
      slope=slope*(.18+.82*f)+(1.-f)*shoreDir*(.38*cos(a)*(1.+.86*w));
    }
    gradient=vec3(-slope.x,1.,-slope.y);
    #ifndef COAST_LITE
    // The bow wave stands up, and the water is pressed down under a hull.
    vec2 place=(wp.xz-wakeAt.xy)*wakeAt.z,inset=min(place,1.-place);
    // Only for ships. A swimmer's rings are finer than the mesh, and would show its corners.
    if(wakeAt.w>.15&&wakeAt.z>0.&&min(inset.x,inset.y)>0.){
      vec2 a=vec2(1.3,.6)*wakeAt.w*wakeAt.z,b=vec2(-a.y,a.x);
      float heap=texture2D(wake,place+a).r+texture2D(wake,place-a).r+texture2D(wake,place+b).r+texture2D(wake,place-b).r;
      heap*=.25*smoothstep(0.,.07,min(inset.x,inset.y))*(1.-smoothstep(24.,46.,radius));
      wp.y+=.42*heap/(1.+2.*abs(heap));
    }
    #endif
    // Out where the mesh is too coarse to carry a swell, it lies flat.
    wp.y*=1.-smoothstep(105.,240.,radius/modelMatrix[0][0]);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
      fragmentShader: surf,
    }),
  )
  const full = sea.material
  const lite = new LightMaterial({
    uniforms,
    defines: { PICTURE, COAST_LITE: 1 },
    transparent: true,
    premultipliedAlpha: true,
    vertexShader: full.vertexShader,
    fragmentShader: surf,
  })
  // Ask the graphics card whether any of the sea came through. In a street or
  // behind a wall none does, and then there is no need for a reflection.
  let seen = true,
    query = null,
    asking = false,
    asked = false
  sea.onBeforeRender = (renderer) => {
    if (asked || !uniforms.reflectOn.value) return
    const gl = renderer.getContext()
    if (!query) {
      query = gl.createQuery()
      renderer.domElement.addEventListener(
        'webglcontextrestored',
        () => {
          query = null
          asked = false
          seen = true
        },
        { once: true },
      )
    }
    gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query)
    asking = true
  }
  sea.onAfterRender = (renderer) => {
    if (!asking) return
    const gl = renderer.getContext()
    gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
    asking = false
    asked = true
  }
  const visible = (renderer) => {
    const gl = renderer.getContext()
    if (asked && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
      seen = Boolean(gl.getQueryParameter(query, gl.QUERY_RESULT))
      asked = false
    }
    return seen
  }
  sea.name = 'Sea'
  sea.frustumCulled = false
  sea.renderOrder = -2
  scene.add(sea)
  // The sky and the sea go wherever the eye goes.
  const follow = (renderer, camera, settings) => {
    sky.position.copy(camera.position)
    sky.scale.setScalar(camera.far > 600 ? 2.85 : 1)
    sea.position.set(camera.position.x, 0, camera.position.z)
    // Wide enough that its far edge is lost in the haze, however high the eye.
    sea.scale.setScalar(1 + Math.min(3, Math.max(0, camera.position.y - 7) / 26))
    pictures.ready(renderer)
    return above.refresh(renderer, camera, settings.quality)
  }
  // Inland there is no hull or mirror to draw, only the water beyond the fields.
  const inlandView = (renderer, camera, settings) => {
    follow(renderer, camera, settings)
    stirred.run(renderer, 0, 0, wide, haste, time.value, false)
    uniforms.anchor.value.set(0, 0)
    uniforms.reflectOn.value = 0
    sea.geometry = compact
    sea.material = lite
  }
  const reflect = (renderer, camera, settings, b, speed) => {
    const h = b.rotation.y
    uniforms.sizeHull.value.set((b.userData.beam ?? 2.1) / 2.1, (b.userData.length ?? 7) / 7)
    uniforms.hull.value.set(b.position.x, b.position.z, Math.sin(h), Math.cos(h))
    uniforms.velocity.value = Math.abs(speed)
    // Concentrate the fine part of the grid beneath the hull, even during
    // an orbit. Let it drift back under the eye as the camera pulls away.
    const delta = uniforms.anchor.value.set(
      b.position.x - camera.position.x,
      b.position.z - camera.position.z,
    )
    delta.multiplyScalar(
      (ashore || !speed ? 0 : 1 - T.MathUtils.smoothstep(delta.length(), 18, 38)) *
        T.MathUtils.smoothstep(speed, 0, 2),
    )
    const busy = follow(renderer, camera, settings)
    stirred.run(renderer, middle.x, middle.y, wide, haste, time.value, camera.position.y < 67)
    uniforms.reflectOn.value = settings.quality === 'Light' || camera.position.y > 67 ? 0 : 1
    sea.geometry = uniforms.reflectOn.value
      ? water
      : ashore && settings.quality === 'Light'
        ? inland
        : compact
    sea.material = uniforms.reflectOn.value ? full : lite
    if (!uniforms.reflectOn.value) mirrored = null
    // The sky draws its own pictures on this turn. The last reflection is found
    // by its place on the water, so it stays put as the eye moves.
    if (!uniforms.reflectOn.value || (busy && mirrored === scene) || !visible(renderer)) return
    // The mirror borrows the shadows of the last picture. Before the first there are none.
    if (renderer.shadowMap.enabled && scene.children.some((o) => o.castShadow && o.isLight && !o.shadow.map))
      return
    mirrored = scene
    mirror.copy(camera, false)
    // What the player holds up to the eye is not in the water.
    mirror.layers.disable(1)
    mirror.position.y *= -1
    const d = camera.getWorldDirection(new T.Vector3())
    d.y *= -1
    mirror.up.set(0, 1, 0)
    mirror.lookAt(mirror.position.clone().add(d))
    mirror.updateMatrixWorld()
    clipMirror(mirror)
    projection.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    // The water shader samples the painted sky along the reflected ray.
    // Only draw land and vessels here. Alpha identifies open sky.
    const background = scene.background,
      alpha = renderer.getClearAlpha()
    renderer.getClearColor(clear)
    renderer.setClearColor(0, 0)
    scene.background = null
    // Rain and lightning have no place in the alpha mask.
    const squall = scene.userData.squalls,
      falling = squall?.visible
    if (squall) squall.visible = false
    sea.visible = sky.visible = false
    let prev = renderer.getRenderTarget(),
      auto = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    try {
      renderer.setRenderTarget(reflected)
      renderer.render(scene, mirror)
    } finally {
      renderer.setRenderTarget(prev)
      renderer.shadowMap.autoUpdate = auto
      scene.background = background
      renderer.setClearColor(clear, alpha)
      sea.visible = sky.visible = true
      if (squall) squall.visible = falling
    }
  }

  // `air` is the weather from squalls.js.
  const update = (t, camera, settings, air, orange = 0, night = 0, east = 0.6) => {
    dusk.value = orange
    darkness.value = night
    storm.value = air.sea
    uniforms.greatSea.value.set(greatSea.at.x, greatSea.at.z, greatSea.way.x, greatSea.way.z)
    uniforms.greatHigh.value = greatSea.high
    cover.value = air.cloud
    gloom.value = air.gloom ?? 0
    mist.value.set(air.mist, air.dust)
    heaps.value = 0.075 * air.cloud * (1 - air.rain) + 0.05 * T.MathUtils.clamp(air.wind - 1, -0.7, 0.6)
    uniforms.falling.value = air.wet
    const w = air.angle ?? 0
    uniforms.blowing.value.set(Math.sin(w), -Math.cos(w), air.gale)
    grade.value = settings.style === 'Moon indigo' ? 1 : settings.style === 'Painted silk' ? 2 : 0
    const moon = grade.value === 1 ? 1 : darkness.value
    if (mandovi.value) sunDir.value.set(-14, 29 - 23 * orange + 3 * moon, 31).normalize()
    else
      sunDir.value
        .set(Math.max(-0.75, Math.min(0.75, east)), 0.345 - 0.252 * orange + 0.18 * moon, -0.8)
        .normalize()
    time.value = t
    update.day = 1 - moon
  }
  update.sun = sunDir.value
  update.day = 1
  update.contacts = (g, s) => {
    const a = s.ship?.trade?.approach
    uniforms.sandbar.value.set(
      a?.cut ?? 0,
      a?.cut != null ? feet[a.tide] : 0,
      barZ,
      s.ship?.trade?.surf ? surfStrength(s.time) : 0,
    )
    mandovi.value = s.z > 500 ? 1 : 0
    ashore = s.port >= 0 && s.y > 1 && !g.wading
    const active = s.port >= 0 && !s.room
    uniforms.swimmer.value.set(s.x, s.z, active ? g.wading || 0 : 0, g.speed)
    // Under sail the wake lies behind, so the middle does too.
    const sailing = s.port < 0 && !s.skiff,
      way = [Math.sin(s.heading), -Math.cos(s.heading)]
    wide = sailing ? (handheld ? 72 : 96) : s.skiff ? 64 : handheld ? 26 : 32
    haste = s.port < 0 ? 2.2 : 1.15
    const back = s.port < 0 ? wide * 0.2 : 0
    middle.set(s.x - way[0] * back, s.z - way[1] * back)
    for (const q of s.waters?.splash ?? []) plop(q, q.x, q.z, s.time - q.at, q.heavy ? 1.6 : 0.8)
    if (!active) return
    for (const q of g.splashes ?? []) if (q.port === s.port) plop(q, q.x, q.z, s.time - q.t, q.power)
    if (!(g.wading > 0.012)) return
    const lie = g.swimming ? g.glide : 0,
      bob = g.swimming ? Math.sin(2 * g.stroke) : 0
    // The body, upright or stretched out, with the feet beating behind it.
    touch(
      g,
      s.x - way[0] * 0.3 * lie,
      s.z - way[1] * 0.3 * lie,
      way,
      0.27,
      0.27 + 0.55 * lie,
      (0.07 + 0.15 * g.wading) * (1 + 0.6 * bob),
      T.MathUtils.smoothstep(g.speed, 1.3, 4.6) * (g.swimming ? 1 : 0.5),
    )
    // Hands that tread water beat twice as fast, and make the short rings.
    if (g.swimming)
      for (const [i, hand] of hands.entries()) {
        const side = (i ? 1 : -1) * 0.5,
          beat = Math.sin(4 * g.stroke + i * 1.9)
        touch(
          hand,
          s.x - way[1] * side,
          s.z + way[0] * side,
          way,
          0.2,
          0.2,
          0.11 * (1 - 0.6 * lie) * (1 + beat),
        )
      }
  }
  update.whale = (fish) => {
    const { x, z } = fish.position
    uniforms.cetacean.value.set(x, z, fish.rotation.y, fish.visible ? 1 : 0)
    const a = fish.rotation.y
    if (fish.visible)
      touch(fish, x, z, [Math.sin(a), Math.cos(a)], 0.95, 3.3, 0.24 - 0.3 * fish.position.y, 0.4)
  }
  const mainWater = scene,
    mainRocks = uniforms.rocks.value
  let last
  update.bindPort = (target = mainWater, plan) => {
    if (last === plan) return
    scene = target
    scene.add(sky, sea)
    if (last) {
      uniforms.shores.value.dispose()
      uniforms.rocks.value.dispose()
    }
    last = plan
    uniforms.portBank.value = plan ? 1 : 0
    uniforms.sediment.value = { 7: 0.93, 9: 0.41, 10: 0.49, 11: 0.7 }[plan?.i] ?? 0
    if (!plan) {
      uniforms.shores.value = shores
      uniforms.rocks.value = mainRocks
      uniforms.boxSea.value.set(seaBounds[0] - 0.5, seaBounds[2] - 0.5, mask.w, mask.h)
      return
    }
    const n = 768,
      data = new Uint8Array(n * n)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++) {
        const d = Math.min(
          sandBank(plan.distance(k - 384, j - 350), k - 384, j - 350),
          k - 43,
          n - k - 43,
          j - 42,
          n - j - 41,
        )
        data[k + n * j] = Math.max(0, Math.min(255, Math.round(191 + d * 7)))
      }
    const chart = (uniforms.shores.value = new T.DataTexture(data, n, n, T.RedFormat))
    chart.minFilter = chart.magFilter = T.LinearFilter
    chart.needsUpdate = true
    uniforms.rocks.value = reefMask([reefs[plan.i]])
    uniforms.boxSea.value.set(-384.5, -350.5, n, n)
  }
  update.tenders = uniforms.tenders.value
  // The puffs that will fill a sail, nearest first. Each shows as a cat's paw.
  update.puffs = (s) => {
    const open = s.port < 0 && !(s.foreignSea >= 3)
    const near = open
      ? currents
          .filter((q, i) => !s.gusts.includes(i))
          .map((q) => [q, Math.hypot(s.x - q.x, s.z - q.z)])
          .sort((a, b) => a[1] - b[1])
      : []
    uniforms.paws.value.forEach((v, i) => {
      if (near[i]) v.set(near[i][0].x, near[i][0].z, 1 - T.MathUtils.smoothstep(near[i][1], 60, 95))
      else v.z = 0
    })
  }
  // Dark, ruffled water under and ahead of each squall in sight.
  update.squalls = (s, off, wide = 0) => {
    seaCells(s, uniforms.squallCells.value, uniforms.squallDirs.value, off)
    skyCells(s, above.cells.skyCells.value, above.cells.skyWays.value, off)
    // The lookout is above the cloud base. Clear the air so the town shows.
    above.cells.squallClear.value = 1 - T.MathUtils.smoothstep(wide, 0.06, 0.42)
  }
  update.reflect = reflect
  update.billow = above.billow
  update.inland = inlandView
  return update
}
