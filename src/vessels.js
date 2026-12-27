import * as T from 'three'
import { handheld, group, cloth, rod } from './mesh.js'
import { buildShip } from './shipModel.js'
import { shape } from './hulls.js'
import { waveHeight } from './ocean.js'
import { fleetBerths } from './world.js'
import { afloat } from './wake.js'

const sum = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k)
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
// The player's ship. She keeps a model of every hull she has had, and shows the
// one she has now. `built` hears of each new model once.
export function playerShip(scene, built) {
  const ship = group(scene),
    kept = {}
  ship.userData.fit = (type) => {
    if (ship.userData.type === type) return
    if (!kept[type]) {
      kept[type] = buildShip(ship, type)
      built?.(kept[type])
    }
    for (const k in kept) kept[k].visible = k === type
    Object.assign(ship.userData, kept[type].userData, { model: kept[type], hull: shape(type) })
  }
  ship.userData.fit('standard')
  // The anchor cable, leading away from her bow into the water.
  const cable = rod(ship, '#6d5638', [0, 0, 0], [0, -1, 0], 0.045, 0.045, 5)
  cable.name = 'Anchor cable'
  ship.userData.cable = (out) => {
    cable.visible = out
    const { hull } = ship.userData
    if (!out || cable.userData.of === hull) return
    cable.userData.of = hull
    const z = hull.stemAt(hull.rail) - 0.7,
      from = new T.Vector3(hull.half(z, hull.rail), hull.railY(z) - 0.1, z),
      to = new T.Vector3(from.x + 0.25, -1.6, z + 6.5)
    cable.position.copy(from).lerp(to, 0.5)
    cable.scale.set(1, from.distanceTo(to), 1)
    cable.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
  }
  return ship
}
// Whoever steers stands by the tiller.
export function takeHelm(ship, actor) {
  const { hull } = ship.userData
  actor.position
    .set(...hull.on(...hull.helm, 0.03))
    .applyQuaternion(ship.quaternion)
    .add(ship.position)
  actor.quaternion.copy(ship.quaternion)
}
export function floatHull(h, t, yaw, heel = 0, storm = 0, coast) {
  let { x, z } = h.position,
    [long, across] = h.userData.span ?? [2.51, 1],
    dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  let at = (a, b) => waveHeight(x + dx * a + dz * b, z + dz * a - dx * b, t, storm, coast)
  let fore = at(long, 0),
    aft = at(-long, 0),
    star = at(0, across),
    port = at(0, -across)
  h.position.y = (fore + aft + star + port) * 0.25
  h.rotation.order = 'YXZ'
  h.rotation.set(Math.atan2(aft - fore, 2 * long), yaw, Math.atan2(star - port, 2 * across) * 0.71 + heel)
  h.userData.gust.value = t + 0.021 * x
  if (h.visible) afloat(h, x, z, dx, dz, at(0, 0) - h.position.y)
}
const trims = [
  { paint: '#1b5550', band: '#a74829' },
  { paint: '#853721', band: '#744432' },
  { paint: '#234660', band: '#31525c' },
]
// Ships at anchor, drawn plainly until someone comes near.
export function shipping(scene) {
  const fleet = fleetBerths.map(([x, z, type, i]) => ({ x, z, type, trim: trims[i] }))
  const place = (v, coarse) => {
    const h = buildShip(scene, v.type, { ...v.trim }, coarse)
    h.position.set(v.x, 0, v.z)
    return h
  }
  return (s, t, storm, background) =>
    fleet.forEach((v, j) => {
      const d = Math.hypot(s.x - v.x, s.z - v.z)
      const visible = background && d < (v.z > 500 ? 391 : 85)
      const far = d > (handheld ? 23 : 60)
      if (visible && far) v.far ??= place(v, true)
      if (visible && !far) v.near ??= place(v, false)
      if (v.far) v.far.visible = visible && far
      if (v.near) v.near.visible = visible && !far
      if (visible)
        floatHull(far ? v.far : v.near, t, 1.22 + j * 1.34 + 0.038 * Math.sin(t * 0.51 + j), 0, storm)
    })
}
