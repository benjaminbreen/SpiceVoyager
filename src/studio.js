import * as T from 'three'
import { turnBy } from './character.js'
import { nearestShip } from './shipping.js'
import { group, bake, surface, ring, cyl, box, rod, oval } from './mesh.js'
const { sin, cos, min, max, PI } = Math
export function frameSubject(cam) {
  if (document.querySelector('#overlay')?.hidden) {
    cam.updateProjectionMatrix()
    return
  }
  const narrow = innerWidth <= 720
  if (document.querySelector('#overlay')?.dataset.panel === 'parley') {
    const stacked = innerWidth <= 760 && innerHeight > innerWidth
    cam.setViewOffset(
      innerWidth,
      innerHeight,
      0,
      innerHeight * (stacked ? 0.22 : 0.062),
      innerWidth,
      innerHeight,
    )
    return
  }
  const dx = narrow ? 0 : Math.min(300, innerWidth * 0.232)
  // On a phone the head clears the traveler's name.
  const dy = document.querySelector('#overlay')?.dataset.panel === 'kit' ? 0.185 : 0.225
  cam.setViewOffset(innerWidth, innerHeight, dx, narrow ? innerHeight * dy : 0, innerWidth, innerHeight)
}
// Helm's conversation: near enough to read the face, and to one side of the
// words. `side` is the way the speaker's counter opens, along z.
export const talking = () => {
  const o = document.querySelector('#overlay')
  return Boolean(document.body.dataset.hud) && o?.dataset.panel === 'parley' && !o.hidden
}
// Beside a sheet, the middle of the picture is the middle of what the sheet leaves in view.
export function besideSheet(cam, s) {
  const o = document.getElementById('overlay'),
    sheet = o && !o.hidden && o.querySelector('.scenePage, .companyBook:not(.withDeck)')
  if (!sheet) return
  const q = sheet.getBoundingClientRect(),
    tall = q.width > innerWidth * 0.9
  // A ship you hail is off to one side, so the picture is centred on her.
  let x = innerWidth / 2
  const hailed = o.dataset.panel === 'hailShip' && nearestShip(s, 16)
  if (hailed && !tall) {
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const at = new T.Vector3(hailed.x, 2.5, hailed.z).project(cam)
    if (at.z < 1) x = innerWidth * min(1.2, max(-0.2, (at.x + 1) / 2))
  }
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    tall ? 0 : x - (innerWidth - q.width) / 2,
    tall ? (innerHeight - q.top) / 2 : 0,
    innerWidth,
    innerHeight,
  )
}
export function talkView(cam, npc, side = 1) {
  const p = npc.actor.position,
    k = npc.actor.scale.y,
    tall = innerWidth < innerHeight,
    short = innerHeight < 536,
    y = p.y + 1.47 * k
  cam.position.set(p.x + 0.2 * side, y + 0.05, p.z + side * (tall || short ? 1.6 : 1.34) * k)
  cam.lookAt(p.x, y, p.z)
  cam.fov = 42
  cam.setViewOffset(
    innerWidth,
    innerHeight,
    tall ? 0 : innerWidth * -0.17,
    innerHeight * (tall ? 0.19 : short ? 0.17 : 0.11),
    innerWidth,
    innerHeight,
  )
  npc.actor.rotation.y = (side < 0 ? Math.PI : 0) + 0.16
}
// The light that edges the figures casts no shadow. In a conversation it comes
// round beside the camera, or a face under an awning is lost in the shade.
const UP = new T.Vector3(0, 1, 0)
export function faceLight(rim, cam, npc, night) {
  rim.position.subVectors(cam.position, npc.actor.position).applyAxisAngle(UP, 0.7)
  rim.position.y *= 0.6
  rim.color.set('#fff0dc')
  rim.intensity = 1.8 - 1.1 * night
}
export function closeup(cam, npc, stall = false) {
  const p = npc.actor.position,
    scale = npc.actor.scale.y,
    narrow = innerWidth <= 720
  // At the stall the spice baskets stand between the seller and the customer.
  const distance = (stall ? 1.07 : narrow ? 2.98 : 1.96) * scale
  cam.position.set(p.x + (stall ? 0.19 : 0.34), p.y + (stall ? 1.75 : 1.61) * scale, p.z + distance)
  cam.lookAt(p.x, p.y + (stall ? 1.49 : 1.32) * scale, p.z)
  cam.fov = stall ? (narrow ? 66 : 50) : 37
  frameSubject(cam)
  npc.actor.rotation.y = 0.32
}
// Far enough back to read the hands, with the figure above the words. On an
// upright screen the words take about 440 pixels, so a short one stands farther off.
export function acrossTable(cam, npc, { clock }) {
  const p = npc.actor.position,
    k = npc.actor.scale.y,
    tall = innerWidth < innerHeight,
    away = tall ? min(4.6, 1.52 / max(0.2, 1 - 440 / innerHeight)) : 2.35
  cam.clearViewOffset()
  cam.position.set(p.x + 0.22 + 0.06 * sin(clock * 0.35), p.y + 1.5 * k, p.z + away * k)
  cam.lookAt(p.x, p.y + (tall ? 2.1 - 0.42 * away : 1.04) * k, p.z)
  cam.fov = tall ? 46 : 40
  npc.actor.rotation.y = 0.1
}
export function tailor() {
  const scene = new T.Scene()
  scene.background = new T.Color('#302026')
  const room = group(scene)
  const timber = surface('teak', '#e7b48d', 5, 3)
  box(room, timber, 0, -0.15, 0, 16, 0.16, 13)
  box(room, surface('madder', '#78392f', 4, 2), 0, 1.9, -2.41, 16, 7, 0.2)
  for (let a of [-1, 1]) {
    for (let j = 0; j < 16; j++) {
      const fabric = surface(
        j % 4 === 0 ? 'ajrak' : 'linen',
        j % 4 === 0 ? '#9a6053' : '#563944',
        0.9,
        2,
        'xy',
      )
      cyl(room, fabric, a * (1.48 + j * 0.16), 1.86, -1.83 + 0.089 * sin(j * 4), 0.124, 0.16, 5, 12)
    }
    for (let j = 0; j < 3; j++)
      rod(room, '#b57e4b', [a * (1.28 + 0.042 * j), -0.1, -1.89], [a * (1.28 + 0.042 * j), 4, -1.89], 0.011)
    rod(room, timber, [a * 1.27, 0, -2], [a * 1.27, 4, -2], 0.07)
  }
  const brass = surface('brass', '#cd9655')
  for (let j = 0; j < 3; j++) ring(room, brass, 0, 1.54, -2.21, 1.12 + j * 0.036, 0.009)
  for (let j = 0; j < 64; j++) {
    const a = (j * PI) / 32
    rod(
      room,
      brass,
      [sin(a) * 0.94, 1.54 + cos(a) * 0.94, -2.208],
      [sin(a) * 1.105, 1.54 + cos(a) * 1.105, -2.208],
      j % 4 ? 0.005 : 0.013,
    )
    if (j % 4 === 0) oval(room, brass, 0.89 * sin(a), 1.54 + 0.89 * cos(a), -2.205, 0.019)
  }
  cyl(room, timber, 0, -0.05, 0, 0.905, 0.925, 0.098, 48)
  for (const r of [0.77, 0.818, 0.886]) {
    const b = ring(room, brass, 0, 0.002, 0, r, 0.006)
    b.rotation.x = PI / 2
  }
  bake(room)
  const sky = new T.HemisphereLight('#ffe8d3', '#b28286', 1.18)
  const key = new T.DirectionalLight('#ffeed1', 2.27)
  key.position.set(-3, 4, 3)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 3, bottom: -2, near: 0.1, far: 14 })
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.018
  const edge = new T.PointLight('#ffb15e', 7, 5)
  edge.position.set(1.38, 2, -1)
  const fill = new T.PointLight('#add6ff', 3, 6)
  fill.position.set(1.43, 1.5, 2.2)
  scene.add(sky, key, edge, fill)
  let near = 0,
    was = 0
  return function draw(view, model, t, fit) {
    const dt = Math.min(0.05, Math.max(0, t - was))
    was = t
    // A push keeps turning the figure for a moment. A button turns it to face one way.
    turnBy(fit, dt)
    near += (Number(fit.detail) - near) * (1 - Math.exp(-6 * dt))
    if (fit.act) {
      fit.act.from ??= t
      if (t > fit.act.from + fit.act.long) fit.act = null
    }
    const cam = view.cam,
      narrow = innerWidth <= 720
    scene.add(model.actor)
    model.actor.visible = true
    model.actor.position.set(0, 0.003, 0)
    model.actor.rotation.set(0, fit.turn + 0.13 * sin(t * 0.64), 0)
    model.animate(t, 0, 0, false, 0, 0, true, { fitting: true, act: fit.act ? [fit.act] : [] })
    cam.fov = 34
    cam.position.set(0, 1.31 + 0.21 * near, (3.76 - 1.57 * near) * (narrow ? 1.91 : 1))
    cam.lookAt(0, 0.94 + 0.39 * near, 0)
    frameSubject(cam)
    view.paint(scene, cam, 0.64)
    view.scene.add(model.actor)
    view.wasMenu = true
  }
}
