// A shelf can share one mesh with half the street. Remember the vertex runs
// of each movable piece, including parts in other material batches. Leave the
// structure fixed and upload only the runs that actually move.
import { onStage } from './contact.js'

const { hypot, min, sin, cos, exp, abs } = Math
const fittings = new WeakMap()

export function mount(root, x, y, z, kind) {
  let set = fittings.get(root)
  if (!set) fittings.set(root, (set = { all: [], active: new Set() }))
  const piece = { x, y, z, kind, parts: [] }
  set.all.push(piece)
  return piece
}
export function recordPart(piece, bin) {
  const list = (bin.parts ??= [])
  let run = list.at(-1)
  if (!run || run.piece !== piece || run.end !== bin.p.length) {
    run = { piece, start: bin.p.length, end: bin.p.length }
    list.push(run)
    piece.parts.push(run)
  }
  run.end += 12
}

function tilt(p, amount, jump) {
  const c = cos(amount),
    s = sin(amount)
  for (const run of p.parts) {
    const { position, start, end } = run
    const a = position.array,
      src = (run.rest ??= a.slice(start, end))
    if (!amount && !jump) a.set(src, start)
    else
      for (let i = start, j = 0; i < end; i += 3, j += 3) {
        const y = src[j + 1] - p.y
        const u = (src[j] - p.x) * p.dx + (src[j + 2] - p.z) * p.dz
        const d = u * (c - 1) + y * s
        a[i] = src[j] + p.dx * d
        a[i + 1] = p.y + y * c - u * s + jump
        a[i + 2] = src[j + 2] + p.dz * d
      }
    position.addUpdateRange(start, end - start)
    position.needsUpdate = true
  }
}

export function rattle(root, g) {
  const set = fittings.get(root)
  if (!set) return
  const hits = g.contacts,
    s = g.s
  if (hits?.length && hits.at(-1) !== set.last) {
    for (let j = hits.length - 1; j >= 0; j--) {
      const h = hits[j]
      if (h === set.last || s.time - h.t > 0.25) break
      if (!onStage(s, h) || h.material === 'dust' || h.material === 'water' || h.material === 'leaf') continue
      for (const p of set.all) {
        if (abs(p.x - h.x) > 1.7 || abs(p.z - h.z) > 1.7 || p.at >= h.t) continue
        const hang = p.kind === 'hang'
        const gap = hypot(p.x - h.x, p.z - h.z)
        const range = p.kind === 'pot' ? 0.88 : hang ? 1.68 : 1.36
        if (gap >= range || abs(p.y - h.y) > (hang ? 2.25 : 1.1)) continue
        p.at = h.t
        p.force = h.strength * min(1, 1.55 * (1 - gap / range))
        p.dx = -h.nx
        p.dz = -h.nz
        set.active.add(p)
      }
    }
    set.last = hits.at(-1)
  }
  for (const p of set.active) {
    const t = s.time - p.at,
      hang = p.kind === 'hang'
    if (t < 0 || t > (hang ? 1.46 : 0.75)) {
      tilt(p, 0, 0)
      set.active.delete(p)
      continue
    }
    const kick = p.force * exp(-(hang ? 2.6 : 5.9) * t) * sin(t * ((hang ? 10 : 24) + 3 * sin(p.x * 7)))
    const angle = (hang ? -0.39 : 0.26) * kick
    tilt(p, angle, hang ? 0 : abs(angle) * (p.kind === 'pot' ? 0.23 : 0.19))
  }
}
