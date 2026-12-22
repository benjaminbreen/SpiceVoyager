import { gaze } from './gaze.js'
import { townActs, heroPlay, buyerPlay, stageView, shoulderLoad, manner, stage } from './townActs.js'
import { citizen, retire } from './citizen.js'
import { drawPort, leavePort } from './portView.js'
import { localId } from './gazetteer.js'
import { finishingPass } from './finish.js'
import { sunMaps, morning, tradeSun } from './goaLight.js'
import { oldGoa } from './city.js'
import { building as oldBuilding } from './velha.js'
import { lifeArt } from './roadsteadArt.js'
import { crowdPose } from './watch.js'
import { workingPort } from './workingPort.js'
import { shoreBoats } from './boatArt.js'
import { regionOf } from './coasts.js'
import { coastArt } from './coastalArt.js'
import { footSpray } from './splash.js'
import { beachTime } from './landscape.js'
import { fightArt } from './fightArt.js'
import { impactArt } from './impactArt.js'
import { animal } from './wildlife.js'
import { kiteArt } from './kiteArt'
import { Chase } from './chase'
import { seaSpray } from './spray'
import { hamlets } from './hamlets'
import { aboardView } from './crewArt.js'
import { rigging } from './shipyard'
import { skyline } from './distant'
import { handheld } from './mesh'
import { tailor, closeup } from './studio'
import { ground, surfaceAt } from './parkour.js'
import { landscape } from './landscape'
import { coastMarks } from './coastMarks.js'
import { ranges } from './ranges'
import { lanes, inland, cave, landHeight } from './coasts'
import { breeze, walker } from './ground'
import { syncCargo, contact } from './cargo'
import { makeRain } from './weather'
import { squallArt } from './squallArt.js'
import { impact, sway } from './impact.js'
import { squall } from './world'
import { drawCave } from './caveView'
import { drawInside } from './rooms'
import { traveller } from './people'
import { places } from './places'
import * as T from 'three'
import {
  group,
  mesh,
  box,
  cyl,
  rod,
  oval,
  ring,
  path,
  cloth,
  brass,
  wood,
  cream,
  dark,
  gold,
  bake,
  rand,
  toon,
  V,
} from './mesh.js'
import {
  stepAt,
  solved,
  ports,
  people,
  scales,
  priest,
  tracks,
  goat,
  whale,
  waves,
  pearls,
  pearlHeight,
  clamp,
  TAU,
  dist,
  has,
  floor,
  homes,
  wrap,
  target,
} from './world.js'
import { makeLand } from './land.js'
import { boat, floatHull, shipping } from './vessels'
import { ocean, waveHeight } from './ocean.js'
function wildlife(scene) {
  const fish = group(scene)
  const sections = [
    [-3.08, 0.49, 0.435, 0.04],
    [-2.61, 0.69, 0.6, 0.02],
    [-1.65, 0.932, 0.849, 0.025],
    [-0.6, 1.12, 1.03, 0],
    [0.46, 1.19, 1.09, 0],
    [1.45, 1.154, 1.17, 0.04],
    [2.65, 1.07, 1.145, 0.086],
    [3.35, 0.996, 1.05, 0.132],
    [3.74, 0.88, 0.898, 0.12],
    [3.94, 0.62, 0.69, 0.09],
    [4.06, 0.024, 0.025, 0.08],
  ]
  const point = (j, i) => {
    let [z, w, h, y] = sections[j],
      a = (TAU * i) / 28
    return [w * Math.sin(a), y + h * Math.cos(a), z]
  }
  for (let j = 1; j < sections.length; j++)
    for (let k = 0; k < 28; k++) {
      cloth(
        fish,
        k >= 10 && k < 18 ? '#647e88' : k >= 6 && k <= 21 ? '#315166' : '#374f60',
        [point(j - 1, k), point(j, k), point(j, k + 1), point(j - 1, k + 1)],
        [[0, 1, 2, 0, 2, 3]],
      )
    }
  for (let s of [-1, 1]) {
    oval(fish, '#162835', s * 1.155, -0.11, 1.05, 0.08, 0.081, 0.093)
    oval(fish, '#38586a', s * 1.34, -0.33, -0.71, 0.47, 0.123, 1.26).rotation.y = -s * 0.59
    for (let j = 0; j < 6; j++) {
      let z = -1.49 + j * 0.19
      path(
        fish,
        '#2c4757',
        [
          [0.71 * s, 0.688, z],
          [0.88 * s, 0.44, z + 0.11],
          [0.963 * s, 0.145, z - 0.06],
        ],
        0.024,
      )
    }
    path(
      fish,
      '#243849',
      [
        [1.06 * s, -0.44, 1.17],
        [0.954 * s, -0.49, 2.6],
        [0.739 * s, -0.51, 3.66],
        [0.06 * s, -0.52, 3.966],
      ],
      0.022,
    )
    for (let j = 0; j < 6; j++) {
      let z = 1.67 + j * 0.17
      path(
        fish,
        '#68818b',
        [
          [s * 0.72, 0.956, z],
          [s * 0.58, 1.082, z + 0.18],
          [s * 0.645, 1.038, z + 0.36],
        ],
        0.009,
      )
    }
  }
  for (let k = 0; k < 5; k++)
    oval(fish, '#364b5a', 0, 0.98 - k * 0.11, -0.78 - k * 0.39, 0.39 - k * 0.038, 0.27 - k * 0.031, 0.42)
  const blow = new V(0.28, 1.165, 3.14)
  oval(fish, '#142835', ...blow.toArray(), 0.096, 0.046, 0.143)
  bake(fish)
  for (const m of fish.children) {
    const skin = m.material
    const coat = (m.material = skin.clone())
    coat.roughness = 0.26
    coat.customProgramCacheKey = () => 'whale'
    coat.onBeforeCompile = (shader) => {
      skin.onBeforeCompile(shader)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float pattern=sin(brush.x*6.+2.*sin(brush.z*3.))+sin(brush.z*9.+sin(brush.x*12.));
        float fleck=sin(brush.z*33.+pattern)+sin(brush.x*49.+sin(brush.z*19.));
        float skinLight=1.-abs(dot(normal,normalize(vViewPosition)));
        float splash=smoothstep(.86,1.38,pattern+.6*fleck);
        outgoingLight*=.78+.17*pattern+.61*splash;
        outgoingLight+=vec3(.08,.157,.215)*skinLight*skinLight;
        #include <opaque_fragment>`,
      )
    }
  }
  const fluke = group(fish, 0, 0.04, -2.93)
  rod(fluke, '#314d61', [0, 0, 0], [0, 0, -2.06], 0.486, 0.182, 16)
  for (let side of [-1, 1]) {
    const outline = [
      [0, -1.38],
      [0.94, -1.74],
      [1.71, -2.22],
      [2.09, -2.93],
      [1.22, -2.67],
      [0.4, -2.76],
      [0, -2.48],
    ]
    for (let d of [-1, 1])
      for (let j = 0; j < outline.length; j++) {
        const at = (j) => [outline[j][0] * side, 0.033 * outline[j][0], outline[j][1]]
        cloth(
          fluke,
          d === 1 ? '#38546b' : '#6d8899',
          [at(j), at((j + 1) % outline.length), [0.77 * side, 0.165 * d, -2.11]],
          [[0, 1, 2]],
        )
      }
  }
  bake(fluke)
  const goatModel = group(scene)
  oval(goatModel, '#ac6a37', 0, 0.81, 0, 0.34, 0.43, 0.81)
  oval(goatModel, '#e4be8a', 0, 0.71, 0.025, 0.33, 0.34, 0.78)
  rod(goatModel, '#98512c', [0, 0.85, 0.37], [0, 1.46, 0.7], 0.345, 0.213)
  oval(goatModel, '#a16838', 0, 1.41, 0.82, 0.21, 0.23, 0.38)
  oval(goatModel, dark, 0, 1.34, 1.122, 0.15, 0.119, 0.09)
  for (let s of [-1, 1]) {
    path(
      goatModel,
      '#3a2525',
      [
        [s * 0.1, 1.51, 0.69],
        [s * 0.22, 1.97, 0.29],
        [s * 0.28, 1.91, -0.16],
        [s * 0.28, 1.62, -0.32],
      ],
      0.054,
    )
    oval(goatModel, dark, s * 0.18, 1.46, 0.91, 0.043)
    for (let z of [-0.45, 0.46])
      rod(goatModel, '#5a2e20', [s * 0.19, 0, z], [s * 0.19, 0.76, z - 0.08], 0.066, 0.108)
  }
  bake(goatModel)
  goatModel.rotation.y = 0.88
  let prints = tracks.map((p, i) => {
    let g = group(scene, p.x, i === 2 ? 4.86 : 1.35, p.z)
    for (let k = 0; k < 5; k++)
      for (let a of [-1, 1])
        oval(g, '#632c13', a * 0.093 + 0.26 * (k % 2), 0, k * 0.45 - 0.92, 0.074, 0.032, 0.151)
    bake(g)
    return g
  })
  return { fish, goatModel, prints, fluke, blow }
}
function lantern(scene, c) {
  let g = group(scene)
  let jewel = mesh(g, new T.OctahedronGeometry(0.185), new T.MeshBasicMaterial({ color: c }))
  jewel.scale.y = 1.5
  ring(g, gold, 0, 0, 0, 0.31, 0.032)
  return g
}
export class View {
  constructor(canvas) {
    let r = (this.r = new T.WebGLRenderer({
      canvas,
      antialias: !handheld,
      alpha: false,
      powerPreference: handheld ? 'default' : 'high-performance',
    }))
    this.paint = finishingPass(r)
    this.sunMaps = sunMaps(r)
    r.shadowMap.enabled = true
    r.shadowMap.type = T.PCFShadowMap
    let scene = (this.scene = new T.Scene())
    scene.background = new T.Color('#92d9ef')
    scene.fog = new T.FogExp2('#b2def0', 0.0102)
    let camera = (this.cam = new T.PerspectiveCamera(54, 1, 0.066, 510))
    this.resize(handheld ? 0.62 : 1)
    const sun = (this.sun = new T.DirectionalLight(0xffe0aa, 2.24))
    sun.castShadow = true
    sun.shadow.mapSize.set(1536, 1536)
    Object.assign(sun.shadow.camera, { near: 1, far: 100, left: -28, right: 28, top: 28, bottom: -28 })
    sun.shadow.radius = 2.45
    sun.shadow.bias = -0.00031
    sun.shadow.normalBias = 0.032
    scene.add((this.fill = new T.HemisphereLight(0xfff8f2, 0xc3a3a4, 1.53)), sun, sun.target)
    let rim = (this.rim = new T.DirectionalLight(0xa1eaff, 1.1))
    rim.position.set(2, 3, -5)
    scene.add(rim)
    this.sky = ocean(scene)
    this.coastArt = coastArt(scene)
    this.sprayContacts = footSpray(scene)
    this.rain = makeRain(scene)
    this.squallArt = squallArt()
    Object.assign(this, makeLand(scene), wildlife(scene))
    this.landmarks = places(scene)
    this.marks = coastMarks(scene)
    this.country = landscape(scene)
    this.hamlets = hamlets(scene)
    this.ranges = ranges(scene)
    this.towns = ports.map((_, i) => skyline(scene, i))
    this.people = people.map((p, i) => traveller(scene, p, i))
    this.sellers = ports.map((p, i) => {
      let a = citizen(scene, i + '-m')
      a.actor.position.set(p.market.x + 0.45, 1.46, p.market.z - 0.9)
      return a
    })
    this.monk = traveller(scene, { ...people[0], coat: '#292639', sash: '#211a25', hair: '#807c75' }, 3)
    this.monk.actor.position.set(priest.x, 1.22, priest.z)
    this.locals = []
    this.shades = Array.from({ length: 5 }, () => contact(scene, 0.63))
    this.sellers.forEach((a) => (a.actor.visible = false))
    this.monk.actor.visible = false
    this.ship = boat(scene)
    this.rigging = rigging(scene, this.ship)
    this.crewView = aboardView(this.ship)
    this.fleet = shipping(scene)
    this.chase = new Chase()
    for (const port of this.bases) this.chase.screen(port)
    this.chase.screen(this.ship)
    this.torch = new T.PointLight(0xffac46, 0, 9, 1.35)
    scene.add(this.torch)
    this.sailorShadow = contact(scene, 0.68)
    this.collect = pearls.map((p) => {
      let o = lantern(scene, 0xc4ffff)
      o.scale.setScalar(0.68)
      o.position.set(p.x, 0, p.z)
      return o
    })
    this.flotsam = group(scene, waves[4].x, 0.31, waves[4].z)
    oval(this.flotsam, '#fae3ad', 0, 0, 0, 0.73, 0.43, 0.61, true)
    this.beam = ring(scene, '#ffc540', 0, 1, 0, 1.3, 0.058)
    this.beam.rotation.x = -Math.PI / 2
    this.highlight = ring(scene, '#ffc429', 0, 1, 0, 1.24, 0.039)
    this.highlight.rotation.x = -Math.PI / 2
    this.rope = cyl(scene, '#ffcf60', 0, 0, 0, 0.036, 0.036, 1)
    this.effects = impactArt(scene)
    this.seabirds = Array.from({ length: 12 }, (_, i) => {
      let g = group(scene)
      for (let s of [-1, 1])
        cloth(
          g,
          cream,
          [
            [0, 0, 0.2],
            [0, 0, -0.2],
            [s * 0.74, 0.29, 0],
            [s * 1.3, 0.08, -0.23],
          ],
          [[0, 1, 2, 0, 2, 3]],
        )
      bake(g)
      const pos = g.children[0].geometry.attributes.position
      g.userData.flap = (t) => {
        const amplitude = 0.45 * Math.sin(t * 5.6 + i * 7) * Math.max(0, Math.sin(t * 1.43 + i))
        for (let k = 0; k < pos.count; k++) {
          const l = Math.abs(pos.getX(k))
          pos.setY(k, (l > 1 ? 0.08 : l > 0.4 ? 0.29 : 0) + amplitude * l)
        }
        pos.needsUpdate = true
      }
      return g
    })
    this.spray = seaSpray(scene)
    this.dust = Array.from({ length: 23 }, () =>
      mesh(scene, new T.OctahedronGeometry(0.068), new T.MeshBasicMaterial({ color: 0xffdd60 })),
    )
    this.sand = new T.BufferGeometry()
    this.grains = new Float32Array(36 * 3).fill(-1000)
    this.sand.setAttribute('position', new T.BufferAttribute(this.grains, 3))
    this.puffs = new T.Points(
      this.sand,
      new T.PointsMaterial({
        color: '#f3cb92',
        size: 0.069,
        opacity: 0.69,
        transparent: true,
        depthWrite: false,
      }),
    )
    this.puffs.frustumCulled = false
    scene.add(this.puffs)
    this.phase = 0
    this.t = 0
    this.pitch = 0.34
    this.zoom = 1
    this.reach = this.overview = 0
    this.focus = new V()
    this.eye = new V()
  }
  resize(scale) {
    const ratio = Math.min(devicePixelRatio, 1.65) * scale
    const pixels = handheld
      ? scale < 0.85
        ? 345000
        : 830000
      : scale < 0.85
        ? 1100000
        : scale > 1
          ? 4300000
          : 2400000
    const cap = Math.sqrt(pixels / (innerWidth * innerHeight))
    this.r.setPixelRatio(Math.min(ratio, cap))
    this.r.setSize(innerWidth, innerHeight, false)
    this.cam.aspect = innerWidth / innerHeight
    this.cam.updateProjectionMatrix()
  }
  burst(g) {
    this.born = this.t
    this.origin = new V(g.s.x, g.s.y + 1, g.s.z)
  }
  project(x, y, z) {
    let p = new V(x, y, z).project(this.cam)
    return {
      x: ((p.x + 1) * innerWidth) / 2,
      y: ((1 - p.y) * innerHeight) / 2,
      visible: p.z < 1 && p.z > 0 && Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.9,
    }
  }
  render(game, dt, menu, settings, pose = game.s) {
    if (!this.site && this.overview < 0.01) this.scan = 0
    let s = pose,
      sea = s.port < 0,
      speed = s.renderSpeed ?? game.speed,
      cam = this.cam,
      t = (this.t += dt),
      p = ports[s.port],
      pos = new V(s.x, s.y, s.z)
    toon.value = settings.style === 'Cel print' ? 0.89 : 0
    if (cam.view?.enabled) cam.clearViewOffset()
    const hero = this.people[s.id]
    if (game.fitting || s.below || s.room || game.dive) hero.distant(false, t, 0, 0)
    hero.wear(game.fitting?.outfit ?? s.kit)
    if (game.fitting) {
      this.tailor ??= tailor()
      return this.tailor(this, hero, t, game.fitting)
    }
    if (!menu && s.port >= 3 && s.room) return drawInside(this, game, t, dt)
    if (!menu && localId(s) >= 3) return drawPort(this, game, s, settings, t, dt)
    if (this.remote?.active) leavePort(this)
    if (s.below) return drawCave(this, game, t, dt)
    if (this.caveScene) {
      this.caveScene.dispose()
      this.caveScene = null
    }
    if (s.room || game.dive) return drawInside(this, game, t, dt)
    const storm = menu ? 0 : squall(s)
    const radius = sea ? 29 : menu ? 9 : 17
    if (this.sun.shadow.camera.right !== radius) {
      Object.assign(this.sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius })
      this.sun.shadow.camera.updateProjectionMatrix()
    }
    breeze.value = t
    walker.value.set(s.x, s.z)
    const watching = sea && !!s.ship.trade.crossing && s.ship.trade.crossing.phase !== 'decision'
    const cycle = watching
      ? Math.cos(5.65 * game.watch + 0.4)
      : sea && settings.style !== 'Moon indigo'
        ? Math.cos(s.ship.day * TAU)
        : 1
    const dusk = T.MathUtils.smoothstep(-cycle, -0.12, 0.45)
    const darkness = T.MathUtils.smoothstep(-cycle, 0.41, 0.79)
    const waterClock = watching ? s.time + game.watch * 6 : menu || game.yard ? t : s.time
    this.sky.contacts(game, s)
    this.sky(waterClock, cam, settings, storm, dusk, darkness)
    this.sprayContacts(game, s, settings.quality === 'Light')
    beachTime(game, s, waterClock)

    const light = settings.quality === 'Light'
    const region = regionOf(s)
    const goa = region === 1
    if (menu || game.fight || game.kites || s.trial || game.dialog || game.yard || s.ship.trade.crossing)
      this.reach = 0
    const wide = (this.overview = T.MathUtils.damp(this.overview, this.reach, 6.8, dt))
    cam.near = 0.066 + wide * 0.76
    cam.far = goa || wide > 0.004 ? 1400 : 510
    if (goa) this.velha ??= oldGoa(this.scene)
    this.velha?.(s, wide, light)

    this.bases.forEach((g, i) => {
      const distance = dist(s, ports[i])
      g.visible = wide < 0.42 && distance < (light ? 30 : 76)
      this.towns[i].visible = !g.visible && i === region && distance < (goa ? 590 : 133 + wide * 368)
    })
    this.country.update(s, t, light, wide)
    this.sunMaps(
      region,
      [goa ? this.scene.getObjectByName('Velha') : this.bases[region], this.country.canopy],
      s,
      wide,
      light,
      Math.max(storm, darkness),
    )
    this.ranges(s, sea ? waterClock : t, game.herd, game.fight)
    if (game.fight) this.rivals ??= fightArt(this.scene)
    this.rivals?.(game, t)
    this.landmarks(s, t)
    this.marks(s, wide)
    this.sun.target.position.copy(pos)
    this.sun.position.copy(pos).add(goa ? morning : tradeSun)
    const night = settings.style === 'Moon indigo',
      silk = settings.style === 'Painted silk'
    this.fill.color.set(night ? 0x798ade : 0xd6ebff)
    this.fill.groundColor.set(night ? 0x844d87 : 0xc29689)
    this.sun.color.set(night ? 0x8fcfff : silk ? 0xffbc72 : 0xffe0aa)
    this.torch.position.copy(pos).add(new V(0.83, 2.74, 1.2))
    this.torch.intensity = night ? 7.3 + 0.37 * Math.sin(t * 9) : 0
    this.sun.intensity = night ? 1.52 : silk ? 2.92 : 2.24
    this.scene.fog.color.set(night ? 0x3e5d92 : silk ? 0xffc795 : 0xb2def0)
    this.scene.fog.density = night ? 0.017 : 0.0102
    if (dusk > 0) {
      this.scene.fog.color.lerp(new T.Color('#ea9364'), dusk).lerp(new T.Color('#3b527a'), darkness)
      this.sun.color.lerp(new T.Color('#ff9865'), dusk).lerp(new T.Color('#a3c2ff'), darkness)
      this.sun.intensity *= 1 - 0.46 * darkness
      this.fill.color.lerp(new T.Color('#a97998'), dusk).lerp(new T.Color('#757fce'), darkness)
      this.fill.groundColor.lerp(new T.Color('#563b52'), dusk)
    }
    if (storm > 0) {
      this.sun.intensity *= 1 - 0.81 * storm
      this.fill.color.lerp(new T.Color('#adcae4'), storm * 0.83)
      this.scene.fog.density += 0.009 * storm
      this.scene.fog.color.lerp(new T.Color('#849cab'), storm * 0.84)
    }
    if (goa || wide > 0.001) {
      const density = (goa ? 0.00355 : this.scene.fog.density) + storm * 0.00185
      this.scene.fog.density = density + (0.00108 - density) * T.MathUtils.smoothstep(wide, 0, 1)
    }
    this.rim.intensity = goa ? 0.42 : 0.53
    if (goa) {
      this.rim.position.set(2, 3, -5)
      this.sun.intensity *= 1.45
      this.fill.intensity = 1.39
      this.fill.groundColor.lerp(new T.Color(0xb79798), 0.36 * (1 - darkness))
    } else {
      this.fill.intensity = 1.47
      this.sun.intensity *= 1.38
      this.rim.position.set(-3, 3, 5)
      this.fill.groundColor.lerp(new T.Color(0xbaa2a5), 0.42 * (1 - darkness))
      if (region === 2) this.scene.fog.color.lerp(new T.Color(0xf1cbae), 0.64 * (1 - darkness))
      this.scene.fog.density *= 0.81
    }
    const street = !sea && dist(s, p) < 41 ? game.street : null
    const [u, vv] = !sea ? inland(s.port, s.x, s.z) : [0, 0]
    const inside = s.port > 0 && Math.abs(u - cave[s.port][0]) < 11 && Math.abs(vv - cave[s.port][1]) < 3
    this.sky.squalls(s, menu)
    // Lightning under a nearby cloud lights the whole scene for an instant.
    this.fill.intensity +=
      2.6 *
      this.squallArt(this.scene, s, waterClock, cam, {
        dusk,
        darkness,
        off: menu,
        sun: this.sky.sun,
        day: this.sky.day,
        wide: game.view ? 1 : wide,
      })
    this.rain(t, s, inside ? 0 : storm)
    if (inside) {
      this.torch.intensity = 5.1
      this.torch.position.set(s.x, s.y + 1.85, s.z)
    }
    syncCargo(this, this.scene, street, s, game.haggle && stage(s.port).mid)
    this.phase = s.renderStride ?? game.stride
    this.puffs.visible = !sea && !game.wading && !s.trial && !menu
    if (this.puffs.visible) {
      const foot = Math.floor(this.phase / Math.PI)
      if (
        !game.jumpCount &&
        !game.motion &&
        !game.fight?.dodge &&
        game.speed > 2.4 &&
        (this.foot !== foot || game.roll > 0)
      ) {
        this.kick = { x: s.x, y: s.y + 0.06, z: s.z, t, a: s.heading }
      }
      this.foot = foot
      if (this.kick) {
        const k = this.kick,
          life = t - k.t
        for (let j = 0; j < 36; j++) {
          const age = life + (j % 9) * 0.019,
            rad = 0.11 + age * (1.17 + Math.sin(j))
          this.grains.set(
            [
              k.x + Math.cos(j * 7) * rad - Math.sin(k.a) * age,
              k.y + age * (0.87 + 0.62 * Math.sin(j * 4)) - age * age * 4.2,
              k.z + Math.sin(j * 7) * rad + Math.cos(k.a) * age,
            ],
            3 * j,
          )
        }
        this.puffs.material.opacity = Math.max(0, 0.55 - life * 1.8)
        this.sand.attributes.position.needsUpdate = true
      }
    }
    if (!menu) shoulderLoad(this, game, s)
    this.people.forEach(({ actor, animate }, i) => {
      actor.visible = s.id === i
      if (!actor.visible) return
      actor.position.copy(pos)
      actor.rotation.set(0, menu ? -0.22 + Math.sin(t * 0.36) * 0.16 : Math.PI - s.heading, 0)
      if (
        hero.distant(
          !menu && !sea && !game.dialog && !game.swimming && wide > 0.39,
          t,
          this.phase,
          Math.min(1, speed / 6.3),
        )
      )
        return
      animate(
        t,
        this.phase,
        sea || game.swimming ? 0 : Math.min(1, speed / 6.3),
        !!game.jumpCount || !!game.reel,
        game.swing,
        game.roll,
        !!game.reel,
        sea || game.swimming,
        {
          held: street?.held || s.holding,
          lifted: s.holding ? (game.liftAt ?? s.time - 1) : street?.lifted,
          launch: Math.max(street?.launch || 0, 0.28 - s.time + (game.castAt ?? -1)),
          clock: s.holding ? s.time : street?.clock,
          bump: street?.bump,
          game,
          act: sea || menu ? null : heroPlay(game),
        },
      )
    })
    if (!sea && !menu) hero.afloat(game, s.time, dt)
    if (!game.swimming && s.kit.item === 'lamp' && hero.rig.lamp?.anchor.visible) {
      hero.rig.lamp.frame.localToWorld(this.torch.position.set(0, -0.28, 0))
      this.torch.intensity = 10 + 0.49 * Math.sin(t * 18) + 0.31 * Math.cos(t * 11)
    }
    if (!sea && this.crowdPort !== s.port) {
      this.locals.forEach(retire)
      this.crowdPort = s.port
      this.locals = [4, 5, 6].map((model, j) =>
        citizen(
          this.scene,
          {
            port: s.port,
            model,
            key: s.port + '-street-' + j,
            craft: ['boatman', 'fish seller', 'merchant'][j],
          },
          true,
        ),
      )
    }
    for (const a of [...this.locals, ...this.sellers, this.monk]) a.actor.visible = false
    this.shades.forEach((m) => (m.visible = false))
    if (street) {
      const actors = [...this.locals, this.sellers[s.port], this.monk]
      street.walkers.forEach((a, i) => {
        const npc = actors[i],
          v = a.body.position,
          y = floor(s.port, v.x, v.z)
        if (i < 3 && s.company?.crew.some((p) => p.key === s.port + '-street-' + i)) return
        npc.actor.visible = true
        npc.actor.position.set(v.x, y + 0.034, v.z)
        npc.actor.rotation.y = a.yaw
        const dialog = npc === (game.dialog?.market ? this.sellers[s.port] : this.monk) ? game.dialog : null
        const dealing = i === 3 && game.haggle && stage(s.port).buyer
        if (dealing) {
          npc.actor.position.set(dealing.x, floor(s.port, dealing.x, dealing.z) + 0.034, dealing.z)
          npc.actor.rotation.y = dealing.yaw
        }
        const act = dealing
          ? buyerPlay(game)
          : dialog || a.shock || a.flee > 0
            ? null
            : manner(game, 'street-' + i, v.x, v.z, a.yaw)
        if (
          !npc.distant(
            !dialog && (wide > 0.27 || dist(s, v) > (light ? 5.75 - (dealing ? 0 : (this.guests || 0) * 1.6) : 18)),
            t,
            a.phase,
            Math.min(1, a.speed * 0.32),
          )
        )
          npc.animate(
            t + i * 1.72,
            a.phase,
            dialog ? 0 : Math.min(a.flee ? 1 : 0.78, a.speed * 0.287),
            false,
            0,
            0,
            false,
            false,
            dialog ? { dialog } : { ...a, act },
          )
        const blob = this.shades[i]
        blob.visible = true
        blob.position.set(v.x, y + 0.05, v.z)
      })
    }
    this.hamlets(s, t, light, this.locals, this.sellers, this.shades)
    townActs(this, this.scene, game, s, t, dt, {
      light,
      wide,
      hidden: menu || sea || inside || !!game.dialog || !!game.yard || !!game.fight || !!game.kites || !!s.trial,
      hero,
      buyer: this.sellers[s.port],
      y: (x, z) => floor(s.port, x, z) + 0.03,
    })
    if (goa && s.port === 1 && !street && vv < -18 && Math.abs(u) < 52 && wide < 0.3) {
      // Reuse the port character rigs between the harbor and the inland settlement.
      const lanes = [
        [-31, 10],
        [-61, 16],
        [-95, 17],
        [-132, 16],
        [-169, 18],
      ]
      const crew = [...this.locals, this.sellers[1], this.monk]
      for (const [j, actor] of crew.entries()) {
        const [mid, len] = lanes[j],
          phase = t * 0.117 + j * 4.5,
          speed = Math.abs(Math.cos(phase)) * 0.52
        const z = mid + len * Math.sin(phase),
          x = (j % 2 ? 1 : -1) * (2.4 + 0.4 * Math.cos(phase))
        const d = Math.hypot(x + u, z - vv)
        if (d > 43) continue
        const q = actor.actor
        q.visible = true
        const side = x + u > 0 ? 1 : -1
        q.position.set(
          p.x + x + side * Math.max(0, 1.06 - d),
          landHeight(1, p.x + x, p.z + z) + 0.02,
          p.z + z,
        )
        q.rotation.y = d < 3 ? Math.atan2(-u - x, vv - z) : Math.cos(phase) > 0 ? 0 : Math.PI
        const fleeing = crowdPose(game, 'velha-' + j, q)
        const f = fleeing ? t * 15 : t * 5.6 + 3 * j,
          m = fleeing ? 0.93 : d < 2.9 ? 0 : speed
        if (!actor.distant(d > (light ? 8.8 - (this.guests || 0) * 2.4 : 18), t, f, m))
          actor.animate(t + j, f, m, false, 0, 0, false, false, { greet: d < 3 })
        this.shades[j].visible = true
        this.shades[j].position.copy(q.position)
        this.shades[j].position.y += 0.03
      }
    }
    let sh = this.sailorShadow
    sh.visible = !sea && !game.swimming
    sh.material.opacity = 0.68 / (1 + Math.max(0, s.y - sh.position.y) * 1.2)
    if (!sea) sh.position.set(s.x, (s.trial ? (stepAt(s.x, s.z, s.y)?.y ?? 0.92) : ground(s)) + 0.052, s.z)
    // A capsized ship lies on her side where she went over and settles.
    const lost = s.life?.wreck?.capsized ? s.life.wreck : null
    let b = this.ship,
      d = lost ?? (sea && !s.skiff ? s : (s.moor ?? ports[region].dock))
    b.visible = !s.life?.wreck || s.life.wreck.dive || !!lost
    const berthed = !lost && (!sea || s.skiff) && !s.moor && !game.yard
    b.position.set(d.x + (berthed ? 3.86 : 0), 0, d.z)
    floatHull(
      b,
      waterClock,
      lost
        ? Math.PI - lost.heading
        : sea && !s.skiff
          ? Math.PI - s.heading
          : berthed
            ? ports[region].sign < 0
              ? Math.PI
              : 0
            : Math.PI * 0.42,
      lost ? lost.capsized * 1.66 : sea && !s.skiff ? (s.renderHeel ?? game.heel ?? 0) : 0,
      storm,
    )
    if (lost) b.position.y -= Math.min(4.6, 0.3 + 0.085 * (s.time - lost.at))
    if (sea && !s.skiff) b.userData.gust.value += game.luff || 0
    this.rigging(s, waterClock, s.skiff ? 0 : speed)
    this.coastArt(s, waterClock, light, storm)
    this.fleet(s, waterClock, storm, menu || watching)
    if (sea) {
      if (darkness > 0.05 || night) {
        this.torch.position.set(s.x, 2.79, s.z)
        this.torch.intensity = 6.3 * (night ? 1 : darkness)
      }
      let actor = this.people[s.id].actor
      actor.position.set(0, 0.646, -1.52).applyQuaternion(b.quaternion).add(b.position)
      actor.quaternion.copy(b.quaternion)
    }
    const launch = shoreBoats(
      this,
      this.scene,
      hero,
      s,
      waterClock,
      storm,
      light,
      undefined,
      menu || watching,
    )
    workingPort(
      this,
      this.scene,
      s,
      waterClock,
      storm,
      wide,
      light,
      menu || watching || game.fight || game.kites || game.dialog,
      undefined,
      game,
    )
    lifeArt(
      this,
      this.scene,
      game,
      s,
      waterClock,
      wide,
      light,
      storm,
      menu || watching || game.fight || game.kites,
    )
    let w = whale(s),
      wf = waves[Math.min(4, s.trail + 1)]
    this.fish.visible = s.trail < 4
    let breath = (t * TAU) / 4
    this.fish.position.set(
      w.x,
      waveHeight(w.x, w.z, waterClock, storm) * 0.68 - 0.43 + 0.49 * Math.cos(breath - 0.82),
      w.z,
    )
    this.fish.rotation.order = 'YXZ'
    this.fish.rotation.set(
      0.155 * Math.sin(breath - 0.82),
      Math.atan2(wf.x - w.x, wf.z - w.z),
      0.057 * Math.cos(breath),
    )
    this.sky.whale(this.fish)
    this.fluke.rotation.x = 0.47 * Math.sin(t * 3.43 - 0.32)
    const source = this.blow.clone().applyQuaternion(this.fish.quaternion).add(this.fish.position)
    this.spray(
      s,
      waterClock,
      speed,
      source,
      t % 4 < 1.49 && s.trail < 4 && dist(s, w) < 53,
      light,
      night ? 1 : darkness,
      this.r.domElement.height,
      storm,
    )
    this.dust.forEach((m, i) => {
      let age = t - this.born
      m.visible = age < 1
      if (m.visible) {
        let a = i * 2.4
        m.position
          .copy(this.origin)
          .add(new V(Math.sin(a) * 2 * age, age * (3 + (i % 6)) - 6 * age * age, Math.cos(a) * 2 * age))
        m.scale.setScalar(1 - age)
      }
    })
    this.seabirds.forEach((o, i) => {
      let a = i + t * (0.13 + i * 0.003)
      o.position.set(
        goa ? ports[1].x + Math.sin(a) * 34 + ((i % 3) - 1) * 47 : Math.sin(a) * 16 + (i % 3) * 20 - 20,
        goa ? 6 + (i % 4) * 3.24 + 1.82 * Math.sin(a) : 8 + i * 0.81 + Math.sin(a),
        goa ? ports[1].z + 61 + Math.cos(a) * 24 + 6 * (i % 3) : Math.cos(a) * 19 - (i % 3) * 48,
      )
      o.visible = !goa || !light || i % 3 === 0
      o.rotation.y = Math.PI / 2 + a
      o.rotation.z = 0.24 * Math.sin(a)
      o.userData.flap(t)
    })
    this.goatModel.visible = false
    if (!has(s, 'bezoar') && dist(s, ports[2]) < 60) {
      const a = animal(s, 2, -1, 0, s.time, game.herd, game.fear)
      this.goatModel.visible = a.health > 0
      this.goatModel.rotation.y = a.dir
      this.goatModel.position.set(a.x, a.y + a.jump, a.z)
    }
    this.prints.forEach((o, i) => (o.visible = s.hunt === i))
    this.flotsam.visible = s.trail === 4 && !has(s, 'ambergris')
    this.flotsam.position.y = 0.24 + waveHeight(waves[4].x, waves[4].z, waterClock, storm)
    this.flotsam.rotation.y = t
    this.collect.forEach((o, i) => {
      o.visible = !s.botica && !game.kites && !s.found.includes(i) && dist(s, pearls[i]) < (light ? 45 : 92)
      o.position.y = pearlHeight(i) + Math.sin(t * 2 + i) * 0.16
      o.rotation.y = t * 1.7
    })
    this.rings[1].visible = !!s.botica || solved(s)
    this.chests[0].visible = !s.opened
    this.chests[1].visible = !s.botica && !s.letter
    this.rings[0].visible = s.weighed
    this.balance.rotation.z = T.MathUtils.damp(
      this.balance.rotation.z,
      clamp((s.mass - s.weight) * 0.106, -0.35, 0.35),
      8,
      dt,
    )
    this.slider.position.x = T.MathUtils.damp(this.slider.position.x, 0.22 + s.weight * 0.21, 12, dt)
    this.pan.rotation.z = -this.balance.rotation.z
    this.beam.visible = !menu && !s.weighed && s.port === 0 && target(s).goal === 'cinnamon'
    this.beam.position.set(scales.x, 1.39, scales.z)
    let goal = target(s)
    this.highlight.visible =
      !sea &&
      !game.kites &&
      !s.trial &&
      !menu &&
      dist(s, goal) < 40 &&
      goal.goal !== 'quay' &&
      !(goal.goal === 'cinnamon' && !s.weighed)
    if (game.fight) this.highlight.visible = false
    if (this.highlight.visible)
      this.highlight.position.set(goal.x, sea ? 0.32 : floor(s.port, goal.x, goal.z) + 0.14, goal.z)
    this.rope.visible = !!game.reel
    if (this.rope.visible) {
      let a = this.people[s.id].grip.getWorldPosition(new V()),
        q = new V(game.reel.to.x, (game.reel.to.y ?? 4.8) + 2.66, game.reel.to.z)
      q.lerpVectors(a, q, Math.min(1, game.reel.t * 9))
      this.rope.position.copy(a).lerp(q, 0.5)
      q.sub(a)
      this.rope.scale.y = q.length()
      this.rope.quaternion.setFromUnitVectors(new V(0, 1, 0), q.normalize())
    }
    this.chase.sight.value.set(
      s.x,
      s.y + 1.06,
      s.z,
      !sea && !menu && !game.yard && !game.dialog && !game.kites && s.y < 4.9 ? 1 : 0,
    )
    // Follow the body with a short obstruction probe. Hold the horizon during airtime.
    if (menu) {
      let narrow = innerWidth < 681 && innerHeight > innerWidth
      const rose = settings.layout === 'windrose'
      let k = narrow ? 5.42 : rose ? 3.75 : 3.16,
        off = narrow || rose ? 0 : Math.min(1.66, cam.aspect * 0.574)
      cam.position.set(0.46 + Math.sin(t * 0.16) * 0.27, 2.63, 9 + k)
      cam.lookAt(-off, 2.185 - (narrow ? 0.676 : 0) + (rose && !narrow ? 0.22 : 0), 9)
      this.wasMenu = true
    } else {
      this.shoulder = T.MathUtils.damp(
        this.shoulder || 0,
        street?.held || street?.launch > 0 || s.holding || game.castAt > s.time - 0.32 ? 1 : 0,
        9,
        dt,
      )
      const over = this.shoulder * Math.min(1, cam.aspect)
      if (sea) {
        const snap = this.wasMenu || this.lastPort !== -1 || Math.abs(this.eye.z - s.z) > 500
        this.chaseYaw = snap
          ? s.yaw
          : this.chaseYaw +
            clamp(wrap(s.yaw - this.chaseYaw) * (1 - Math.exp(-dt * 17)), -3.65 * dt, 3.65 * dt)
      }
      let a = sea ? this.chaseYaw : s.yaw,
        pitch = inside ? 0.135 : sea ? clamp(this.pitch + 0.035, 0.16, 0.88) : s.trial ? 0.54 : this.pitch,
        size =
          (inside ? 3.3 : launch ? (launch.userData.sail ? 7.62 : 6.24) : sea ? 14.91 : 6.35 - over * 3.14) *
          this.zoom
      const snap = this.wasMenu || this.lastPort !== s.port || Math.abs(this.eye.z - s.z) > 500
      if (game.kites) {
        pitch = 0.412
        size = 7.3
      }
      const duel = game.fight,
        enemy = duel?.target
      if (duel) {
        pitch = 0.43
        size = cam.aspect < 0.9 ? 8.85 : 6.05
      }
      if (game.motion?.edge) size = 5.28 * this.zoom
      if (game.swimming) size = 4.87 * this.zoom
      let aim = pos.clone().add(new V(0, launch ? 0.92 + launch.position.y * 0.62 : sea ? 2.53 : 1.21, 0))
      if (game.swimming) aim.y = 0.53 + 0.14 * (s.y + 1)
      if (!sea) {
        a = this.chase.follow(s, game, dt, pitch, snap, aim)
        pitch = this.chase.pitch
        if (duel) {
          const w = enemy && duel.lock ? 0.4 : 0
          const tx = w ? (enemy.x - s.x) * w : 0,
            tz = w ? (enemy.z - s.z) * w : 0
          const half = enemy ? dist(enemy, s) : 0
          const zoomOut = Math.max(0, half - 3) * 0.34
          size += zoomOut
          this.fightX = snap ? tx : T.MathUtils.damp(this.fightX || 0, tx, 9, dt)
          this.fightZ = snap ? tz : T.MathUtils.damp(this.fightZ || 0, tz, 9, dt)
          aim.x += this.fightX
          aim.z += this.fightZ
          aim.y -= 0.31
          const offset = duel.lock ? (cam.aspect < 0.9 ? 0.26 : 0.68) : 0
          this.orbit = snap ? offset : T.MathUtils.damp(this.orbit || 0, offset, 8, dt)
          a += this.orbit
        }
        aim.add(new V(Math.cos(a), 0.14, Math.sin(a)).multiplyScalar(over * 0.94))
        pitch += over * (0.164 - pitch)
      }
      if (sea && !launch) {
        // Allow for the lateen's width on a portrait screen and for the
        // length of the hull when orbiting out to a broadside view.
        const narrow = 1 - T.MathUtils.smoothstep(cam.aspect, 0.48, 1)
        size *= 1 + narrow * (0.105 + 0.23 * Math.sin(a - s.heading) ** 2)
        aim.add(new V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(2.17 * (1 - narrow)))
      }
      let v = new V(-Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch))
      if (!sea && !game.kites && !duel) {
        v.add(new V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(over * 0.43))
        // Retract the boom before walls, preserving room for the whole character.
        for (let l = 0.82; l < size; l += 0.22) {
          const q = aim.clone().addScaledVector(v, l)
          if (dist(q, p) > 18) {
            const [u, v] = inland(s.port, q.x, q.z)
            const cityBlock = goa && oldBuilding(-u, v, 0.47)
            if (
              (cityBlock && q.y < landHeight(1, q.x, q.z) + cityBlock.h + 2) ||
              q.y < landHeight(s.port, q.x, q.z) + 0.26 ||
              (s.port === 2 &&
                q.y < landHeight(2, q.x, q.z) + 2.9 &&
                Math.abs(u - 167) < 1.85 &&
                Math.abs(v - 11) < 1.18) ||
              (Math.abs(u - 174) < 17 &&
                lanes
                  .slice(0, 5)
                  .some(
                    ([x, z, w, d]) =>
                      Math.abs(u - x) < w * 0.5 + 0.72 &&
                      Math.abs(v - z) < d * 0.5 + 0.93 &&
                      q.y < landHeight(s.port, q.x, q.z) + 5.3,
                  )) ||
              (Math.abs(u - 40) < 1.99 &&
                Math.abs(v - 13) < 1.51 &&
                q.y < landHeight(s.port, q.x, q.z) + 2.55) ||
              (Math.abs(u - 31) < 3.3 &&
                Math.abs(v + 5) < 2.69 &&
                q.y < landHeight(s.port, q.x, q.z) + 4.93) ||
              (s.port > 0 &&
                Math.abs(u - cave[s.port][0]) < 9.8 &&
                Math.abs(v - cave[s.port][1]) > 2.41 &&
                Math.abs(v - cave[s.port][1]) < 5.3)
            ) {
              size = Math.max(0.77, l - 0.38)
              break
            }
          }
          if (Math.abs(q.x - p.market.x) < 2.56 && Math.abs(q.z - p.market.z) < 1.79 && q.y < 4.86) {
            size = Math.min(size, Math.max(4.32, l - 0.42))
            break
          }
          if (dist(q, p.tower) < 3.19 && q.y < 5) {
            size = Math.min(size, Math.max(4.24, l - 0.31))
            break
          }
          const j = homes[s.port].findIndex(([x, z, w, h, r], j) => {
            if (
              (game.motion?.r?.id === j &&
                game.motion.kind !== 'leap' &&
                Math.cos(s.yaw - game.motion.yaw) > -0.1) ||
              (s.y > 4.6 && surfaceAt(s.port, s.x, s.z)?.r.id === j)
            )
              return false
            if (!this.houseMeshes[s.port][j].visible) return false
            let dx = q.x - p.x - x,
              dz = q.z - p.z - z
            return (
              q.y < (s.port === 1 ? 8.28 : 7.2) &&
              Math.abs(dx * Math.cos(r) - dz * Math.sin(r)) < w * 0.5 + 0.67 &&
              Math.abs(dz * Math.cos(r) + dx * Math.sin(r)) < h * 0.5 + 0.76
            )
          })
          if (j >= 0) {
            size = Math.min(size, Math.max(4.28, l - 0.47))
            break
          }
        }
      }
      const arm = snap ? size : T.MathUtils.damp(this.len, size, size < this.len ? 11 : 6, dt)
      this.len = size < 3.7 ? Math.min(arm, size) : arm
      if (!snap) {
        let h = T.MathUtils.damp(this.focus.y, aim.y, game.reel ? 6.9 : game.jumpCount ? 6.2 : 14, dt)
        aim.y = clamp(h, aim.y - 1.06, aim.y + 0.79)
      }
      this.focus.copy(aim)
      this.eye.copy(aim).addScaledVector(v, this.len)
      this.eye.y = Math.max(0.7, this.eye.y)
      if (sea) {
        const baseY = this.eye.y
        for (let i = 0; i < 3; i++) {
          this.eye.y = Math.max(this.eye.y, landHeight(i, this.eye.x, this.eye.z) + 1.1)
          if (dist(this.eye, ports[i]) < 23) {
            const ground = landHeight(i, this.eye.x, this.eye.z)
            this.eye.y = Math.max(
              this.eye.y,
              ground + (launch ? 5.4 : 9.6) * (1 - T.MathUtils.smoothstep(dist(this.eye, ports[i]), 16, 23)),
            )
          }
        }
        const lift = this.eye.y - baseY
        this.clearance = snap
          ? lift
          : T.MathUtils.damp(this.clearance ?? 0, lift, lift > (this.clearance || 0) ? 14 : 5, dt)
        this.eye.y = baseY + this.clearance
      }
      cam.position.copy(this.eye)
      if (duel?.shake) {
        cam.position.y += 0.055 * Math.sin(duel.shake * 17) * duel.shake
        cam.position.x += 0.064 * Math.sin(duel.shake * 22) * duel.shake
      }
      if (!sea && game.recoil > 0) {
        const t = 1 - game.recoil / 0.14
        cam.position.addScaledVector(v, 0.088 * Math.sin(Math.PI * t) * (1 - t))
      }
      cam.lookAt(this.focus)
      sway(cam, t)
      this.wasMenu = false
      this.lastPort = s.port
    }
    cam.fov = T.MathUtils.damp(
      cam.fov,
      menu
        ? 41
        : sea
          ? 59 + 5 * T.MathUtils.smoothstep(speed, 10, 22) + 4.5 * impact.punch
          : game.reel
            ? 63
            : game.roll
              ? 59
              : 53 + Math.min(1, game.dash * 2) * 3.5 + game.sprint * 4.1,
      9,
      dt,
    )
    cam.updateProjectionMatrix()
    if (game.dialog) {
      hero.actor.visible = false
      closeup(cam, game.dialog.market ? this.sellers[s.port] : this.monk, game.dialog.market)
      this.wasMenu = true
    }
    if (game.yard) {
      const theta = p.sign > 0 ? 1.11 : -1.11
      b.rotation.y += game.yard.turn + 1.11 + (p.sign > 0 ? Math.PI : 0)
      const wide = cam.aspect > 1.28
      const range = wide ? Math.max(14.7, 24.6 / cam.aspect) : Math.max(27, 15.65 / cam.aspect)
      cam.position.set(d.x + Math.cos(theta) * range, 6.31, d.z + Math.sin(theta) * range)
      cam.lookAt(d.x, 3.44, d.z)
      cam.fov = 39
      cam.setViewOffset(
        innerWidth,
        innerHeight,
        wide ? innerWidth * 0.218 : 0,
        wide ? 0 : innerHeight * 0.248,
        innerWidth,
        innerHeight,
      )
      cam.updateProjectionMatrix()
    }
    if (wide > 0.001 && !menu && !game.dialog && !watching && !game.yard && !game.kites && !game.fight) {
      let side = sea ? this.chaseYaw : s.yaw
      let pitch = clamp(0.37 + wide * 0.39 + (this.pitch - 0.25) * 0.77, 0.25, 1.46)
      let range =
        (sea ? 14 : 7) + wide * 36 + (wide * wide * 276) / Math.min(1, Math.max(0.53, cam.aspect * 0.77))
      const center = new V(s.x, s.y + 2, s.z)
      if (goa) {
        const k =
          T.MathUtils.smoothstep(wide, 0.4, 0.96) * (1 - T.MathUtils.smoothstep(dist(s, ports[1]), 200, 380))
        center.lerp(new V(ports[1].x + 20, 6, ports[1].z - 54), k)
      }
      if (goa && this.site) {
        const target = this.site
        if (this.seen !== target) {
          if (this.scan > 0.05 && this.seen) {
            this.departureEye = this.camBookmark?.clone()
            this.departureCenter = this.centerBookmark?.clone()
            this.transition = 1
          } else this.scan = 0.01
          this.seen = target
        }
      }
      this.scan = T.MathUtils.damp(this.scan || 0, goa && this.site ? 1 : 0, 7, dt)
      if (this.scan > 0.002 && this.seen) {
        const q = this.seen
        center.lerp(
          new V(
            ports[1].x + q.x,
            landHeight(1, ports[1].x + q.x, ports[1].z + q.z) + q.h * 0.34,
            ports[1].z + q.z,
          ),
          this.scan,
        )
        side += this.scan * wrap(q.yaw - side)
        pitch += this.scan * (q.pitch - pitch)
        range += this.scan * ((q.h * 1.47 + (q.d || 2) * 0.55) / Math.min(1, cam.aspect) - range)
      }
      const dir = new V(-Math.sin(side) * Math.cos(pitch), Math.sin(pitch), Math.cos(side) * Math.cos(pitch))
      const f = T.MathUtils.smoothstep(wide, 0, 0.29)
      const eye = dir.multiplyScalar(range).add(center)
      if (this.transition > 0 && this.site && this.departureEye) {
        this.transition = Math.max(0, this.transition - dt * 1.65)
        const k = T.MathUtils.smoothstep(this.transition, 0, 1)
        eye.lerp(this.departureEye, k)
        eye.y += Math.sin(k * Math.PI) * Math.min(44, this.departureEye.distanceTo(eye) * 0.46)
        center.lerp(this.departureCenter, k)
      } else this.transition = 0
      if (this.site) {
        this.camBookmark = eye
        this.centerBookmark = center
      }
      cam.position.lerp(eye, f)
      cam.lookAt(this.focus.clone().lerp(center, f))
    }
    const sight = !menu && game.view
    gaze(this, cam, sight, sight && landHeight(s.port, sight.X, sight.Z), dt)
    if (!menu) stageView(this, cam, game, dt)
    if (watching) {
      const f = game.watch,
        a = s.heading + 0.94 + 0.93 * f,
        r = cam.aspect < 0.89 ? 19 : 14.3
      cam.position.set(s.x - r * Math.sin(a), 3.45 + 2.3 * Math.sin(f * Math.PI), s.z + r * Math.cos(a))
      cam.lookAt(s.x, 3.9, s.z)
      cam.fov = 44
      if (cam.aspect > 1.25)
        cam.setViewOffset(innerWidth, innerHeight, innerWidth * 0.212, 0, innerWidth, innerHeight)
      cam.updateProjectionMatrix()
    }
    if (game.kites) this.kiteArt ??= kiteArt(this.scene)
    this.kiteArt?.(game.kites, s, cam, t)
    this.crewView(game, s, cam, hero, t, dt)
    const simplify = sea && settings.quality === 'Balanced' && cam.position.y <= 67
    if (simplify) {
      this.country.mirror(true)
      hero.actor.visible = false
    }
    try {
      // The first main pass allocates the shadow texture used by the reflection.
      if (this.sun.shadow.map || !this.r.shadowMap.enabled)
        this.sky.reflect(this.r, cam, settings, launch ?? this.ship, watching ? 9 : sea ? speed : 0)
    } finally {
      if (simplify) {
        this.country.mirror(false)
        hero.actor.visible = true
      }
    }
    this.effects(game, s, cam)
    this.paint(this.scene, cam, menu || game.dialog ? 0.64 : 1)
  }
}
