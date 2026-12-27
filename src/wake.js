import * as T from 'three'
import { handheld } from './mesh.js'

// Whatever floats, swims or falls in pushes the water, and the water carries the
// push away. It is kept as a small square picture of the surface around the
// player, worked out by the graphics card: height, speed, what presses on it and
// how much foam lies there. Rings, bow waves and the V behind a hull all come
// from this one rule. Nothing draws them.
//
// Deep water: the pull back to level grows with the wave number, so long waves
// outrun short ones. That is why a ring breaks up into rings, and why a wake
// has feathers. The pull is a sum of differences from the water round about.
// Each row is a place to look, in cells, its mirror images, and its weight. The
// weights were fitted to the wave number for waves of 2.5 to 25 cells. All are
// above nought, so the water can never gain strength of its own.
export const pull = [
  [1, 0, 1.1516],
  [1, 1, 0.5489],
  [2.5, 0.5, 0.1662],
  [3.5, 2.5, 0.0999],
  [7.5, 3.5, 0.1813],
]
export const around = ([a, b]) => {
  const all = [
    [a, b],
    [b, a],
  ].flatMap(([u, v]) => [1, -1].flatMap((i) => [1, -1].map((j) => [u * i || 0, v * j || 0])))
  return all.filter((p, i) => all.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i)
}
const MOST = 16

// What touches the water in this picture. A hull adds itself as it is floated.
const touching = []
const last = new WeakMap()
// `by` is any object that stays the same from one picture to the next. `way` is
// where it points. Half its beam and half its length are in metres. `press` is
// how deep it sits. `churn` is the foam it leaves, from 0 to about 1.
export function touch(by, x, z, way, beam, length, press, churn = 0) {
  // Some views have no use for this water, and nothing else empties the list.
  if (touching.length > 80) touching.length = 0
  touching.push({ by, x, z, way, beam, length, press, churn })
}
// A hull. `lift` is how far the water has risen up her side. How fast she goes
// decides how white it is at the bow and the stern.
export function afloat(hull, x, z, dx, dz, lift) {
  const { beam = 2, length = 6 } = hull.userData,
    deep = 0.12 + 0.16 * beam
  touch(
    hull,
    x,
    z,
    [dx, dz],
    beam / 2,
    length / 2,
    deep + Math.max(-0.4 * deep, Math.min(0.6 * deep, lift)),
    -1,
  )
}
// A thing that fell in: one short push, and a white patch where it went under.
export function plop(by, x, z, age, power, width = 0.16 + 0.17 * power) {
  if (age < 0 || age > 0.17) return
  const push = 0.34 * Math.min(power, 1.6) * Math.sin((Math.PI * age) / 0.17)
  touch(by, x, z, [0, 1], width, width, push, Math.min(1.1, 0.12 + 0.85 * power))
}

const step = `
uniform sampler2D field;
uniform vec2 shift;
uniform float cell,dt,still,gravity;
uniform vec4 body[${MOST}],form[${MOST}];
uniform vec2 pace[${MOST}];
vec4 at(vec2 uv){return texture2D(field,uv);}
void main(){
  vec2 uv=(gl_FragCoord.xy+shift)/CELLS;
  vec2 rim=min(uv,1.-uv);
  if(min(rim.x,rim.y)<0.){gl_FragColor=vec4(0.);return;}
  vec4 c=at(uv),near=vec4(0.),s;
  float here=c.r+c.b,back=0.;
  ${pull
    .map((p, i) => {
      const places = around(p)
      return `s=${places.map(([x, y]) => `at(uv+vec2(${x.toFixed(1)},${y.toFixed(1)})/CELLS)`).join('+')};
  s/=${places.length}.;back+=${p[2]}*(here-s.r-s.b);${i ? '' : 'near=s;'}`
    })
    .join('\n  ')}
  // A little is lost all the time, more in the shortest waves, and all at the edge.
  float shore=1.-smoothstep(0.,.07,min(rim.x,rim.y));
  // The coarser picture is the one that follows a hull.
  float ship=step(.12,cell);
  float speed=c.g-back*gravity/cell*dt;
  speed+=(near.g-c.g)*min(.3,1.6*dt);
  speed*=exp(-dt*(still+9.*shore));
  // Water at rest lies as far down as what presses on it.
  float height=mix(c.r+speed*dt,-c.b,min(1.,4.*dt)*shore);
  float foam=mix(c.a,near.a,min(.5,.11*dt/(cell*cell)))*exp(-dt*(mix(.46,.4,ship)+5.*shore))-.02*dt;
  float press=0.,rest=0.;
  vec2 p=gl_FragCoord.xy*cell;
  for(int i=0;i<${MOST};i++){
    vec4 f=form[i];
    if(f.x<=0.)continue;
    vec2 d=p-body[i].xy,way=body[i].zw;
    if(dot(d,d)>4.*f.y*f.y+1.)continue;
    float fore=dot(d,way),side=abs(dot(d,vec2(way.y,-way.x)));
    float q=length(vec2(side/f.x,fore/f.y));
    float under=f.z*(1.-smoothstep(.25,1.,q));
    press+=under;rest+=under*f.w;
    // Thrown aside at the bow, and boiling under the stern.
    float bow=(1.-smoothstep(.06,.34,abs(q-1.02)))*smoothstep(-.1,.75,fore/f.y);
    float stern=1.-smoothstep(.35,1.,length(vec2(side/(f.x*.72),(fore+.88*f.y)/(f.x*.8+.12))));
    foam=max(foam,max(bow*pace[i].x,stern*pace[i].y));
  }
  // Something that was already afloat when it came into the picture makes no splash.
  height-=rest;
  // Where a wave stands up too steeply it breaks.
  foam=max(foam,smoothstep(mix(.42,.32,ship),mix(.95,.74,ship),abs(height-near.r)/cell*2.)*mix(.5,.64,ship)*(1.-smoothstep(0.,.02,press)));
  gl_FragColor=vec4(clamp(height,-2.,2.),clamp(speed,-9.,9.),press,clamp(foam,0.,1.3));
}`

export function wakes() {
  const cells = handheld ? 256 : 512
  const make = () =>
    new T.WebGLRenderTarget(cells, cells, {
      depthBuffer: false,
      type: T.HalfFloatType,
      generateMipmaps: false,
    })
  let now = make(),
    next = make()
  const uniforms = {
    field: { value: null },
    shift: { value: new T.Vector2() },
    cell: { value: 1 },
    dt: { value: 0 },
    still: { value: 0.3 },
    gravity: { value: 9.8 },
    body: { value: Array.from({ length: MOST }, () => new T.Vector4()) },
    form: { value: Array.from({ length: MOST }, () => new T.Vector4()) },
    pace: { value: Array.from({ length: MOST }, () => new T.Vector2()) },
  }
  const sheet = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      defines: { CELLS: cells + '.' },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: step,
    }),
  )
  sheet.frustumCulled = false
  const eye = new T.Camera(),
    clear = new T.Color()
  const shown = { value: now.texture },
    // The corner of the picture, one over its width, and the width of a cell.
    place = { value: new T.Vector4(0, 0, 0, 1) }
  let corner = null,
    size = 0,
    time = -1,
    quiet = 99
  const wipe = (renderer) => {
    const alpha = renderer.getClearAlpha()
    renderer.getClearColor(clear)
    renderer.setClearColor(0, 0)
    for (const t of [now, next]) {
      renderer.setRenderTarget(t)
      renderer.clear()
    }
    renderer.setClearColor(clear, alpha)
  }
  return {
    shown,
    place,
    // Move the picture along with (x, z), `wide` metres across, up to time t.
    // `haste` is how many times faster than life things go here. The pull on the
    // water grows with its square, or every wake would be a thin line.
    run(renderer, x, z, wide, haste, t, on = true) {
      const list = touching
        .filter((b) => Math.abs(b.x - x) < wide * 0.55 && Math.abs(b.z - z) < wide * 0.55)
        .map((b) => ({ ...b, d: Math.hypot(b.x - x, b.z - z) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, MOST)
      touching.length = 0
      const past = t - time
      time = t
      if (list.length) quiet = 0
      else quiet += Math.max(0, past)
      const cell = wide / cells
      const fresh = !corner || size !== wide || past < 0 || past > 1.5
      const cx = Math.round(x / cell) - cells / 2,
        cz = Math.round(z / cell) - cells / 2
      const cut = fresh || Math.hypot(cx - corner[0], cz - corner[1]) > cells * 0.6
      if (!on || quiet > 9) {
        corner = null
        place.value.z = 0
        return
      }
      const kept = renderer.getRenderTarget()
      if (cut) {
        wipe(renderer)
        corner = [cx, cz]
        size = wide
      }
      uniforms.cell.value = cell
      uniforms.gravity.value = 9.8 * haste * haste
      const span = Math.min(past, 0.1),
        turns = cut ? 1 : Math.ceil(span * 45)
      list.forEach((b) => {
        const was = last.get(b.by)
        b.new = cut || !was || time - was.t > 0.4 + past
        b.vx = was && past > 0 && !b.new ? (b.x - was.x) / past : 0
        b.vz = was && past > 0 && !b.new ? (b.z - was.z) / past : 0
        // Set down somewhere else, it did not travel there.
        if (Math.hypot(b.vx, b.vz) > 40) b.vx = b.vz = 0
        if (past > 0 || !was) last.set(b.by, { x: b.x, z: b.z, t: time })
      })
      for (let k = 1; k <= turns; k++) {
        uniforms.dt.value = cut ? 1e-4 : span / turns
        uniforms.shift.value.set(cx - corner[0], cz - corner[1])
        corner = [cx, cz]
        const late = ((turns - k) * span) / turns
        for (let i = 0; i < MOST; i++) {
          const b = list[i]
          if (!b) {
            uniforms.form.value[i].x = 0
            continue
          }
          uniforms.body.value[i].set(
            b.x - b.vx * late - cx * cell,
            b.z - b.vz * late - cz * cell,
            b.way[0],
            b.way[1],
          )
          // Nothing narrower than the picture can show.
          uniforms.form.value[i].set(
            Math.max(b.beam, 2.2 * cell),
            Math.max(b.length, 2.2 * cell),
            b.press,
            b.new && k === 1 ? 1 : 0,
          )
          const v = Math.hypot(b.vx, b.vz)
          if (b.churn < 0)
            uniforms.pace.value[i].set(
              0.8 * T.MathUtils.smoothstep(v, 1.6, 9),
              0.93 * T.MathUtils.smoothstep(v, 0.7, 7),
            )
          else uniforms.pace.value[i].set(0, b.churn)
        }
        uniforms.field.value = now.texture
        renderer.setRenderTarget(next)
        renderer.render(sheet, eye)
        ;[now, next] = [next, now]
      }
      renderer.setRenderTarget(kept)
      shown.value = now.texture
      place.value.set(corner[0] * cell, corner[1] * cell, 1 / wide, cell)
    },
  }
}
