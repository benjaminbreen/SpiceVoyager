import { bank, smooth } from './coasts.js'

// Shelter the strand in shallow scallops. Dry walkable ground stays fixed.
// The district mesh and the water's depth texture use this same profile.
export function sandBank(distance, x, z) {
  if (distance >= 1.1 || distance <= -6) return distance
  const drift =
    0.31 +
    0.19 * Math.sin(0.54 * x + 0.61 * z) +
    0.12 * Math.sin(1.23 * x - 0.67 * z) +
    0.09 * Math.sin(0.22 * x + 1.14 * z)
  return distance + drift * (1 - smooth(-1, 1.1, distance)) * smooth(-6, -2, distance)
}
// Height of the sand itself, on the same scale. It meets the still water near -1.
export function strandHeight(h) {
  return 1.34 + (0.32 * h - 1.03) * (1 - smooth(-1.05, 1.1, h))
}
// Distance is positive out to sea. The last crest steepens, spills and runs up the sand.
// Keep the matching shader below in world coordinates, independent of the camera grid.
export function tide(x, z, t, d, offshore) {
  const f = smooth(2, 10, d)
  if (f === 1) return offshore
  const phase =
    d * 1.37 +
    t * 1.56 +
    0.46 * Math.sin(0.72 * x + 0.42 * z + 0.41 * t) +
    0.23 * Math.sin(1.21 * z - 0.38 * x)
  const wave = Math.sin(phase)
  const wash =
    0.064 +
    0.095 * Math.sin(0.77 * t + 0.21 * x - 0.13 * z) +
    (0.16 + 0.052 * Math.cos(0.36 * t - 0.42 * z)) * (wave + 0.43 * wave * wave)
  return wash * (1 - f) + offshore * (0.18 + 0.82 * f)
}
// Direction, wave number, amplitude, angular speed, crest sharpness and
// the distance at which the grid must start filtering this frequency.
// Keep the fourth wave in phase with the sailor's crest gauge.
export const spectrum = [
  [0.69, 0.724, 0.157, 0.345, 1.14, 0.17, 104],
  [-0.91, 0.414, 0.235, 0.173, 1.43, 0.1, 79],
  [0.22, 0.975, 0.372, 0.134, 1.82, 0.15, 52],
  [0.8, 0.6, 0.69, 0.178, 1.68, 0.19, 32],
  [-0.42, 0.91, 1.15, 0.069, 2.12, 0.13, 17],
  [0.93, -0.37, 1.95, 0.032, 2.66, 0.085, 8],
]
const gl = (n) => Number(n).toFixed(6)
export const swellField = `
void train(vec2 dir,float k,float amp,float speed,float sharp,float band,float r,vec2 p,float t,inout vec3 field){
  float phase=dot(dir,p)*k-t*speed;
  float v=sin(phase);
  amp*=1.-smoothstep(band,2.1*band,r);
  field.y+=amp*(v+sharp*(2.*v*v-1.));
  field.xz+=dir*(amp*k*cos(phase)*(1.+4.*sharp*v));
}
vec3 waveField(vec2 p,float t,float r){
  vec3 field=vec3(0.);
  ${spectrum
    .map(
      ([x, z, k, a, w, h, r]) =>
        `train(vec2(${gl(x)},${gl(z)}),${gl(k)},${gl(a)},${gl(w)},${gl(h)},${gl(r)},r,p,t,field);`,
    )
    .join('\n')}
  return field;
}
float amplitude(float z,float d,float weather){
  float region=z>500.?.41:z< -500.?.77:1.;
  return region*mix(.57,1.,smoothstep(5.,25.,d))*(1.+.63*weather);
}`
export function waveHeight(x, z, t, storm = 0, coast) {
  const region = z > 500 ? 1 : z < -500 ? 2 : 0
  const d = -(coast ? sandBank(coast(x, z), x, z) : bank(region, x, z))
  const strength =
    (region === 1 ? 0.41 : region === 2 ? 0.77 : 1) * (0.57 + 0.43 * smooth(5, 25, d)) * (1 + 0.63 * storm)
  let y = 0
  for (const [dx, dz, k, amp, speed, sharp] of spectrum) {
    const v = Math.sin((dx * x + dz * z) * k - t * speed)
    y += amp * (v + sharp * (2 * v * v - 1))
  }
  return tide(x, z, t, d, y * strength)
}
export const tideShader = `
float crestPhase(vec2 p,float t,float d){
 return d*1.37+t*1.56+.46*sin(.72*p.x+.42*p.y+.41*t)+.23*sin(1.21*p.y-.38*p.x);
}
float washLevel(vec2 p,float t,float wave){
 return .064+.095*sin(.77*t+.21*p.x-.13*p.y)+(.16+.052*cos(.36*t-.42*p.y))*(wave+.43*wave*wave);
}
`
