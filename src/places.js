import { stands } from './solids.js'
import { windLines } from './windLines.js'
import * as T from 'three'
import {
  group,
  surface,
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
} from './mesh'
import { runGate, steps, TAU, vanes, solved, dist } from './world'
function college(g) {
  let h = group(g, -55, 1.15, 935)
  h.scale.y = 1.17
  let wall = '#fff2cb',
    border = '#d8bc89',
    glass = '#16566a'
  box(h, surface('plaster', '#fffafa', 2, 2), 0, 3.2, 0, 6.4, 6.4, 5.15)
  for (let side of [-1, 1]) {
    let q = group(h, side * 2.55, 0, 0)
    box(q, surface('plaster', '#fffbfb', 1, 3), 0, 4.7, 0, 1.72, 9.4, 2.08)
    for (let y of [6.38, 6.69, 9.23, 9.41]) box(q, border, 0, y, 0, 2.11, 0.135, 2.51)
    for (let a = 0; a < 4; a++) {
      let f = group(q)
      f.rotation.y = (a * Math.PI) / 2
      box(f, glass, 0, 7.66, 1.051, 0.85, 1.3, 0.069)
      oval(f, glass, 0, 8.3, 1.051, 0.425, 0.435, 0.057)
      cyl(f, gold, 0, 7.74, 1.13, 0.121, 0.288, 0.49)
      for (let i of [-1, 1]) cyl(f, wall, i * 0.7, 8, 1.07, 0.094, 0.123, 2.43)
    }
    oval(q, '#2e8c88', 0, 9.49, 0, 0.91, 1.05, 1.02)
    cyl(q, gold, 0, 10.63, 0, 0.027, 0.145, 0.92)
  }
  for (let y of [4.56, 6.1, 6.43]) box(h, surface('plaster', '#fffafa', 2, 2), 0, y, 2.68, 6.73, 0.16, 0.36)
  for (let i of [-1, 1]) {
    for (let off of [1.38, 1.72, 2.9]) cyl(h, border, i * off, 3, 2.64, 0.118, 0.155, 5.98)
  }
  cyl(h, wall, 0, 6.91, 2.53, 0.08, 2.39, 1.61, 4).scale.z = 0.22
  cyl(h, brass, 0, 8.03, 2.54, 0.054, 0.062, 1.5)
  box(h, brass, 0, 8.27, 2.54, 0.78, 0.114, 0.121)
  oval(h, glass, 0, 5.34, 2.64, 0.62, 0.62, 0.14)
  ring(h, gold, 0, 5.34, 2.74, 0.59, 0.068)
  for (let i = 0; i < 8; i++)
    rod(
      h,
      gold,
      [0, 5.34, 2.81],
      [Math.sin((i * TAU) / 8) * 0.56, 5.34 + Math.cos((i * TAU) / 8) * 0.56, 2.81],
      0.021,
    )
}
// A brass compass face beneath each vane keeps the puzzle readable from every camera.
export function places(scene) {
  let g = stands(group(scene))
  college(g)

  for (let i = 0; i < 3; i++) {
    let h = group(g, -12 + i * 1.54, 1.23, 12)
    for (let j = 0; j < 4; j++) box(h, j % 2 ? '#b68048' : '#9a6835', 0, j * 0.19, 0, 1.4, 0.176, 0.95)
    for (let side of [-1, 1]) box(h, wood, side * 0.5, 0.28, 0, 0.13, 0.81, 1.01)
  }
  bake(g)
  const mirrors = vanes.map(({ x, z }, j) => {
    let m = group(scene, x, 1.26, z)
    cyl(m, '#734329', 0, 0.46, 0, 0.29, 0.49, 0.94)
    for (let y of [0.17, 0.85]) cyl(m, gold, 0, y, 0, 0.48, 0.49, 0.09)
    let turn = group(m, 0, 1.52, 0)
    ring(turn, gold, 0, 0, 0, 0.68, 0.11)
    oval(turn, '#4be4cc', 0, 0, 0, 0.598, 0.59, 0.08)
    for (let i = 0; i < 8; i++) {
      let a = (i * TAU) / 8
      rod(
        turn,
        brass,
        [Math.sin(a) * 0.67, Math.cos(a) * 0.67, 0],
        [Math.sin(a) * 0.94, Math.cos(a) * 0.94, 0],
        0.099,
        0.013,
      )
    }
    bake(turn)
    let beam = box(
      turn,
      new T.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.88 }),
      0,
      0,
      -2,
      0.076,
      0.073,
      4,
    )
    let dot = oval(turn, '#fff598', 0, 0, -0.2, 0.24)
    return { turn, beam, dot }
  })
  let line = rod(
    scene,
    new T.MeshBasicMaterial({ color: '#ffe373' }),
    [-46, 2.78, 945],
    [-42, 7.46, 940],
    0.067,
  )
  const gusts = windLines(scene)
  const course = group(scene)
  const startFlag = group(course, runGate.x, 0.94, runGate.z + 1.51)
  for (let x of [-1, 1]) cyl(startFlag, '#6e2321', x, 1.42, 0, 0.083, 0.123, 2.84)
  box(startFlag, wood, 0, 2.74, 0, 2.7, 0.27, 0.22)
  for (let j = 0; j < 8; j++)
    for (let l = 0; l < 3; l++)
      box(
        startFlag,
        (j + l) % 2 ? '#aa382d' : cream,
        (j - 3.5) * 0.23,
        2.45 - 0.23 * l,
        0,
        0.231,
        0.231,
        0.048,
      )
  bake(startFlag)
  const jumps = steps.map(({ x, y, z }, i) => {
    let slab = group(course, x, y, z)
    cyl(slab, '#795243', 0, -y / 2, 0, 1.37, 1.59, y + 0.2, 12)
    cyl(slab, '#8e3526', 0, -0.34, 0, 1.52, 1.47, 0.43, 12)
    cyl(slab, gold, 0, -0.108, 0, 1.55, 1.55, 0.17, 12)
    cyl(slab, '#147c78', 0, -0.018, 0, 1.39, 1.39, 0.055, 12)
    ring(slab, gold, 0, 0.028, 0, 0.94, 0.045).rotation.x = -Math.PI / 2
    bake(slab)
    const glow = mesh(
      slab,
      new T.OctahedronGeometry(0.245),
      new T.MeshBasicMaterial({ color: '#fff48b' }),
      0,
      0.65,
      0,
    )
    return { slab, glow }
  })
  return (s, t) => {
    course.visible = !s.botica && s.port === 0
    jumps.forEach(({ slab, glow }, i) => {
      slab.visible = !!s.trial
      glow.visible = s.trial?.step === i
      glow.rotation.y = t * 3
    })

    mirrors.forEach(({ turn, beam, dot }, i) => {
      turn.parent.visible =
        !s.botica && Math.hypot(s.x - turn.parent.position.x, s.z - turn.parent.position.z) < 58
      let a = (-s.mirrors[i] * Math.PI) / 2
      turn.rotation.y = a
      beam.visible = s.asked && (!i || s.mirrors[0] === 1)
      let l = i === 0 && s.mirrors[0] === 1 ? 7 : 3.21
      beam.scale.z = l
      beam.position.z = -l / 2
      dot.visible = beam.visible
    })
    line.visible = solved(s)
    gusts(s, s.time)
  }
}
