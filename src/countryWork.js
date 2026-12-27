import { fieldPosition } from './farmRoutes.js'
import { site } from './coasts.js'
import { portPlan } from './portPlan.js'
import { surfaceHeight } from './habitat.js'

const { abs, hypot, PI } = Math

// Fictional neighbours. Tools and activities follow the use of each plot.
const tasks = {
  salt: [
    'salt worker',
    'rake salt',
    'A thin crust of salt has formed. The rake draws it into ridges to drain.',
  ],
  rice: ['rice grower', 'plant rice', 'Small clumps of seedlings go into the mud a handspan apart.'],
  goat: ['goatherd', 'tend the goats', 'The kids stay close while the older goats browse the scrub.'],
  sheep: ['shepherd', 'watch the flock', 'Inland villages supply the island with sheep as well as grain.'],
  orange: [
    'fruit grower',
    'gather oranges',
    'The groves across the water supply fresh fruit to the island and passing ships.',
  ],
  millet: ['farmer', 'hoe the millet', 'Between the rows, the hoe cuts the weeds just below the surface.'],
  well: ['water carrier', 'fill a jar', 'The water has to travel from this well to the houses in clay jars.'],
  falaj: [
    'irrigator',
    'clear a channel',
    'Water from the falaj runs down smaller channels to each stand of date palms.',
  ],
  cotton: [
    'cotton picker',
    'pick cotton',
    'Only the wide open bolls are ready. The seeds still have to be pulled from the fibre.',
  ],
  wash: ['cloth washer', 'wash cotton', 'The cloth is beaten and rinsed before the dyers take it.'],
  grain: ['reaper', 'cut grain', 'A handful of stalks at a time, the reaper cuts a sheaf for threshing.'],
  banana: [
    'gardener',
    'tend banana plants',
    'Weeds compete with the shallow roots for water. The hoe barely breaks the soil.',
  ],
  cane: [
    'cane cutter',
    'cut sugar cane',
    'Cane goes straight to the mill. Once cut, the stalks begin to lose sugar.',
  ],
}
const names = [
  ['Arulan', 'Selvi'],
  ['Cecília', 'Francisco'],
  ['Musa'],
  ['Halima', 'Bakar', 'Fatima', 'Isa'],
  ['Juma', 'Rehema', 'Ali', 'Zawadi'],
  ['Abdallah', 'Maryam', 'Mahmud', 'Salma'],
  ['Mansur', 'Hamda', 'Said', 'Sumayya'],
  ['Rupa', 'Kisan', 'Ganga', 'Gopal'],
  ['Velan', 'Pavai', 'Valli', 'Muthu'],
  ['Aminah', 'Usman', 'Hasanah', 'Yunus'],
  ['Daud', 'Khadijah', 'Hasnah', 'Din'],
  ['Wira', 'Sekar', 'Bima', 'Rini'],
]
const figures = [
  [6, 5],
  [5, 4],
  [6],
  [5, 4, 5, 6],
  [6, 5, 4, 5],
  [6, 5, 4, 5],
  [6, 5, 4, 5],
  [5, 4, 5, 6],
  [6, 5, 5, 4],
  [5, 4, 5, 6],
  [6, 5, 5, 4],
  [6, 5, 4, 5],
]
const jobs = new Map()
export function fieldJobs(i) {
  if (jobs.has(i)) return jobs.get(i)
  const list = []
  const add = (kind, x, z, yaw, herd) => {
    const n = list.length,
      [craft, task, detail] = tasks[kind]
    const model = figures[i][n]
    list.push({
      field: true,
      worker: n,
      i,
      name: names[i][n],
      model,
      kind,
      craft,
      task,
      detail,
      x,
      z,
      y: surfaceHeight(i, x, z, i >= 3) + (i < 2 ? 0.076 : 0.012),
      yaw,
      herd,
    })
  }
  if (i < 2) {
    for (const u of [196, 208]) {
      const { x, z } = site(i, u, u === 196 ? 1.45 : 10.52)
      add(i ? 'rice' : 'salt', x, z, (i ? 1 : -1) * 1.18 + (u === 196 ? -0.27 : 0.26))
    }
  } else if (i === 2) {
    const { x, z } = site(2, 196, 5.45)
    add('goat', x, z, 1.18, { x: x - 0.34, z: z - 2.52 })
  } else {
    const { plots, roads } = portPlan(i, true)
    const use = (q) => {
      const { crop, x, z, side, w, d } = q
      const yaw = PI + side * 0.65
      if (crop === 'pasture') {
        add(i === 4 ? 'sheep' : 'goat', x - side * (w * 0.5 - 1.6), z - 0.65, yaw, {
          x: x - side * (w * 0.5 - 4.18),
          z: z + 0.26,
        })
      } else if (crop === 'well') add(crop, x, z - 1.71, -0.43)
      else if (crop === 'falaj') add(crop, x + 1.95, z + 0.97, -2.54)
      else add(crop, x - side * (w * 0.5 - 1.43), crop === 'wash' ? z - d * 0.5 + 1.21 : z - 0.1, yaw)
    }
    for (const q of plots) if (q.near) use(q)
    // Extend the work up the road, selecting accessible plots in different valleys.
    for (const edge of [113, 228]) {
      const choices = plots.filter((q) => !q.near && q.crop !== 'cloth' && q.z <= edge && q.z > edge - 113)
      const distance = (q) => Math.min(...roads[0].map(([x, z]) => hypot(x - q.x, z - q.z)))
      choices.sort((a, b) => distance(a) - distance(b))
      if (choices.length) use(choices[0])
    }
  }
  jobs.set(i, list)
  return list
}

export function fieldAt(game) {
  const s = game.s,
    i = s.port
  if (
    i < 0 ||
    i > 11 ||
    game.dialog ||
    game.yard ||
    s.room ||
    s.wild ||
    s.skiff ||
    s.holding ||
    s.alarm ||
    game.local?.held ||
    game.jumpCount ||
    game.swimming ||
    game.fight ||
    game.motion ||
    game.swing > 0 ||
    game.roll > 0
  )
    return
  return fieldJobs(i).find((q) => {
    if (game.atBench?.field && game.atBench !== q) return false
    const p = fieldPosition(q, s)
    if (!p || p.country !== !!s.country) return false
    if (game.atBench === q) return true
    return hypot(p.x - s.x, p.z - s.z) < (p.run ? 1.95 : 2.72) && abs(p.y - s.y) < 1.16
  })
}
