// How a crossing looks: the coast going astern at dusk, a night on deck, and
// morning over open water. Both sea scenes share these shots, and the page that
// comes up when something happens on the way.
import { hullOf } from './hulls.js'
import * as T from 'three'
import { allPorts as ports } from './coasts.js'
import { count, tries } from './starSight.js'
import { NIGHT, steered, wordsFor } from './seaEvents.js'
import { face } from './portraits.js'
import { handheld } from './mesh.js'
import { still, weather } from './squalls.js'
const { sin, cos, exp, PI } = Math
const { smoothstep: smooth, lerp } = T.MathUtils

export const underway = (s) => s.port === -1 && s.ship.trade.crossing
// A squall on the way comes up around the ship while you decide what to do, and
// some of what happens brings its own weather: how thick it is, and how high the
// sea. The ship heaves to for anything that lies still in the water.
const skies = { rain: [0.7, 0.2], storm: [1, 1.7] }
const heaveTo = ['amber', 'hulk', 'pilgrims', 'lead']
export function tickGale(game, q, dt) {
  const v = game.seaEvent,
    [near, sea] =
      skies[v?.kind] ?? (q.phase === 'decision' && q.risk === 2 ? [0.85, 1] : [0, game.rough ?? 1])
  const ease = Math.min(1, dt * 1.5),
    under = v?.lost || heaveTo.includes(v?.kind) ? 0 : 1
  game.gale = (game.gale ?? 0) + (near - (game.gale ?? 0)) * ease
  game.rough = (game.rough ?? 1) + (sea - (game.rough ?? 1)) * ease
  game.way = (game.way ?? 1) + (under - (game.way ?? 1)) * (v?.lost ? Math.min(1, dt * 6) : ease)
  game.seaRun = (game.seaRun ?? 0) + 9 * game.way * dt
}
// The weather as both sea scenes draw it. A crossing brings its own.
export function airOver(game, s, menu = false) {
  if (menu) return still
  if (!underway(s)) return weather(s)
  const g = game.gale ?? 0
  const gale = game.seaEvent?.kind === 'storm' ? g : 0
  return {
    ...still,
    gale,
    gloom: 0.5 * gale,
    rain: g,
    wet: g,
    cloud: g,
    sea: g * (game.rough ?? 1),
    force: 1 + g,
    angle: s.wind,
  }
}
// The ship really does stand out to sea while the page is up.
export function passagePose(s, game) {
  const p = ports[s.ship.trade.crossing.from],
    v = game.seaEvent,
    course = p.sign === 1 ? PI : 0,
    heading = course + (v?.head ?? 0)
  return {
    ...s,
    // After dark the ship is out of soundings, with no coast in the scene.
    x: s.x + ((game.watch ?? 0) < NIGHT ? 0 : 3400) + cos(course) * (v?.x ?? 0),
    z: s.z + p.sign * (game.seaRun ?? 0),
    heading,
    yaw: heading,
    busy: !!v,
    renderSpeed: 8.5 * (game.way ?? 1),
    renderHeel: 0.05 * sin((game.seaTime ?? 0) * 0.9) + (v?.list ?? 0),
  }
}
export function passageCamera(cam, s, game) {
  const f = game.watch ?? 0,
    v = game.seaEvent,
    calm = game.steady ? 0 : 1
  const at = (side, up, ahead) =>
    new T.Vector3(
      s.x + cos(s.heading) * side + sin(s.heading) * ahead,
      up,
      s.z + sin(s.heading) * side - cos(s.heading) * ahead,
    )
  const hull = hullOf(s),
    k = hull.size
  // Upright screens carry the card below the ship, so the ship rides higher.
  const tall = cam.aspect < 0.89
  let shift = cam.aspect > 1.25 ? 0.13 : 0
  if (v?.kind === 'fish') {
    // From amidships, over the player's shoulder to the wake.
    const bob = calm * 0.04 * sin(v.t * 1.3),
      close = v.grade === 'caught' ? smooth(v.over, 0.1, 1.1) : 0,
      [x, y, z] = hull.angler
    cam.position.copy(
      at(lerp(tall ? 0.8 : 1.15, 0.8, close) - x, y + 2.2 + bob + 0.1 * close, z + lerp(3.2, 4.2, close)),
    )
    cam.lookAt(
      at(
        lerp(tall ? 0.3 : 1.25, 0.4, close) - x,
        y + lerp(-0.2, tall ? 0.7 : 0.55, close) + bob,
        z + lerp(-5.7, 0.4, close),
      ),
    )
    cam.fov = tall ? 60 : 45
    shift = 0
  } else if (v && steered(v.kind)) {
    // From behind the tiller, over the bow to what is coming.
    const z = hull.helm[1] - (tall ? 3.4 : 2.7),
      up = hull.deckAt(hull.helm[1]) + (tall ? 3.3 : 2.75),
      ride = v.ride ?? at,
      shake = calm * exp(-(v.t - (v.jolt ?? -9)) * 3.4) * 0.16
    cam.position.copy(ride(shake * sin(v.t * 47), up + shake * sin(v.t * 61), z))
    const eye = cam.position.y - (tall ? 3.6 : 2.6) + 9 * (v.pitch ?? 0)
    cam.lookAt(at(shake * sin(v.t * 39), eye, z + 20))
    cam.rotateZ(calm * (v.roll ?? 0) * 0.45)
    cam.fov = tall ? 68 : 56
    shift = 0
  } else if (v?.kind === 'rain') {
    // From the helm, down to the awning in the waist and the jars beside it.
    const z = v.spot ?? 0,
      deck = hull.deckAt(z),
      ride = v.ride ?? at
    cam.position.copy(ride(tall ? -1.25 : -1.7, deck + (tall ? 3.2 : 2.8), z - (tall ? 4.6 : 3.7)))
    cam.lookAt(ride(tall ? -0.3 : 0.15, deck + (tall ? 0.8 : 0.95), z - 0.3))
    cam.fov = tall ? 58 : 48
    shift = 0
  } else if (v?.kind === 'amber' || v?.kind === 'lead') {
    // From outside the rail, along her side to whoever leans over it.
    const z = v.spot ?? 0,
      side = hull.half(z, hull.railY(z)),
      eye = hull.deckAt(z) + (tall ? 2.7 : 2.15),
      bob = calm * 0.05 * sin(v.t * 1.2)
    cam.position.copy(at(side + (tall ? 1.7 : 2.4), eye + bob, z - (tall ? 5.6 : 3.7)))
    cam.lookAt(at(side + (tall ? 1.35 : 0.95), 0.75 + bob, z + 0.6))
    cam.fov = tall ? 60 : 46
    shift = 0
  } else if (v?.kind === 'ship' || v?.kind === 'hulk' || v?.kind === 'pilgrims') {
    // From our own stern, across the water to her deck.
    const u = smooth(v.t, 0, 3),
      bob = calm * 0.05 * sin(v.t * 1.2),
      z = hull.helm[1] - (tall ? 1.6 : 0.8),
      eye = hull.deckAt(z) + 2.3
    cam.position.copy(at(-0.9, eye + bob, z))
    cam.lookAt(
      at(
        hull.beam + (tall ? 5.2 : 4.2),
        lerp(eye - 0.3, eye * 0.4 + (tall ? 1.1 : 1.6), u) + bob,
        lerp(z + 12.6, z + 6.8, u),
      ),
    )
    cam.fov = tall ? 66 : 50
    shift = 0
  } else if (v) {
    // At the lee rail, looking out past the bow at an empty horizon.
    const bob = calm * 0.05 * sin(v.t * 1.55)
    const eye = hull.rail + 2.4 + bob
    cam.position.copy(at(hull.beam + 1.8, eye, 1.4))
    cam.lookAt(at(40, eye + 40 * Math.tan(0.2), 38))
    cam.fov = 52
    shift = 0
  } else if (f < NIGHT) {
    // From off the bow, back over the ship to the land and its first lamps.
    const u = f / NIGHT,
      a = 0.62 - 0.5 * u
    const r = (tall ? 23 : 16.5) * k
    cam.position.copy(at(r * sin(a), (3.1 + 1.6 * u) * k, r * cos(a)))
    cam.lookAt(tall ? at(0, 0.9 * k, -k) : at(0, 3.9 * k, -4 * k))
    cam.fov = 46
  } else {
    // From astern, with the day coming up ahead.
    const u = smooth(f, NIGHT, 1),
      a = 0.95 - 0.55 * u,
      r = (tall ? 25 : 15.5) * k
    cam.position.copy(at(-r * sin(a), (5.4 - 1.5 * u) * k, -r * cos(a)))
    cam.lookAt(tall ? at(0, 0.6 * k, -0.4) : at(0, 4 * k, 5 * k))
    cam.fov = 47
  }
  if (shift) cam.setViewOffset(innerWidth, innerHeight, innerWidth * shift, 0, innerWidth, innerHeight)
  cam.updateProjectionMatrix()
  if (v?.kind === 'sight') {
    // The cord comes right up to the face.
    cam.near = 0.03
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    // Where the sea meets the sky on screen, for the board to rest on.
    const p = at(1600, 0, 1520).project(cam)
    v.horizon = (1 - p.y) / 2
  }
}

let root
function build() {
  root = document.createElement('div')
  root.id = 'seaBeat'
  root.hidden = true
  root.innerHTML = `<div class="beatWords"><div class="beatFace"></div><b></b><p aria-live="polite"></p><span class="beatTries"></span></div>
  <div class="beatActs"><div class="beatChoices"></div><button class="main beatHold" type="button"><span></span><kbd>Space</kbd></button></div>
  <button class="beatSkip" type="button" data-a="sleep"></button>`
  document.getElementById('overlay').after(root)
  return root
}
// The page listens once. `on` hears the button or the hand held and let go, where
// the hand is, a choice made, and the crew left to it.
export function connectBeat(on) {
  build()
  const button = root.querySelector('.beatHold')
  root.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button')
    if (b && b !== button) return
    if (!b && root.dataset.kind !== 'leak' && !steered(root.dataset.kind)) return
    e.preventDefault()
    ;(b ?? root).setPointerCapture?.(e.pointerId)
    if (!b) on.aim(e.clientX, e.clientY)
    on.hold(true)
  })
  root.addEventListener('pointermove', (e) => {
    if (e.target.closest('button')) return
    if (root.dataset.kind === 'leak' || steered(root.dataset.kind)) on.aim(e.clientX, e.clientY)
  })
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'])
    root.addEventListener(kind, () => on.hold(false))
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (b?.classList.contains('beatSkip')) on.skip()
    else if (b?.dataset.meet) on.choose(b.dataset.meet)
  })
}
export function drawBeat(v, s) {
  const shown = !!v
  if (root.hidden === shown) {
    root.hidden = !shown
    document.body.classList.toggle('sighting', shown)
  }
  if (!shown) return
  root.dataset.kind = v.kind
  tell(v.kind === 'sight' ? sightWords(v) : wordsFor(v, s, handheld), v)
}
function tell({ title, say, tone = '', note = '', hold = '', skip = '', choices = [] }, v) {
  const words = root.querySelector('.beatWords'),
    button = root.querySelector('.beatHold'),
    list = root.querySelector('.beatChoices'),
    [portrait, head, line, small] = words.children
  const who = v.who ?? (v.c && { key: 'master-' + v.c.id, name: v.c.name, port: v.c.home })
  if (portrait.dataset.of !== (who?.key ?? '')) {
    portrait.dataset.of = who?.key ?? ''
    portrait.innerHTML = who ? face(who) : ''
  }
  words.dataset.tone = tone ?? ''
  // Written only when it changes, so a screen reader hears each line once.
  for (const [el, text] of [
    [head, title],
    [line, say],
    [small, note],
    [button.firstElementChild, hold],
    [root.querySelector('.beatSkip'), skip],
  ])
    if (el.textContent !== text) el.textContent = text
  button.hidden = !hold
  button.disabled = !!v.over
  button.dataset.tone = tone ?? ''
  root.querySelector('.beatSkip').hidden = !skip || !!v.over
  const key = choices.map((o) => o.a + o.say).join()
  if (list.dataset.key !== key) {
    list.dataset.key = key
    list.innerHTML = choices
      .map(
        (o) =>
          `<button type="button" data-meet="${o.a}">${o.say}${o.note ? `<small>${o.note}</small>` : ''}</button>`,
      )
      .join('')
  }
}
function sightWords(v) {
  const { last } = v
  const say = !last
    ? v.held
      ? `Let go when the top edge touches ${v.name}.`
      : 'Rest the board on the horizon and raise its top edge to the star.'
    : last.grade === 'true'
      ? `${count(last.read)} fingers. True. We are on the parallel of ${ports[v.to].name}.`
      : last.high
        ? 'Too high. The star is behind the board.'
        : 'Too low. There is sky between the board and the star.'
  const left = tries - v.tries
  return {
    title: `${v.name[0].toUpperCase() + v.name.slice(1)} over ${ports[v.to].name} · ${count(v.fingers)} fingers`,
    say,
    tone: last?.grade ?? '',
    note: v.over ? '' : left === 1 ? 'Last reading' : left + ' readings left',
    hold: 'Hold to raise the board',
    skip: 'Leave it to the pilot',
  }
}
