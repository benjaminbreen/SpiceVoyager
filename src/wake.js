// Sample the track by distance, independent of the display refresh rate.
export class KeelTrack {
  constructor() {
    this.line = new Float32Array(16)
    this.x = new Float64Array(40)
    this.z = new Float64Array(40)
    this.time = -Infinity
  }
  update(x, z, dx, dz, t, active) {
    const jump = Math.hypot(x - this.x[0], z - this.z[0])
    if (!active || t < this.time || t - this.time > 0.4 || jump > 5) {
      for (let i = 0; i < this.x.length; i++) {
        this.x[i] = x - i * dx
        this.z[i] = z - i * dz
      }
    } else if (jump >= 1) {
      const steps = Math.floor(jump)
      const vx = (x - this.x[0]) / jump,
        vz = (z - this.z[0]) / jump
      this.x.copyWithin(steps, 0)
      this.z.copyWithin(steps, 0)
      for (let i = steps - 1; i >= 0; i--) {
        this.x[i] = this.x[i + 1] + vx
        this.z[i] = this.z[i + 1] + vz
      }
    }
    this.time = t
    this.line[0] = x
    this.line[1] = z
    const fraction = Math.hypot(x - this.x[0], z - this.z[0])
    for (let i = 1; i < 8; i++) {
      const k = i * 4
      this.line[2 * i] = this.x[k] + fraction * (this.x[k - 1] - this.x[k])
      this.line[2 * i + 1] = this.z[k] + fraction * (this.z[k - 1] - this.z[k])
    }
    return this.line
  }
}
