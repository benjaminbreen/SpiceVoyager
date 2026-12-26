// The piece on the Examine page as a solid thing. It can be turned over and
// looked at closely, and it carries what each trial has done to it. It is
// made from the same record as the drawing in pieceArt.js, which stays as the
// small picture elsewhere and as the fallback where WebGL is missing.
import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { pieceLook } from './pieceArt.js'
import { relicModel } from './relicArt.js'

const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0)
const V = (x, y, z) => new T.Vector3(x, y, z)
const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
const ease = (t) => t * t * (3 - 2 * t)
const step = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1))
const seeded = (n) => () => {
  n = (n + 0x6d2b79f5) | 0
  let t = Math.imul(n ^ (n >>> 15), 1 | n)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
// Smooth noise in space, for the lumps of a stone. 0 to 1.
function field(seed) {
  const h = (x, y, z) => {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ seed
    n = Math.imul(n ^ (n >>> 13), 1103515245)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
  }
  const mix = (a, b, t) => a + (b - a) * t
  const one = (x, y, z) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z)
    const u = ease(x - i),
      v = ease(y - j),
      w = ease(z - k)
    return mix(
      mix(mix(h(i, j, k), h(i + 1, j, k), u), mix(h(i, j + 1, k), h(i + 1, j + 1, k), u), v),
      mix(mix(h(i, j, k + 1), h(i + 1, j, k + 1), u), mix(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v),
      w,
    )
  }
  return (x, y, z, octaves = 4) => {
    let a = 0.5,
      sum = 0
    for (let o = 0; o < octaves; o++) {
      sum += a * one(x, y, z)
      x = x * 2.03 + 7.1
      y = y * 2.03 + 3.7
      z = z * 2.03 + 5.3
      a *= 0.5
    }
    return sum
  }
}

// How far the surface stands from the middle in each direction.
function form(look) {
  const r = seeded(look.seed),
    n = field(look.seed | 0)
  const ball = (a, b, c) => (x, y, z) => 1 / Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2)
  const mark = look.mark
  // The hot iron goes into a false stone and leaves a pit with a raised lip.
  const pit = (x, y, z) => {
    if (look.burn !== 'fried') return 0
    const d = Math.hypot(x - mark.x, y - mark.y, z - mark.z)
    return -0.085 * step(0.2, 0.05, d) + 0.022 * step(0.34, 0.2, d) * step(0.1, 0.2, d)
  }
  if (look.kind === 'bezoar') {
    const e = ball(1, 0.7 + 0.1 * r(), 0.8 + 0.1 * r()),
      lean = 0.07 * (r() - 0.5)
    return (x, y, z) =>
      e(x, y, z) *
      (1 +
        0.11 * (n(x * 1.3, y * 1.3, z * 1.3, 3) - 0.47) +
        lean * x * y +
        (look.shed ? 0.03 * (n(x * 7, y * 7, z * 7, 3) - 0.47) : 0) +
        pit(x, y, z))
  }
  if (look.kind === 'pearl') {
    if (look.shape === 'round') return () => 1
    if (look.shape === 'off-round') {
      const e = ball(1, 0.9, 0.97)
      return (x, y, z) => e(x, y, z) * (1 + 0.02 * (n(x * 1.2, y * 1.2, z * 1.2, 2) - 0.37))
    }
    const e = ball(1, 0.84, 0.9),
      a = r() * 6.28,
      lobe = V(Math.cos(a), 0.5 - r(), Math.sin(a)).normalize()
    return (x, y, z) =>
      e(x, y, z) *
      (1 +
        0.2 * (n(x * 1.15, y * 1.15, z * 1.15, 2) - 0.37) +
        0.16 * step(0.45, 1, x * lobe.x + y * lobe.y + z * lobe.z))
  }
  if (look.kind === 'ambergris') {
    const e = ball(1, 0.6 + 0.12 * r(), 0.74 + 0.12 * r())
    return (x, y, z) => {
      const ridge = 1 - Math.abs(2 * n(x * 2.6 + 9, y * 2.6, z * 2.6, 3) - 0.94)
      return (
        e(x, y, z) *
        (1 +
          0.42 * (n(x * 1.2, y * 1.2, z * 1.2, 4) - 0.47) +
          0.13 * (n(x * 3.4 + 4, y * 3.4, z * 3.4, 3) - 0.47) +
          0.06 * ridge)
      )
    }
  }
  if (look.kind === 'camphor') {
    const e = ball(0.96, 0.76 + 0.12 * r(), 0.86 + 0.1 * r())
    return (x, y, z) => {
      const f1 = Math.max(Math.abs(x), Math.abs(y) * 1.15, Math.abs(z) * 1.05)
      const f2 = (Math.abs(x + z) + Math.abs(y)) * 0.68
      const facet = 1 / Math.max(0.72, Math.max(f1, f2))
      return e(x, y, z) * (0.72 + 0.28 * facet) * (1 + 0.08 * (n(x * 2.4, y * 2.4, z * 2.4, 2) - 0.5))
    }
  }
  if (look.kind === 'musk') {
    const e = ball(1.06, 0.56 + 0.08 * r(), 0.86 + 0.08 * r())
    return (x, y, z) => {
      const seam = 0.045 * Math.exp(-((y * 6) ** 2))
      return e(x, y, z) * (1 + seam + 0.14 * (n(x * 2.2, y * 2.2, z * 2.2, 3) - 0.48))
    }
  }
  if (look.kind === 'dragonsblood') {
    const e = ball(0.86, 0.96 + 0.08 * r(), 0.82 + 0.08 * r())
    return (x, y, z) => {
      const taper = 1 - 0.18 * clamp(y, 0, 1)
      const chip = look.fractured ? -0.18 * step(0.45, 0.82, x * 0.7 + y * 0.5 + z * 0.5) : 0
      return e(x, y, z) * taper * (1 + 0.15 * (n(x * 1.8, y * 1.8, z * 1.8, 3) - 0.48) + chip + pit(x, y, z))
    }
  }
  if (look.kind === 'saffron') {
    const e = ball(1.08, 0.46 + 0.08 * r(), 0.94 + 0.08 * r())
    return (x, y, z) =>
      e(x, y, z) *
      (1 + 0.2 * (n(x * 2.8, y * 2.8, z * 2.8, 4) - 0.48) + 0.08 * (n(x * 8, y * 8, z * 8, 2) - 0.5))
  }
  if (look.kind === 'benzoin') {
    const e = ball(1.04, 0.64 + 0.1 * r(), 0.88 + 0.08 * r())
    return (x, y, z) => {
      const chip = look.fractured ? -0.16 * step(0.45, 0.82, x * 0.7 + y * 0.5 + z * 0.5) : 0
      return e(x, y, z) * (1 + 0.24 * (n(x * 1.7, y * 1.7, z * 1.7, 3) - 0.48) + chip + pit(x, y, z))
    }
  }
  // What the water leaves of a stone that was paste throughout: a slumped heap.
  const e = ball(1.2, 0.34, 1.05)
  return (x, y, z) =>
    e(x, y, z) * (1 + 0.3 * (n(x * 2.1, y * 2.1, z * 2.1, 4) - 0.47)) * (y < 0 ? 1 - 0.55 * y * y : 1)
}
function solid(radius, scale) {
  const g = new T.SphereGeometry(1, 160, 104)
  const pos = g.attributes.position,
    nor = g.attributes.normal
  const d = V(),
    a = V(),
    b = V(),
    c = V(),
    t1 = V(),
    t2 = V()
  const at = (v, out) => {
    out.copy(v).normalize()
    return out.multiplyScalar(radius(out.x, out.y, out.z) * scale)
  }
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize()
    t1.crossVectors(d, Math.abs(d.y) < 0.9 ? Y : X).normalize()
    t2.crossVectors(d, t1)
    at(d, a)
    at(b.copy(d).addScaledVector(t1, 0.012), b)
    at(c.copy(d).addScaledVector(t2, 0.012), c)
    pos.setXYZ(i, a.x, a.y, a.z)
    b.sub(a)
    c.sub(a)
    b.cross(c).normalize()
    if (b.dot(d) < 0) b.negate()
    nor.setXYZ(i, b.x, b.y, b.z)
  }
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

const noise = `
varying vec3 vP;
uniform float uSeed, uMarkR, uMarkKind, uMarkOn, uShed, uFog, uWet, uVein, uGlow, uBump;
uniform vec3 uC0, uC1, uC2, uMark, uFogAt;
float pRough = .5, pCoat = 1., pHigh = 0.;
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fall(float hi, float lo, float x){ return 1. - smoothstep(lo, hi, x); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
vec3 pBump(vec3 n, float h, float k){
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec3 r1 = cross(dy, n), r2 = cross(n, dx);
  float det = dot(dx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - k * g);
}`
// Colour, polish and grain are worked out point by point, so they stay sharp
// however close the eye comes. Colours written here are in linear light and
// so look darker than the same numbers would in a style sheet.
const paint = `
{
  vec3 p = vP + uSeed;
  vec3 col;
  #if KIND == 0
    // A bezoar: close-grained and polished, built up in coats that show
    // faintly where the surface cuts across them.
    float mott = fbm(p * 2.1), fine = fbm(p * 9.);
    col = mix(uC1, uC0, smoothstep(.3, .78, mott));
    col = mix(col, uC2, .5 * fall(.56, .28, fbm(p * 4.3 + 5.)));
    float shell = length(vP * vec3(1., 1.32, 1.16)) + .07 * fbm(p * 3.);
    float band = .5 + .5 * sin(shell * 58.);
    col *= 1. - .13 * smoothstep(.7, 1., band);
    float pit = smoothstep(.8, .9, n3(p * 74.)) * smoothstep(.45, .7, fbm(p * 6. + 3.));
    col *= 1. - .22 * pit;
    col *= .86 + .28 * fine;
    pRough = .2 + .2 * fine + .35 * pit;
    pHigh = -.12 * pit + .06 * fine + .02 * band;
    if (uShed > .5) {
      // Scraps of the false coat still cling where the water left them.
      float film = smoothstep(.6, .66, fbm(p * 4.1 + 9.)) * (.6 + .4 * n3(p * 40.));
      col = mix(col * vec3(.8, .78, .7), vec3(.44, .38, .22), film * .85);
      pRough = mix(.55 + .25 * fine, .95, film);
      pCoat = .06 * (1. - film);
      pHigh += .4 * film + .2 * fbm(p * 15.);
    }
  #elif KIND == 1
    // A pearl: nacre laid down in fine lines round the axis it grew on.
    float lines = fbm(vec3(p.x * 2., p.y * 28., p.z * 2.)), cloud = fbm(p * 1.5);
    col = mix(uC1, uC0, smoothstep(.25, .8, cloud));
    col *= .95 + .1 * lines;
    pRough = .16 + .1 * lines;
    pHigh = .03 * lines + .02 * fbm(p * 5.);
  #elif KIND == 2
    // Ambergris: a waxy lump, mottled, with a pale crust, pores, and the
    // white and grey veins Orta calls the best.
    float blot = fbm(p * 1.7), grain = fbm(p * 14.), fine = n3(p * 90.);
    col = mix(uC1, uC0, smoothstep(.34, .68, blot));
    col = mix(col, uC2, .7 * fall(.52, .3, fbm(p * 2.9 + 4.)));
    float pale = fall(.05, 0., abs(fbm(p * 1.4 + 2.) - .5));
    float dark = fall(.035, 0., abs(fbm(p * 2.1 + 8.) - .5));
    col = mix(col, vec3(.5, .48, .41), pale * uVein);
    col = mix(col, vec3(.05, .045, .04), dark * uVein * .5);
    float crust = smoothstep(.52, .72, fbm(p * 5.3 + 1.)) * (.5 + .5 * fine);
    col = mix(col, col * 1.45 + .06, crust * .6);
    float pore = smoothstep(.83, .9, n3(p * 52.)) * smoothstep(.4, .6, fbm(p * 3.7 + 6.));
    col *= 1. - .55 * pore;
    col *= .8 + .4 * grain;
    pRough = .6 + .28 * grain + .1 * crust;
    pHigh = -.25 * pore + .24 * grain + .07 * fine + .5 * blot;
    pCoat = (1. - pore) * (1. - crust);
  #elif KIND == 4
    // Bornean camphor: crisp frosty translucent crystal flakes.
    float flake = fbm(p * 3.6), spark = smoothstep(.78, .92, n3(p * 65.));
    col = mix(uC1, uC0, smoothstep(.25, .75, flake));
    col = mix(col, vec3(.98, 1., 1.), spark * .45);
    pRough = .14 + .26 * (1. - flake);
    pHigh = .16 * flake + .08 * spark;
    pCoat = .9;
  #elif KIND == 5
    // Tibetan musk pod: dark fibrous leather and fine tufted fur.
    float fur = fbm(vec3(p.x * 14., p.y * 4., p.z * 14.)), grain = fbm(p * 5.);
    col = mix(uC1, uC0, smoothstep(.25, .8, grain));
    col = mix(col, uC2, .45 * smoothstep(.5, .9, fur));
    pRough = .82 + .15 * fur;
    pHigh = .22 * fur + .12 * grain;
    pCoat = .08;
  #elif KIND == 6
    // Socotra dragon's blood: glossy lacquered ruby resin.
    float depth = fbm(p * 2.6), fine = fbm(p * 11.);
    col = mix(uC1, uC0, smoothstep(.28, .76, depth));
    col = mix(col, uC2, .4 * fall(.48, .22, fine));
    float brk = smoothstep(.52, .68, dot(normalize(vP), normalize(vec3(.7, .5, .5)))) * uShed;
    col = mix(col, uVein > .5 ? vec3(.58, .36, .16) : vec3(.85, .06, .09), brk * .88);
    pRough = mix(.16 + .12 * fine, uVein > .5 ? .88 : .08, brk);
    pHigh = .08 * fine + .18 * brk;
    pCoat = mix(.92, uVein > .5 ? .1 : 1., brk);
  #elif KIND == 7
    // Kashmiri saffron: matted crimson & vermilion crocus threads.
    float strand = abs(sin(p.x * 38. + fbm(p * 9.) * 6.28)) * abs(cos(p.z * 32. + fbm(p * 7.) * 5.));
    col = mix(uC1, uC0, smoothstep(.2, .8, strand));
    col = mix(col, uC2, .4 * smoothstep(.65, .95, n3(p * 34.)));
    pRough = .72 + .22 * strand;
    pHigh = .35 * strand;
    pCoat = .12;
  #elif KIND == 8
    // Sumatran almond benzoin: warm amber resin marbled with pale almond tears.
    float res = fbm(p * 2.5), tear = smoothstep(.66, .74, fbm(p * 5.6 + 3.)) * uGlow;
    col = mix(uC1, uC0, smoothstep(.28, .74, res));
    col = mix(col, vec3(.82, .74, .56), tear * .88);
    float brk = smoothstep(.52, .68, dot(normalize(vP), normalize(vec3(.7, .5, .5)))) * uShed;
    col = mix(col, uVein > .5 ? vec3(.14, .09, .06) : vec3(.86, .76, .54), brk * .82);
    pRough = mix(.28 + .2 * res, uVein > .5 ? .92 : .18, brk);
    pHigh = .14 * res + .12 * tear + .22 * brk;
    pCoat = mix(.65, uVein > .5 ? .08 : .9, brk);
  #else
    // Wet paste.
    float lump = fbm(p * 4.);
    col = mix(uC1, uC0, lump);
    pRough = .3 + .3 * lump;
    pHigh = .35 * lump + .12 * fbm(p * 17.);
  #endif
  if (uMarkKind > .5) {
    float md = distance(normalize(vP), uMark) + .3 * uMarkR * (fbm(vP * 13.) - .47);
    if (uMarkKind < 2.5) {
      // The iron. A sound stone is only scorched. A false one fries.
      float halo = uMarkOn * fall(uMarkR * 2.2, uMarkR * .8, md);
      float burnt = uMarkOn * fall(uMarkR * 1.05, uMarkR * .45, md);
      col = mix(col, col * vec3(.4, .27, .17), halo * .85);
      col = mix(col, vec3(.03, .022, .018), burnt * .96);
      if (uMarkKind > 1.5) {
        float blister = fbm(vP * 46.);
        pRough = mix(pRough, .14 + .3 * blister, burnt);
        pHigh += burnt * 1.6 * blister;
        pCoat = mix(pCoat, 1., burnt);
      } else {
        pRough = mix(pRough, .88, burnt);
        pCoat *= 1. - burnt;
      }
      col *= 1. - uMarkOn * fall(uMarkR * .22, uMarkR * .1, md);
    } else {
      // The pin. Oil wells up from true ambergris. Gypsum gives a dry white dust.
      float hole = uMarkOn * fall(uMarkR * .5, uMarkR * .26, md);
      if (uMarkKind > 3.5) {
        float dust = uMarkOn * fall(uMarkR * 3.4, uMarkR * .7, md) * (.5 + .5 * n3(vP * 70.));
        col = mix(col, vec3(.8, .78, .72), dust * .85);
        pRough = mix(pRough, .97, dust);
        pCoat *= 1. - dust;
      } else {
        float wet = uMarkOn * fall(uMarkR * 3.2, uMarkR * .8, md);
        col *= 1. - .4 * wet;
        pRough = mix(pRough, .1, wet);
        pCoat = mix(pCoat, 1., wet);
      }
      col = mix(col, vec3(.015, .012, .01), hole);
    }
  }
  if (uWet > 0.) {
    // Just out of the water.
    col *= 1. - .25 * uWet;
    pRough = mix(pRough, .05, uWet);
    pCoat = mix(pCoat, 1., uWet);
  }
  if (uFog > 0.) {
    // Breath on a cold polished stone.
    float mist = uFog * fall(.95, .15, distance(normalize(vP), uFogAt) + .2 * (fbm(vP * 6.) - .5));
    col = mix(col, vec3(.6, .63, .66), mist * .45);
    pRough = mix(pRough, 1., mist);
    pCoat *= 1. - mist;
  }
  diffuseColor.rgb = col;
}`
// A pearl's orient: rose toward the eye, green toward the edge, and a darker
// body round the rim. This is what makes it read as nacre and not as glaze.
const orient = `
normal = pBump(normal, pHigh, uBump);
#if KIND == 1
{
  float away = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
  vec3 over = mix(vec3(1., .8, .86), vec3(.74, 1., .93), smoothstep(.2, .9, away));
  diffuseColor.rgb *= mix(vec3(1.), over, uGlow) * (1. - .55 * pow(away, 2.));
  // Light that has gone through the nacre shows on the side away from the lamp.
  float through = pow(clamp(dot(normal, normalize(vec3(.5, -.62, .6))), 0., 1.), 3.);
  totalEmissiveRadiance += uGlow * .16 * through * uC0;
}
#endif`
const hex = (c) => new T.Color(c)
const between = (a, b, t) => hex(a).lerp(hex(b), t)
// The same palettes as the drawing: light, middle, shade.
const stoneHues = [
  ['#cdbd74', '#8d7f41', '#463d1f'],
  ['#c4a56b', '#86663a', '#42301c'],
  ['#b9bf7c', '#74783f', '#373a1d'],
]
const waxHues = {
  'pale grey': ['#ebe6d8', '#bfb9a8', '#847f72'],
  veined: ['#d9d3c3', '#a69f8f', '#6c675d'],
  black: ['#685c52', '#3c342e', '#1b1715'],
}
function skin(look) {
  const kind = [
    'bezoar',
    'pearl',
    'ambergris',
    'paste',
    'camphor',
    'musk',
    'dragonsblood',
    'saffron',
    'benzoin',
  ].indexOf(look.kind)
  const u = {
    uSeed: { value: (look.seed % 977) / 31 },
    uC0: { value: hex('#fff') },
    uC1: { value: hex('#fff') },
    uC2: { value: hex('#000') },
    uMark: { value: look.mark.clone() },
    uMarkR: { value: 0.1 },
    uMarkKind: { value: 0 },
    uMarkOn: { value: 1 },
    uShed: { value: look.shed ? 1 : 0 },
    uFog: { value: 0 },
    uFogAt: { value: V(0, 0, 1) },
    uWet: { value: 0 },
    uVein: { value: 0 },
    uGlow: { value: 0 },
    uBump: { value: 0.012 },
  }
  const m = new T.MeshPhysicalMaterial({ roughness: 0.4, metalness: 0 })
  if (look.kind === 'bezoar') {
    const h = stoneHues[look.tone < 0.4 ? 0 : look.tone < 0.75 ? 1 : 2]
    u.uC0.value = between(h[1], h[0], 0.18)
    u.uC1.value = between(h[1], h[2], 0.35)
    u.uC2.value = between(h[1], h[2], 0.85)
    m.clearcoat = 0.85
    m.clearcoatRoughness = 0.1
    if (look.burn) {
      u.uMarkKind.value = look.burn === 'fried' ? 2 : 1
      u.uMarkR.value = look.burn === 'fried' ? 0.17 : 0.15
    }
  } else if (look.kind === 'pearl') {
    const yellow = look.water === 'yellowish'
    u.uC0.value = hex(look.veiled ? '#a9a49b' : yellow ? '#e6d59c' : '#dedad4')
    u.uC1.value = hex(look.veiled ? '#96918a' : yellow ? '#c4a966' : '#c2bab4')
    u.uGlow.value = look.veiled ? 0.12 : 0.8
    u.uBump.value = 0.004
    m.clearcoat = 1
    m.clearcoatRoughness = look.veiled ? 0.34 : 0.04
    m.iridescence = look.veiled ? 0 : 1
    m.iridescenceIOR = 1.6
    m.iridescenceThicknessRange = [260, 420]
    m.sheen = look.veiled ? 0 : 0.5
    m.sheenColor = hex(yellow ? '#ffe2a6' : '#ffd0de')
    m.sheenRoughness = 0.3
    m.envMapIntensity = look.veiled ? 0.5 : 1.7
  } else if (look.kind === 'ambergris') {
    const h = waxHues[look.colour]
    u.uC0.value = between(h[1], h[2], 0.3)
    u.uC1.value = between(h[1], h[2], 0.68)
    u.uC2.value = between(h[2], '#000', 0.25)
    u.uVein.value = { veined: 1, 'pale grey': 0.4, black: 0.25 }[look.colour]
    u.uBump.value = 0.02
    m.clearcoat = 0.16
    m.clearcoatRoughness = 0.5
    m.sheen = 0.25
    m.sheenColor = hex('#8d877a')
    m.sheenRoughness = 0.6
    if (look.pin) {
      u.uMarkKind.value = look.pin === 'dust' ? 4 : 3
      u.uMarkR.value = 0.035
    }
  } else if (look.kind === 'camphor') {
    const h = {
      crystal: ['#eef8fb', '#c6e3ec', '#82aebd'],
      cloudy: ['#e8ece9', '#bcc8c4', '#7e8f8b'],
      yellowed: ['#f2e4bd', '#cbb47a', '#8c7849'],
    }[look.clarity || 'crystal']
    u.uC0.value = hex(look.veiled ? '#9ea8ac' : h[0])
    u.uC1.value = hex(look.veiled ? '#7c868a' : h[1])
    u.uC2.value = hex(h[2])
    u.uBump.value = 0.015
    m.clearcoat = look.veiled ? 0.25 : 0.9
    m.clearcoatRoughness = 0.08
    m.sheen = 0.4
    m.sheenColor = hex('#ffffff')
  } else if (look.kind === 'musk') {
    u.uC0.value = hex('#6f4731')
    u.uC1.value = hex('#422719')
    u.uC2.value = hex('#21120b')
    u.uBump.value = 0.024
    m.clearcoat = 0.08
    if (look.pin) {
      u.uMarkKind.value = look.pin === 'lead' ? 4 : 3
      u.uMarkR.value = 0.04
    }
  } else if (look.kind === 'dragonsblood') {
    u.uC0.value = hex('#c9232d')
    u.uC1.value = hex('#750e15')
    u.uC2.value = hex('#330408')
    u.uShed.value = look.fractured ? 1 : 0
    u.uVein.value = look.fractured === 'bad' ? 1 : 0
    u.uBump.value = 0.016
    m.clearcoat = 0.92
    m.clearcoatRoughness = 0.08
    if (look.burn) {
      u.uMarkKind.value = look.burn === 'fried' ? 2 : 1
      u.uMarkR.value = look.burn === 'fried' ? 0.17 : 0.14
    }
  } else if (look.kind === 'saffron') {
    u.uC0.value = hex(look.grade === 'pale' ? '#e36f2c' : '#c9231f')
    u.uC1.value = hex('#7d1410')
    u.uC2.value = hex('#f29e2e')
    u.uBump.value = 0.028
    m.clearcoat = 0.1
    m.sheen = 0.45
    m.sheenColor = hex('#ff7b3b')
  } else if (look.kind === 'benzoin') {
    u.uC0.value = hex('#8f592c')
    u.uC1.value = hex('#522c14')
    u.uC2.value = hex('#241106')
    u.uGlow.value = look.grade === 'almond' ? 1 : 0.18
    u.uShed.value = look.fractured ? 1 : 0
    u.uVein.value = look.fractured === 'bad' ? 1 : 0
    u.uBump.value = 0.018
    m.clearcoat = 0.65
    m.clearcoatRoughness = 0.22
    if (look.burn) {
      u.uMarkKind.value = look.burn === 'fried' ? 2 : 1
      u.uMarkR.value = look.burn === 'fried' ? 0.17 : 0.14
    }
  } else {
    u.uC0.value = hex('#cbbf98')
    u.uC1.value = hex('#8d835f')
    u.uBump.value = 0.02
    m.clearcoat = 0.6
    m.clearcoatRoughness = 0.22
  }
  m.defines = { ...m.defines, KIND: kind }
  m.customProgramCacheKey = () => 'piece' + kind
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + noise)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + paint)
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = pRough;',
      )
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + orient)
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= pCoat;\n#endif',
      )
  }
  m.userData.u = u
  return m
}

// A soft round patch: dark under the piece, pale for smoke.
function patch(tone, strength) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d'),
    g = x.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, `rgba(${tone},${strength})`)
  g.addColorStop(0.55, `rgba(${tone},${strength * 0.3})`)
  g.addColorStop(1, `rgba(${tone},0)`)
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
// A thin round bar from one point to another.
function rod(a, b, r, material, r2 = r) {
  const m = new T.Mesh(new T.CylinderGeometry(r2, r, a.distanceTo(b), 10), material)
  m.position.copy(a).add(b).multiplyScalar(0.5)
  m.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize())
  m.castShadow = true
  return m
}
// A pool of spilt water with an uneven edge, lying on the cloth.
function pool(seed, size, y, colour, opacity) {
  const g = new T.CircleGeometry(size, 48),
    p = g.attributes.position,
    n = field(seed | 0)
  for (let i = 1; i < p.count; i++) {
    const k = 0.78 + 0.5 * n(p.getX(i) * 1.4, p.getY(i) * 1.4, 0, 2)
    p.setXY(i, p.getX(i) * k, p.getY(i) * k)
  }
  const m = new T.Mesh(
    g,
    new T.MeshPhysicalMaterial({ color: colour, roughness: 0.04, transparent: true, opacity }),
  )
  m.rotation.x = -Math.PI / 2
  m.position.y = y
  return m
}

// The piece's own shape is kept from one showing to the next. See `build`.
const lose = (o) =>
  o.traverse((x) => {
    if (!x.geometry?.userData.kept) x.geometry?.dispose()
    for (const m of [x.material ?? []].flat()) {
      m.map?.dispose()
      m.dispose()
    }
  })
const empty = (group, keep) => {
  for (const o of group.children.filter((x) => x !== keep)) {
    group.remove(o)
    lose(o)
  }
}
// Where the iron or the pin went in: on the upper side facing the eye.
const spot = (seed) => {
  const r = seeded(seed ^ 0x51ed)
  return V(-0.25 - 0.3 * r(), 0.45 + 0.2 * r(), 0.75).normalize()
}

// A hand balance. The weights make up what the piece was sold as, so a piece
// sold above its weight leaves the beam hanging to their side.
function balance(st, body, reach, short) {
  const brass = new T.MeshStandardMaterial({
    color: '#b48a3a',
    metalness: 1,
    roughness: 0.34,
    side: T.DoubleSide,
  })
  const cord = new T.MeshStandardMaterial({ color: '#8a7650', roughness: 0.9 })
  const set = new T.Group(),
    beam = new T.Group()
  const high = 0.66,
    arm = 0.72,
    drop = 0.8
  beam.position.y = high
  const tongue = new T.Mesh(new T.ConeGeometry(0.014, 0.24, 8), brass)
  tongue.position.y = 0.12
  beam.add(rod(V(-arm - 0.03, 0, 0), V(arm + 0.03, 0, 0), 0.013, brass), tongue)
  const ring = new T.Mesh(new T.TorusGeometry(0.045, 0.009, 8, 24), brass)
  ring.position.y = high + 0.34
  set.add(
    beam,
    ring,
    rod(V(0, high, 0.024), V(0, high + 0.3, 0), 0.006, brass),
    rod(V(0, high, -0.024), V(0, high + 0.3, 0), 0.006, brass),
  )
  const dish = new T.LatheGeometry(
    [
      [0, 0],
      [0.13, 0.008],
      [0.22, 0.035],
      [0.27, 0.08],
    ].map(([x, y]) => new T.Vector2(x, y)),
    40,
  )
  const pans = [-1, 1].map(() => {
    const pan = new T.Group(),
      bowl = new T.Mesh(dish, brass)
    bowl.position.y = -drop
    bowl.castShadow = true
    pan.add(bowl)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.52
      pan.add(rod(V(0, 0, 0), V(Math.cos(a) * 0.27, 0.08 - drop, Math.sin(a) * 0.27), 0.0035, cord))
    }
    set.add(pan)
    return pan
  })
  const k = Math.min(1, 0.19 / reach)
  body.scale.setScalar(k)
  body.position.y = 0.014 - drop - body.geometry.boundingBox.min.y * k
  pans[0].add(body)
  for (const [x, z, r, h] of [
    [-0.07, 0.02, 0.05, 0.1],
    [0.045, -0.03, 0.04, 0.13],
    [0.03, 0.08, 0.03, 0.07],
  ]) {
    const weight = new T.Mesh(new T.CylinderGeometry(r, r * 0.82, h, 24), brass)
    weight.position.set(x, 0.012 - drop + h / 2, z)
    weight.castShadow = true
    pans[1].add(weight)
  }
  st.table.add(set)
  return {
    dur: 3.4,
    apply(t) {
      const s = t * this.dur,
        a = (short ? -0.115 : 0) + (1 - t) * 0.17 * Math.exp(-1.4 * s) * Math.cos(6.5 * s)
      beam.rotation.z = a
      pans.forEach((pan, i) => {
        const side = i ? 1 : -1
        pan.position.set(side * arm * Math.cos(a), high + side * arm * Math.sin(a), 0)
      })
    },
  }
}
// The bodkin or the pin, held along the line it goes in by, with its point at
// the surface. It comes in, presses and is taken away.
function probe(st, look, at, hot) {
  const tool = new T.Group()
  const steel = new T.MeshStandardMaterial({ color: '#77736c', metalness: 1, roughness: 0.38 })
  if (hot) {
    const wood = new T.MeshStandardMaterial({ color: '#4a2f1b', roughness: 0.7 })
    // The heated end, glowing from straw yellow at the point back to dull red.
    const glow = new T.CylinderGeometry(0.015, 0.004, 0.36, 12, 12)
    glow.translate(0, 0.18, 0)
    const p = glow.attributes.position,
      tint = new Float32Array(p.count * 3),
      c = hex('#000')
    const heat = [
      [0, '#ffe2a0'],
      [0.3, '#ff7a1c'],
      [0.75, '#8e2408'],
      [1, '#3b3733'],
    ]
    for (let i = 0; i < p.count; i++) {
      const y = clamp(p.getY(i) / 0.36, 0, 1),
        j = Math.max(
          1,
          heat.findIndex(([edge]) => edge >= y),
        )
      c.set(heat[j - 1][1])
        .lerp(hex(heat[j][1]), (y - heat[j - 1][0]) / (heat[j][0] - heat[j - 1][0]))
        .toArray(tint, i * 3)
    }
    glow.setAttribute('color', new T.BufferAttribute(tint, 3))
    tool.add(
      new T.Mesh(glow, new T.MeshBasicMaterial({ vertexColors: true })),
      rod(V(0, 0.36, 0), V(0, 0.95, 0), 0.015, steel, 0.02),
      rod(V(0, 0.95, 0), V(0, 1.4, 0), 0.04, wood, 0.046),
    )
  } else {
    const head = new T.Mesh(new T.SphereGeometry(0.018, 14, 10), steel)
    head.position.y = 0.52
    tool.add(rod(V(0, 0, 0), V(0, 0.52, 0), 0.0012, steel, 0.006), head)
  }
  tool.quaternion.setFromUnitVectors(Y, look.mark)
  st.pivot.add(tool)
  const deep = hot ? (look.burn === 'fried' ? 0.07 : 0.004) : 0.06
  return (t) => {
    const out = t < 0.3 ? 1.1 * (1 - ease(t / 0.3)) : t < 0.62 ? 0 : 1.6 * ease((t - 0.62) / 0.38)
    const into = deep * step(0.3, 0.4, t) * (1 - step(0.56, 0.66, t))
    tool.position.copy(at).addScaledVector(look.mark, out - into)
    tool.visible = t < 0.98
  }
}
// What a trial does while it is made. `apply` takes it from 0 to 1 and leaves
// the piece as the trial left it.
function trialAct(st, look, trial, at, bead, whole) {
  const u = st.body.material.userData.u
  if (trial === 'blow')
    return {
      dur: 3.8,
      apply(t) {
        if (!t) u.uFogAt.value.copy(st.body.worldToLocal(st.camera.position.clone())).normalize()
        u.uFog.value = step(0, 0.16, t) * (1 - step(0.3, 1, t))
      },
    }
  if ((trial === 'steep' || trial === 'float') && look.kind !== 'paste')
    return {
      dur: trial === 'float' ? 3.2 : 5,
      apply(t) {
        u.uWet.value = 1 - step(0.15, 1, t)
      },
    }
  if (trial === 'stain' || trial === 'fracture')
    return {
      dur: 2.2,
      was: 0,
      apply(t) {
        st.yawTo += 0.75 * (ease(t) - this.was)
        this.was = ease(t)
      },
    }
  if (trial === 'light')
    return {
      dur: 3,
      was: 0,
      apply(t) {
        // Carried from the shade into the light and turned in it.
        st.exposure = st.exposureTo = 0.42 + 0.53 * ease(t)
        st.yawTo += 1.1 * (ease(t) - this.was)
        this.was = ease(t)
      },
    }
  if (trial === 'iron' || trial === 'pin') {
    const hot = trial === 'iron',
      move = probe(st, look, at, hot)
    const fried = look.burn === 'fried'
    const smoke = hot
      ? Array.from({ length: fried ? 9 : 4 }, () => {
          const s = new T.Sprite(
            new T.SpriteMaterial({
              map: patch(fried ? '70,62,54' : '215,210,200', 1),
              transparent: true,
              depthWrite: false,
              opacity: 0,
            }),
          )
          st.air.add(s)
          return s
        })
      : []
    const from = V()
    return {
      dur: hot ? 3.8 : 3,
      apply(t) {
        move(t)
        u.uMarkOn.value = step(0.3, hot ? 0.5 : 0.36, t)
        if (bead) bead.scale.setScalar(Math.max(1e-4, step(0.64, 1, t)))
        if (whole) st.body.visible = !(whole.visible = t < 0.35)
        st.body.localToWorld(from.copy(at))
        smoke.forEach((s, i) => {
          const age = (t * this.dur - 1.15 - i * (fried ? 0.2 : 0.3)) / 1.3
          s.visible = age > 0 && age < 1
          if (!s.visible) return
          s.position.set(
            from.x + 0.12 * age * Math.sin(i * 2.4 + age * 2),
            from.y + 0.06 + 0.75 * age,
            from.z + 0.06 * Math.cos(i * 1.7),
          )
          s.scale.setScalar(0.1 + 0.42 * age)
          s.material.opacity = (fried ? 0.55 : 0.3) * Math.sin(Math.PI * age) ** 0.7
        })
      },
    }
  }
  return null
}

let stage = null
function make() {
  const canvas = document.createElement('canvas')
  let renderer
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  } catch {
    return null
  }
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.VSMShadowMap
  const scene = new T.Scene()
  const pmrem = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.03).texture
  scene.environmentIntensity = 0.62
  room.dispose()
  pmrem.dispose()
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 40)
  const key = new T.DirectionalLight('#fff0d8', 2.1)
  key.position.set(-1.5, 5.2, 2.4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 0.5, far: 12 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  key.shadow.radius = 9
  key.shadow.blurSamples = 20
  const rim = new T.DirectionalLight('#cfe1ff', 0.9)
  rim.position.set(3, 1.4, -3.2)
  const floor = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: 0.3 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  const under = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: patch('20,12,6', 0.55), transparent: true, depthWrite: false }),
  )
  under.rotation.x = -Math.PI / 2
  // `table` turns with a sideways drag. `pivot` holds the piece and also tips
  // with an upward one, so every side can be brought round to the light.
  // `air` holds smoke, which rises whatever way the piece is turned.
  const table = new T.Group(),
    pivot = new T.Group(),
    air = new T.Group()
  table.add(pivot)
  scene.add(key, rim, table, floor, under, air)
  // The stand takes the drawing's place and size on the page.
  const stand = document.createElement('span')
  canvas.className = 'pieceCanvas'
  canvas.title = 'Drag to turn. Scroll or pinch to look closer. Double-click to set it back.'
  stand.append(canvas)

  const st = {
    canvas,
    stand,
    renderer,
    scene,
    camera,
    table,
    pivot,
    air,
    floor,
    under,
    yaw: 0,
    yawTo: 0,
    tilt: new T.Quaternion(),
    tiltTo: new T.Quaternion(),
    dist: 1,
    distTo: 1,
    exposure: 1,
    exposureTo: 1,
    near: 1,
    far: 1,
    aim: 0,
    lift: 0.24,
    views: {},
    shown: '',
    frame: 0,
    act: null,
    swing: 0,
  }
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'img')
  const kick = () => (st.frame ||= requestAnimationFrame(tick))
  st.kick = kick
  // Put the table, the piece and the eye where the numbers say.
  st.pose = () => {
    table.rotation.y = st.yaw - 1.2 * ease(st.swing)
    pivot.quaternion.copy(st.tilt)
    camera.position.set(0, st.aim + st.dist * st.lift, st.dist * Math.sqrt(1 - st.lift * st.lift))
    camera.lookAt(0, st.aim, 0)
    scene.updateMatrixWorld()
  }
  let last = 0
  function tick(now) {
    st.frame = 0
    if (!canvas.isConnected) return (last = 0)
    const dt = Math.min(0.05, (now - (last || now)) / 1000)
    last = now
    const k = 1 - Math.exp(-dt * 14),
      act = st.act
    const acting = act && act.t < 1
    st.yaw += (st.yawTo - st.yaw) * k
    st.tilt.slerp(st.tiltTo, k)
    st.dist += (st.distTo - st.dist) * k
    st.exposure += (st.exposureTo - st.exposure) * k
    st.swing = Math.max(0, st.swing - dt / 1.3)
    if (acting) {
      st.pose()
      act.t = Math.min(1, act.t + dt / act.dur)
      act.apply(act.t)
    }
    paintFrame()
    const moving =
      acting ||
      st.swing > 0 ||
      Math.abs(st.yawTo - st.yaw) > 1e-3 ||
      st.tilt.angleTo(st.tiltTo) > 1e-3 ||
      Math.abs(st.distTo - st.dist) > 1e-3 ||
      Math.abs(st.exposureTo - st.exposure) > 1e-3
    if (moving) kick()
    else last = 0
  }
  function paintFrame() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const ratio = Math.min(2, devicePixelRatio || 1)
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    st.pose()
    renderer.toneMappingExposure = st.exposure
    renderer.render(scene, camera)
  }
  st.paint = paintFrame
  // Tip the piece about the line across the screen, whichever way the table is turned.
  const q = new T.Quaternion(),
    axis = V()
  // Once the piece has been handled, the page stops saying how.
  const used = () => {
    if (handled) return
    handled = true
    stand.parentElement?.setAttribute('data-turned', '')
  }
  const turn = (dx, dy) => {
    used()
    st.yawTo += dx
    if (st.free)
      st.tiltTo.premultiply(q.setFromAxisAngle(axis.copy(X).applyAxisAngle(Y, -st.yawTo), dy)).normalize()
    kick()
  }
  const zoom = (f) => {
    used()
    st.distTo = clamp(st.distTo * f, st.near, st.far)
    kick()
  }
  const reset = () => {
    st.yawTo = Math.round((st.yaw - 0.35) / (Math.PI * 2)) * Math.PI * 2 + 0.35
    st.tiltTo.identity()
    st.distTo = st.home
    kick()
  }
  st.reset = reset
  const held = new Map()
  let spread = 0
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId)
    held.set(e.pointerId, [e.clientX, e.clientY])
    spread = 0
  })
  canvas.addEventListener('pointermove', (e) => {
    const was = held.get(e.pointerId)
    if (!was) return
    held.set(e.pointerId, [e.clientX, e.clientY])
    if (held.size === 1) turn((e.clientX - was[0]) * 0.011, (e.clientY - was[1]) * 0.011)
    else {
      const [a, b] = [...held.values()]
      const now = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (spread) zoom(spread / now)
      spread = now
    }
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(type, (e) => {
      held.delete(e.pointerId)
      spread = 0
    })
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016))
    },
    { passive: false },
  )
  canvas.addEventListener('dblclick', reset)
  canvas.addEventListener('keydown', (e) => {
    const move = {
      ArrowLeft: [-0.26, 0],
      ArrowRight: [0.26, 0],
      ArrowUp: [0, -0.26],
      ArrowDown: [0, 0.26],
    }[e.key]
    if (move) turn(...move)
    else if (e.key === '+' || e.key === '=') zoom(0.85)
    else if (e.key === '-') zoom(1 / 0.85)
    else if (e.key === '0') reset()
    else return
    e.preventDefault()
    e.stopPropagation()
  })
  new ResizeObserver(kick).observe(canvas)
  return st
}

// An old thing out of a cave has its own shape, and nothing is tried on it.
function setDown(st, key) {
  const model = relicModel(key),
    middle = new T.Box3().setFromObject(model).getCenter(new T.Vector3()),
    v = new T.Vector3()
  // As large as it can be without its corners leaving the round frame when it is turned.
  let reach = 0
  model.traverse((o) => {
    const p = o.geometry?.attributes.position
    for (let k = 0; k < (p?.count ?? 0); k++)
      reach = Math.max(reach, v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).distanceTo(middle))
  })
  const k = 0.78 / reach
  model.scale.setScalar(k)
  model.position.copy(middle).multiplyScalar(-k)
  st.pivot.add(model)
  Object.assign(st, {
    act: null,
    free: true,
    set: 'piece',
    lift: 0.3,
    aim: 0,
    home: 4.1,
    near: 1.7,
    far: 5.8,
  })
  st.exposureTo = 0.95
  st.floor.position.y = -1.11
  st.under.position.y = -1.106
  st.under.scale.setScalar(2.4)
  st.under.material.opacity = 0.5
}
function build(st, look, trial) {
  empty(st.pivot)
  empty(st.table, st.pivot)
  empty(st.air)
  if (look.relic) return setDown(st, look.relic)
  look.mark = spot(look.seed)
  const r = seeded(look.seed ^ 0x9e37)
  const heap = look.kind === 'paste',
    weighing = trial === 'weigh' && !heap
  const scale = heap ? 0.44 : 0.72 * look.size * (look.kind === 'pearl' ? 0.8 : 1)
  const radius = form(look)
  // Most trials leave the shape as it was, so it is made again only when it has changed.
  const key = JSON.stringify([look.kind, look.seed, scale, look.shape, look.shed, look.burn, look.fractured])
  if (st.shape?.key !== key) {
    st.shape?.solid.dispose()
    st.shape = { key, solid: solid(radius, scale) }
    st.shape.solid.userData.kept = true
  }
  const body = new T.Mesh(st.shape.solid, skin(look))
  body.castShadow = true
  st.body = body
  const box = body.geometry.boundingBox,
    reach = body.geometry.boundingSphere.radius
  const at = look.mark.clone().multiplyScalar(radius(look.mark.x, look.mark.y, look.mark.z) * scale)
  st.free = !heap && !weighing
  st.set = weighing ? 'balance' : heap ? 'heap' : 'piece'
  st.lift = weighing ? 0.12 : heap ? 0.5 : 0.24
  st.aim = weighing ? 0.24 : 0
  st.home = weighing ? 5.3 : heap ? 4.2 : 3.9
  st.near = weighing ? 2.2 : Math.max(1, reach * 1.7)
  st.far = st.home * 1.4
  st.exposureTo = look.veiled ? 0.42 : 0.95
  // A solid piece is held a little above the cloth, so it can be turned over.
  const ground = weighing ? -0.52 : heap ? box.min.y + 0.02 : -reach - 0.16
  st.floor.position.y = ground
  st.under.position.y = ground + 0.004
  st.under.scale.setScalar(weighing ? 2.6 : reach * (heap ? 3 : 2.5))
  st.under.material.opacity = weighing ? 0.4 : heap ? 0.9 : 0.55
  if (weighing) return (st.act = balance(st, body, reach, look.short))
  st.pivot.add(body)
  if (look.shed) {
    // The coats the water took, dried on the cloth.
    const buff = new T.MeshStandardMaterial({ color: '#8f8460', roughness: 0.9, side: T.DoubleSide })
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.28,
        d = reach * (0.5 + 0.9 * r())
      const flake = new T.Mesh(new T.SphereGeometry(1, 14, 8, 0, Math.PI), buff)
      flake.scale.set(0.035 + 0.05 * r(), 0.03 + 0.035 * r(), 0.01)
      flake.position.set(Math.cos(a) * d, ground + 0.012, Math.sin(a) * d)
      flake.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.5, 0, r() * 6.28)
      flake.castShadow = true
      st.table.add(flake)
    }
  }
  // The water it came out of: cloudy where paste or false coats went into it.
  if (heap) st.table.add(pool(look.seed, 0.9, ground + 0.008, '#8f8868', 0.5))
  else if (trial === 'steep')
    st.table.add(
      pool(look.seed, reach * 0.95, ground + 0.008, look.shed ? '#857b5c' : '#3d3323', look.shed ? 0.4 : 0.2),
    )
  else if (look.floated)
    st.table.add(
      pool(
        look.seed,
        reach * 1.05,
        ground + 0.008,
        look.floated === 'chalk' ? '#e8ebe3' : '#65b4c4',
        look.floated === 'chalk' ? 0.58 : 0.3,
      ),
    )
  if (look.stained) {
    const slip = new T.Mesh(
      new T.PlaneGeometry(reach * 2.1, reach * 1.35),
      new T.MeshStandardMaterial({ color: '#f3ead3', roughness: 0.9 }),
    )
    slip.rotation.x = -Math.PI / 2
    slip.position.set(0, ground + 0.006, 0.14)
    st.table.add(slip)
    st.table.add(
      pool(look.seed + 3, reach * 0.72, ground + 0.01, look.stained === 'red' ? '#c92626' : '#edb109', 0.72),
    )
  }
  if (look.fractured) {
    const chipMat = new T.MeshPhysicalMaterial({
      color:
        look.kind === 'dragonsblood'
          ? look.fractured === 'bad'
            ? '#c78c48'
            : '#c71622'
          : look.fractured === 'bad'
            ? '#3b2517'
            : '#e8d2a2',
      roughness: look.fractured === 'bad' ? 0.85 : 0.15,
      clearcoat: look.fractured === 'bad' ? 0.1 : 0.9,
    })
    const chip = new T.Mesh(new T.DodecahedronGeometry(reach * 0.16, 0), chipMat)
    chip.position.set(reach * 0.86, ground + reach * 0.12, reach * 0.42)
    chip.castShadow = true
    st.table.add(chip)
  }
  let bead = null
  if (look.pin && look.pin !== 'dust') {
    const dark = look.pin === 'dark oil'
    const isLead = look.pin === 'lead'
    const isGrain = look.pin === 'grain'
    bead = new T.Mesh(
      new T.SphereGeometry(isLead ? 0.022 : dark ? 0.014 : 0.024, 20, 14),
      new T.MeshPhysicalMaterial({
        color: isLead ? '#69747d' : isGrain ? '#6b1c14' : dark ? '#1a120b' : '#8a5a1c',
        metalness: isLead ? 0.85 : 0,
        roughness: isLead ? 0.25 : isGrain ? 0.65 : 0.03,
        clearcoat: isGrain ? 0.15 : 1,
      }),
    )
    bead.position.copy(at).addScaledVector(look.mark, 0.004)
    st.pivot.add(bead)
  }
  // Until the iron goes in, a stone that will fry is still whole.
  let whole = null
  if (trial === 'iron' && look.burn === 'fried') {
    whole = new T.Mesh(solid(form({ ...look, burn: '' }), scale), body.material)
    whole.castShadow = true
    st.pivot.add(whole)
  }
  st.act = trialAct(st, look, trial, at, bead, whole)
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let handled = false
// Seconds into its act at which a trial has shown its answer. The page holds
// the finding back until then.
export const shownAfter = (trial) =>
  calm()
    ? 0
    : ({
        weigh: 2,
        blow: 1.5,
        steep: 1.9,
        light: 1.6,
        iron: 1.9,
        pin: 1.3,
        float: 1.5,
        stain: 1.4,
        fracture: 1.2,
      }[trial] ?? 0)
// Put the solid piece where the drawing stands on the page. With no piece, or
// no drawing to replace, the stage is left off the page.
export function stagePiece(root, lot, scene) {
  const svg = root.querySelector('svg[data-piece]')
  if (!svg || !lot || svg.dataset.piece !== lot.id) return
  const st = (stage ??= make())
  if (!st) return
  const look = pieceLook(lot),
    trial = scene?.trial ?? '',
    shown = JSON.stringify([look, trial])
  const { canvas, stand } = st
  stand.setAttribute('class', svg.getAttribute('class') + ' pieceStand')
  canvas.setAttribute(
    'aria-label',
    'The piece, shown solid. Drag or use the arrow keys to turn it. Scroll, pinch or press plus and minus to look closer.',
  )
  svg.replaceWith(stand)
  stand.parentElement?.toggleAttribute('data-turned', handled)
  // Each piece is left as it was last turned, and a trial does not turn it.
  const same = st.id === look.id,
    set = st.set
  if (!same && st.id) st.views[st.id] = [st.yawTo, st.tiltTo.clone(), st.distTo]
  st.id = look.id
  const fresh = !!scene?.fresh && !calm()
  if (st.shown !== shown) {
    const view = same ? [st.yawTo, st.tiltTo.clone(), st.distTo] : st.views[look.id]
    build(st, look, trial)
    st.shown = shown
    const [yaw, tilt, dist] = view ?? [0.35, new T.Quaternion(), st.home]
    st.yaw = st.yawTo = yaw
    st.tilt.copy(st.tiltTo.copy(st.free ? tilt : new T.Quaternion()))
    st.dist = st.distTo = same && set !== st.set ? st.home : clamp(dist, st.near, st.far)
    st.exposure = st.exposureTo
    // A piece not looked at before turns as it is set down, which shows it can be turned.
    st.swing = view || calm() ? 0 : 1
    // The iron and the pin go in on the side facing the eye.
    if (fresh && (trial === 'iron' || trial === 'pin')) st.reset()
    if (st.act) st.act.t = fresh ? 0 : 1
  } else if (fresh && st.act) st.act.t = 0
  st.pose()
  st.act?.apply(st.act.t)
  st.paint()
  st.kick()
}
// Let the page go without it.
export function closeStage() {
  if (!stage) return
  cancelAnimationFrame(stage.frame)
  lose(stage.scene)
  stage.shape?.solid.dispose()
  stage.scene.environment?.dispose()
  stage.renderer.dispose()
  stage.renderer.forceContextLoss()
  stage.stand.remove()
  stage = null
}
