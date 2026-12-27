// What comes up beside the ship on a passage: a fish in the wake, another ship
// within hail, and the pale light that settles on the mast in a squall.
import * as T from 'three'
import { shape } from './hulls.js'
import { group, oval } from './mesh.js'
import { waveHeight } from './tide.js'
import { floatHull } from './vessels.js'
import { makeShip } from './roadsteadArt.js'
import { homePortOf } from './goods.js'
import { lookOf } from './crewArt.js'
import { kamalArt } from './kamalArt.js'
import { droplets } from './spray.js'
import { rareArt } from './rareArt.js'
import { people } from './world.js'
import { canSight } from './starSight.js'
const { sin, cos, min, max, exp, abs, PI } = Math
const ease = T.MathUtils.smoothstep

// ── The fish ──
// Half height from the nose to the root of the tail, then colours from the back
// to the belly. The dorado has a blunt head and a fin along the whole back.
const kinds = {
  dorado: {
    size: 1.95,
    girth: [0.03, 0.115, 0.155, 0.165, 0.158, 0.142, 0.122, 0.098, 0.07, 0.044, 0.028],
    coat: ['#126f86', '#2f9f7f', '#c9d23c', '#ffd23a', '#fff2b0'],
    fin: '#1f5fb4',
    tail: ['#e8c33a', 0.24],
    spots: '#1a6fc0',
  },
  bonito: {
    size: 1.35,
    girth: [0.012, 0.06, 0.098, 0.122, 0.13, 0.122, 0.1, 0.072, 0.045, 0.022, 0.014],
    coat: ['#1d3156', '#2c4f7c', '#8fa9bd', '#e4ecee', '#ffffff'],
    fin: '#28416a',
    tail: ['#35507a', 0.17],
  },
}
function fishBody(kind) {
  const { size, girth, coat, fin, tail, spots } = kinds[kind],
    root = new T.Group(),
    bend = { value: 0 },
    beat = { value: 0 }
  const wag = (m) => {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.bend = bend
      shader.uniforms.beat = beat
      shader.vertexShader =
        'uniform float bend,beat;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfloat rear=max(0.,.35-position.z);transformed.x+=bend*rear*rear*sin(beat+position.z*3.6);',
        )
    }
    return m
  }
  const pts = [],
    tint = [],
    faces = [],
    c = new T.Color(),
    around = 16
  const paint = coat.map((x) => new T.Color(x))
  girth.forEach((h, j) => {
    const z = 0.5 - (j / (girth.length - 1)) * 0.92
    for (let k = 0; k <= around; k++) {
      const a = (k / around) * PI * 2,
        up = cos(a)
      pts.push(sin(a) * h * 0.46, up * h * (up < 0 ? 0.92 : 1), z)
      const u = ((1 - up) / 2) * (paint.length - 1),
        q = min(paint.length - 2, Math.floor(u))
      c.copy(paint[q]).lerp(paint[q + 1], u - q)
      if (spots && (j * 7 + k * 5) % 11 === 0 && up > -0.6 && up < 0.7) c.set(spots)
      if (!spots && up < -0.2 && up > -0.8 && k % 3 === 0) c.set('#5f7488')
      tint.push(c.r, c.g, c.b)
      if (j && k) {
        const n = j * (around + 1) + k
        faces.push(n - 1, n - around - 2, n, n, n - around - 2, n - around - 1)
      }
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  root.add(
    new T.Mesh(
      geo,
      wag(
        new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.28,
          metalness: 0.12,
          side: T.DoubleSide,
        }),
      ),
    ),
  )
  const blade = (points, colour) => {
    const g = new T.BufferGeometry(),
      list = []
    for (let j = 1; j < points.length - 1; j++) list.push(...points[0], ...points[j], ...points[j + 1])
    g.setAttribute('position', new T.Float32BufferAttribute(list, 3))
    g.computeVertexNormals()
    root.add(
      new T.Mesh(g, wag(new T.MeshStandardMaterial({ color: colour, roughness: 0.4, side: T.DoubleSide }))),
    )
  }
  const back = (j) => [0, girth[j], 0.5 - (j / (girth.length - 1)) * 0.92]
  const strip = (from, to, height, colour) => {
    for (let j = from; j < to; j++) {
      const a = back(j),
        b = back(j + 1),
        rise = (k) => height * sin(PI * (0.12 + 0.86 * ((k - from) / (to - from)))) ** 0.6
      blade([a, [0, a[1] + rise(j), a[2] - 0.03], [0, b[1] + rise(j + 1), b[2] - 0.03], b], colour)
    }
  }
  if (kind === 'dorado') strip(1, 9, 0.1, fin)
  else {
    strip(3, 5, 0.075, fin)
    strip(6, 7, 0.04, fin)
  }
  for (const k of [-1, 1]) {
    blade(
      [
        [0, 0, -0.4],
        [0, k * tail[1], -0.4 - tail[1] * 0.98],
        [0, k * tail[1] * 0.42, -0.5],
      ],
      tail[0],
    )
    blade(
      [
        [k * 0.055, -0.03, 0.27],
        [k * 0.15, -0.09, 0.13],
        [k * 0.06, -0.06, 0.2],
      ],
      tail[0],
    )
    oval(root, '#fdf6d8', k * girth[1] * 0.4, girth[1] * 0.12, 0.415, 0.014, 0.017, 0.017)
    oval(root, '#14181c', k * girth[1] * 0.46, girth[1] * 0.12, 0.418, 0.009, 0.011, 0.011)
  }
  root.scale.setScalar(size)
  return { root, bend, beat }
}
// A flying fish: a slip of blue with two wings.
function flier(root) {
  const g = group(root)
  g.scale.setScalar(1.5)
  oval(g, '#3f6f9e', 0, 0, 0, 0.028, 0.03, 0.17)
  oval(g, '#e6f0f2', 0, -0.011, 0.01, 0.026, 0.025, 0.15)
  for (const k of [-1, 1]) {
    const wing = new T.Mesh(
      new T.BufferGeometry().setFromPoints(
        [
          [0, 0, 0.1],
          [k * 0.38, 0.12, -0.02],
          [k * 0.3, 0.09, -0.12],
          [0, 0, 0.1],
          [k * 0.3, 0.09, -0.12],
          [0, 0, -0.03],
        ].map((p) => new T.Vector3(...p)),
      ),
      new T.MeshBasicMaterial({ color: '#eef8fb', transparent: true, opacity: 0.8, side: T.DoubleSide }),
    )
    g.add(wing)
  }
  return g
}
function angling() {
  const root = new T.Group(),
    bodies = {},
    fliers = Array.from({ length: 6 }, () => flier(root))
  const spray = droplets(110),
    { splash } = spray
  const cord = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({ color: '#f2e6c8', side: T.DoubleSide }),
  )
  cord.frustumCulled = false
  const N = 18,
    ribbon = new Float32Array((N + 1) * 6)
  cord.geometry.setAttribute('position', new T.BufferAttribute(ribbon, 3))
  cord.geometry.setIndex(
    Array.from({ length: N }, (_, j) => [
      j * 2,
      j * 2 + 1,
      j * 2 + 2,
      j * 2 + 1,
      j * 2 + 3,
      j * 2 + 2,
    ]).flat(),
  )
  const rag = oval(root, '#fff8e6', 0, 0, 0, 0.06, 0.05, 0.13)
  root.add(spray.mesh, cord)
  const red = new T.Color('#ff5a36'),
    pos = new T.Vector3(),
    was = new T.Vector3(),
    way = new T.Vector3(),
    hand = new T.Vector3(),
    p = new T.Vector3(),
    q = new T.Vector3(),
    w = new T.Vector3()
  let seen,
    x = 1.6,
    aloft = 0
  return {
    root,
    update(v, { at, sea, ship, cam, dt }) {
      const body = (bodies[v.fish] ??= fishBody(v.fish))
      if (body.root.parent !== root) root.add(body.root)
      for (const k in bodies) bodies[k].root.visible = k === v.fish
      if (seen !== v) {
        seen = v
        x = 1.7
        aloft = 0
        v.leapt = null
      }
      const struck = v.t >= 1.5,
        gone = v.grade === 'parted' || v.grade === 'thrown',
        up = v.grade === 'caught' ? ease(v.over, 0, 0.75) : 0
      const wide = v.runs ? 1.9 + v.side * 2.5 : 1.7 + 0.55 * sin(v.t * 1.4)
      x += (wide - x) * (1 - exp(-(v.runs ? 3 : 1.8) * dt))
      const [ax, ay, az] = ship.userData.hull.angler,
        astern = 2.2 - az + 5.6 * v.far + (gone ? v.over * 5 : 0)
      was.copy(pos)
      at(x, 0, -astern, pos)
      const surface = sea(pos.x, pos.z)
      // It leaps as it turns to run, and again if the run is a long one.
      if (struck && v.runs && !v.over && v.leapt !== v.changed) {
        v.leapt = v.changed
        aloft = 0.85
        splash(pos.clone().setY(surface), 26, 1.7)
      }
      const before = aloft
      aloft = max(0, aloft - dt)
      if (before > 0 && !aloft) splash(pos.clone().setY(surface), 30, 1.9)
      const u = 1 - aloft / 0.85,
        leap = aloft ? 4 * u * (1 - u) * 1.35 : 0
      // While it is hauled it comes along the top of the water, throwing spray.
      const hauled = v.held && !v.runs && !v.over
      pos.y = surface - (gone ? 0.25 + v.over : hauled ? 0.04 : 0.1) + leap
      if (hauled && Math.random() < dt * 34) splash(pos.clone().setY(surface), 3, 1.05)
      if (up) {
        // Over the rail and down on the deck.
        ship.localToWorld(q.set(ax - 0.2, ay - 0.05, az + 1.1))
        pos.lerp(q, up)
        pos.y += 1.5 * sin(PI * up) * (1 - 0.35 * up)
        if (v.over > 0.75) pos.y += 0.06 + 0.13 * abs(sin(v.over * 13)) * exp(-(v.over - 0.75) * 1.4)
      }
      body.root.position.copy(pos)
      body.root.visible = struck && !(gone && v.over > 1.2)
      // The head points along the line when it is hauled, and away when it runs.
      ship.localToWorld(hand.set(ax - 0.34, ay + 0.82, az - 0.36))
      way.subVectors(hand, pos).setY(0).normalize()
      if (v.runs || gone)
        way
          .subVectors(pos, was)
          .setY(0)
          .addScaledVector(q.subVectors(pos, hand).setY(0).normalize(), 0.02)
          .normalize()
      const yaw = Math.atan2(way.x, way.z),
        r = body.root.rotation
      r.order = 'YXZ'
      r.y += Math.atan2(sin(yaw - r.y), cos(yaw - r.y)) * (1 - exp(-9 * dt))
      r.x = aloft ? -1.15 * cos(PI * u) : up ? 0.4 * (1 - up) : hauled ? -0.14 : 0
      r.z = up ? PI * 0.5 * up : aloft ? 0.5 * v.side * sin(PI * u) : 0.1 * sin(v.t * 5)
      body.bend.value = up > 0.95 ? 0.09 * exp(-(v.over - 0.75) * 0.9) : v.runs ? 0.17 : 0.11
      body.beat.value += dt * (up ? 26 : v.runs ? 24 : 12)

      // The lure skips along the top until something takes it.
      p.set(0, 0, 0.5 * body.root.scale.x)
        .applyQuaternion(body.root.quaternion)
        .add(pos)
      rag.visible = up < 0.9
      if (!struck) {
        at(1.7 + 0.2 * sin(v.t * 6), 0, az - 7.8, p)
        p.y = sea(p.x, p.z) + 0.05 + 0.1 * abs(sin(v.t * 9))
        if (Math.random() < dt * 20) splash(p, 1, 0.8)
        if (v.t > 1.42 && !v.struck) {
          v.struck = true
          splash(p, 34, 2.1)
        }
      }
      rag.position.copy(p)
      // The line hangs slack, or stands straight from the hand and shivers.
      const tight = v.runs || v.held ? 1 : 0.25,
        strain = v.strain
      cord.visible = !(gone && v.over > 0.5) && v.over < 0.9
      for (let j = 0; j <= N; j++) {
        const k = j / N
        q.lerpVectors(hand, p, k * (gone ? max(0.1, 1 - v.over * 2) : 1))
        q.y -= (1 - tight) * 1.15 * 4 * k * (1 - k) * 0.5
        if (strain > 0.05) q.y += 0.03 * strain * sin(k * 40 + v.t * 90) * 4 * k * (1 - k)
        w.subVectors(cam.position, q)
          .cross(way.subVectors(p, hand))
          .normalize()
          .multiplyScalar(0.0021 * cam.position.distanceTo(q) ** 0.75)
        q.toArray(ribbon, j * 6)
        ribbon[j * 6] += w.x
        ribbon[j * 6 + 1] += w.y
        ribbon[j * 6 + 2] += w.z
        q.sub(w).toArray(ribbon, j * 6 + 3)
      }
      cord.geometry.attributes.position.needsUpdate = true
      cord.material.color.set('#f2e6c8').lerp(red, strain)

      fliers.forEach((g, j) => {
        // They scatter as the hunter comes up under them.
        const k = (v.t - 0.25 - j * 0.13) / (1.5 + 0.12 * j)
        g.visible = k > 0 && k < 1
        if (!g.visible) return
        const side = j % 2 ? -1 : 1,
          run = 5.5 + j * 0.7
        at(1.7 + side * k * run * 0.8, 0, -10.8 + k * run * (0.2 + 0.1 * j), g.position)
        g.position.y = sea(g.position.x, g.position.z) + 1.1 * sin(PI * k) * (0.7 + 0.1 * j)
        at(1.7 + side * 9, 0, -9, q)
        g.lookAt(q.setY(g.position.y + 3.2 * cos(PI * k)))
        if (!g.userData.wet || g.userData.wet !== v) {
          g.userData.wet = v
          splash(g.position, 5, 0.9)
        }
      })
      spray.step(dt)
    },
  }
}

// ── The light on the mast ──
function corpusSant() {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { t: { value: 0 }, force: { value: 0 } },
    vertexShader: `varying vec2 at;void main(){at=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
      p.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 at;uniform float t,force;
      void main(){
        float r=length(at),a=atan(at.x,at.y);
        float brush=.55+.45*sin(a*7.+sin(t*5.)*1.6)*sin(a*3.-t*3.7);
        float core=exp(-r*r*62.)*7.;
        float rays=exp(-r*5.2)*brush*smoothstep(-.9,.7,at.y/max(r,.001))*1.7;
        float halo=exp(-r*3.4)*.34;
        float flick=.86+.14*sin(t*13.)*sin(t*7.3);
        vec3 c=vec3(.86,.93,1.)*core+vec3(.42,.6,1.)*rays+vec3(.3,.42,1.)*halo;
        gl_FragColor=vec4(c*force*flick*smoothstep(1.,.55,r),1.);
      }`,
  })
  const root = new T.Group(),
    glow = new T.Mesh(new T.PlaneGeometry(2, 2), mat),
    light = new T.PointLight('#9db9ff', 0, 9, 1.4)
  glow.frustumCulled = false
  root.add(glow, light)
  return { root, glow, light, mat }
}

export function seaArt() {
  let fish, other, glow, kamal, rare
  const v3 = new T.Vector3()
  const into = (scene, root) => root.parent === scene || scene.add(root)
  const dropOther = () => {
    if (!other) return
    other.root.removeFromParent()
    other.model.dispose()
    other = null
  }
  const dropRare = () => {
    if (!rare) return
    rare.root.removeFromParent()
    rare.dispose()
    rare = null
  }
  function draw(view, scene, g, s, { time, storm, coast, t, dt }) {
    const v = g.seaEvent,
      ship = view.ship,
      q = s.ship.trade.crossing
    const at = (side, up, ahead, out) =>
      out.set(
        s.x + cos(s.heading) * side + sin(s.heading) * ahead,
        up,
        s.z + sin(s.heading) * side - cos(s.heading) * ahead,
      )
    if (v?.kind === 'fish') {
      fish ??= angling()
      into(scene, fish.root)
      fish.root.visible = true
      ship.updateMatrixWorld()
      // The player goes aft and turns round to the wake.
      const { actor } = view.people[s.id]
      ship.localToWorld(actor.position.set(...ship.userData.hull.angler))
      actor.rotateY(PI)
      fish.update(v, { at, sea: (x, z) => waveHeight(x, z, time, storm, coast), ship, cam: view.cam, dt })
    } else if (fish) fish.root.visible = false

    const { skin } = people[s.id]
    if (v?.kind === 'sight' || canSight(q, s)) kamal ??= kamalArt()
    if (v?.kind === 'sight') {
      into(scene, kamal.root)
      kamal.root.visible = true
      kamal.draw(v, { cam: view.cam, skin, torch: view.torch, t, dt })
    } else if (kamal) {
      kamal.root.visible = false
      kamal.ready(skin, view)
    }

    if (other && other.of !== v) dropOther()
    if (v?.kind === 'ship') {
      const { c } = v
      if (!other) {
        const root = new T.Group()
        const b = {
          id: 'met-' + c.id,
          home: c.home,
          shape: v.ship.shape,
          crew: v.ship.crew,
          cloth: c.paint % 3,
          patch: c.paint,
          cargo: homePortOf(c.cargo),
          manifest: c.cargo,
          hold: c.loaded ?? 1,
          alert: 0,
          flash: 0,
          look: lookOf({ key: 'master-' + c.id, name: c.name, port: c.home }),
        }
        other = { of: v, root, model: makeShip(root, b) }
      }
      into(scene, other.root)
      const { parent: hull, show } = other.model,
        come = 1 - (1 - min(1, v.t / 2.6)) ** 3,
        off = v.over ? ease(v.over, 0.5, 2.6) : 0
      const clear = ship.userData.hull.beam + shape(v.ship.shape).beam + 4.2
      at(clear + 1.6 * (1 - come), 0, 1.4 + 26 * (1 - come) - 15 * off, hull.position)
      // She comes up on the other tack and lies to abreast of us.
      floatHull(hull, time, -s.heading + 0.16 * (1 - off), 0.02, storm, coast)
      show(9, view.r.shadowMap.enabled === false, t, 0)
      other.model.hail(t)
    }

    if (rare && rare.of !== v) dropRare()
    if (rareArt[v?.kind]) {
      const ctx = { view, ship, s, at, time, storm, coast, t, dt, actor: view.people[s.id] }
      ctx.sea = (x, z) => waveHeight(x, z, time, storm, coast)
      ship.updateMatrixWorld()
      rare ??= Object.assign(rareArt[v.kind](v, ctx), { of: v })
      into(scene, rare.root)
      rare.draw(v, ctx)
    }

    const lit = q?.phase === 'decision' && q.light
    if (lit || glow?.on > 0.01) {
      glow ??= Object.assign(corpusSant(), { on: 0 })
      into(scene, glow.root)
      glow.on += ((lit ? 1 : 0) - glow.on) * (1 - exp(-1.4 * dt))
      if (lit) glow.where = q.light
      const aloft = glow.where === 'aloft',
        { hull } = ship.userData,
        [high, along] = hull.masts[0].head
      ship.updateMatrixWorld()
      ship.localToWorld(
        aloft
          ? v3.set(0, high + 0.18, along)
          : v3.set(0.72 + 0.1 * sin(t * 0.7), hull.deckAt(0.6) + 0.5, 0.6 + 0.5 * sin(t * 0.43)),
      )
      glow.root.position.copy(v3)
      glow.glow.scale.setScalar(aloft ? 1.25 : 0.95)
      glow.mat.uniforms.t.value = t
      glow.mat.uniforms.force.value = glow.on
      glow.light.intensity = glow.on * (aloft ? 9 : 5) * (0.9 + 0.1 * sin(t * 13))
      glow.root.visible = true
    } else if (glow) glow.root.visible = false
  }
  draw.clear = () => {
    if (fish) fish.root.visible = false
    if (kamal) kamal.root.visible = false
    dropOther()
    dropRare()
    if (glow) {
      glow.on = 0
      glow.root.visible = false
    }
  }
  return draw
}
