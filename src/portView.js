import { household } from './hearths.js'
import { farmLife } from './farmLife.js'
import { toolOf } from './tools.js'
import { peering, tension } from './specials.js'
import { ahead } from './shipping.js'
import { gaze, clearView } from './gaze.js'
import { rattle } from './fittings.js'
import { surveyor, solidsAt } from './solids.js'
import { townActs, heroPlay, buyerPlay, stageView, manner, stage, atStall, strolling } from './townActs.js'
import { lifeArt } from './roadsteadArt.js'
import { crowdPose } from './watch.js'
import { impactArt } from './impactArt.js'
import { footSpray } from './splash.js'
import { fallView } from './fallView.js'
import { workingPort } from './workingPort.js'
import { surfaceAt } from './parkour.js'
import { plantSun, townShadow } from './sunShadow.js'
import { shoreBoats } from './boatArt.js'
import { carriers } from './carriers.js'
import { fightArt } from './fightArt.js'
import { overWalls } from './chase.js'
import { neighbour } from './neighbours.js'
import { citizen, passer, retire } from './citizen.js'
import { paintPeople, shoulder } from './peoplePoses.js'
import { streetCast } from './appearance.js'
import { strangers } from './company.js'
import { walkPosition } from './country.js'
import { laneGait } from './gait.js'
import { drawContacts } from './contactArt.js'
import * as T from 'three'
import { portPlan } from './portPlan.js'
import { air as districtAir } from './streetArt.js'
import { portArt, disposePort } from './portArt.js'
import { localId } from './gazetteer.js'
import { floatHull, takeHelm } from './vessels.js'
import { hullOf } from './hulls.js'
import { lying } from './anchor.js'
import { contact } from './cargo.js'
import { besideSheet, closeup, faceLight, talking, talkView } from './studio.js'
import { studyShip } from './shipyard.js'
import { asFitted } from './hold.js'
// The ship page looks at her from the open side of the anchorage.
const YARD = -2.14
import { rainFilm } from './roadSurface.js'
import { blow } from './ground.js'
import { makeRain, makeWindRibbons, throughMist } from './weather.js'
import { dolphinArt } from './dolphins.js'
import { impact, sway } from './impact.js'
import { seaSpray } from './spray.js'
import { handheld, restHidden } from './mesh.js'
import { daylight as lightAt, hourOf, passageHour } from './daylight.js'
import { lamplight } from './lamplight.js'
import { underway, airOver, passageCamera } from './passageView.js'
const { cos, sin, PI, hypot } = Math
// People on the road keep clear of a robbery.
const atFight = (game, x, z) => !!game.fight && hypot(x - game.fight.center.x, z - game.fight.center.z) < 11
const V = T.Vector3
const tones = Object.fromEntries(
    Object.entries({
      duskAir: '#e9a07c',
      nightAir: '#2b3a5c',
      duskSun: '#ff9b4f',
      moon: '#a9bcff',
      duskSky: '#dba6b4',
      clearSky: '#bcdcff',
      nightSky: '#8d9be0',
      duskGround: '#8a5a56',
      nightGround: '#3f3a5c',
    }).map(([k, c]) => [k, new T.Color(c)]),
  ),
  ray = new V()
function harbour() {
  const scene = restHidden(new T.Scene())
  scene.fog = new T.FogExp2('#f7dcc3', 0.006)
  scene.background = new T.Color('#b8e1da')
  const sun = new T.DirectionalLight(0xffe3bc, 3.12)
  sun.shadow.mapSize.setScalar(handheld ? 1536 : 2048)
  Object.assign(sun.shadow.camera, { left: -32, right: 32, bottom: -32, top: 32, near: 0.3, far: 134 })
  sun.castShadow = true
  sun.shadow.normalBias = 0.052
  sun.shadow.bias = -0.0003
  sun.shadow.radius = 1.3
  const town = townShadow()
  const sky = new T.HemisphereLight(0xfff9ed, 0xad8680, 1.84)
  const rim = new T.DirectionalLight(0xd4ebff, 0.64)
  rim.position.set(-4, 2, -8)
  scene.add(sun, sun.target, town, town.target, sky, rim)
  const shadows = Array.from({ length: 6 }, () => contact(scene, 0.73))
  return {
    scene,
    effects: impactArt(scene),
    splashes: footSpray(scene),
    sun,
    town,
    sky,
    rim,
    traffic: [],
    shadows,
    traders: [],
    rain: makeRain(scene),
    wind: makeWindRibbons(scene),
    dolphins: dolphinArt(scene),
    spray: seaSpray(scene),
  }
}
function enter(view, i, country, seed) {
  const a = (view.remote ??= harbour())
  if (a.i !== i || a.country !== country || a.seed !== seed) {
    a.country = country
    if (a.root) disposePort(a.root)
    a.plan = portPlan(i, country)
    a.seed = seed
    a.traders.forEach(retire)
    a.traffic.forEach((w) => w.dispose())
    a.carriers?.dispose()
    a.keepers = country ? [] : ['m', 0, 1].map((n) => citizen(a.scene, i + '-' + n))
    a.locals = a.plan.places
      .filter((q) => q.kind === 'walker')
      .map((q) => ({ q, npc: citizen(a.scene, neighbour(i, q.id)) }))
    a.traders = [...a.keepers, ...a.locals.map((v) => v.npc)]
    a.traffic = streetCast(a.plan, seed).map((p) => passer(a.scene, p))
    a.roster = null
    a.carriers = country ? carriers(a.scene, i, seed) : null
    a.root = portArt(a.plan)
    a.scene.add(a.root)
    a.lamps?.dispose()
    a.lamps = lamplight(a.scene, a.root.userData.lamps)
    a.i = i
  }
  if (!a.active || a.last !== a.plan) {
    view.sky.bindPort(a.scene, a.plan)
    view.wasMenu = true
    a.last = a.plan
  }
  a.active = true
  return a
}
const fleeingFrom = (g, id) => g.fleeing?.[id]?.left > 0
// Use the recruiting screen's names, including the names reserved by the
// clerk. Only rebuild the list when the people within sight change.
function nameShoppers(view, game, visible) {
  const a = view.remote,
    s = game.s
  const crew = s.company?.crew
  const dock = view.working?.root.visible
  const roster = [visible, crew?.[0]?.key, crew?.[1]?.key, dock].join('/')
  if (a.roster !== roster) {
    a.roster = roster
    const looks = a.traffic.filter((p) => p.root.visible).map((p) => p.look)
    if (dock) for (const p of view.working.hands) if (p.look.port === s.port) looks.push(p.look)
    a.names = new Map(strangers(s, looks).map((p) => [p.key, p.name]))
  }
  for (const p of game.civilians.values()) if (p.basket) p.name = a.names.get(p.key)
}
export function leavePort(view) {
  const a = view.remote
  a.active = false
  view.sky.bindPort()
  view.scene.add(view.ship, ...Object.values(view.people).map((p) => p.actor))
  view.wasMenu = true
}
export function drawPort(view, game, s, settings, t, dt) {
  const i = localId(s),
    a = enter(view, i, !!s.country, s.seed),
    { scene, sun, sky, rim, plan } = a
  const sea = s.port === -1,
    light = settings.quality === 'Light',
    cam = view.cam
  const hero = view.people[s.id],
    ship = view.ship
  if (ship.parent !== scene) scene.add(ship)
  if (hero.actor.parent !== scene) scene.add(hero.actor)
  view.people.forEach((h) => (h.actor.visible = h === hero && !game.dialog))
  const speed = s.renderSpeed ?? game.speed
  // The sea keeps moving while the ship page is open.
  const time = game.yard ? view.t : s.time + (game.seaTime ?? 0) * 1.3
  const crossing = underway(s)
  const sun0 = lightAt(settings.style === 'Moon indigo' ? 23 : crossing ? passageHour(game) : hourOf(s)),
    { night, gold } = sun0
  const air = airOver(game, s),
    storm = air.sea
  const dry = i === 5 || i === 6
  if (!sea || game.dialog || game.yard || game.fight || crossing || view.reach > 0.05) view.spyglass = false
  view.glass = T.MathUtils.damp(view.glass || 0, view.spyglass || peering(game) ? 1 : 0, 10, dt)
  const wide = (view.overview = T.MathUtils.damp(
    view.overview,
    game.dialog || game.yard ? 0 : view.reach,
    6.8,
    dt,
  ))
  const pos = new V(s.x, s.y, s.z)
  const [haze, daylight, thick] = districtAir[i]
  // Dusk warms the air first, then the hills, and the lamps come on as it goes.
  const warm = gold * (1 - night)
  // At street height the sun falls across several layers of houses. Leave
  // the long views from the lookout and the sea clear for navigation.
  const street = sea || s.country || game.yard ? 0 : 1 - T.MathUtils.smoothstep(wide, 0, 0.55)
  const clear = street * (1 - air.cloud) * (1 - night)
  scene.fog.color
    .set(haze)
    .lerp(tones.duskAir, warm * 0.82)
    .lerp(tones.nightAir, night)
  scene.fog.density =
    (((dry ? 0.0051 : 0.0041 + air.rain * 0.0012) + street * 0.0047) *
      thick *
      (1 + warm * 0.12) *
      (game.yard ? 0.4 : 1)) /
    (1 + wide * 1.84)
  plantSun(sun, pos, ray.set(sun0.x, sun0.y, sun0.z).normalize().multiplyScalar(58))
  if (view.r.shadowMap.enabled) a.town.follow(plan, pos, ray)
  sun.intensity = (3.28 + clear * 0.54 - air.cloud * 1.93) * (1 - night * 0.72) * sun0.direct
  sun.color
    .set(daylight)
    .lerp(tones.duskSun, warm * 0.9)
    .lerp(tones.moon, night)
  sky.color
    .set('#e4f2fa')
    .lerp(tones.clearSky, clear)
    .lerp(tones.duskSky, warm * 0.75)
    .lerp(tones.nightSky, night)
  sky.groundColor
    .set(0xad8680)
    .lerp(tones.duskGround, warm * 0.6)
    .lerp(tones.nightGround, night)
  sky.intensity = 1.46 + air.cloud * 0.17 - night * 0.52 - clear * 0.12
  rim.intensity = 0.73 - night * 0.46 - clear * 0.19
  rim.position.set(-4, 2 + 2 * clear, -8 + 13 * clear)
  rim.color.set('#d4ebff')
  throughMist(scene.fog, sun, air, cam, warm, night)
  if (air.gloom) scene.fog.color.multiplyScalar(1 - 0.8 * air.gloom)
  rainFilm.value = air.wet
  blow(dt, air)
  view.sky.contacts(game, s)
  ;(view.surveyPort ??= surveyor())(scene, s)
  rattle(a.root, game)
  view.sky(time, cam, settings, air, gold, night, sun0.x)
  view.sky.puffs(s)
  a.lamps.update(time, s, sun0, view.r.domElement.height)
  household(scene, i, s, sun0, air, time, wide, light, plan)
  view.sky.squalls(s, !!crossing, game.view ? 1 : wide)
  sky.intensity +=
    2.2 *
    view.squallArt(scene, s, time, cam, {
      off: !!crossing,
      dusk: gold,
      darkness: night,
      sun: view.sky.sun,
      day: view.sky.day,
      wide: game.view ? 1 : wide,
    })
  // A capsized ship lies on her side where she went over and settles.
  const lost = s.life?.wreck?.capsized ? s.life.wreck : null
  ship.visible = !s.country && (!s.life?.wreck || s.life.wreck.dive || !!lost)
  const sailing = sea && !s.skiff
  view.chase.spy(s, !game.yard && !game.dialog)
  const shown = game.yard?.trial ? asFitted(s, ...game.yard.trial) : s,
    rides = lost ?? (sailing ? s : lying(s, i)),
    anchored = !!s.moor && !lost && !sailing && !game.yard
  ship.userData.fit(hullOf(shown).type)
  ship.position.set(
    // The ship page brings her out clear of the pier, so she can turn.
    rides.x + (game.yard ? ship.userData.length / 2 : 0),
    0,
    rides.z,
  )
  floatHull(
    ship,
    time,
    game.yard ? YARD + game.yard.turn : lost ? PI - lost.heading : sailing ? PI - s.heading : rides.yaw,
    lost
      ? lost.capsized * 1.66
      : sailing && !game.yard
        ? (s.renderHeel ?? game.heel ?? 0)
        : s.moor?.aground
          ? 0.17
          : 0,
    storm,
    plan.distance,
  )
  ship.userData.cable(anchored)
  if (lost) ship.position.y -= Math.min(4.6, 0.3 + 0.085 * (s.time - lost.at))
  if (sailing) ship.userData.gust.value += game.luff || 0
  view.rigging(shown, time, sailing && !game.yard ? speed : 0, game.yard?.tab)
  hero.actor.position.copy(pos)
  hero.actor.rotation.set(0, PI - s.heading, 0)
  if (sea) takeHelm(ship, hero.actor)
  if (!hero.distant(wide > 0.39, t, game.stride, 0))
    hero.animate(
      t,
      s.renderStride ?? game.stride,
      sea || game.swimming ? 0 : Math.min(1, speed / 6.3),
      game.jumpCount > 0,
      game.swing,
      game.roll,
      sea || game.swimming,
      {
        game,
        bump: shoulder(game),
        held: s.holding,
        clock: s.time,
        lifted: game.liftAt ?? s.time - 1,
        launch: Math.max(0, 0.28 - s.time + (game.castAt ?? -1)),
        act: sea ? null : heroPlay(game),
      },
    )
  if (!sea) hero.afloat(game, s.time, dt)
  const launch = shoreBoats(view, scene, hero, s, time, storm, light, plan.distance)
  workingPort(view, scene, s, time, storm, wide, light, !!game.dialog, plan.distance, game)
  lifeArt(view, scene, game, s, time, wide, light, storm, false, plan.distance)
  const roof = s.y > 3 && surfaceAt(i, s.x, s.z, s.country)
  a.shadows[3].position.set(s.x, (roof?.y ?? 1.36) + 0.047, s.z)
  a.shadows[3].visible =
    !sea &&
    !game.atBench &&
    !game.swimming &&
    !game.dialog &&
    !game.motion &&
    Math.abs(s.y - a.shadows[3].position.y) < 1.8
  let speaker
  const spare = (view.guests || 0) * 2.4
  for (const actor of a.traders) actor.actor.visible = false
  for (const j of [0, 1, 2, 4, 5]) a.shadows[j].visible = false
  plan.stops.slice(0, 3).forEach((q, j) => {
    const npc = a.keepers[j]
    const actor = npc.actor
    const d = hypot(s.x - q.x, s.z - q.z)
    const active = game.dialog && d < 5.1
    if (active) speaker = npc
    actor.position.set(q.x + 0.91, 1.395, q.z + 4.28)
    actor.rotation.y = d < 4.2 ? Math.atan2(s.x - q.x - 0.91, s.z - q.z - 4.28) : PI
    actor.visible = d < 84
    // The buyer comes round to the front of the stall to bargain.
    const dealing = j === 0 && atStall(game) && stage(i).buyer
    if (dealing) {
      actor.position.set(dealing.x, 1.395, dealing.z)
      actor.rotation.y = dealing.yaw
    }
    const act = dealing
      ? buyerPlay(game)
      : active || fleeingFrom(game, 'factor-' + j)
        ? null
        : manner(game, 'factor-' + j, actor.position.x, actor.position.z, actor.rotation.y)
    const fleeing = crowdPose(game, 'factor-' + j, actor)
    a.shadows[j].position.set(actor.position.x, 1.394, actor.position.z)
    a.shadows[j].visible = actor.visible
    if (
      actor.visible &&
      !npc.distant(!active && !dealing && (d > (light ? 9 - spare : 20) || wide > 0.31), t, j, 0)
    )
      npc.animate(t + j * 0.68, fleeing ? t * 14 : 0, fleeing ? 0.82 : 0, false, 0, 0, false, {
        shock: fleeing?.shock,
        flee: fleeing?.left,
        dialog: active ? game.dialog : null,
        act,
      })
  })
  for (const [idx, { q, npc }] of a.locals.entries()) {
    const { x, z, speed, yaw } = walkPosition(q, s.time)
    const d = hypot(x - s.x, z - s.z)
    const active = game.dialog && s.contact === q.id && d < 3.2
    if (active) speaker = npc
    const actor = npc.actor
    actor.position.set(x, 1.37, z)
    const facing = active ? Math.atan2(s.x - x, s.z - z) : null
    const walk = laneGait(x - q.x, 2.23, Math.sign(yaw) * speed, PI / 2, facing)
    actor.rotation.y = walk.yaw
    actor.visible = !sea && d < 74 && !atFight(game, x, z)
    a.shadows[4 + idx].visible = actor.visible && d < 19
    const fleeing = crowdPose(game, 'neighbour-' + q.id, actor)
    a.shadows[4 + idx].position.set(actor.position.x, 1.387, actor.position.z)
    const phase = fleeing ? t * 15 : walk.phase,
      pace = fleeing ? 0.91 : walk.speed
    const distant = !active && (wide > 0.31 || d > (light ? 9 - spare : 20))
    if (actor.visible && !npc.distant(distant, t, phase, pace))
      npc.animate(t, phase, pace, false, 0, 0, false, {
        shock: fleeing?.shock,
        flee: fleeing?.left,
        dialog: active ? game.dialog : null,
        act:
          active || fleeing
            ? null
            : manner(game, 'neighbour-' + q.id, actor.position.x, actor.position.z, actor.rotation.y),
      })
  }
  a.root.userData.river?.(s.time)
  a.carriers?.(plan, s.time, s, light, wide, game.dialog, game.fight)
  farmLife(view, a.scene, game, light, wide, sea || game.fight)
  if (game.fight) a.rivals ??= fightArt(a.scene)
  a.rivals?.(game, t)
  const hour = hourOf(s)
  let visible = '',
    baskets = false
  a.traffic.forEach((person, j) => {
    const actor = person.root
    const lane = 'lane-' + j
    const key = person.look.key
    const duty = game.cleanup?.key === key && game.cleanup.port === s.port && game.cleanup
    const basket = person.look.work === 'basket'
    const spill =
      s.spill?.lane === lane && s.spill.port === s.port && s.spill.country === !!s.country && s.spill
    actor.userData.handsFull = !!spill
    if (game.civilians?.get(lane)?.basket) game.civilians.delete(lane)
    if (s.company?.crew.some((p) => p.key === key)) {
      actor.visible = false
      return
    }
    // During a spill the simulation moves this same person, even after the
    // end of the shift. Keep bystander reactions and avoidance off the carrier.
    if (spill) {
      actor.visible = !game.dialog && !atFight(game, spill.x, spill.z)
      if (!actor.visible) return
      visible += ',' + j
      actor.position.set(spill.x, spill.y, spill.z)
      actor.rotation.set(0, spill.yaw, 0)
      person.move(t + j * 1.37, spill.phase, spill.pace, true, 0, null, { spill, state: s })
      return
    }
    const [ax, az, bx, bz, shopping] = plan.walks[j]
    // A few late walkers stay out after the shoppers have gone home.
    const start = 5.15 + ((j * 7) % 11) * 0.24,
      end = 17.2 + ((j * 5) % 13) * 0.36
    if (!duty && (shopping || j % 9 !== 0) && (hour < start || hour >= end)) {
      actor.visible = false
      return
    }
    const len = hypot(bx - ax, bz - az)
    const elapsed = t - (s.streetDelays?.[key] ?? 0)
    const phase =
      (elapsed * 2.95) / len + (shopping ? (shopping === 1 ? 2.15 : -0.51) + 0.22 * (j % 3) : j * 3.43)
    const f = 0.5 + 0.5 * sin(phase),
      stride = f * len
    let x = ax + f * (bx - ax),
      z = az + f * (bz - az)
    const yaw = Math.atan2(bx - ax, bz - az)
    const dx = s.x - x,
      dz = s.z - z
    const side = dx * cos(yaw) - dz * sin(yaw)
    const along = dx * sin(yaw) + dz * cos(yaw)
    let dodge =
      s.y > 3
        ? 0
        : Math.max(0, 1.09 - Math.abs(side)) * Math.max(0, Math.min(1, (2.45 - Math.abs(along)) * 0.83))
    // A pedestrian needs time to sidestep. Keep the chosen side while
    // passing, even if the player crosses the centreline of the lane.
    if ((game.sprint > 0.25 && game.speed > 6.6) || game.roll) dodge *= basket ? 0.15 : 0.32
    const previous = person.offset ?? 0
    const turn = Math.abs(previous) > 0.14 && Math.abs(side) < 0.37 ? Math.sign(previous) : side > 0 ? -1 : 1
    person.offset = previous + T.MathUtils.clamp(turn * dodge - previous, -2.3 * dt, 2.3 * dt)
    if (person.offset) {
      const tx = x + person.offset * cos(yaw),
        tz = z - person.offset * sin(yaw)
      if (plan.open(tx, tz)) {
        x = tx
        z = tz
      }
    }
    if (duty) {
      x = duty.x
      z = duty.z
    }
    const dist = hypot(s.x - x, s.z - z)
    actor.visible = !game.dialog && !atFight(game, x, z) && dist < (light ? 35 : 84) && wide < 0.54
    if (!actor.visible) return
    visible += ',' + j
    actor.position.set(x, 1.355, z)
    const velocity = cos(phase)
    actor.rotation.y = yaw + (shopping === 1 ? -1 : 1) * PI * T.MathUtils.smoothstep(-velocity, -0.14, 0.14)
    const fleeing = !duty && crowdPose(game, lane, actor)
    if (duty) actor.rotation.set(0, duty.yaw, 0)
    const step = duty
      ? duty.phase
      : fleeing
        ? t * 15
        : ((velocity < 0 ? len * 2 - stride : stride) * Math.PI * Math.round(len * 1.81)) / len + j
    const pace = duty ? duty.pace : fleeing ? 0.92 : 0.69 * Math.abs(velocity)
    const pedestrian = basket && !fleeing && game.civilians?.get(lane)
    if (pedestrian) {
      Object.assign(pedestrian, { key, basket: true, yaw: actor.rotation.y, phase: step, pace })
      baskets = true
      const brush = game.brush
      if (brush?.lane === lane && brush.port === s.port && s.time - brush.at < 0.78)
        actor.rotation.z += 0.18 * brush.side * sin((PI * (s.time - brush.at)) / 0.78)
    }
    const near =
      !!duty || (wide < 0.28 && dist < (light ? 9 - spare : 17) + (actor.userData.detailed ? 1.2 : 0))
    person.move(
      t + j * 1.37,
      step,
      pace,
      near,
      0,
      null,
      near && !duty && !fleeing ? { act: manner(game, lane, x, z, actor.rotation.y) } : null,
    )
  })
  if (baskets) nameShoppers(view, game, visible)
  townActs(view, scene, game, s, t, dt, {
    light,
    wide,
    hidden: sea || !!game.dialog || !!game.yard,
    hero,
    buyer: a.keepers[0],
    y: () => 1.36,
  })
  a.spray(s, time, sea ? speed : 0, pos, false, light, night, view.r.domElement.height, storm, plan.distance)
  a.rain(t, s, air)
  a.wind.update(time, s, air, {
    show: sea && !crossing && !game.yard,
    gold: warm,
    night,
  })
  a.dolphins.update(game, s, time, storm, plan.distance)
  cam.far = 1350
  cam.near = 0.12 + wide * 0.5
  const snap = view.wasMenu || a.port !== s.port || !!game.yard
  a.port = s.port
  const atWall = !!game.motion?.edge
  const tilt = atWall ? (game.motion.kind === 'pull' ? 0.27 : 0.1) : view.pitch
  a.tilt = snap ? tilt : T.MathUtils.damp(a.tilt ?? tilt, tilt, 14, dt)
  // In a fight the view rises and swings aside, so the opponent is not hidden behind you.
  const duel = game.fight,
    foe = duel?.lock ? duel.target : null
  const swing = foe ? (cam.aspect < 0.9 ? 0.26 : 0.68) : 0
  a.orbit = snap ? swing : T.MathUtils.damp(a.orbit || 0, swing, 8, dt)
  const yaw = s.yaw + a.orbit
  let pitch = duel ? 0.43 : Math.max(sea ? 0.16 : 0.09, Math.min(0.97, a.tilt + (sea ? 0.04 : 0)))
  const distance =
    (duel
      ? (cam.aspect < 0.9 ? 8.85 : 6.05) + Math.max(0, (foe ? hypot(foe.x - s.x, foe.z - s.z) : 0) - 3) * 0.34
      : launch
        ? launch.userData.sail
          ? 7.62
          : 6.24
        : sea
          ? (cam.aspect < 0.74 ? 17 : 14.8) * ship.userData.hull.size
          : game.motion?.edge
            ? 5.2
            : 6.25) * view.zoom
  const look = pos.clone()
  if (game.swimming) look.y = 0.43
  else look.y += launch ? 0.92 + launch.position.y * 0.62 : sea ? 1.1 + 1.45 * ship.userData.hull.size : 1.27
  // Keep the landing and the next few strides in view.
  const lead =
    sea || game.yard || atWall ? 0 : game.motion?.kind === 'leap' ? 0.83 : Math.min(0.67, game.speed * 0.077)
  a.lead = snap ? lead : T.MathUtils.damp(a.lead ?? 0, lead, 10, dt)
  look.x += sin(s.heading) * a.lead
  look.z -= cos(s.heading) * a.lead
  if (foe) {
    look.x += (foe.x - s.x) * 0.4
    look.z += (foe.z - s.z) * 0.4
  }
  const carrying = s.holding || game.castAt > s.time - 0.34
  // Your own sail hides what lies ahead, so the view moves over for a fight or a rescue.
  const aside = carrying
    ? 0.85
    : sea && !launch && !crossing && ahead(s)
      ? cam.aspect < 0.74
        ? 1.5
        : 3.1
      : 0
  a.shoulder = T.MathUtils.damp(a.shoulder || 0, aside, sea ? 2.4 : 12, dt)
  look.x += cos(yaw) * a.shoulder
  look.z += sin(yaw) * a.shoulder
  const eye = look.clone()
  let dist = distance
  const reach = (pitch) => {
    for (let d = 1.65; d < distance; d += 0.38) {
      const x = look.x - sin(yaw) * d * cos(pitch),
        z = look.z + cos(yaw) * d * cos(pitch)
      if ((!plan.free(x, z) || plan.veiled?.(x, z)) && plan.distance(x, z) > 1.15) {
        const surface = surfaceAt(i, x, z, s.country)
        if (surface && look.y + d * sin(pitch) > surface.y + 0.24) continue
        return Math.max(1.5, d - 0.39)
      }
    }
    return distance
  }
  if (duel?.stay) pitch = a.fightTilt = overWalls(reach, snap ? null : a.fightTilt, dt)
  if (!sea && !game.yard && wide < 0.02) dist = reach(pitch)
  const boom = new V(-sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
  const rock = !sea && !game.yard && wide < 0.02 && solidsAt(s)
  if (rock) dist = Math.max(1.1, rock.reach(look.x, look.y, look.z, boom.x, boom.y, boom.z, dist, 0.24))
  eye.addScaledVector(boom, dist)
  const overview = new V(s.x - Math.sin(yaw + 0.47) * 166, 190, s.z + Math.cos(yaw + 0.47) * 166)
  eye.lerp(overview, wide)
  look.lerp(new V(0, 2, plan.depth * 0.36), wide)
  const k = snap ? 1 : 1 - Math.exp(-dt * (sea ? 10 : 19))
  view.focus.lerp(look, k)
  view.eye.lerp(eye, k)
  cam.position.copy(view.eye)
  if (duel?.shake && impact.level) {
    cam.position.y += 0.055 * sin(duel.shake * 17) * duel.shake * impact.level
    cam.position.x += 0.064 * sin(duel.shake * 22) * duel.shake * impact.level
  }
  if (view.glass > 0.002 && !crossing && !game.yard) {
    const gEye = new V(
      s.x,
      sea ? (launch ? 2.1 : ship.userData.hull.rail + 2.65) + Math.max(0, ship.position.y) : s.y + 1.64,
      s.z,
    )
    const gPitch = Math.max(-0.22, Math.min(0.34, (view.pitch - 0.214) * 0.72))
    const gLook = gEye
      .clone()
      .add(new V(sin(yaw) * cos(gPitch), -sin(gPitch), -cos(yaw) * cos(gPitch)).multiplyScalar(140))
    cam.position.lerp(gEye, view.glass)
    cam.lookAt(view.focus.clone().lerp(gLook, view.glass))
    if (view.glass > 0.55) {
      if (sea) ship.visible = false
      hero.actor.visible = false
      if (launch) launch.visible = false
    }
  } else {
    cam.lookAt(view.focus)
  }
  const wantRoll =
    sea && !launch && !crossing && !game.yard && impact.level
      ? Math.max(-0.065, Math.min(0.065, (game.heel || 0) * 0.085)) * impact.level * (1 - 0.75 * view.glass)
      : 0
  view.rollTilt = T.MathUtils.damp(view.rollTilt || 0, wantRoll, 7, dt)
  if (Math.abs(view.rollTilt) > 1e-4) cam.rotateZ(-view.rollTilt)
  sway(cam, t)
  const baseLens = sea
    ? 59 + Math.min(5, speed * 0.26) + 4.5 * impact.punch + 3.6 * (game.gustKick || 0) * impact.level
    : 54 +
      game.sprint * 4.1 +
      Math.min(1, game.dash * 2) * 3.5 -
      6.5 * (duel?.finishZoom || 0) -
      6 * tension(game)
  const lens =
    (sea || view.glass > 0.002) && !crossing && !game.yard
      ? T.MathUtils.lerp(baseLens, 23.5 / (toolOf(s).sight ?? 1), view.glass)
      : baseLens
  cam.fov += (lens - cam.fov) * (snap ? 1 : 1 - Math.exp(-dt * (view.glass > 0.01 ? 11 : 9)))
  if (speaker && talking()) talkView(cam, speaker, -1)
  else if (speaker) {
    closeup(cam, speaker, true)
    const p = speaker.actor.position
    cam.position.x = 2 * p.x - cam.position.x
    cam.position.z = 2 * p.z - cam.position.z
    cam.lookAt(p.x, p.y + 1.41 * speaker.actor.scale.y, p.z)
    speaker.actor.rotation.y = PI + 0.17
  }
  if (speaker) faceLight(rim, cam, speaker, night)
  if (game.yard) studyShip(game.yard, ship, cam, YARD, dt)
  if (crossing) {
    passageCamera(cam, s, game)
    view.seaArt(view, scene, game, s, { time, storm, coast: plan.distance, t, dt })
  } else view.seaArt.clear?.()
  if (!sea && !crossing && !game.yard) fallView(view, game, s, cam, dt)
  gaze(view, cam, game.view, 1.34, dt, 0.46)
  stageView(view, cam, game, dt, rim, night)
  clearView(
    cam,
    s,
    !sea && !crossing && !game.yard && strolling(game) ? a.locals.map((v) => v.npc.actor) : null,
  )
  view.crewView(game, shown, cam, hero, t, dt)
  if (!speaker && !cam.view?.enabled) besideSheet(cam, s)
  cam.updateProjectionMatrix()
  view.wasMenu = !!game.dialog || !!game.yard || !!crossing
  if (s.country) view.sky.inland(view.r, cam, settings)
  else view.sky.reflect(view.r, cam, settings, launch ?? ship, sea ? speed : 0)
  drawContacts(scene, game, cam)
  a.effects(game, s, cam)
  a.splashes(game, s, settings.quality === 'Light', cam)
  paintPeople(view, game, scene, cam, speaker ? 0.66 : 1, sea || crossing || game.yard ? null : a.traders)
}
