import { site } from './coasts.js'
import { surfaceHeight } from './habitat.js'

// Each counter sits beside a market approach. The first three pairs are
// distances inland and across the local trail. The rest use town coordinates.
const town = [
  [7.1, -2.62, 0.17, 'salt', 'Meena', 5],
  [6.73, -0.58, 0.09, 'rice', 'Joaquim', 4],
  [10.63, -6.83, 1.15, 'cloth', 'Yusuf', 6],
  [14.18, 4.58, -1.65, 'orange', 'Salim', 4],
  [1.35, 5.91, 2.74, 'orange', 'Saida', 5],
  [8.71, 3.46, -1.42, 'dates', 'Hassan', 6],
  [8.53, 3.7, -1.91, 'dates', 'Mariam', 5],
  [8.42, 4.09, -1.86, 'cloth', 'Champa', 5],
  [6.48, 4.27, -1.91, 'cloth', 'Kannan', 6],
  [13.82, 5.27, -1.88, 'grain', 'Aisyah', 5],
  [14.44, 3.85, -1.68, 'banana', 'Ismail', 4],
  [8.42, 3.41, -1.66, 'cane', 'Sari', 5],
]
// Places along the country drove roads, outside the grazing pens.
const countryRoad = {
  4: [-9.48, 10.93, 2.5, 'millet', 'Bakari', 6],
  5: [0.01, 10.96, 1.76, 'grain', 'Amina', 5],
  6: [5.25, 16.36, 1.96, 'dates', 'Ali', 6],
  10: [-12.36, 16.91, -2.27, 'banana', 'Fatimah', 5],
}
const cache = new Map()
export function stands(i, country = false) {
  const key = i * 2 + Number(country)
  if (cache.has(key)) return cache.get(key)
  const row = country ? countryRoad[i] : town[i]
  const list = []
  if (row) {
    const [u, v, yaw, cargo, seller, model] = row
    const { x, z } = i < 3 ? site(i, u, v) : { x: u, z: v }
    const y = surfaceHeight(i, x, z, country)
    list.push({ x, y, z, yaw, width: 1.64, depth: 0.76, height: 0.72, cargo, seller, model })
  }
  cache.set(key, list)
  return list
}
