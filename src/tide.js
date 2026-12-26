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
// No swell runs in endless straight lines. Each train bends along its crests and
// comes in groups, higher and lower. The hulls, the swimmers and the shader all
// read the same bend, so a ship still sits in the water that is drawn.
const BEND = 0.95
const GROUP = 0.42
const winding = spectrum.map(([dx, dz, k], j) => {
  const along = k * (0.075 + 0.013 * j),
    across = k * (0.21 + 0.024 * ((j * 3) % 5))
  return {
    // Across the wind for the bend, mostly along it for the groups.
    b: [-dz * across + dx * along, dx * across + dz * along, 1.7 * j],
    g: [dx * k * 0.17 - dz * k * 0.11, dz * k * 0.17 + dx * k * 0.11, 2.3 * j + 0.6],
  }
})
// Where one train stands at a place and time. Its sine is 1 on the crest.
export function crestOf(j, x, z, t) {
  const [dx, dz, k, , speed] = spectrum[j],
    { b } = winding[j]
  return (dx * x + dz * z) * k - t * speed + BEND * Math.sin(b[0] * x + b[1] * z + b[2])
}
const gl = (n) => Number(n).toFixed(6)
// One great sea among the others, in a storm: a long crest at `at` that runs the
// way `way` points, steep in front and easy behind. `high` is 0 when there is none.
export const greatSea = { at: { x: 0, z: 0 }, way: { x: 0, z: 1 }, high: 0 }
const FRONT = 6.4,
  BACK = 11,
  LONG = 34
const crestAt = (x, z) => {
  const { at, way, high } = greatSea
  if (!high) return 0
  const dx = x - at.x,
    dz = z - at.z,
    along = dx * way.z - dz * way.x,
    // The ends of the crest lag behind the middle.
    a = dx * way.x + dz * way.z + along * along * 0.006,
    w = a > 0 ? FRONT : BACK
  return high * Math.exp(-(a * a) / (w * w) - (along * along) / (LONG * LONG))
}
export const swellField = `
void train(vec2 dir,float k,float amp,float speed,float sharp,float band,vec3 bend,vec3 group,float r,vec2 p,float t,inout vec3 field){
  float turn=dot(bend.xy,p)+bend.z;
  float phase=dot(dir,p)*k-t*speed+${gl(BEND)}*sin(turn);
  float v=sin(phase);
  amp*=(1.-smoothstep(band,2.1*band,r))*(1.+${gl(GROUP)}*sin(dot(group.xy,p)+group.z-t*speed*.13));
  field.y+=amp*(v+sharp*(2.*v*v-1.));
  field.xz+=(dir*k+bend.xy*(${gl(BEND)}*cos(turn)))*(amp*cos(phase)*(1.+4.*sharp*v));
}
vec3 waveField(vec2 p,float t,float r){
  vec3 field=vec3(0.);
  ${spectrum
    .map(
      ([x, z, k, a, w, h, r], j) =>
        `train(vec2(${gl(x)},${gl(z)}),${gl(k)},${gl(a)},${gl(w)},${gl(h)},${gl(r)},vec3(${winding[j].b.map(gl)}),vec3(${winding[j].g.map(gl)}),r,p,t,field);`,
    )
    .join('\n')}
  return field;
}
uniform vec4 greatSea;uniform float greatHigh;
// Its slope and height, and in w how close to the crest this is.
vec4 greatField(vec2 p){
  if(greatHigh<=0.)return vec4(0.);
  vec2 d=p-greatSea.xy,way=greatSea.zw,side=vec2(way.y,-way.x);
  float along=dot(d,side),a=dot(d,way)+along*along*.006,w=a>0.?${gl(FRONT)}:${gl(BACK)};
  float y=greatHigh*exp(-a*a/(w*w)-along*along/${gl(LONG * LONG)});
  vec2 slope=y*(-2.*a/(w*w)*(way+side*along*.012)-2.*along/${gl(LONG * LONG)}*side);
  return vec4(slope.x,y,slope.y,exp(-pow((a-.5)/1.5,2.))*exp(-along*along/${gl((LONG * LONG) / 2)}));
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
  for (let j = 0; j < spectrum.length; j++) {
    const [, , , amp, speed, sharp] = spectrum[j],
      { g } = winding[j]
    const v = Math.sin(crestOf(j, x, z, t))
    y +=
      amp *
      (1 + GROUP * Math.sin(g[0] * x + g[1] * z + g[2] - t * speed * 0.13)) *
      (v + sharp * (2 * v * v - 1))
  }
  return tide(x, z, t, d, y * strength + crestAt(x, z))
}
export const tideShader = `
float crestPhase(vec2 p,float t,float d){
 return d*1.37+t*1.56+.46*sin(.72*p.x+.42*p.y+.41*t)+.23*sin(1.21*p.y-.38*p.x);
}
float washLevel(vec2 p,float t,float wave){
 return .064+.095*sin(.77*t+.21*p.x-.13*p.y)+(.16+.052*cos(.36*t-.42*p.y))*(wave+.43*wave*wave);
}
`
