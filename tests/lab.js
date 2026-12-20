import { startFight } from '../src/combat.js'
import { fightPilot } from './fightPilot.js'
import { startKites } from '../src/kites.js'
import { journey } from './expedition.js'
import { roofs, tile } from '../src/parkour.js'
import { bearing, people } from '../src/world.js'
import { helm } from './helmsman'
import { newRun, ports } from '../src/world'
import { startCharter } from '../src/passage'
import { trailhead } from '../src/field'

// Vite development only. All sessions use the game's non-saving outing mode.
export function installLab(api) {
  const params = new URLSearchParams(location.search)
  const node = document.createElement('aside')
  node.id = 'playtest'
  document.body.append(node)
  const style = document.createElement('style')
  style.textContent =
    'body:has(#playtest:not(.mini)) #tools{display:none}body:has(#playtest:not(.mini)) #hint{bottom:170px}'
  document.head.append(style)
  const root = node.attachShadow({ mode: 'open' })
  root.innerHTML = `<style>
 :host{position:fixed;z-index:200;left:50%;transform:translateX(-50%);bottom:10px;font:12px/1.25 ui-monospace,monospace;color:#ffeed4;max-width:98vw}
 section{background:#18171aef;box-shadow:0 3px 14px #0005;border:1px solid #d9a978;padding:8px 10px;width:min(550px,91vw);border-radius:3px}
 header,nav{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
 nav{margin-top:6px}
 output{flex:1;font-size:11px;color:#b2ebd4}
 button,input,select,a{font:inherit;color:inherit;padding:6px 7px;border:1px solid #a48062;background:#30272b;border-radius:2px;text-decoration:none}
 button,select{cursor:pointer}
 button:hover,button.on{background:#eab481;color:#251a1c}
 input{width:56px}
 canvas{display:block;width:100%;height:26px;margin-top:6px}
 .fold{width:auto}
 .fold nav,.fold canvas,.fold output{display:none}
 @media(max-height:560px){section{width:340px}canvas{height:15px}:host{bottom:3px}button,input,select,a{padding:4px}}
 </style>
 <section><header><button id="fold">Run log −</button><output></output><a href="/">Exit</a></header>
 <canvas width="540" height="32"></canvas>
 <nav><select aria-label="Route" id="route"></select><input aria-label="Seed" type="number" min="1" max="99999">
 <button id="reset">Replay</button><button id="hold">Pause</button><button id="step">+1</button>
 <button id="pilot">Take helm</button>
 <select aria-label="Speed" id="rate"><option value=".25">¼×</option><option selected value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select>
 <select aria-label="Quality" id="quality"><option>Light</option><option>Balanced</option><option>Fine</option></select>
 <button id="export">JSON</button></nav></section>`
  const $ = (q) => root.querySelector(q),
    route = $('#route'),
    seed = $('input'),
    quality = $('#quality')
  const el = $('section'),
    ctx = $('canvas').getContext('2d')
  for (const [i, p] of ports.entries()) {
    for (const suffix of ['', 'L', 'T'])
      route.add(new Option(p.name + ' · ' + ({ L: 'offshore', T: 'trail' }[suffix] || 'coastal'), i + suffix))
  }
  route.add(new Option('Bandit road', 'fight'))
  route.add(new Option('Kite chase', 'kite'))
  for (const [n, p] of people.entries()) route.add(new Option('Campaign · ' + p.name, 'story' + n))
  route.add(new Option('Mannar · roof leap', 'roofs'))
  for (const label of ['Sunset', 'Moon', 'Squall']) route.add(new Option(label, label))
  route.value = params.get('lab') || '0'
  if (!route.value) route.value = '0'
  seed.value = Number(params.get('seed')) || 5
  quality.value = api.config.quality
  let run,
    paused = false,
    single = false,
    auto = true,
    samples = [],
    gates = [],
    lastReport = 0,
    active,
    result
  function hold(v) {
    paused = v
    $('#hold').textContent = paused ? 'Resume' : 'Pause'
  }
  function pilot(v) {
    auto = v
    $('#pilot').textContent = v ? 'Take helm' : 'Autopilot'
    $('#pilot').classList.toggle('on', v)
  }
  function restart() {
    seed.value = Math.min(99999, Math.max(1, Math.floor(Number(seed.value) || 5)))
    const key = route.value,
      i = Number(key[0]) || 0,
      trail = key.endsWith('T')
    const sailing = /^[012]L?$/.test(key)
    const story = key.startsWith('story'),
      roof = key === 'roofs'
    const game = api.reset(newRun(story ? Number(key.at(-1)) : 1, Number(seed.value)))
    run = story || roof ? journey(game, api.click, roof) : null
    const { s } = game
    active = game
    s.port = i
    if (key === 'fight') startFight(game, true)
    else if (key === 'kite') startKites(game)
    else if (roof) {
      const r = roofs(0)[4],
        p = tile(r, 0.04, r.d + 0.88)
      Object.assign(s, p, { y: 1.22, yaw: bearing(p, r), heading: bearing(p, r) })
    } else if (story) s.port = 0
    else if (trail) trailhead(game, i)
    else if (sailing) startCharter(game, key.endsWith('L'))
    else {
      Object.assign(s, {
        port: -1,
        x: 68,
        z: -65,
        heading: 0.69,
        yaw: 0.69,
        y: 0,
        time: key === 'Squall' ? 35 : 1,
      })
      if (key === 'Squall') s.seed = 27
      s.ship.day = key === 'Moon' ? 0.5 : key === 'Sunset' ? 0.285 : 0
      game.speed = 7
    }
    api.ready()
    pilot(!trail)
    hold(false)
    single = false
    result = ''
    samples = []
    gates = []
    lastReport = 0
    $('#pilot').hidden = trail
    const url = new URL(location.href)
    url.searchParams.set('lab', key)
    url.searchParams.set('seed', seed.value)
    history.replaceState(null, '', url)
  }
  $('#fold').onclick = (e) => {
    node.classList.toggle('mini')
    e.target.textContent = el.classList.toggle('fold') ? 'Run log +' : 'Run log −'
  }
  $('#hold').onclick = () => hold(!paused)
  $('#step').onclick = () => {
    hold(true)
    single = true
  }
  $('#pilot').onclick = () => pilot(!auto)
  $('#reset').onclick = route.onchange = seed.onchange = restart
  quality.onchange = () => api.quality(quality.value)
  const snapshot = () => ({
    journey: run?.info(),
    route: route.value,
    seed: active.s.seed,
    quality: quality.value,
    result,
    gates,
    samples,
  })
  $('#export').onclick = () => {
    const a = document.createElement('a')
    a.download = 'monsoon-' + route.value + '-' + seed.value + '.json'
    a.href = URL.createObjectURL(new Blob([JSON.stringify(snapshot())], { type: 'application/json' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  node.addEventListener('keydown', (e) => e.stopPropagation())
  node.addEventListener('pointerdown', (e) => e.stopPropagation())
  node.addEventListener('click', (e) => e.stopPropagation())
  restart()
  return {
    snapshot,
    advance(dt, panel) {
      if (auto && run && !paused) {
        if (['market', 'talk', 'ending', 'passages'].includes(panel) && !run.info().done && !run.info().error)
          run.step()
        const info = run.info()
        if (info.error || info.done) {
          result = info.error || info.phase
          if (panel === 'market') api.click('close')
          hold(true)
        }
      }
      if (panel === 'rendezvous' && auto) api.supply()
      if (panel === 'fightResult') result = active.fight.win ? 'Road clear' : 'Defeat'
      if (panel === 'kiteResult') result = active.kites.win ? 'Five jumps' : 'Miss'
      if (panel === 'receipt') result = 'Landed'
      if (panel === 'loss') result = 'Lost'
      if (single) {
        single = false
        return 1 / 60
      }
      return paused ? 0 : dt * Number($('#rate').value)
    },
    drive(g) {
      if (!auto || g !== active) return
      if (g.fight) return fightPilot(g)
      if (run) return run.step()
      if (g.kites) {
        if (!g.motion && g.kites.margin < 1.01) g.press(' ')
        return { x: 0, z: 1 }
      }
      if (g.s.port >= 0) return
      if (g.s.ship.run) return helm(g)
      return { x: 0.14 * Math.sin(g.s.time), z: 0.68 }
    },
    report(now, delta, g) {
      if (g !== active) return
      const r = g.s.ship.run
      if (r && r.leg > gates.length) gates.push(+r.time.toFixed(3))
      if (!paused && !result && delta > 0 && !api.panel()) {
        if (samples.length >= 3600) samples.splice(0, 600)
        samples.push([
          +delta.toFixed(2),
          +g.s.time.toFixed(2),
          +g.s.x.toFixed(2),
          +g.s.z.toFixed(2),
          api.view.r.info.render.calls,
        ])
      }
      if (now - lastReport < 220) return
      lastReport = now
      const recent = samples.slice(-120).map((m) => m[0])
      ctx.clearRect(0, 0, 540, 32)
      recent.forEach((ms, i) => {
        ctx.fillStyle = ms > 34 ? '#ed7761' : ms > 19 ? '#ebc480' : '#80bba5'
        ctx.fillRect(i * 4.5, 32 - ms * 0.72, 3.8, ms * 0.72)
      })
      recent.sort((a, b) => a - b)
      const p95 = recent[Math.floor(recent.length * 0.95)] || 0
      $('output').textContent =
        (result || run?.info().phase || (paused ? 'Held' : g.s.time.toFixed(1) + ' s')) +
        ' · p95 ' +
        p95.toFixed(1) +
        ' ms · ' +
        recent.filter((m) => m > 33.5).length +
        ' slow / ' +
        recent.length
    },
  }
}
