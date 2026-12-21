import { squalls } from '../src/squalls.js'
import { pushToSea } from '../src/coasts.js'

// Put the traveller under the middle of a full-grown squall. Squalls are
// places, so a test has to go to one. With `afloat` the clock runs on until
// one stands over open water.
export function underSquall(s, afloat = false) {
  for (let wait = 0; wait < 400; wait += 2) {
    for (const c of squalls(s)) {
      if (c.e < 1 || c.age > 50) continue
      if (afloat) {
        const q = { ...s, x: c.x, z: c.z }
        pushToSea(q)
        if (q.x !== c.x || q.z !== c.z) continue
      }
      s.x = c.x
      s.z = c.z
      return c
    }
    s.time += 2
  }
  throw new Error('No full-grown squall in sight by ' + s.time + ' s')
}
