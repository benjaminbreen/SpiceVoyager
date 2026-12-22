// Two faces in one plane fight for it, and the picture flickers as the camera
// moves. Every box in a building stands out from its drawn size by a few
// millimetres, a small piece further than a large one, so that trim, panels
// and beams always lie in front of the wall that carries them.
const { log2, cbrt, abs, min, max } = Math

export function proud(w, h, d, seed = 0) {
  const size = max(0.04, min(20, cbrt(abs(w * h * d))))
  // Equal pieces are told apart by their shape, then by their place.
  const own = abs(w * 12.9898 + h * 78.233 + d * 37.719 + seed * 4.1414) * 43.7585
  const out =
    0.011 * (1 - log2(size / 0.04) / 9) + (0.0016 + 0.006 * min(1, size / 6)) * (own - Math.floor(own))
  // A thin board keeps its thickness.
  return [w, h, d].map((v) => min(out, 0.0004 + abs(v) * 0.05))
}
