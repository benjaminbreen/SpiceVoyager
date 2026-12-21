// A blow to the ship or the traveller: the camera shakes for a moment, the
// simulation holds for a few frames, and a controller or phone rumbles.
// Settings can halve it or turn it off, and it stays off for anyone whose
// system asks for reduced motion until they choose otherwise.
export const impact = { shake: 0, hold: 0, punch: 0, level: 1 }
export const shakeLevels = { Full: 1, Gentle: 0.5, Off: 0 }

export function jolt(power, { hold = 0, punch = 0, rumble = power } = {}) {
  const k = impact.level
  if (!k) return
  impact.shake = Math.min(1.3, Math.max(impact.shake, power * k))
  impact.hold = Math.max(impact.hold, hold * k)
  impact.punch = Math.min(1, Math.max(impact.punch, punch * k))
  if (rumble > 0.15) buzz(Math.min(1, rumble * k))
}
function buzz(strength) {
  try {
    for (const pad of navigator.getGamepads?.() || [])
      pad?.vibrationActuator?.playEffect?.('dual-rumble', {
        duration: 90 + 160 * strength,
        strongMagnitude: strength,
        weakMagnitude: 0.5 * strength,
      })
    if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(Math.round(18 + 40 * strength))
  } catch {
    // A browser may refuse vibration before the first tap. Nothing depends on it.
  }
}
// Seconds of simulation to withhold this frame.
export function stall(dt) {
  const wait = Math.min(impact.hold, dt)
  impact.hold -= wait
  return wait
}
export function settle(dt) {
  impact.shake = Math.max(0, impact.shake - dt * (1.7 + 1.8 * impact.shake))
  impact.punch = Math.max(0, impact.punch - dt * 3.2)
}
// Call after the camera has been aimed.
export function sway(cam, t) {
  const k = impact.shake * impact.shake
  if (k <= 0) return
  cam.position.x += 0.13 * k * Math.sin(t * 43)
  cam.position.y += 0.1 * k * Math.sin(t * 57 + 1.3)
  cam.rotateZ(0.014 * k * Math.sin(t * 37 + 0.6))
  cam.rotateX(0.008 * k * Math.sin(t * 49))
}
