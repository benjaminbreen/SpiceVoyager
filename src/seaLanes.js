import { entries } from './gazetteer.js'
// Intermediate pilot points keep passages out of the Indian peninsula, the
// Palk shoals, the Horn, the Malay peninsula and the interior of Sumatra.
const points = [
  ...entries.map((p) => [p.lon, p.lat]),
  [77.45, 7.15],
  [79.75, 5.2],
  [82.4, 5.5],
  [81.4, 11], // 12–15, Comorin to Coromandel
  [72, 15.45],
  [71.55, 19.66],
  [67.4, 22.87],
  [60, 23.53], // 16–19, western India
  [43.35, 12.57],
  [44.1, 12.04],
  [51.95, 12.54],
  [53.4, 10.4], // 20–23 Bab el-Mandeb, Guardafui
  [44.15, -4.41],
  [49, 3.3],
  [63, 8], //24–26
  [95, 5.97],
  [96.5, 5.95],
  [100.24, 3.07],
  [101.39, 2.34], //27–30
  [103.6, 1.15],
  [104.5, 1.21],
  [105.5, 0.53],
  [107.36, -2.55],
  [106.88, -5.42],
  [41.4, -10.87],
  [57.1, 17.2],
  [68.8, 13.7],
  [66, 19.8],
  [88, 6.3],
  [68.17, 20.3],
  [102.76, 1.44],
  [103.36, 1.08], //41–43 off Kathiawar and Johor
  [60.8, 22.18],
  [59.8, 19.25],
  [99.32, 4.62],
  [40.48, -5.3], //44–47 Ras al Hadd, Strait of Melaka and Pemba
]
const links = [
  [0, 12, 13, 14, 15, 8],
  [12, 16, 1],
  [12, 38, 16, 17, 7],
  [16, 41, 18, 2],
  [17, 41, 18, 19, 6],
  [18, 39, 38, 26, 12],
  [17, 39, 19, 44, 45, 37, 22, 21, 20, 5],
  [37, 39],
  [37, 38],
  [37, 26],
  [22, 23, 25, 24, 36, 3],
  [4, 24],
  [4, 47, 36],
  [25, 26],
  [23, 26],
  [23, 38],
  [23, 39],
  [24, 26],
  [36, 26],
  [14, 40, 27, 9],
  [15, 40],
  [27, 28, 46, 29, 30, 10, 42, 43, 31, 32, 33, 34, 35, 11],
]
const graph = points.map(() => [])
for (const row of links)
  for (let j = 1; j < row.length; j++) {
    const a = row[j - 1],
      b = row[j]
    graph[a].push(b)
    graph[b].push(a)
  }
function span([x, y], [u, v]) {
  return 60 * Math.hypot((x - u) * Math.cos(((y + v) * Math.PI) / 360), y - v)
}
const routes = new Map()
export function lane(i, j) {
  const key = i + '-' + j
  if (routes.has(key)) return routes.get(key)
  const costs = points.map(() => Infinity),
    prev = [],
    todo = new Set(graph.keys())
  costs[i] = 0
  while (todo.size) {
    const a = [...todo].reduce((a, b) => (costs[a] < costs[b] ? a : b))
    todo.delete(a)
    if (a === j) break
    for (const b of graph[a]) {
      const d = costs[a] + span(points[a], points[b])
      if (d < costs[b]) {
        prev[b] = a
        costs[b] = d
      }
    }
  }
  const path = []
  for (let k = j; k != null; k = prev[k]) path.unshift(points[k])
  const route = { path, miles: Math.round(costs[j]) }
  routes.set(key, route)
  return route
}
