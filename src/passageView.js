// How a crossing looks: the coast going astern at dusk, a night on deck, and
// dawn over open water. Both sea scenes share these shots.
import * as T from 'three'
import { allPorts as ports } from './coasts.js'
import { edge, count, tries } from './starSight.js'
const { sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep

export const underway = (s) => s.port === -1 && s.ship.trade.crossing
// A squall on the way comes up around the ship while you decide what to do.
export function tickGale(game, q, dt) {
  const near = q.phase === 'decision' && q.risk === 2 ? 0.85 : 0
  game.gale = (game.gale ?? 0) + (near - (game.gale ?? 0)) * Math.min(1, dt * 1.5)
}
// The ship really does stand out to sea while the page is up.
export function passagePose(s, game) {
  const p = ports[s.ship.trade.crossing.from],
    heading = p.sign === 1 ? PI : 0,
    run = (game.seaTime ?? 0) * 9
  return {
    ...s,
    // After dark the ship is out of soundings, with no coast in the scene.
    x: s.x + ((game.watch ?? 0) < 0.42 ? 0 : 3400),
    z: s.z + p.sign * run,
    heading,
    yaw: heading,
    renderSpeed: 8.5,
    renderHeel: 0.05 * sin((game.seaTime ?? 0) * 0.9),
  }
}
export function passageCamera(cam, s, game) {
  const f = game.watch ?? 0,
    v = game.sight,
    calm = game.steady ? 0 : 1
  const at = (side, up, ahead) =>
    new T.Vector3(
      s.x + cos(s.heading) * side + sin(s.heading) * ahead,
      up,
      s.z + sin(s.heading) * side - cos(s.heading) * ahead,
    )
  // Upright screens carry the card below the ship, so the ship rides higher.
  const tall = cam.aspect < 0.89
  let shift = cam.aspect > 1.25 ? 0.13 : 0
  if (v) {
    // At the lee rail, looking out past the bow at an empty horizon.
    const bob = calm * 0.05 * sin(v.t * 1.55)
    cam.position.copy(at(3.3, 3.3 + bob, 1.4))
    cam.lookAt(at(40, 3.3 + 40 * Math.tan(0.2) + bob, 38))
    cam.fov = 52
    shift = 0
  } else if (f < 0.42) {
    // From off the bow, back over the ship to the land and its first lamps.
    const u = f / 0.42,
      a = 0.62 - 0.5 * u
    const r = tall ? 23 : 16.5
    cam.position.copy(at(r * sin(a), 3.1 + 1.6 * u, r * cos(a)))
    cam.lookAt(tall ? at(0, 0.9, -1) : at(0, 3.9, -4))
    cam.fov = 46
  } else {
    // From astern, with the day coming up ahead.
    const u = smooth(f, 0.42, 1),
      a = 0.95 - 0.55 * u,
      r = tall ? 25 : 15.5
    cam.position.copy(at(-r * sin(a), 5.4 - 1.5 * u, -r * cos(a)))
    cam.lookAt(tall ? at(0, 0.6, -0.4) : at(0, 4, 5))
    cam.fov = 47
  }
  if (shift) cam.setViewOffset(innerWidth, innerHeight, innerWidth * shift, 0, innerWidth, innerHeight)
  cam.updateProjectionMatrix()
  if (v) {
    cam.updateMatrixWorld()
    // Where the sea meets the sky on screen, for the board to rest on.
    const p = at(1600, 0, 1520).project(cam)
    v.horizon = (1 - p.y) / 2
  }
}

const board = `<g id="kamal"><path id="kamalCord" fill="none" stroke="#d9bd8c" stroke-width="2.2"/><g id="kamalKnots" fill="#e9cf9e"/>
 <rect id="kamalBoard" rx="3" fill="#6a4433" stroke="#b98a66" stroke-width="2.5"/><path id="kamalGrain" fill="none" stroke="#472a24" stroke-width="1.6" opacity=".8"/>
 <g id="kamalHand"><path d="M-150 86C-104 60-70 26-46-2-38-14-24-16-19-6-15 2-20 12-28 22 2 12 24 16 26 26 27 34 14 37 2 38 16 40 26 46 22 54 18 61 4 59-8 57 4 62 10 69 4 75-2 80-14 77-24 74-44 98-92 122-128 138Z" fill="#5b382f" stroke="#2a1820" stroke-width="2.5" stroke-linejoin="round"/><path d="M-176 98-122 62-86 128-150 172Z" fill="#8a3630" stroke="#2a1820" stroke-width="2.5"/><path d="M-133 70-97 134" stroke="#d2ab78" stroke-width="7"/></g></g>`
let root
function build() {
  root = document.createElement('div')
  root.id = 'starSight'
  root.hidden = true
  root.innerHTML = `<svg aria-hidden="true">${`<defs><radialGradient id="starHalo"><stop stop-color="#dfe9ff" stop-opacity=".5"/><stop offset=".35" stop-color="#cfdcff" stop-opacity=".13"/><stop offset="1" stop-color="#cfdcff" stop-opacity="0"/></radialGradient></defs><g id="pilotStar"><circle r="34" fill="url(#starHalo)"/><path d="M0-17 2.4-2.4 17 0 2.4 2.4 0 17-2.4 2.4-17 0-2.4-2.4Z" fill="#fff"/><circle r="4.6" fill="#fff"/></g>`}${board}</svg>
  <div class="sightWords"><b></b><p aria-live="polite"></p><span class="sightTries"></span></div>
  <button class="main sightHold" type="button">Hold to raise the board<kbd>Space</kbd></button><button class="sightSkip" type="button" data-a="sleep">Leave it to the pilot</button>`
  document.getElementById('overlay').after(root)
  return root
}
export const holdButton = () => (root ?? build()).querySelector('.sightHold')
const el = (id) => document.getElementById(id)
export function drawSight(v) {
  root ?? build()
  const shown = !!v
  if (root.hidden === shown) {
    root.hidden = !shown
    document.body.classList.toggle('sighting', shown)
  }
  if (!shown) return
  const w = innerWidth,
    h = innerHeight,
    line = (v.horizon ?? 0.66) * h,
    unit = Math.min(h * 0.031, (line - 54) / (v.fingers * 1.22)),
    cx = w * (w > h ? 0.52 : 0.56)
  const svg = root.firstElementChild
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
  const star = line - v.fingers * unit,
    size = Math.max(0, edge(v)) * unit,
    up = size > 4
  const twinkle = v.steady && !v.last ? 1 : 1 + 0.1 * sin(v.t * 9)
  el('pilotStar').setAttribute(
    'transform',
    `translate(${cx} ${star}) scale(${(v.last?.grade === 'true' ? 1.7 : 1.1) * twinkle})`,
  )
  el('kamal').style.opacity = up ? 1 : 0
  if (up) {
    const bw = Math.max(24, size * 0.92),
      x = cx - bw * 0.5,
      y = line - size
    const b = el('kamalBoard')
    for (const [k, n] of Object.entries({ x, y, width: bw, height: size })) b.setAttribute(k, n.toFixed(1))
    b.setAttribute('stroke', v.last?.grade === 'true' ? '#ffdf8b' : '#b98a66')
    el('kamalGrain').setAttribute(
      'd',
      [0.24, 0.47, 0.73]
        .map((k) => `M${x + 4} ${y + size * k}q${bw * 0.3} ${size * 0.05} ${bw - 8} 0`)
        .join(''),
    )
    el('kamalHand').setAttribute('transform', `translate(${x + 6} ${line - 6}) scale(${(h / 760) * 0.92})`)
    // The cord runs from the middle of the board to the pilot's teeth.
    const from = [cx, line - size / 2],
      to = [cx + w * 0.05, h + 20]
    el('kamalCord').setAttribute('d', `M${from}Q${cx + 46} ${(from[1] + h) / 2} ${to}`)
    let knots = ''
    for (let k = 1; k <= 7; k++) {
      const u = k / 8,
        a = (1 - u) ** 2,
        c = 2 * u * (1 - u),
        d = u * u
      knots += `<circle cx="${a * from[0] + c * (cx + 46) + d * to[0]}" cy="${a * from[1] + (c * (from[1] + h)) / 2 + d * to[1]}" r="${3 + 3 * u}"/>`
    }
    el('kamalKnots').innerHTML = knots
  }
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
  const words = root.querySelector('.sightWords')
  const title =
    v.name[0].toUpperCase() +
    v.name.slice(1) +
    ' over ' +
    ports[v.to].name +
    ' · ' +
    count(v.fingers) +
    ' fingers'
  if (words.dataset.say !== say) {
    words.dataset.say = say
    words.dataset.grade = last?.grade ?? ''
    words.children[0].textContent = title
    words.children[1].textContent = say
  }
  const left = tries - v.tries
  words.children[2].textContent = v.over ? '' : left === 1 ? 'Last reading' : left + ' readings left'
  root.querySelector('.sightHold').disabled = !!v.over
}
