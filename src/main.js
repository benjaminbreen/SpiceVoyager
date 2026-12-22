import { tickOutlook, sighted, clue } from './outlook.js'
import { trade, placeAt } from './townActs.js'
import { daylight, hourOf } from './daylight.js'
import { canSight, newSight, tickSight, keepSight } from './starSight.js'
import { underway, passagePose, tickGale, drawSight, holdButton } from './passageView.js'
import { book, bookAction, captainTalk, marketCall } from './companyBook.js'
import { appearance, passerby } from './appearance.js'
import { pedestrian, advanceFleet } from './company.js'
import { marketAction } from './trade.js'
import { changeFit } from './hold.js'
import { defaultBuyer } from './commerce.js'
import { castLead, crossBar } from './landfall.js'
import { sandbarPage, pilotCall } from './freightBook.js'
import { dangerHUD, dangerPage } from './dangerUI.js'
import { trusted } from './goodname.js'
import { mountLetter, mountBundle, namePage, namePanel, sightPage } from './letterUI.js'
import {
  openHaggle,
  haggleTick,
  reply,
  shake,
  press as pressDeal,
  handFreight,
  showing,
  stage as places,
} from './haggle.js'
import { hagglePage, drawHaggle, drawPatience } from './haggleUI.js'
import { follow, sightsIn, offered } from './leads.js'
import { recover } from './survival.js'
import { prospect, midair } from './drop.js'
import { dealAtSea, recoverCrew, seaTraffic } from './shipping.js'
import { landingLink, quayBook } from './quayBook.js'
import { quayDeal, stations, quayMark } from './quay.js'
import { doWork } from './piecework.js'
import { receipt as workReceipt } from './workbench.js'
import { province } from './neighbours.js'
import { harbourBook, beginnings } from './portBook.js'
import {
  windActive,
  titleStage,
  page as windPage,
  wheel,
  connectWheel,
  mountBridge,
  tones,
} from './windrose.js'
import { helmActive, dressHelm, helmSet, helmOptions, mountHelm } from './helm.js'
import { impact, jolt, settle, shakeLevels, stall } from './impact.js'
import { giveOrder } from './orders.js'
import { mountOrders } from './ordersUI.js'
import { mountHeel } from './heelUI.js'
import { lightning, reading } from './squalls.js'
import { cover, switcher, pageHead, pausePage, quayTitle } from './calico.js'
import { startParley, parleyLink, ledger as privateLedger } from './parley.js'
import { exchange } from './exchange.js'
import { welcome } from './work.js'
import { indoors } from './households.js'
import { landmarks as oldGoaSites } from './velha.js'
import { routePage, stopsPage, market as freightPage } from './routeUI.js'
import {
  buy,
  returnLot,
  sellLots,
  callAt,
  location as outpostHere,
  castOff,
  advancePassage,
  passageChoice,
  station,
  offshore,
  outposts,
  farPort,
} from './trade.js'
import { regionOf, landHeight, allPorts as ports } from './coasts.js'
import { entries, localId } from './gazetteer.js'
import { portPlan } from './portPlan.js'
import { streetRoute } from './portWalk.js'
import { mouseAim } from './mouseAim.js'
import { battleHUD } from './fightUI.js'
import { startFight, leaveFight } from './combat.js'
import { startKites, leaveKites } from './kites.js'
import { Presentation, step } from './presentation'
import {
  caveNames,
  chooseRoom,
  counteroffer,
  descend,
  followClue,
  approachDesk,
  nextSeal,
  packingOffer,
  surface,
  winTrial,
} from './caves'
import { caveHUD, cavePage } from './caveBook'
import { mountTrial } from './trials'
import { ledger, instruments, stops } from './ledger'
import { stock, startCharter, takeTender, refit, swell } from './passage'
import { inns, height, bank } from './coasts'
import { handheld } from './mesh'
import { fitting } from './fitting'
import { equip, learn, goods as wardrobe } from './kit.js'
import { besideBoat, hulls } from './smallboats.js'
import { vaultAt, approach, link, underfoot, roofStart, roofs, tile } from './parkour'
import { outerNames, paths, camp, inland, site } from './coasts'
import { trailhead, stage } from './field'
import { pageFor, commission, button } from './journal'
import { crafts, resident } from './households'
import { playMove, puzzle, complete, leave, startDive, closestShell } from './work'
import { windAngle, doors } from './world'
let trialUI, task
import { asset } from './assets'
import { Pad } from './pad'
import { View } from './view'
import { Game } from './game'
import {
  runGate,
  steps,
  allSold,
  solved,
  newRun,
  goods,
  people,
  pt,
  price,
  dist,
  has,
  clamp,
  bearing,
  target,
  qualifies,
  wrap,
  TAU,
  floor,
} from './world'
import { Sound } from './audio'
import { soundScene } from './soundscape.js'
import { tracks as soundtrack } from './score.js'
import { drawChart, updateLocalMap } from './chart'

const pad = new Pad()
const $ = (id) => document.getElementById(id)
const shapes = {
  survey: 'M3 9V3H9M15 3H21V9M3 15V21H9M15 21H21V15M5 15l5-6 4 4 2-2 3 4',
  compass: 'M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9ZM12 1v22M1 12h22M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3',
  sail: 'M2 17h20l-4 4H6ZM12 2v15M10 5 3 14h7ZM14 5l7 9h-7Z',
  settings:
    'M2 6h4m4 0h12M2 12h12m4 0h4M2 18h6m4 0h10M8 4a2 2 0 1 0 .01 0M16 10a2 2 0 1 0 .01 0M10 16a2 2 0 1 0 .01 0',
  map: 'M2 5 9 2l6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
  bag: 'M7 8c-9 12-4 14 5 14S26 20 17 8L20 3l-6 1-2-2-3 2-5-1ZM6 8h12M9 12h5a2 2 0 0 1 0 4h-4m2-5v8',
  close: 'M5 5l14 14M19 5 5 19',
  prev: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  coin: 'M12 2a10 10 0 1 0 .01 0M12 5a7 7 0 1 0 .01 0M12 8l3 4-3 4-3-4Z',
  staff: 'M3 21 15 9M18 2a4 4 0 1 0 .01 0M6 15l3 3',
  line: 'M2 20Q16 22 13 13C8-1 1 11 7 13S20 10 19 2M14 5l5-3 2 5',
  book: 'M12 6c-3-3-7-3-10-3v15c4 0 7 0 10 3 3-3 6-3 10-3V3c-4 0-7 0-10 3v15',
  pause: 'M8 4v16m8-16v16',
  help: 'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1',
}
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${shapes[k]}"/></svg>`
const btn = (id, title, k) =>
  `<button type="button" class="round" title="${title}" aria-label="${title}" data-a="${id}">${icon(k || id)}</button>`
const art = (k) =>
  goods[k].img
    ? `<img class="item" alt="" src="${asset(goods[k].img + '_icon.webp')}">`
    : '<span class="item"><svg viewBox="0 0 60 60"><path d="M4 38 10 21 28 12 49 19 56 37 40 48 16 47Z" fill="#ad8c66" stroke="#73522f" stroke-width="2"/><path d="M5 37 11 21 30 13 49 20 35 27 18 24 24 33Z" fill="#fff2cc"/><path d="M26 32 46 26 51 35 34 43Z" fill="#ddc39b"/></svg></span>'
const labMode = import.meta.env.DEV && new URLSearchParams(location.search).has('lab')
let lab
function read(k) {
  if (labMode && k !== 'settings') return null
  try {
    return JSON.parse(localStorage.getItem('monsoon.' + k))
  } catch {
    return null
  }
}
function store(k, v) {
  if (labMode) return
  try {
    localStorage.setItem('monsoon.' + k, JSON.stringify(v))
  } catch {
    flash('Storage unavailable · this play session will not save')
  }
}
const preferences = read('settings') || {}
const config = {
  tone: 'light',
  theme: 'lagoon',
  style: 'Sunwash',
  quality: handheld ? 'Light' : 'Balanced',
  sound: 42,
  scale: 100,
  music: true,
  soundtrack: 'auto',
  musicLevel: 75,
  effectsLevel: 82,
  environmentLevel: 72,
  mouseAim: 'Hybrid',
  sense: 100,
  // Helm interface options.
  gauge: 'dials',
  face: 'rutter',
  feedback: 'lively',
  // Camera shake and hit-stop: Full, Gentle or Off.
  shake: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Off' : 'Full',
  ...preferences,
  // Previous versions stored false even when the player never opened Settings.
  mapRevision: 1,
  localMap: preferences.mapRevision ? preferences.localMap !== false : true,
  // Install the new presentation once. Keep the old theme on hand for Classic.
  layout: preferences.tone && preferences.layout ? preferences.layout : 'windrose',
}
// Set once the HUD is mounted. flash() can run before that.
let helm = null
const timeText = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
const seed = () => Math.floor(Math.random() * 99999) + 1
let excursion = false,
  firstPort = 8
let save = read('v1'),
  id = save?.id ?? 0,
  menu = true,
  panel = '',
  playing = false,
  game = new Game(newRun(id, 1), event),
  keys = new Set(),
  hudText = '',
  msgTimer,
  areaTimer,
  cameraTime = 0
if (save) {
  save.mirrors ??= [3, 2]
  save.gusts ??= []
}
const view = new View($('world'))
const sound = new Sound(config, () => soundScene(game, menu, panel, view.t))
let stillPanel = null
let resolution = 1,
  elapsedFrames = 0,
  totalTime = 0
function adapt(dt) {
  if (!handheld || config.quality !== 'Light' || !playing || dt <= 0) return
  totalTime += dt
  if (++elapsedFrames < 60) return
  const old = resolution
  if (totalTime > 2.4) resolution = Math.max(0.68, resolution - 0.1)
  else if (totalTime < 1.52) resolution = Math.min(1, resolution + 0.05)
  if (old !== resolution) view.resize(0.62 * resolution)
  elapsedFrames = totalTime = 0
}
// Pale instruments glare after dark, so they change to the night tone by themselves.
// Pages keep the tone chosen in Settings.
let nightTone = false
function shadeTone() {
  const dark =
    !!game && playing && !panel && (!!game.s.room || daylight(hourOf(game.s)).night > (nightTone ? 0.35 : 0.6))
  if (dark === nightTone) return
  nightTone = dark
  document.body.dataset.tone = dark ? 'dark' : config.tone
}
function applyTone() {
  nightTone = false
  document.body.dataset.tone = config.tone
  document.body.classList.toggle('localMap', !!config.localMap)
  document
    .querySelectorAll('button.toneChoice')
    .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.a === 'tone-' + config.tone)))
}
function apply() {
  stillPanel = null
  // Helm is Windrose with its own instruments, so it keeps the Windrose rules.
  const layout = config.layout === 'helm' ? 'windrose' : config.layout
  document.body.dataset.layout = layout
  dressHelm(config)
  applyTone()
  document.body.dataset.theme = config.layout === 'classic' ? config.theme : layout
  document.documentElement.style.setProperty('--scale', config.scale / 100)
  impact.level = shakeLevels[config.shake] ?? 1
  $('world').style.filter = {
    Sunwash: 'none',
    'Cel print': 'contrast(1.035) saturate(1.05)',
    'Painted silk': 'saturate(1.46) contrast(1.09) sepia(.1)',
    'Moon indigo': 'brightness(.87) saturate(1.08) contrast(1.04)',
    'Old print': 'sepia(.64) contrast(1.13) saturate(.82)',
  }[config.style]
  const q = { Light: 0.62, Balanced: 1, Fine: 1.14 }[config.quality]
  view.resize(q * (config.quality === 'Light' ? resolution : 1))
  view.r.shadowMap.enabled = config.quality !== 'Light'
  sound.update()
  store('settings', config)
}
function saveGame() {
  if (!excursion && !menu && !game.reel && !game.motion) {
    if (game.s.merchant || game.s.botica) {
      const snap = structuredClone(game.s)
      if (game.kites) Object.assign(snap, game.kites.back)
      if (game.fight) Object.assign(snap, game.fight.back)
      store((game.s.botica ? 'botica' : 'trader') + game.s.id, snap)
      return
    }
    save = structuredClone(game.s)
    if (game.kites) Object.assign(save, game.kites.back)
    if (game.fight) Object.assign(save, game.fight.back)
    if (save.trial) {
      save.trial = null
      Object.assign(save, runGate)
      save.y = floor(0, save.x, save.z)
    }
    store('v1', save)
  }
}
function title() {
  $('hud').classList.remove('fighting')
  $('rival0').hidden = $('rival1').hidden = true
  let h = people[id]
  document.body.classList.remove('submerged', 'indoors', 'below')
  if (config.layout !== 'classic') {
    $('start').innerHTML = (windActive() ? titleStage : cover)(id, save, btn, read('botica' + id)?.botica)
    return
  }
  $('start').innerHTML =
    `<div class="corner">${btn('help', 'How to play') + btn('settings', 'Settings')}</div>
 <article><div class="brand"><div class="logoLine small">${icon('compass')}Indian Ocean &nbsp; · &nbsp; 1679</div><h1>Monsoon</h1>
 <div class="divider"><span>The Western Sea</span></div></div>
 <div class="tag">${h.role} &nbsp; / &nbsp; ${h.origin}</div>
 <div class="heroSelect">${btn('prev', 'Previous traveler')}<h2>${h.name}</h2>${btn('next', 'Next traveler')}
 <div class="pips">${people.map((_, i) => `<i class="${id === i ? 'active' : ''}"></i>`).join('')}</div></div>
 <p class="story">${h.story}</p><p class="goal">${h.goal}</p>
 <div class="ability">${icon('compass')} ${h.perk}</div>
 <div class="flex">${save ? `<button class="main" data-a="continue">Continue · ${people[save.id].name.split(' ')[0]} ${icon('next')}</button>` : ''}
 ${button('atlas', 'Twelve ports')} <button class="${save ? '' : 'main'}" data-a="new">${icon('sail')} ${save ? 'New voyage' : 'Begin voyage'}</button>${save ? '' : button('visit', 'Visit the diving family')}</div><button class="ramble" data-a="trails">Explore the wilds</button> <button class="ramble merchant" data-a="trader">Merchant voyage</button> <button class="ramble" data-a="botica">Private trade</button> <button class="ramble" data-a="regatta">Sailing practice</button> <button class="ramble" data-a="caves">Expeditions</button> <button class="ramble" data-a="bandits">Bandit road</button></article>`
}
function startInPort(s, i) {
  const p = ports[i],
    pier = i >= 3,
    yaw = p.sign === 1 ? 0 : Math.PI
  Object.assign(s, {
    port: i,
    visited: [i],
    x: p.x,
    z: pier ? -15 : p.z + p.sign * 9,
    y: pier ? 1.36 : 1.24,
    yaw,
    heading: yaw,
    goal: 'market',
    coins: 96,
    network: true,
    openVoyage: true,
    novice: true,
  })
}
function start(useSave, scenario) {
  view.overview = view.reach = 0
  view.zoom = 1
  view.site = null
  view.scan = 0
  clearTimeout(msgTimer)
  $('msg').style.opacity = 0
  game = new Game(scenario ?? (useSave ? structuredClone(save) : newRun(id, seed())), event)
  game.s.network = true
  game.nextPort = game.s.destination
  if (game.s.bourse || game.s.openVoyage) exchange(game.s)
  menu = false
  playing = true
  keys.clear()
  panel = ''
  hudText = ''
  $('start').hidden = true
  $('overlay').hidden = true
  $('hud').hidden = false
  touch()
  saveGame()
  locationTitle()
  cameraTime = 0
  if (game.s.life.over) return open('overboard')
  if (game.s.ship.trade.crossing) return open('crossing')
  if (game.s.ship.run?.choice === true) open('rendezvous')
  else if (game.s.ship.receipt) open('receipt')
}
function flash(m) {
  if (helm?.notice(m)) return
  clearTimeout(msgTimer)
  $('msg').textContent = m
  $('msg').style.opacity = 1
  msgTimer = setTimeout(() => ($('msg').style.opacity = 0), 3300)
}
function locationTitle(chamber) {
  let p = ports[game.s.port]
  const coastal = ports[regionOf(game.s)]
  clearTimeout(areaTimer)
  if (game.s.below) {
    $('area').innerHTML =
      (chamber || caveNames[game.s.port]) +
      '<span class="small">' +
      p.name +
      ' · Commission ' +
      (game.progress.level + 1) +
      '</span>'
  } else if (game.s.room || game.dive) {
    $('area').innerHTML = game.dive
      ? 'Oyster bank<span class="small">Gulf of Mannar</span>'
      : resident(game.s)[0] + '<span class="small">' + p.name + '</span>'
  } else if (game.s.country) {
    $('area').innerHTML = province(game.s.port).name + '<span class="small">' + p.name + '</span>'
  } else
    $('area').innerHTML =
      `${p?.name || (game.s.ship.trade.approach ? 'Landfall · ' + coastal.name : coastal.sub)}<span class="small">${p?.sub || (game.s.ship.trade.approach ? coastal.sub : 'Local waters')}</span>`
  $('area').style.opacity = 1
  areaTimer = setTimeout(() => ($('area').style.opacity = 0), 2100)
  helm?.arrive($('area'), game.s, !!(game.s.below || game.s.room || game.dive))
}
let stopTalking = null
let returnToCounter = null
function endTalk() {
  stopTalking?.()
  stopTalking = null
}
function speak(source, resume) {
  if (!['market', 'host', 'talk', 'factor'].includes(source) || !parleyLink(game.s, source)) return
  endTalk()
  mouse.cancel()
  playing = false
  panel = 'parley'
  keys.clear()
  touch()
  const root = $('overlay')
  root.hidden = false
  root.dataset.panel = 'parley'
  root.classList.remove('underway')
  stopTalking = startParley(game, source, root, {
    save: saveGame,
    resume,
    settings: (state) => {
      returnToCounter = () => speak(source, state)
      open('settings')
    },
    play: (k) => sound.fire(k),
    go: (k) => (k === 'close' ? close() : open(k)),
  })
}
// Thunder follows its flash by the time sound takes to cover the distance.
let stroke = null
const rolls = []
function thunder(s) {
  const heard = playing && !menu && !s.room && !s.below && !game.dive && !game.fight
  const next = heard ? lightning(s) : null
  if (next && next.id !== stroke) {
    stroke = next.id
    if (s.time - next.at < 0.5) rolls.push({ at: next.at + next.delay, d: next.d, x: next.x, z: next.z })
  }
  while (rolls.length && rolls[0].at <= s.time) {
    const roll = rolls.shift()
    if (!heard || s.time - roll.at > 1) continue
    const near = clamp(1 - roll.d / 520, 0.08, 1)
    sound.thunder(near, clamp(Math.sin(bearing(s, roll) - s.yaw) * 0.6, -0.6, 0.6))
    if (near > 0.72) jolt(0.34 * near, { rumble: 0.5 * near })
  }
}
// A blow the player should feel as well as hear.
function felt(k, v) {
  const s = game.s
  if (game.fight) return
  if (k === 'thud') {
    const force = typeof v === 'number' ? v : (v?.force ?? 2)
    if (s.port < 0 && !s.skiff) jolt(0.28 + 0.16 * force, { hold: force >= 2 ? 0.035 + 0.012 * force : 0 })
    else jolt(0.09 * force, { rumble: 0.1 * force })
  } else if (k === 'land' && game.landing > 0.45)
    jolt(0.55 * game.landing, { hold: game.landing > 0.8 ? 0.03 : 0 })
  else if (k === 'crest') jolt(0.14 + 0.04 * Math.min(v || 1, 4), { punch: 0.7, rumble: 0.25 })
  else if (k === 'frontHit') jolt(0.3, { punch: 0.5, rumble: 0.3 })
  else if (k === 'laidOver') jolt(0.9, { hold: 0.07, rumble: 1 })
  else if (k === 'capsize') jolt(1.2, { hold: 0.12, punch: 1, rumble: 1 })
  if (k === 'frontHit' || k === 'laidOver') sound.fire(k)
  if (k === 'capsize') {
    sound.fire('laidOver')
    sound.fire('thud', 3)
  }
}
function event(k, v) {
  helm?.event(k, v)
  felt(k, v)
  if (k === 'call') {
    sound.fire('click')
    if (helm?.say(v.who, v.text)) return
    return flash(v.who ? v.who + ' · ' + v.text : v.text)
  }
  if (k === 'order') {
    orderStrip.given(v)
    return sound.fire(v === 'topman' ? 'cloth' : v === 'purser' || v === 'cook' ? 'paper' : 'click')
  }
  if (['crest', 'rainOn', 'frontHit', 'laidOver', 'capsize'].includes(k)) return
  if (['overboard', 'flotsam', 'hailShip'].includes(k)) return open(k)
  if (k === 'host' && game.s.errand?.to === game.s.port + '-' + game.s.room?.id) return open(k)
  // Someone who sent for you about an order shows you the order first.
  if (k === 'host' && offered(game.s)) return open(k)
  if (k === 'factor' || (k === 'host' && game.s.port >= 3)) return speak(k)
  if (k === 'sight') {
    // Close the card facing the landmark.
    game.s.yaw = bearing(game.s, { x: v.X, z: v.Z })
    game.view = { ...v, look: game.outlook }
    game.outlook = null
    return open(k)
  }
  if (k === 'portVisit' || k === 'quay') return open(k)
  if (game.s.botica && ['host', 'talk', 'market'].includes(k)) return speak(k)

  if (['station', 'hail', 'passages', 'sandbar'].includes(k)) return open(k)
  if (k === 'swimMode') return touch(true)
  if (k === 'road') {
    mouse.cancel()
    view.wasMenu = true
    cameraTime = 0
    $('area').style.opacity = $('msg').style.opacity = 0
    keys.clear()
    touch()
    return
  }
  if (k === 'fightResult') {
    if (game.fight.practice && game.fight.win && game.fight.score > (read('roadBest') || 0))
      store('roadBest', game.fight.score)
    sound.fire(game.fight.win ? 'chime' : 'miss')
    return open('fightResult')
  }
  if (k === 'kiteResult') return open(k)
  if (k === 'trialCave') {
    playing = false
    keys.clear()
    panel = 'caveTrial'
    touch()
    const host = $('overlay')
    host.dataset.panel = panel
    host.hidden = false
    const room = game.cavern.rooms[v]
    trialUI = mountTrial(host, room.kind, room.seed, {
      sound,
      port: game.s.port,
      close,
      win() {
        close()
        winTrial(game, v)
      },
    })
    return
  }
  if (k === 'chamber') return locationTitle(v)
  if (k === 'victory') {
    $('area').style.opacity = 0
    return sound.fire('burst')
  }
  if (k === 'jobDone') game.lastJob = v
  if (
    [
      'caveChart',
      'caveExit',
      'caveDepth',
      'caveClue',
      'caveHearing',
      'caveReceipt',
      'caveBargain',
      'caveTalk',
      'jobDone',
    ].includes(k)
  )
    return open(k)
  if (['court', 'loss', 'rendezvous', 'receipt'].includes(k)) return open(k)
  if (k === 'save') return saveGame()
  if (['host', 'folio', 'wages', 'delivered'].includes(k)) {
    $('area').style.opacity = 0
    if (k === 'wages' || k === 'delivered') sound.fire('silver')
    return open(k)
  }
  if (k === 'record' && excursion) return
  if (k === 'record') {
    const best = read('best') || {}
    let id = game.s.id
    best[id] = Math.min(best[id] || Infinity, game.s.time)
    store('best', best)
    sound.fire('burst')
    open('record')
    return
  }
  if (k === 'notice') return flash(v)
  if (k === 'hook') {
    cameraTime = 0
    $('msg').style.opacity = 0
  }
  if (k === 'tender') {
    $('msg').style.opacity = 0
    touch()
    cameraTime = 0
    view.pitch = game.s.skiff ? 0.36 : 0.307
    view.reach = 0
    view.wasMenu = true
    sound.fire('splash', { kind: 'entry', side: 0, power: 0.94 })
    return
  }
  if (k === 'travel') {
    if (game.s.port >= 3) view.reach = 0
    $('msg').style.opacity = 0
    $('vignette').animate([{ backgroundColor: '#251318' }, { backgroundColor: 'transparent' }], {
      duration: 460,
      easing: 'ease-out',
    })
    locationTitle()
    touch()
    cameraTime = 0
    view.pitch = game.s.port < 0 ? 0.214 : 0.34
  }
  if (k === 'market' || k === 'talk' || k === 'ending') return open(k)
  if (k === 'burst' && (v === 'light' || v === 'weight')) {
    view.burst(game)
    sound.fire('burst')
    return
  }
  if (k === 'burst') {
    view.burst(game)
    let el = $('prize')
    el.innerHTML = `${art(v)}<div><div class="tag">Added to your cabinet</div><strong>${goods[v].label}</strong></div>`
    el.getAnimations().forEach((a) => a.cancel())
    el.animate(
      [
        { opacity: 0, transform: 'translate(-50%,22px) scale(.89)' },
        { opacity: 1, transform: 'translate(-50%,0)', offset: 0.1 },
        { opacity: 1, transform: 'translate(-50%,0)', offset: 0.82 },
        { opacity: 0, transform: 'translate(-50%,-8px)' },
      ],
      { duration: 2300 },
    )
    helm?.prize(el)
  }
  sound.fire(k, k === 'land' ? game.landing : v)
}
function close() {
  if (game.s.life.over && !menu) return
  if (returnToCounter) {
    const resume = returnToCounter
    returnToCounter = null
    return resume()
  }
  endTalk()
  endHaggle()
  game.counter = game.desk = null
  if (game.s.ship.trade.crossing) return
  if (panel === 'passages' && game.s.port < 0 && offshore(game.s)) {
    game.s.ship.trade.declined = true
    if (game.s.goal === 'outward') game.s.goal = 'market'
  }
  if (panel === 'fightResult' && game.fight?.finished) return click('road-out')
  if (panel === 'kiteResult' && game.kites?.finished) {
    leaveKites(game)
    view.wasMenu = true
    if (excursion) return click('title')
  }
  trialUI?.destroy()
  trialUI = null
  if (panel === 'rendezvous' && game.s.ship.run?.choice === true) return
  game.yard = null
  game.onDeck = null
  game.book = null
  game.dialog = null
  game.fitting = null
  if (
    panel === 'pause' &&
    wheelKey &&
    !menu &&
    windActive() &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    const card = $('overlay').querySelector('.roseFace')
    if (card) {
      const ghost = card.cloneNode(true)
      ghost.classList.add('packing')
      ghost.style.width = ghost.style.height = card.clientWidth + 'px'
      document.body.append(ghost)
      ghost
        .animate(
          [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0, transform: 'translate(44vw,-43vh) rotate(75deg) scale(.1)' },
          ],
          { duration: 235, easing: 'cubic-bezier(.51,.1,.57,1)' },
        )
        .finished.then(
          () => ghost.remove(),
          () => ghost.remove(),
        )
    }
  }
  wheelKey = null
  heldDial = null
  panel = ''
  $('overlay').hidden = true
  keys.clear()
  playing = !menu
  touch()
}
// The market keeps the merchant in view wherever the page leaves room for it.
const counterOpen = (s) =>
  s.openVoyage && config.layout !== 'classic' && config.layout !== 'calico' && s.port >= 0 && !s.room && !s.country && dist(s, places(s.port).mid) < 9
// The clerk's page is set at the ledger table, with both of you in view.
const atDesk = (s) => {
  if (!s.openVoyage || config.layout === 'classic' || config.layout === 'calico') return false
  return s.port >= 0 && !s.room && !s.country && dist(s, stations(s).clerk) < 4
}
// Porters clear away whatever was sold, once the page is closed.
function haulAway(before) {
  const kept = new Set(game.s.ship.trade.lots),
    keys = before.filter((l) => !kept.has(l)).map((l) => l.key)
  if (!keys.length) return
  trade(game, keys[0], false)
  if (game.haul?.port !== game.s.port || game.haul.out) game.haul = null
  game.haul = { port: game.s.port, keys: [...(game.haul?.keys ?? []), ...keys] }
}
function beginHaggle() {
  const s = game.s,
    before = [...s.ship.trade.lots],
    freight = handFreight(s),
    h = openHaggle(s)
  if (freight) {
    sound.fire('silver')
    saveGame()
  }
  if (!h) return open('market')
  const mark = places(s.port).hero
  Object.assign(s, { x: mark.x, z: mark.z, heading: Math.PI - mark.yaw, yaw: s.port < 3 ? 0 : Math.PI })
  game.speed = game.vx = game.vz = 0
  game.sitting = game.emotion = null
  Object.assign(h, { before, freight })
  // Reduced motion also means no clock, and the gestures in words.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) h.learning = true
  game.haggle = h
  sound.fire('cloth')
  open('haggle')
}
function endHaggle() {
  const h = game.haggle
  if (!h) return
  game.haggle = null
  if (h.sold || h.freight) haulAway(h.before)
}
function dealt(h, right) {
  sound.fire(right ? 'pluck' : 'miss', h.won + 1)
  drawHaggle(game.s, h)
}
function runHaggle(dt) {
  const h = game.haggle
  if (!h) return
  const before = showing(h)
  const change = haggleTick(game.s, h, dt)
  drawPatience(h)
  if (change === 'stop') return open('market')
  if (change === 'late') return dealt(h, false)
  if (change === 'clasp') saveGame()
  if (change) sound.fire({ tell: 'click', close: 'click', clasp: 'cloth', count: 'silver', done: h.sold?.over ? 'chime' : 'paper' }[change])
  if (change || before !== showing(h)) drawHaggle(game.s, h, !change)
}
let watch = 0
let wheelKey = null,
  heldDial = null
function open(k) {
  if (game.s.life.over) k = 'overboard'
  if (game.s.life.wreck && !game.s.life.over && !['pause', 'settings', 'help'].includes(k))
    return flash('Swim for shore · Q to face land')
  if (!['settings', 'help'].includes(k)) returnToCounter = null
  endTalk()
  if (view.site) view.site = null
  if (game.s.ship.trade.crossing && k !== 'crossing') return
  if (game.s.skiff && ['orders', 'yard', 'passages'].includes(k))
    return flash('Return to your ship for ocean passages')
  if (k === 'crossing') {
    watch = 0
    const q = game.s.ship.trade.crossing
    // Something on the way is met at night, half way across.
    game.watch = q.fast && q.phase !== 'out' ? 0.5 : 0
    if (q.phase === 'out') game.seaTime = game.gale = 0
  }
  mouse.cancel()
  if (game.fight) k = game.fight.finished ? 'fightResult' : 'fightPause'
  if (game.kites && k !== 'kiteResult') k = game.kites.finished ? 'kiteResult' : 'kitePause'
  if (game.s.below) {
    if (k === 'map' || k === 'journal') k = 'caveChart'
    if (k === 'pause') k = 'cavePause'
    if (k === 'caveChart') sound.fire('paper')
  }
  if (k !== 'company') {
    game.book = null
    game.onDeck = null
  }
  if (k !== 'yard') game.yard = null
  if (k !== 'sight') game.view = null
  if (k !== 'haggle') endHaggle()
  if (k !== 'market') game.counter = null
  else if (counterOpen(game.s)) game.counter ??= { clock: 0 }
  if (k !== 'quay') game.desk = null
  else if (atDesk(game.s) && !game.desk) {
    game.desk = { clock: 0 }
    game.s.yaw = game.s.heading = bearing(game.s, stations(game.s).clerk)
  }
  if (k === 'orders' && (game.motion || game.reel || game.s.trial || game.s.room))
    return flash('Finish this activity or step outdoors first')
  if (k === 'yard') game.yard ??= { turn: -1.11 }
  if (k === 'journal' || k === 'folio' || k === 'map') sound.fire('paper')
  playing = false
  keys.clear()
  stillPanel = null
  const previousPanel = panel
  panel = k
  wheelKey = null
  game.dialog = null
  if (k !== 'kit') game.fitting = null
  touch()
  let s = game.s,
    h = people[s.id],
    p = ports[s.port]
  let name,
    sub = 'Monsoon  /  1679',
    body = ''
  const cash = `${icon('coin')} ${s.coins} silver`
  let buttons = (list) => list.map(([a, b]) => `<button data-a="${a}">${b}</button>`).join('')
  if (k === 'company') {
    const root = $('overlay')
    root.dataset.panel = k
    root.classList.remove('underway')
    root.hidden = false
    root.innerHTML = book(game)
    const form = root.querySelector('#captainTalk')
    if (form)
      form.onsubmit = (e) => {
        e.preventDefault()
        captainTalk(game, form, saveGame, () => open('company'))
      }
    return
  }
  if (['overboard', 'flotsam', 'hailShip', 'harbour'].includes(k)) {
    ;[name, sub, body] = dangerPage(s, k)
  } else if (['quay', 'quayWork', 'quayTrade'].includes(k)) {
    ;[name, sub, body] = quayBook(s, k)
  } else if (k === 'atlas') {
    ;[name, sub, body] = beginnings(id, firstPort, !!save)
  } else if (k === 'sandbar') {
    ;[name, sub, body] = sandbarPage(s)
  } else if (['passages', 'crossing', 'station', 'hail'].includes(k)) {
    ;[name, sub, body] = routePage(game, k)
  } else if (k === 'fightPause' || k === 'fightResult') {
    const c = game.fight,
      pause = k === 'fightPause',
      best = read('roadBest')
    name = pause ? 'Bandit road' : c.win ? (c.practice ? 'Road clear' : 'Wool recovered') : 'Driven back'
    sub = ports[s.port].name + ' · Round ' + (c.round + 1) + ' / ' + c.waves.length
    body =
      '<p>' +
      c.score +
      ' points · ' +
      c.elapsed.toFixed(1) +
      ' s · ' +
      c.parries +
      ' parries · ' +
      c.evades +
      ' perfect dodges · best chain ×' +
      c.high +
      '</p>'
    if (c.practice && best) body += '<p>Best practice score · ' + best + '</p>'
    if (!c.practice && c.win) body += '<p>+35 silver · Take the wool back to the shepherd.</p>'
    else
      body +=
        '<p>Guard the amber flash just before contact to open a counter. Dodge the red rush. Chain three hits against a raised shield.</p><p class="caption">Q locks on or releases · E switches target · F strikes · hold R to guard · Space or X dodges. Move sideways to sidestep.</p>'
    if (pause && !handheld)
      body +=
        '<p>Left click to strike, hold to charge. Right click guards. Middle click locks on and the wheel switches opponents. With hybrid aiming, point high or low, or flick as you release.</p><label class="row">Mouse attacks <select data-field="mouseAim">' +
        ['Hybrid', 'Assisted']
          .map((v) => '<option ' + (config.mouseAim === v ? 'selected' : '') + '>' + v + '</option>')
          .join('') +
        '</select></label>'
    body +=
      '<div class="flex">' +
      (pause ? button('close', 'Resume', true) : '') +
      (!pause && (!c.win || c.practice) ? button('road-retry', 'Try again', true) : '') +
      button(
        'road-out',
        c.practice ? 'End practice' : c.win ? 'Return to trail' : 'Retreat',
        !pause && c.win && !c.practice,
      ) +
      '</div>'
  } else if (k === 'kitePause' || k === 'kiteResult') {
    const race = game.kites
    const best = s.kiteBest
    name =
      k === 'kitePause'
        ? 'Kite chase'
        : race.win
          ? race.record
            ? 'New best time'
            : 'Across the rooftops'
          : 'Missed the eaves'
    sub = 'Mannar · ' + race.elapsed.toFixed(2) + ' s · ' + race.index + ' / 5'
    body =
      '<p>' +
      race.perfect +
      ' perfect jumps' +
      (race.pay ? ' · +' + race.pay + (race.pay === 1 ? ' pearl' : ' pearls') : '') +
      (best ? ' · Best ' + best.time.toFixed(2) + ' s' : '') +
      '</p>'
    body +=
      '<p class="caption">Run forward. Jump between the pennants when the band turns green for a burst on landing. The turquoise kite follows your fastest run.</p>'
    body +=
      '<div class="flex">' +
      (k === 'kitePause' ? button('close', 'Resume', true) : '') +
      button('kite-start', 'Run again', k === 'kiteResult') +
      button('kite-out', 'Leave race') +
      '</div>'
  } else if (
    [
      'caves',
      'caveChart',
      'cavePause',
      'caveExit',
      'caveDepth',
      'caveClue',
      'caveHearing',
      'caveReceipt',
      'caveBargain',
      'caveTalk',
      'jobDone',
    ].includes(k)
  ) {
    ;[name, sub, body] = cavePage(k, game, menu, excursion)
  } else if (['orders', 'yard', 'rendezvous', 'loss', 'receipt', 'court'].includes(k)) {
    ;[name, sub, body] = ledger(k, s, excursion)
    if (k === 'orders' && !s.ship.run)
      body =
        '<div class="flex">' +
        (s.company ? button('co:offers', 'Captains & crew · N') : '') +
        button('passages', 'Ocean chart', true) +
        button('map', 'Local waters') +
        landingLink(s) +
        button('harbour', 'Harbour watch & ships') +
        button(station(s) ? 'market' : 'track-market', station(s) ? 'Trade' : 'Find the market') +
        '</div>' +
        body
  } else if (['host', 'folio', 'wages', 'delivered', 'work', 'journal'].includes(k)) {
    ;[name, sub, body] = localId(s) >= 3 ? harbourBook(s, k) : pageFor(k, game, task)
  } else if (k === 'kit') {
    game.fitting ??= { selected: s.kit.coat, turn: -0.27, detail: false }
    name = 'Outfit'
    sub = h.name + ' · ' + s.coins + ' silver'
    body = fitting(s, game.fitting)
  } else if (k === 'line') {
    name = resident(s)[1]
    sub = p.name + ' · A longer line'
    body =
      '<p>“' +
      [
        'That short line of yours would scarcely reach the bottom of my boat. Here, take the coil off the peg.”',
        'My cousin unloads pepper downriver. He swears by this line. You’ll find a use for it on those cliffs.”',
        'I kept this coil for the next cargo of cotton. Take it, and tell the boatman who sent you.”',
      ][s.port] +
      '</p><p class="caption">Coir line equipped · four more paces of reach</p>' +
      button('host', 'Back to work', true)
  } else if (k === 'record') {
    name = 'Master of the crossing'
    sub = 'Four rarities · voyage complete'
    body = `<p>${h.end}</p><h3>${timeText(s.record)} · ${s.earned} silver</h3><p>Best crossing with ${h.name} · ${timeText(read('best')?.[s.id] || s.time)}</p><div class="flex">${buttons(
      [
        ['close', 'Keep sailing'],
        ['title', 'New voyage'],
      ],
    )}</div>`
  } else if (k === 'settings') {
    name = 'Settings'
    sub = 'Appearance & sound'
    const opts = (key, arr) =>
      `<select aria-label="${key}" data-field="${key}">${arr.map((v) => `<option ${config[key] === v ? 'selected' : ''}>${v}</option>`).join('')}</select>`
    const slider = (key, l, min, max) =>
      `<label class="row">${l}<input data-field="${key}" type="range" min="${min}" max="${max}" value="${config[key]}"></label>`
    body = `<div class="tag">Interface</div>${switcher(config.layout)}${windActive() ? tones(config) : ''}${helmActive() ? helmOptions(config) : ''}
    <div class="classicOptions"><div class="tag">Classic themes</div><div class="grid">${Object.entries({
      lagoon: 'Lacquer & gold',
      indigo: 'Silk & coral',
      paper: 'Vellum & ink',
      jade: 'Jade & pearl',
      imprint: 'Woodcut',
    })
      .map(
        ([a, b]) =>
          `<button data-a="skin-${a}" class="${config.layout === 'classic' && a === config.theme ? 'on' : ''}">${b}</button>`,
      )
      .join('')}</div></div>
 <div class="preferences"><section><div class="tag">Picture & controls</div>
 ${slider('scale', 'Interface size', 85, 125)}
 <label class="row">World style ${opts('style', ['Sunwash', 'Cel print', 'Painted silk', 'Moon indigo', 'Old print'])}</label>
 <label class="row">Graphics ${opts('quality', ['Light', 'Balanced', 'Fine'])}</label>
 ${slider('sense', 'Camera speed', 45, 180)}
 ${handheld ? '' : '<label class="row">Mouse attacks ' + opts('mouseAim', ['Hybrid', 'Assisted']) + '</label>'}
 <label class="row">Shake on impact ${opts('shake', ['Full', 'Gentle', 'Off'])}</label>
 </section><section><div class="tag">Sound</div><div class="soundMix">
 ${slider('sound', 'Master volume', 0, 100)}
 ${slider('effectsLevel', 'Effects', 0, 100)}
 ${slider('environmentLevel', 'Ambience', 0, 100)}
 ${slider('musicLevel', 'Music volume', 0, 100)}
 </div>
 <div class="row"><label>Music <input type="checkbox" data-field="music" ${config.music ? 'checked' : ''}></label>
 <select aria-label="Soundtrack" data-field="soundtrack"><option value="auto">Follow the voyage</option>
 ${Object.entries(soundtrack)
   .map(
     ([key, track]) =>
       `<option value="${key}" ${config.soundtrack === key ? 'selected' : ''}>${track.title}</option>`,
   )
   .join('')}</select></div></section></div>
 <div class="flex">${buttons([
   ['help', 'Controls'],
   ['close', 'Done'],
 ])}</div>`
  } else if (k === 'pause') {
    name = excursion ? 'Outing paused' : 'Voyage paused'
    sub = h.name + ' · ' + (p?.name || 'At sea')
    if (config.layout === 'calico' && !game.dive) {
      body = pausePage(
        [
          ['close', 'Resume'],
          ['map', 'Sea chart'],
          ['journal', 'House book'],
          ['bag', 'Cargo'],
          ['kit', 'Outfit'],
          ['help', 'Controls'],
          ['settings', 'Settings'],
          ['title', excursion ? 'End outing' : 'Save & title'],
          ...(s.botica ? [['new-ledger', 'Start a fresh trade']] : []),
        ],
        s.botica ? privateLedger(s) : h.goal,
      )
    } else
      body = game.dive
        ? `<p>The dive is paused. Returning to the title or reloading resets the dive.</p>${button('close', 'Resume', true)}${button('title', 'Title')}`
        : (s.botica
            ? privateLedger(s)
            : `<p>${h.goal}</p><p class="caption">Sell all four rarities · ${timeText(s.record || s.time)} elapsed · ${read('best')?.[s.id] ? timeText(read('best')[s.id]) + ' best' : 'No record yet'}</p>`) +
          `<div class="grid">${buttons([
            ['close', 'Resume'],
            ['map', 'Sea chart'],
            ['journal', 'House book'],
            ['bag', 'Cargo'],
            ['kit', 'Outfit · G'],
            ['help', 'Controls'],
            ['settings', 'Settings'],
            ['title', excursion ? 'End outing' : 'Save & title'],
            ...(s.botica ? [['new-ledger', 'Start a fresh trade']] : []),
          ])}</div>`
  } else if (k === 'new-ledger') {
    name = 'A fresh trade in Goa'
    sub = h.name
    body =
      '<p>Replace this traveler’s private trade save with a different set of goods, contacts and buyers? The other travelers and campaign are kept.</p>' +
      buttons([
        ['pause', 'Keep playing'],
        ['fresh-ledger', 'Replace private trade'],
      ])
  } else if (k === 'trails') {
    name = 'Explore the wilds'
    sub = menu
      ? 'Free exploration · ' + people[id].name
      : 'Overland routes · ' + (s.shells?.length || 0) + ' shells'
    body =
      (menu
        ? '<p>Choose a trail. Your saved voyage stays untouched. These outings end when you return to the title.</p>'
        : '<p>Choose a trail to track from your current position. Follow the dirt track inland to the fire.</p>') +
      (menu
        ? '<button class="trek" data-a="goa"><b>Old Goa · 1679</b><span>Inspect the skyline, sail to the arch and walk Rua Direita</span></button><button class="trek" data-a="beach"><b>Mannar · Shell beach</b><span>Wade into the bay, swim and collect five shells for a pearl</span></button><button class="trek" data-a="bandits"><b>Bandit road</b><span>Three rounds · guard, dodge and counter</span></button><button class="trek" data-a="practice"><b>Mannar · Roof run</b><span>Catch a ledge, jump the lanes and earn runner’s shoes</span></button>'
        : '') +
      (menu || (s.port === 0 && !s.room && !s.trial && !game.motion && !game.jumpCount && !game.reel)
        ? '<button class="trek" data-a="kite-start"><b>Mannar · Kite chase</b><span>Five jumps across six roofs · race your best time</span></button>'
        : '') +
      paths
        .map(
          (a, i) =>
            `<button class="trek" data-a="${menu ? 'hike-' : 'track-hike'}${i}"><b>${ports[i].name} · ${a}</b><span>${['Feral pigs left by a crew, shell beaches and the flamingo lagoon', 'Waterfalls, mango woods and a hidden passage', 'Shepherds, leaping ibex and sandstone ridges'][i]}</span></button>`,
        )
        .join('') +
      '<h3>Hinterland houses</h3>' +
      inns
        .map(
          (a, i) =>
            '<button class="trek" data-a="' +
            (menu ? 'inn-' : 'track-inn') +
            i +
            '"><b>' +
            ports[i].name +
            ' · ' +
            a +
            '</b><span>' +
            stops[i] +
            '</span></button>',
        )
        .join('') +
      '<h3>Beyond the lookouts</h3>' +
      outerNames
        .map(
          (a, i) =>
            '<button class="trek" data-a="' +
            (menu ? 'outer-' : 'track-outer') +
            i +
            '"><b>' +
            ports[i].name +
            ' · ' +
            a +
            '</b><span>' +
            (!menu && s.survey?.includes(i)
              ? 'Chest opened'
              : [
                  'Walk the dykes between the salt pans',
                  'Follow the paddies past the waterwheel',
                  'Cross the ravine beneath the stone arch',
                ][i]) +
            '</span></button>',
        )
        .join('') +
      '<p class="caption">Hover or tap a tree for its name. Speak to the shepherd at the fire with E.</p>'
  } else if (k === 'new') {
    name = 'Start a new voyage?'
    body = `<p>This replaces your saved voyage with a new crossing as ${people[id].name}. The cinnamon weight, winds and market bonus may change.</p><div class="flex">${buttons(
      [
        ['reset', 'Start anew'],
        ['close', 'Keep my save'],
      ],
    )}</div>`
  } else if (k === 'help') {
    name = 'How to play'
    sub = 'Field guide'
    body = `<p>Use the ship button or V to take a charter, fit out your boat or provision. F changes trim. Reef when the rain comes, press on for speed, and watch your stores. If a squall’s gust lays her over, hold Space to let the sheet fly, or bear away. Left alone she will capsize. Hunger and thirst can kill you. If your ship sinks, face land with Q and swim before your strength runs out. The keepers beyond each lookout offer a free berth and repairs.</p><p>At sea the wind arrow shows where the wind is going. When rain sets in, face downwind and press Space to surf the squall. The first successful gust adds 20 silver to a delivery.</p><p>Press E at any house door. Work with your host on the left or examine a keepsake on the right. R returns to the street. J opens your house book.</p>${s.botica ? '<p>Talk at a shop or market. In Record, choose someone to visit. Shipboard time and days spent waiting in Trade count against your pledges. Examine a case with someone to show them what you find.</p>' : '<p>Follow the diamond on the compass. Use F to slide the weight until the scales are level, press E to lock them, swing up to the chest and sell the cinnamon at the striped canopy. On the swing, jump in the green band for a bonus pearl. You can change course on the chart.</p>'}
 ${[
   ['G', 'Outfit · try on or equip gear'],
   ['Space', 'Face a wall or rock to climb or vault'],
   ['A D · W', 'Traverse a ledge · pull up'],
   ['X', 'Drop from a ledge · tap before landing to roll'],
   ['Space · X', 'Jump toward deep water to dive. X tucks into a somersault, X again opens out.'],
   ['Q · Space', 'Aim and leap between nearby roofs. Hold Shift for longer jumps.'],
   ['A D · W', 'Shimmy around eaves, then climb. S + Space kicks away. X drops.'],
   ['E · W S', 'Steal a moored boat and row. E lands near a beach.'],
   ['Space · F', 'Time each stroke for speed. F brakes for a tight turn. Q faces home.'],
   ['W A S D', 'Move · steer at sea'],
   ['Drag / ← →', 'Turn the camera'],
   ['Q', 'Face objective · align sail'],
   ['Space', 'Jump · at sea tap for a gust, hold to ease the sheet'],
   ['Shift / C', 'Hold to run / creep'],
   ['F / R', 'Swing staff / catch the hoist'],
   ['T', 'Sit down and rest · move to stand'],
   ['1 2 3', 'Answer the buyer in a bargain'],
   ['E', 'Talk, gather, sail or land'],
   ['M / B / Esc', 'Chart / cargo / pause'],
 ]
   .map(([a, b]) => `<div class="row caption"><kbd>${a}</kbd>${b}</div>`)
   .join('')}
 <p class="caption">Standard controller · A jump, B roll, X staff, Y line, RB interact, LB aim, LT creep, hold the left stick button to sprint, View chart, Menu pause. Use the directional pad in menus.</p><p class="caption">N opens captain offers and your crew in Twelve ports. V opens sailing orders. Push casks or strike them with F. Use E to lift and throw loose objects. At sea, face a ship and press E to hail or C to fire.</p><p class="caption">On Bandit road use Q to lock, E to switch and F to strike. Hold R to guard, or time a tap on the amber cue to parry. Dodge red attacks with Space or X and press F for a counter.</p><p class="caption">Walk into the sea to swim. Hold Shift for a faster stroke, use Space to kick and Q to face shore. Press E alongside your boat to climb aboard.</p><p class="caption">Hold Shift to sprint and jump at speed for a long leap. Press X to roll. Chain three staff swings or swing at a sprint for a stronger impact. E lifts loose fruit and clay jars. Turn to aim and use E again to throw. Break three objects within four seconds of each other for 15 silver once per port.</p><p class="caption">Use E near the woven ball to lift it. Face the pots with Q, then throw with E. A clean sweep earns a pearl in each port. Roll into open space. At sea hold W and steer with A or D. Follow the whale closely until it dives. On touch screens, drag to look, use the stick to move and stop near the goat.</p>
 <div class="flex">${buttons([
   ['sources', 'Historical notes'],
   ['close', 'Ready'],
 ])}</div>`
  } else if (k === 'sources') {
    name = 'History & invention'
    sub = 'Indian Ocean · 1679'
    body = `<p>Robert Knox escaped captivity in the kingdom of Kandy in 1679. Kit’s voyage from Mannar imagines a different life after that escape. All three travelers, Bento and the markets are fictional.</p><p>The sea chart uses approximate geographic positions. Local views compress the waterfronts into walkable districts. Shops and trade partners are fictional. Sindh is in present-day Pakistan. Its mountain trail stands in for an inland journey to wild goat country.</p><p>Expeditions imagine three working days in 1679. In the Gulf of Mannar, local experts and Dutch officials inspected oyster banks before deciding on a fishery. At Goa, customs officers recorded goods and duties. At Lahari Bandar, merchants transferred cargo to river boats for Thatta. The yards, routes, characters, contracts, payment rates and silver amounts are invented for play.</p><p class="caption">Read further in Sanjay Subrahmanyam’s “Noble Harvest from the Sea” and the account of the Indus ports in <i>Sind Through the Centuries</i>. See also Knox’s <i>An Historical Relation</i> (1681) and Garcia da Orta’s <i>Colóquios</i> (Goa, 1563), dialogue 45. The cabinet records which shortcuts the game takes.</p><p>Squalls are drawn from how tropical squalls behave: a rain cloud a few miles across that travels a little to the right of the breeze north of the equator and to the left south of it, with a gust front running ahead of the rain, the wind blowing out of the cloud the way it is going, and light airs behind it. William Dampier’s <i>Discourse of Trade-Winds</i> (1699) describes wind coming “fresh out of the Clouds”. Thunder follows each flash at the speed of sound. The game shrinks the distances and the minutes, and a ship here still makes way to windward more easily than a real lateen-rigged trader would.</p><p>Each order to the crew is a duty recorded for that post. The A’in-i Akbari (c. 1595) lists twelve classes in a ship’s company, among them the mu‘allim who knew the soundings and guided the ship, the lookout who gave notice from the masthead of land, a ship or a rising storm, the clerk who kept the accounts and served out the water, the storekeeper, the gunners, and seamen who set and furled the sails and stopped leaks. John Smith’s <i>A Sea Grammar</i> (1627) gives the English counterparts: a carpenter “ever ready for calking, breaming, stopping leakes”, a steward who delivers the victuals “according to the Captaines directions”, a master gunner in charge of shot, powder and match, and “he that doth cun the ship”. How long an order lasts and what it is worth are invented for play.</p><p>A gust on the beam can capsize the ship. Smith’s chapter on handling a ship has the order for it: “when we say, let fly the sheats, then they let go amaine, which commonly is in some gust”. He defines the danger too: to overset a ship is “by bearing too much saile you bring her Keele upwards”. To “beare up” is to bring her before the wind. The game gives the same three answers: let the sheet fly, bear away, or shorten sail before the cloud arrives. How quickly she goes over and how long a swimmer lasts are invented for play. The rainbow stands where the geometry puts it, 42 degrees from the point opposite the sun, in sunlit rain.</p><p>Closing a sale by touch, with both hands hidden under a cloth, is a custom Jean-Baptiste Tavernier describes for all kinds of goods in his <i>Travels in India</i>, book 2, chapter 15. The gestures to read before the handshake, and how much they add to a price, are invented for play.</p>${buttons([['close', 'Return']])}`
  } else if (k === 'market' || k === 'bag') {
    let market = k === 'market'
    name = market ? p.name + ' market' : 'Your cabinet'
    sub = h.name + ' · ' + s.coins + ' silver'
    body = `<div class="tag">${market ? (s.bonus === s.port ? 'High demand · 20% premium' : 'High demand in ' + ports[s.bonus].name) : 'Personal aim'}</div>
 <p>${h.goal} ${qualifies(s) ? '✓' : ''}</p>`
    const printed = config.layout !== 'classic'
    const freight = (s.openVoyage ? '' : landingLink(s)) + freightPage(s, market, printed)
    body =
      (s.company ? marketCall(s) : '') +
      (market ? parleyLink(s, k) : privateLedger(s)) +
      (s.openVoyage ? landingLink(s) : '') +
      (printed ? '' : freight) +
      (market || s.botica ? '' : body)
    if (printed && market)
      body =
        '<div class="quay"><section>' + freight + '</section><section class="chandler">' + quayTitle(s) + body
    if (printed && !market) body = freight + body
    if (!market) body += button('kit', 'Outfit · G')
    if (!market)
      body +=
        commission(s) +
        button(
          'journal',
          'House book · ' + s.visits.filter((x) => Number(x.split('-')[0]) < 3).length + '/14',
        )
    for (let [key, v] of Object.entries(goods)) {
      let n = s.bag[key] || 0,
        recorded = has(s, key)
      if (market && !n) continue
      body += `<div class="entry">${art(key)}<div class="grow">${v.label} ${n ? '× ' + n : ''}<div class="caption">${market ? price(s, key) + ' silver each' : recorded ? v.info : 'Undiscovered · ' + ['Mannar', 'Whale passage', 'Goa', 'Sindh', 'Coastal shallows'][Object.keys(goods).indexOf(key)]}</div></div>${market ? `<button data-a="sell-${key}">Sell · ${n * price(s, key)}</button>` : s.sold[key] ? '<span class="tag">Sold</span>' : ''}</div>`
    }

    body += `<div class="row"><span>${cash}</span><span class="caption">Lifetime sales · ${s.earned}</span></div>`
    if (market) body += button('orders', 'Charters & shipwright')
    if (market && !s.openVoyage)
      body += `<div class="row"><span>Lateen sail ${s.upgrade}/2</span><button data-a="buy" ${s.coins < 55 || s.upgrade >= 2 ? 'disabled' : ''}>${s.upgrade >= 2 ? 'Fitted' : 'Faster sail · 55'}</button></div>`
    body += `<div class="flex">${buttons([
      ['map', 'Chart'],
      ['sources', 'History'],
      ['close', 'Return'],
    ])}</div>`
    if (printed && market) body += '</section></div>'
  } else if (k === 'haggle' && game.haggle) {
    ;[name, sub, body] = hagglePage(s, game.haggle)
  } else if (k === 'sight' && game.view) {
    ;[name, sub, body] = sightPage(s, game.view)
  } else if (k === 'myname' && s.openVoyage && s.port >= 0) {
    ;[name, sub, body] = namePage(s)
  } else if (localId(s) >= 3 && ['map', 'portVisit', 'journal'].includes(k)) {
    ;[name, sub, body] = harbourBook(s, k)
  } else if (k === 'map') {
    name = ports[regionOf(s)].name + ' · Local waters'
    sub = 'Voyage ' + s.seed + ' · star marks high demand'
    body = `<canvas id="map" width="600" height="424"></canvas>${namePanel(s)}${button('caves', 'Expeditions')} ${button('journal', 'Houses & trades')} ${button('trails', 'Explore the wilds')}${stopsPage(s)}${commission(s)}<div class="tag">Choose a destination</div>
 <div class="grid">${[
   ['auto', s.botica ? 'Local trade' : 'Next discovery'],
   ['cinnamon', 'Mannar · cinnamon'],
   ['ambergris', 'Whale · ambergris'],
   ['bark', 'Goa · bark'],
   ['bezoar', 'Sindh · bezoar'],
   ['market', 'Local market'],
   ['trial', 'Mannar · pearl run'],
   ...(s.botica ? [['garden', 'Goa · Bento']] : []),
 ]
   .filter(([a]) => !s.botica || !['trial', 'bark', 'auto'].includes(a))
   .map(
     ([a, b]) =>
       `<button ${has(s, a) ? 'disabled' : ''} data-a="track-${a}" class="${s.goal === a ? 'on' : ''}">${b}${has(s, a) ? ' ✓' : ''}</button>`,
   )
   .join('')}</div>
 <p class="caption">${s.botica ? 'Choose a house in the house book to find a trading partner.' : 'Pearl run best · ' + (s.bestRun ? s.bestRun.toFixed(2) + ' s' : 'untried') + '.'} The pale arrow shows your bearing, the diamond on the compass your next stop. Land anywhere along a coast. Board again at its wooden pier.</p>`
  } else if (k === 'talk') {
    name = 'Father Bento'
    sub = 'Goa · the college garden'
    body = `<p>${s.letter ? '“My sister’s seal! I have had no word from Bahia in two years. Take this parcel. The bark came from Peru, though the name you will hear at market is our own.”' : '“There was a letter in the last mail from Brazil. A gust carried it up to the old tower. The line is caught. Turn the first brass mirror east and the second north with your staff to free the hook. Bring the letter back and I’ll part with a little of the college’s bark.”'}</p>
 <button class="main" data-a="agree">${s.letter ? 'Return the letter' : 'Offer to help'}</button>`
  } else if (k === 'ending') {
    name = h.name
    sub = 'Personal voyage complete'
    body = `<p>${h.end}</p><h3>${s.earned} silver · ${s.visited.length} ports</h3><p>You can keep sailing to fill your cabinet or set out again with another traveler.</p><div class="flex">${buttons(
      [
        ['close', 'Keep sailing'],
        ['title', 'Choose traveler'],
      ],
    )}</div>`
  }
  if (k === 'host' || k === 'talk') body = parleyLink(s, k) + body
  if (k === 'journal') body = (localId(s) < 3 ? workReceipt(s) : '') + privateLedger(s) + body
  if (k === 'host' && s.port < 3 && !s.owned?.includes('coil'))
    body += button('line', 'Ask about a longer line')
  if (['talk', 'host', 'line', 'wages', 'delivered'].includes(k)) {
    const emotion =
      k === 'line'
        ? 'pride'
        : k === 'talk'
          ? s.letter
            ? 'relief'
            : 'worry'
          : k === 'host'
            ? ['worry', 'pride', 'relief'][s.room.id % 3]
            : 'relief'
    game.dialog = { emotion, time: 0, length: Math.min(13, Math.max(2.6, body.split('</p>')[0].length / 16)) }
  }
  const oldPanel = $('overlay').querySelector('.panel')
  const oldScroll = oldPanel?.querySelector('.leafBody')?.scrollTop || 0
  const scrolling =
    ['work', 'yard', 'court'].includes(k) && $('overlay').dataset.panel === k && oldPanel
      ? oldPanel.scrollTop
      : 0
  const heading =
    config.layout === 'calico'
      ? pageHead(k, name, sub, btn('close', 'Close'))
      : `<div class="head"><div><div class="tag">${sub}</div><h2>${name}</h2></div>${btn('close', 'Close')}</div>`
  const useWheel = windActive() && k === 'pause' && !game.dive
  const root = $('overlay')
  root.dataset.motion = previousPanel === k ? 'still' : previousPanel ? 'switch' : 'enter'
  root.innerHTML =
    k.startsWith('cave') || k === 'jobDone'
      ? `<section class="panel dispatchPage" role="dialog" aria-label="${name}"><header class="dispatchHead"><div><small>${sub}</small><h2>${name}</h2></div>${btn('close', 'Close')}</header>${body}</section>`
      : useWheel
        ? wheel(game, excursion)
        : windActive()
          ? windPage(k, name, sub, body, game, menu, btn('close', 'Close'))
          : `<section class="panel" role="dialog" aria-label="${name}">${heading}${body}</section>`
  if (useWheel) wheelKey = connectWheel(root, click)
  $('overlay').hidden = false
  $('overlay').dataset.panel = k
  $('overlay').classList.toggle('underway', k === 'crossing')
  if (k === 'overboard' || k === 'rendezvous' || k === 'crossing')
    $('overlay').querySelector('[data-a=close]').remove()
  $('overlay').querySelector('.panel').scrollTop = scrolling
  if (windActive() && previousPanel === k && oldPanel?.querySelector('.leafBody')) {
    const body = root.querySelector('.leafBody')
    if (body) body.scrollTop = k === 'market' && s.openVoyage && s.ship.trade.cleared ? 0 : oldScroll
  }
  if (k === 'kit')
    for (const el of $('overlay').querySelectorAll('.chip')) {
      const name = {
        wrap: 'madder',
        pilot: 'linen',
        broker: 'ajrak',
        straw: 'cane',
        soft: 'linen',
        scarf: 'ajrak',
        runner: 'linen',
        gourd: 'teak',
        coil: 'cane',
        lamp: 'cane',
      }[el.classList[1]]
      if (name) el.style.setProperty('--swatch', 'url("' + asset(name + '.webp') + '")')
    }
  if (k === 'map' || (k === 'journal' && localId(s) >= 3)) drawChart($('map'), s, true)
}
document.addEventListener('input', (e) => {
  let k = e.target.dataset.field
  if (!k) return
  config[k] =
    e.target.type === 'checkbox'
      ? e.target.checked
      : e.target.type === 'range'
        ? +e.target.value
        : e.target.value
  if (['sound', 'music', 'musicLevel', 'environmentLevel', 'effectsLevel', 'soundtrack'].includes(k)) {
    store('settings', config)
    sound.update()
  } else if (k === 'localMap') {
    applyTone()
    store('settings', config)
  } else apply()
  sound.start()
})
function click(a) {
  if (panel === 'overboard') {
    if (a === 'rescue') {
      recover(game.s)
      start(false, game.s)
      return
    }
    if (a !== 'title') return
  }
  if (a.startsWith('co:')) {
    if (menu || !game.s.company) return
    if (a.startsWith('co:course:')) {
      game.nextPort = game.s.destination = Number(a.split(':')[2])
      game.s.goal = 'outward'
      saveGame()
      return open('passages')
    }
    const walkers = game.book
      ? []
      : view.remote?.i === game.s.port
        ? view.remote.traffic.filter((p) => p.root.visible).map((p) => pedestrian(game.s, p.look))
        : game.s.port >= 0 && game.s.port < 3
          ? [4, 5, 6].map((model, j) => {
              const port = game.s.port,
                craft = ['boatman', 'fish seller', 'merchant'][j]
              return {
                ...pedestrian(game.s, appearance({ port, model, key: port + '-street-' + j, craft })),
                craft,
              }
            })
          : []
    if (!game.book && game.s.port >= 0) {
      if (view.working?.root.visible)
        for (const npc of view.working.hands) {
          if (npc.look.port === game.s.port) walkers.push(pedestrian(game.s, npc.look))
        }
      const i = game.s.port
      if (i >= 3)
        for (let slot = 0; slot < ([5, 6].includes(i) ? 1 : 3); slot++)
          walkers.push(pedestrian(game.s, passerby(i, slot, true, game.s.seed, true)))
    }
    const result = bookAction(game, a.slice(3), walkers)
    if (!result) return flash('Return to the ship or step outside first')
    if (result === 'save') {
      saveGame()
      sound.fire('paper')
    }
    return open('company')
  }
  if (a === 'treat' && panel === 'harbour' && game.s.port >= 0 && !game.s.alarm) {
    game.s.ship.day++
    game.s.life.health = 100
    saveGame()
    return open('harbour')
  }
  if (a.startsWith('sea-') && ['hailShip', 'flotsam'].includes(panel)) {
    const op = a.slice(4)
    if (panel === 'flotsam') recoverCrew(game, op === 'loot' ? 'take' : 'aid')
    else flash(dealAtSea(game, op) || 'The other crew declines')
    saveGame()
    return close()
  }
  if (a.startsWith('order:')) {
    document.activeElement?.blur()
    if (playing && !panel) giveOrder(game, a.slice(6))
    return
  }
  if (a === 'hx:trim' || a === 'hx:gust') {
    // A focused button would also answer the next Space or Enter.
    document.activeElement?.blur()
    if (playing && !panel) press(a === 'hx:trim' ? 'f' : ' ')
    return
  }
  if (a.startsWith('helm-')) {
    if (helmSet(config, a)) {
      store('settings', config)
      sound.fire('paper')
    }
    return
  }
  if (a === 'flip-tone' || a === 'tone-dark' || a === 'tone-light') {
    config.tone = a === 'flip-tone' ? (config.tone === 'dark' ? 'light' : 'dark') : a.slice(5)
    applyTone()
    store('settings', config)
    if (panel === 'map') drawChart($('map'), game.s, true)
    sound.fire('paper')
    return
  }
  if (a === 'survey') {
    if (panel === 'pause' && windActive()) close()
    return toggleSurvey()
  }
  if (a === 'unfocus') {
    view.site = null
    return
  }
  if (a.startsWith('monument-') && outdoors() && regionOf(game.s) === 1) {
    const index = Number(a.split('-')[1])
    const p = oldGoaSites[index]
    if (!p) return
    keys.clear()
    view.site = { ...p, index, yaw: -(p.turn || 0) - 0.57, pitch: 0.41 }
    view.reach = 0.96
    surveyInfo.innerHTML =
      button('monument-' + ((index + oldGoaSites.length - 1) % oldGoaSites.length), '‹') +
      '<div><strong>' +
      p.name +
      '</strong><span>' +
      p.note +
      '</span></div>' +
      button('monument-' + ((index + 1) % oldGoaSites.length), '›') +
      button('unfocus', 'Overview')
    return
  }
  sound.start()
  sound.fire('click')
  let s = game.s
  const h = s.ship
  const t = h.trade
  if (panel === 'crossing') {
    if (a === 'skipsea' && t.crossing?.phase !== 'decision') return nextWatch()
    if (a.startsWith('risk-') && passageChoice(game, a.slice(5))) open('crossing')
    return
  }
  if (['quay', 'quayWork', 'quayTrade'].includes(panel) && a.startsWith('quay-')) {
    const action = a.slice(5)
    const message = quayDeal(s, action)
    if (!message) return open('quay')
    const payment = ['buy', 'sell', 'collect', 'bond'].includes(action)
    sound.fire(payment ? 'silver' : 'paper')
    saveGame()
    if (payment) {
      if (action === 'bond') game.nextPort = s.destination
      if (!game.finish()) open('quayTrade')
    } else if (action === 'check') {
      open('quay')
    } else {
      close()
      view.reach = 0
      aim()
    }
    flash(message)
    return
  }
  if (a.startsWith('bench-') && s.room && s.port >= 3 && ['host', 'folio'].includes(panel)) {
    if (doWork(s, a.slice(6))) {
      sound.fire(a.startsWith('bench-cell') ? 'paper' : 'chime')
      saveGame()
    }
    return open(panel)
  }
  if (a === 'port-aid' && s.port >= 3 && panel === 'portVisit' && game.action?.[1] === 'portVisit') {
    const key = 'pilot-' + s.port
    if (t.calls[key] !== t.legs) {
      t.calls[key] = t.legs
      t.guide[s.port] = true
      // A trusted name saves the day's work.
      if (!trusted(s, s.port, 3)) h.day++
      stock(h)
      if (s.bourse) exchange(s)
      saveGame()
      sound.fire('paper')
    }
    return open('portVisit')
  }
  if (menu && panel === 'atlas' && (a === 'traveller-prev' || a === 'traveller-next')) {
    id = (id + (a === 'traveller-prev' ? 2 : 1)) % 3
    title()
    return open('atlas')
  }
  if (menu && panel === 'atlas' && a.startsWith('embark-')) {
    const next = Number(a.slice(7))
    if (entries[next]) firstPort = next
    return open('atlas')
  }
  if (menu && panel === 'atlas' && a === 'start-atlas') {
    excursion = false
    const s = newRun(id, seed())
    startInPort(s, firstPort)
    start(false, s)
    view.pitch = 0.14
    return
  }
  if (a === 'haggle' && panel === 'market') return beginHaggle()
  if (panel === 'haggle' && a.startsWith('deal-')) {
    const h = game.haggle
    if (a === 'deal-shake') {
      if (!shake(s, h)) return
      saveGame()
      sound.fire('cloth')
      return drawHaggle(s, h)
    }
    if (a === 'deal-press') {
      if (!pressDeal(s, h)) return
      sound.fire('click')
      return drawHaggle(s, h)
    }
    const right = reply(s, h, a.slice(5))
    return right === null ? undefined : dealt(h, right)
  }
  if (panel === 'market' && a.startsWith('quote-')) {
    const to = Number(a.slice(6))
    if (entries[to] && to !== s.port) {
      game.nextPort = s.destination = to
      saveGame()
      return open('market')
    }
  }
  if (panel === 'market' && a.startsWith('book-')) {
    const [, op, id] = a.split('-')
    const before = [...t.lots]
    if (marketAction(s, op, Number(id), defaultBuyer(s, s.port))) {
      game.nextPort = s.destination
      saveGame()
      sound.fire(op === 'sell' ? 'silver' : 'paper')
      if (op === 'sell') haulAway(before)
      if (op === 'carry') trade(game, t.lots.at(-1).key, true)
    } else flash('The terms have changed')
    return open('market')
  }
  if (panel === 'sandbar' && a.startsWith('bar-')) {
    if (crossBar(game, a.slice(4))) {
      sound.fire('cloth')
      if (a === 'bar-sample') return open('sandbar')
      close()
      aim()
      flash(a === 'bar-wait' ? 'High water · steer through the cut' : 'Boats away · steer through the cut')
    } else open('sandbar')
    return
  }
  if (a === 'parley') return speak(panel)
  if (a === 'botica' && menu) return startBotica()
  if (a === 'new-ledger' && s.botica && panel === 'pause') return open('new-ledger')
  if (a === 'fresh-ledger' && s.botica && panel === 'new-ledger') return startBotica(true)
  if (a === 'trader' && menu) return startTrader()
  if (a.startsWith('load-') && panel === 'market') {
    if (buy(s, Number(a.slice(5)))) {
      trade(game, Number(a.slice(5)), true)
      sound.fire('silver')
      saveGame()
    }
    return open('market')
  }
  if (a === 'unpack' && panel === 'market') {
    if (returnLot(s)) saveGame()
    return open('market')
  }
  if (a === 'provision' && panel === 'market' && station(s)) {
    const cost = h.courts.length === 3 ? 0 : 12
    if (s.coins < cost) return flash('You need ' + cost + ' silver · visit an inn for free stores')
    s.coins -= cost
    stock(h)
    saveGame()
    return open('market')
  }
  if (a === 'unload' && panel === 'market') {
    const before = [...t.lots]
    if (sellLots(s)) {
      haulAway(before)
      sound.fire(t.cleared.back ? 'burst' : 'silver')
      saveGame()
    }
    return open('market')
  }
  if (a === 'depart') {
    if (!s.quay?.lot && t.lots.length === 0 && !Object.keys(s.bag).length)
      flash('Sailing empty · buy a lot at the market')
    a = 'track-outward'
  }
  if (a.startsWith('moor-')) {
    const j = Number(a.at(-1))
    if (outposts[regionOf(s)][j]) {
      t.stop = j + 1
      a = 'track-anchorage'
    }
  }
  if (
    a === 'dive-camp' &&
    panel === 'station' &&
    outpostHere(s)?.key === '0-0' &&
    t.calls['0-0'] !== t.legs
  ) {
    close()
    startDive(game, true)
    return
  }
  if (a === 'begin-call' && panel === 'station') {
    const q = outpostHere(s)
    if (!q) return close()
    if (t.work?.key !== q.key) t.work = { key: q.key, mask: 0 }
    t.stop = q.j + 1
    s.goal = 'anchorage'
    close()
    aim()
    saveGame()
    return
  }
  if (a === 'collect-call' && t.work?.mask === 7 && t.work.key === outpostHere(s)?.key) {
    if (callAt(game)) {
      t.work = null
      saveGame()
      close()
      flash('Wages received · board again at the beach')
      aim()
    }
    return
  }
  if (a === 'supplyboat' && panel === 'hail' && s.coins >= 6) {
    s.coins -= 6
    h.water = h.gear.tank ? 150 : 100
    h.food = 100
    saveGame()
    close()
    return
  }
  if (a.startsWith('mode-')) {
    game.express = a === 'mode-1'
    return open('passages')
  }
  if (a.startsWith('destination-')) {
    game.nextPort = s.destination = Number(a.slice(12))
    s.arrivalGoal = null
    return open('passages')
  }
  if (a === 'ocean-go') {
    const to =
      game.nextPort === regionOf(s) || !ports[game.nextPort]
        ? s.openVoyage
          ? defaultBuyer(s, regionOf(s))
          : farPort(regionOf(s))
        : game.nextPort
    if (castOff(game, to, !!game.express)) return open('crossing')
    return open('passages')
  }
  if (a === 'goa' && menu) return startGoa()
  if (a === 'beach' && menu) return startBeach()
  if (a === 'bandits' && menu) {
    excursion = true
    start(false)
    startFight(game, true)
    return
  }
  if (a === 'road-retry' && game.fight) {
    startFight(game, game.fight.practice)
    close()
    return
  }
  if (a === 'road-out' && game.fight) {
    const practice = game.fight.practice
    leaveFight(game)
    close()
    if (practice) return click('title')
    saveGame()
    return
  }
  if (a.startsWith('delve-')) {
    const i = Number(a.at(-1))
    if (menu) {
      excursion = true
      start(false)
      const pos = approachDesk(i)
      Object.assign(game.s, pos, { port: i, y: floor(i, pos.x, pos.z) })
    } else close()
    if (!descend(game)) flash('Finish this activity and stand on solid ground first')
    return
  }
  if (panel === 'caveBargain' && a.startsWith('packing-')) return packingOffer(game, Number(a.slice(8)))
  if (panel === 'caveHearing' && a.startsWith('offer-bill-')) {
    return counteroffer(game, Number(a.slice('offer-bill-'.length)))
  }
  if (a === 'detour' || a === 'returnFind') {
    if (a === 'detour') followClue(game)
    close()
    return game.press('q')
  }
  if (a === 'surface' || a === 'deeper') {
    close()
    return a === 'surface' ? surface(game) : descend(game, true)
  }
  if (
    ['caveChart', 'caveTalk'].includes(panel) &&
    (a === 'seal' || a.startsWith('pin-') || a.startsWith('job-'))
  ) {
    if (a === 'seal') nextSeal(game)
    else if (a.startsWith('pin-')) chooseRoom(game, Number(a.slice(4)))
    else {
      const i = Number(a.at(-1))
      chooseRoom(game, game.cavern.jobs[i].route[game.progress.stages[i]], i)
    }
    close()
    game.press('q')
    saveGame()
    return
  }
  if (a === 'regatta') {
    excursion = true
    start(false)
    game.s.coins = 90
    return open('orders')
  }
  if (panel === 'receipt') {
    delete h.receipt
    saveGame()
    if (game.finish()) return
  }
  if (panel === 'rendezvous') {
    if (a === 'close') return
    if (!a.startsWith('take-')) return
    takeTender(s, a.slice(5))
    saveGame()
    return close()
  }
  if (panel === 'yard') {
    if (a.startsWith('outfit-')) {
      if (changeFit(s, ...a.split('-').slice(1))) sound.fire('silver')
    } else if (a === 'spin') game.yard.turn += 0.73
    else if (a === 'flag') h.burgee = (h.burgee + 1) % 3
    else if (a.startsWith('dye-')) h.dye = Number(a.at(-1))
    else if (a.startsWith('fit-') && refit(s, a.slice(4))) sound.fire('silver')
    else return a === 'orders' ? open('orders') : close()
    saveGame()
    return open('yard')
  }
  if (panel === 'orders') {
    if (a.startsWith('charter-')) {
      close()
      startCharter(game, a === 'charter-1')
      return
    }
    if (a === 'trim') {
      game.press('f')
      return open('orders')
    }
    if (a === 'abandon') {
      h.run = null
      saveGame()
      return close()
    }
    if (a === 'victual') {
      const fee = h.courts.length === 3 ? 0 : 12
      if (s.coins >= fee) {
        s.coins -= fee
        stock(h)
        sound.fire('silver')
        saveGame()
      }
      return open('orders')
    }
  }
  if (panel === 'court') {
    if (a === 'rest') {
      stock(h)
      h.day = Math.floor(h.day) + 1
      s.time += 18
      saveGame()
      close()
      flash('Day ' + (1 + h.day) + ' · supplies and hull restored')
      return
    }
    if (a === 'accept') {
      h.parcel = (s.port + 1) % 3
      a = 'track-inn' + h.parcel
    }
    if (a === 'deliver' && h.parcel === s.port) {
      if (!h.courts.includes(s.port)) h.courts.push(s.port)
      h.parcel = null
      s.coins += 65
      s.earned += 65
      s.goal = 'auto'
      sound.fire('silver')
      saveGame()
      if (!game.finish()) open('court')
      return
    }
    if (a === 'ride') {
      const p = ports[s.port]
      if (s.goal === 'inn' + s.port) s.goal = 'auto'
      Object.assign(s, {
        x: p.x,
        z: p.z + p.sign * (p.r + 1),
        y: 1.24,
        moor: null,
        yaw: p.sign > 0 ? Math.PI : 0,
      })
      s.heading = s.yaw
      game.vertical = game.speed = game.jumpCount = 0
      view.wasMenu = true
      close()
      saveGame()
      return open('orders')
    }
  }
  if (menu && a.startsWith('inn-')) {
    excursion = true
    start(false)
    const i = Number(a.at(-1)),
      p = site(i, 164, 6),
      yaw = bearing(p, site(i, 174, 4))
    Object.assign(game.s, p, { port: i, y: height(i, 164, 6), yaw, heading: yaw, goal: 'inn' + i })
    view.pitch = 0.23
    view.zoom = 1.21
    view.wasMenu = true
    locationTitle()
    return
  }
  if (a === 'line' && panel === 'host') {
    learn(game)
    return open('line')
  }
  if (panel === 'kit' && a !== 'close') {
    const fit = game.fitting
    if (a.startsWith('try-')) {
      sound.fire('cloth')
      fit.selected = a.slice(4)
      const slot = wardrobe[fit.selected][0]
      fit.turn = slot === 'item' && fit.selected !== 'lamp' ? Math.PI + 0.57 : -0.29
      if (slot === 'feet') fit.detail = false
    }
    if (a === 'wear' && equip(s, fit.selected)) {
      sound.fire('chime')
      saveGame()
    }
    if (a === 'left' || a === 'right') {
      fit.turn += a === 'left' ? -0.62 : 0.62
      return
    }
    if (a === 'zoom') fit.detail = !fit.detail
    open('kit')
    $('overlay')
      .querySelector('[data-a="try-' + fit.selected + '"]')
      ?.focus({ preventScroll: true })
    return
  }
  if (a === 'kite-start') {
    if (menu) {
      excursion = true
      start(false)
    }
    if (startKites(game)) {
      close()
      view.wasMenu = true
      cameraTime = 0
      $('area').style.opacity = 0
      $('msg').style.opacity = 0
    } else {
      close()
      flash('Step onto solid ground and put down the ball first')
    }
    return
  }
  if (a === 'kite-out') {
    leaveKites(game)
    view.wasMenu = true
    close()
    if (excursion) return click('title')
    return
  }
  if (a === 'practice') {
    excursion = true
    start(false)
    const r = roofs(0)[4],
      p = tile(r, 0.04, r.d + 0.88)
    Object.assign(game.s, { x: p.x, z: p.z, y: 1.22, yaw: bearing(p, r), heading: bearing(p, r) })
    view.pitch = 0.13
    view.zoom = 0.91
    view.wasMenu = true
    flash('Space to climb · W to pull up · X to drop')
    return
  }
  if (a === 'close' && panel === 'delivered') a = 'settle'
  if (a === 'settle') {
    close()
    game.finish()
    return
  }
  if (a === 'begin-work') {
    if (s.port === 0) {
      close()
      startDive(game)
      touch()
    } else {
      task = puzzle(s)
      open('work')
    }
    return
  }
  if (panel === 'work' && a !== 'close') {
    if (a === 'restart') task = puzzle(s)
    if (a === 'tip') task.tip = true
    if (a.startsWith('pick-')) task.selected = Number(a.slice(5))
    if (a.startsWith('turn-') || a.startsWith('tile-')) {
      task.tip = false
      if (a.startsWith('tile-')) task.selected = Number(a.slice(5))
      sound.fire(task.rings ? 'ring' : 'stamp', task.selected)
      if (playMove(task, task.selected, a === 'turn-left' ? -1 : 1)) {
        complete(game, task.moves <= (s.port === 1 ? 8 : 7))
        return
      }
      sound.fire('pluck', (task.selected % 4) + 1)
    }
    open('work')
    return
  }
  if (a === 'trails') return open('trails')
  if (menu && (a.startsWith('hike-') || a.startsWith('outer-'))) {
    excursion = true
    start(false)
    const i = Number(a.at(-1))
    const outer = a.startsWith('outer-')
    trailhead(game, i, outer)
    view.pitch = outer ? [0.22, 0.18, 0.023][i] : i === 1 ? -0.05 : i === 2 ? 0.074 : 0.19
    view.zoom = 1.18
    view.wasMenu = true
    locationTitle()
    return
  }
  if (a === 'visit' && !save) {
    start(false)
    const door = doors[0][0]
    Object.assign(game.s, { x: door.x, z: door.z, goal: 'door-0-0' })
    game.press('e')
    return
  }
  if (a === 'prev' || a === 'next') {
    id = (id + (a === 'prev' ? 2 : 1)) % 3
    game.s.id = id
    title()
  } else if (a === 'continue') start(true)
  else if (a === 'reset' || (a === 'new' && !save)) start(false)
  else if (a === 'close') close()
  else if (a === 'title') {
    saveGame()
    excursion = false
    view.pitch = 0.34
    view.zoom = 1
    menu = true
    close()
    id = s.id
    game = new Game(newRun(id, 1), event)
    $('start').hidden = false
    $('hud').hidden = true
    title()
  } else if (
    a.startsWith('skin-') ||
    a === 'layout-calico' ||
    a === 'layout-classic' ||
    a === 'layout-windrose' ||
    a === 'layout-helm'
  ) {
    if (a.startsWith('skin-')) config.theme = a.slice(5)
    config.layout = a.startsWith('skin-') ? 'classic' : a.slice(7)
    apply()
    if (menu) title()
    open('settings')
  } else if (a === 'myname') {
    open('myname')
  } else if (a.startsWith('track-')) {
    if (s.room) leave(game)
    game.cancelRun()
    close()
    if (localId(s) >= 3 || a.startsWith('track-sight-')) view.reach = 0
    s.goal = a.slice(6)
    const remote = /^(?:door|stall)-(\d+)/.exec(s.goal)
    if (remote && Number(remote[1]) !== regionOf(s)) {
      game.nextPort = s.destination = Number(remote[1])
      s.arrivalGoal = s.goal
      s.goal = 'outward'
    }
    if (s.goal !== 'anchorage') t.stop = null
    if (s.port < 0 && s.goal === 'outward' && offshore(s)) return open('passages')
    aim()
    saveGame()
  } else if (a === 'agree') {
    close()
    game.talk()
  } else if (a.startsWith('sell-')) {
    sound.fire('silver')
    game.sell(a.slice(5))
    if (!game.finish()) open('market')
  } else if (a === 'buy') {
    if (s.coins >= 55 && s.upgrade < 2) {
      s.coins -= 55
      s.upgrade++
      sound.fire('silver')
      sound.fire('chime')
      saveGame()
    }
    open('market')
  } else open(a)
}
document.addEventListener('click', (e) => {
  let a = e.target.closest('[data-a]')?.dataset.a
  if (a) click(a)
  // A drag that ends outside the card turns the view, so it does not close the page.
  else if (e.target === $('overlay') && looking()) return
  else if (e.target === $('overlay') && (panel !== 'haggle' || game.haggle?.phase === 'done')) click('close')
})
$('compass').onclick = () => {
  $('compass').blur()
  open('map')
}
$('bar').innerHTML =
  btn('orders', 'Sailing orders (V)', 'sail') +
  btn('journal', 'House book (J)', 'book') +
  btn('map', 'Sea chart (M)') +
  btn('survey', 'Wide view (Z)') +
  btn('bag', 'Cabinet (B)') +
  btn('settings', 'Settings') +
  btn('pause', 'Pause (Esc)')
function aim() {
  let s = game.s
  if (game.dive) {
    game.dive.yaw = bearing(game.dive, closestShell(game.dive))
    return
  }
  if (s.room) {
    s.room.yaw = 0
    return
  }
  if (s.holding) {
    s.heading = s.yaw
    return
  }
  if (game.street?.held) {
    if (game.street.carried !== game.street.ball) {
      s.heading = s.yaw
      return
    }
    s.yaw = s.heading = bearing(s, game.street.goal)
    return
  }
  if (s.life.wreck) {
    s.yaw = bearing(s, s.life.wreck.shore)
    return
  }
  if (s.alarm) {
    s.yaw = bearing(s, s.alarm)
    return
  }
  if (game.swimming) {
    // Aim for the nearest actual strip of sand, even inside a crescent bay.
    for (let d = 2; d <= 48; d += 1)
      for (let j = 0; j < 48; j++) {
        const a = (j * Math.PI) / 24
        if (bank(s.port, s.x + d * Math.sin(a), s.z - d * Math.cos(a)) > 0.95) {
          s.yaw = a
          view.pitch = 0.22
          return
        }
      }
  }
  const destination = quayMark(s)
  if (destination) {
    s.yaw =
      dist(s, destination) < 1.9 && destination.yaw != null
        ? destination.yaw
        : bearing(s, s.port >= 3 && s.y < 3.3 ? streetRoute(s)[0] : destination)
    view.pitch = 0.21
    cameraTime = 1
    return
  }
  const span = link(s, true, true)
  if (span) {
    game.roofAim = s.time + 2.5
    s.yaw = s.heading = span.aim
    view.pitch = 0.36
    cameraTime = 1
    return
  }
  s.yaw = bearing(s, s.port >= 3 ? streetRoute(s)[0] : target(s))
  if (s.port === -1) {
    s.heading = s.yaw
    game.rudder = 0
  }
  cameraTime = 1
  view.pitch = s.skiff ? 0.36 : s.port < 0 ? 0.217 : 0.32
}
function outdoors() {
  return (
    playing &&
    !panel &&
    !game.s.room &&
    !game.dive &&
    !game.s.below &&
    !game.fight &&
    !game.kites &&
    !game.s.trial
  )
}
function zoomBy(delta) {
  if (!outdoors()) return
  if (view.site) {
    view.site = null
    return
  }
  const level = clamp((view.reach > 0 ? 1.45 + view.reach * 1.1 : view.zoom) + delta, 0.68, 2.55)
  view.zoom = Math.min(1.45, level)
  view.reach = clamp((level - 1.45) / 1.1, 0, 1)
}
function toggleSurvey() {
  if (!outdoors()) return
  view.site = null
  view.reach = view.reach > 0.1 ? 0 : 1
  view.zoom = 1
}
function press(k) {
  if (panel === 'pause' && wheelKey) return wheelKey(k)
  if (panel === 'parley') {
    if (config.layout !== 'classic' && /^[1-4]$/.test(k))
      $('overlay').querySelectorAll('.tabs button')[Number(k) - 1]?.click()
    if (k === 'escape') close()
    return
  }
  if (outdoors()) {
    if (view.site) {
      if (k === 'escape' || k === 'q') {
        view.site = null
        return
      }
      if (k === 'arrowleft' || k === 'arrowright')
        return click(
          'monument-' +
            ((view.site.index + (k === 'arrowleft' ? -1 : 1) + oldGoaSites.length) % oldGoaSites.length),
        )
      if (k !== 'z') return
    }
    if (k === 'z') return toggleSurvey()
    if (k === '-' || k === '_') return zoomBy(0.26)
    if (k === '=' || k === '+') return zoomBy(-0.26)
    if (k === 'escape' && view.reach > 0) return toggleSurvey()
    if (k === 'q' || k === 'e') {
      view.reach = 0
      view.zoom = 1
    }
  }
  if (panel === 'haggle') {
    const h = game.haggle
    if (h.phase === 'close') {
      if (k === '1') return click('deal-press')
      if (k === 'e' || k === 'enter') return click('deal-shake')
    }
    if (/^[1-3]$/.test(k)) return click('deal-' + ['hold', 'show', 'treat'][Number(k) - 1])
    if (k === 'escape') return close()
    if (k === 'e') return h.phase === 'done' ? close() : h.won > 0 ? click('deal-shake') : undefined
    return
  }
  if (panel === 'crossing') {
    if (game.sight) return k === ' ' || k === 'enter' ? holdSight(true) : k === 'escape' ? endSight() : undefined
    if (k === ' ' || k === 'enter') click('skipsea')
    return
  }
  if (game.fight) {
    if (['f', 'e', 'q', 'r', ' ', 'shift'].includes(k)) mouse.cancel()
    if (k === 'escape') return panel ? close() : open('fightPause')
    if (panel === 'fightResult' && (k === 'enter' || k === ' '))
      return click(game.fight.win && !game.fight.practice ? 'road-out' : 'road-retry')
    if (!panel) game.press(k)
    return
  }
  if (game.kites) {
    if (k === 'escape') return panel ? close() : open('kitePause')
    if (panel === 'kiteResult' && (k === ' ' || k === 'enter' || k === 'e')) return click('kite-start')
    if (!panel) {
      if (k === 'e') return open('kitePause')
      if (k === ' ') game.press(' ')
    }
    return
  }
  if (panel === 'caveTrial') return k === 'escape' ? close() : trialUI.press(k)
  if (game.s.below) {
    if (panel === 'caveHearing' && /^[1-3]$/.test(k))
      return counteroffer(game, game.cavern.jobs[2].offers[Number(k) - 1])
    if (k === 'escape') return panel ? close() : open('pause')
    if (k === 'm' || k === 'j') return panel === 'caveChart' ? close() : open('caveChart')
    if (!panel) game.press(k)
    return
  }
  if (panel === 'rendezvous' || panel === 'receipt') {
    if (k === 'escape') click('close')
    return
  }
  if (!menu && game.s.company && k === 'n' && (!panel || panel === 'company'))
    return panel ? close() : click('co:offers')
  if (!menu && !panel && k === 'v') return open('orders')
  if (
    panel === 'work' &&
    ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'e', 'enter'].includes(k)
  ) {
    const n = task.selected
    if (task.rings) {
      if (k === 'arrowup' || k === 'arrowdown') click('pick-' + ((n + (k === 'arrowup' ? 2 : 1)) % 3))
      else click(k === 'arrowleft' ? 'turn-left' : 'turn-right')
    } else if (k.startsWith('arrow')) {
      task.selected = (16 + n + { arrowup: -4, arrowdown: 4, arrowleft: -1, arrowright: 1 }[k]) % 16
      open('work')
    } else click('tile-' + n)
    return
  }
  if (!menu && !game.dive && k === 'g' && (!panel || panel === 'kit')) return panel ? close() : open('kit')
  if (panel === 'kit' && k.startsWith('arrow')) return click(k === 'arrowleft' ? 'left' : 'right')
  if (panel === 'line' && k === 'e') return open('host')
  if (panel === 'delivered' && k === 'escape') return click('settle')
  if (panel === 'host' && (k === 'e' || k === 'enter')) return click('begin-work')
  if (!menu && k === 'j' && !game.dive) {
    if (panel === 'journal') close()
    else open('journal')
    return
  }
  if (game.dive && !panel && k !== 'escape') {
    if (k === 'q') aim()
    else game.press(k)
    return
  }
  if (k === 'escape') {
    if (panel) close()
    else if (!menu) open('pause')
    return
  }
  if (panel) {
    if ((k === 'm' && panel === 'map') || (k === 'b' && panel === 'bag')) close()
    return
  }
  if (menu) {
    if (k === 'arrowright' || k === 'd') click('next')
    if (k === 'arrowleft' || k === 'a') click('prev')
    if (k === 'enter') click(save && id === save.id ? 'continue' : 'new')
    return
  }
  if (k === 'q') aim()
  else if (k === 'm' || k === 'b' || k === 'h') open({ m: 'map', b: 'bag', h: 'help' }[k])
  else game.press(k)
}
// A tap on the title artwork also unlocks audio. A keyboard gesture can
// resume a context that the browser blocked on a controller-only start.
document.addEventListener('pointerup', () => sound.start(), { once: true })
document.addEventListener('keydown', (e) => {
  let k = e.key.toLowerCase()
  if (e.target === $('compass') && (k === 'enter' || k === ' ')) {
    e.preventDefault()
    if (!panel && playing && !e.repeat) $('compass').click()
    return
  }
  if (e.metaKey || e.ctrlKey || e.altKey || (k !== 'escape' && e.target.matches('input,select,textarea')))
    return
  if (
    windActive() &&
    k === 'tab' &&
    panel === 'pause' &&
    wheelKey &&
    document.activeElement === document.body
  ) {
    e.preventDefault()
    if (!e.repeat) close()
    return
  }
  if (
    windActive() &&
    k === 'tab' &&
    !menu &&
    !panel &&
    !e.shiftKey &&
    !game.s.below &&
    !game.kites &&
    !game.fight &&
    !game.dive
  ) {
    e.preventDefault()
    if (!e.repeat) {
      open('pause')
      if (panel === 'pause') heldDial = { since: performance.now(), moved: false, wheelKey }
    }
    return
  }
  if (windActive() && panel === 'pause' && wheelKey) {
    if (k === 'tab' && heldDial && e.repeat) {
      e.preventDefault()
      return
    }
    if ((k === 'enter' || k === ' ') && e.target.closest('button') && !e.target.closest('.windWheel')) return
    if (k.startsWith('arrow') || k === 'enter' || k === ' ') e.preventDefault()
  }
  if (
    (panel === 'caveTrial' && (k.startsWith('arrow') || k === 'enter')) ||
    (panel === 'work' && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'enter'].includes(k)) ||
    (panel === 'host' && k === 'enter') ||
    k === ' ' ||
    (k === 'enter' && !panel) ||
    (k.startsWith('arrow') && !panel)
  )
    e.preventDefault()
  if (!e.repeat) {
    if (sound.ctx?.state !== 'running') sound.start()
    keys.add(k)
    // Shift is a held movement input on land. Keep the separate roll action on B and touch.
    if (!menu && !panel && game.s.port >= 0 && !game.s.room && !game.s.below) {
      if (k === 'shift') return
      if (k === 'x') return press('shift')
    }
    if (
      k === 'r' &&
      !panel &&
      !menu &&
      game.s.port < 0 &&
      !game.s.skiff &&
      game.s.ship.trade.approach?.cut != null
    ) {
      game.leadStart = game.s.time
      return
    }
    press(k)
  }
})
document.addEventListener('pointermove', (e) => {
  if (!heldDial || panel !== 'pause' || wheelKey !== heldDial.wheelKey) return
  heldDial.moved = true
  wheelKey('aim', e)
})
window.addEventListener('blur', () => {
  holdSight(false)
  game.leadStart = null
  heldDial = null
})
document.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase())
  if (e.key === ' ' || e.key === 'Enter') holdSight(false)
  if (e.key.toLowerCase() === 'r' && game.leadStart != null) {
    if (!menu && !panel) castLead(game, Math.min(1, 0.45 + game.s.time - game.leadStart))
    game.leadStart = null
  }
  if (e.key === 'Tab' && heldDial) {
    const hold = heldDial
    heldDial = null
    if (
      panel === 'pause' &&
      wheelKey === hold.wheelKey &&
      hold.moved &&
      performance.now() - hold.since >= 190
    )
      wheelKey('accept')
  }
})
const botany = document.createElement('aside')
botany.id = 'botany'
botany.hidden = true
document.body.appendChild(botany)
let cursor,
  inspectAt = 0
function identify(now) {
  if (
    game.s.below ||
    game.fight ||
    !playing ||
    game.s.room ||
    !cursor ||
    (drag !== null && cursor.kind !== 'touch') ||
    now > cursor.until
  ) {
    botany.hidden = true
    return
  }
  if (now < inspectAt) return
  inspectAt = now + 98
  if (view.reach > 0.2) {
    botany.hidden = true
    return
  }
  const hit =
    view.dynamics?.identify(view.cam, cursor.x, cursor.y) ??
    (localId(game.s) < 3 &&
      view.country.identify(view.cam, cursor.x, cursor.y, view.houseMeshes[game.s.port]))
  botany.hidden = !hit
  if (hit) {
    const [label, name, detail] = hit
    botany.innerHTML = `<strong>${label}</strong><i>${name}</i><span>${detail}</span>`
    botany.style.left = Math.max(8, Math.min(innerWidth - botany.offsetWidth - 10, cursor.x + 18)) + 'px'
    botany.style.top =
      Math.max(8, Math.min(innerHeight - botany.offsetHeight - 10, cursor.y - botany.offsetHeight - 10)) +
      'px'
  }
}
function point(e) {
  cursor = {
    x: e.clientX,
    y: e.clientY,
    kind: e.pointerType,
    until: e.pointerType === 'touch' ? performance.now() + 2900 : Infinity,
  }
}
$('world').onpointerleave = (e) => {
  if (e.pointerType !== 'touch') {
    cursor = null
    mouse.leave()
  }
}
let drag = null,
  dragX = 0,
  dragY = 0,
  stickX = 0,
  stickZ = 0
const fingers = new Map()
const gap = () => {
  const [a, b] = [...fingers.values()]
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
for (const type of ['pointerup', 'lostpointercapture', 'pointercancel'])
  $('world').addEventListener(type, (e) => fingers.delete(e.pointerId))
const mouse = mouseAim($('world'), view, config, () => playing && !panel && !menu && !handheld)
$('world').oncontextmenu = (e) => {
  if (playing && game.fight) e.preventDefault()
}
$('world').onauxclick = (e) => {
  if (playing && game.fight) e.preventDefault()
}
$('world').onpointerup = (e) => mouse.up(game, e)
$('world').onpointercancel = () => {
  mouse.cancel()
  drag = null
}
$('world').onpointerdown = (e) => {
  if (outdoors() && e.pointerType === 'touch') {
    fingers.set(e.pointerId, e)
    if (fingers.size > 1) {
      drag = null
      cursor = null
      e.target.setPointerCapture(e.pointerId)
      return
    }
  }
  if (!view.site && mouse.down(game, e)) return
  if (playing) {
    point(e)
    dragX = e.clientX
    dragY = e.clientY
    drag = e.pointerId
    e.target.setPointerCapture(drag)
  }
}
$('world').onpointermove = (e) => {
  if (fingers.has(e.pointerId)) {
    if (fingers.size === 2) {
      const before = gap()
      fingers.set(e.pointerId, e)
      zoomBy(Math.log(Math.max(1, before) / Math.max(1, gap())) * 1.36)
      return
    }
    fingers.set(e.pointerId, e)
  }
  mouse.move(game, e)
  if (playing && drag === null) point(e)
  if (playing && drag === e.pointerId) {
    let player = game.s.below || game.dive || game.s.room || game.s
    if (game.s.below) game.guided = false
    const dx = e.clientX - dragX,
      dy = e.clientY - dragY
    dragX = e.clientX
    dragY = e.clientY
    if (Math.abs(dx) + Math.abs(dy) > 1) cursor = null
    if (view.site) {
      view.site.yaw += dx * 0.006
      view.site.pitch = clamp(view.site.pitch + dy * 0.005, 0.22, 1.34)
      return
    }
    if (game.fight?.lock) return
    player.yaw += (dx * (e.pointerType === 'touch' ? 0.009 : 0.005) * config.sense) / 100
    if (game.s.room && !game.dive) {
      player.yaw = clamp(player.yaw, -0.38, 0.38)
      return
    }
    view.pitch = clamp(view.pitch + (dy * 0.004 * config.sense) / 100, -0.055, 1)
    cameraTime = 2
  }
}
$('world').onlostpointercapture = () => {
  drag = null
  if (mouse.guarding || game.windup) mouse.cancel()
}
$('world').onwheel = (e) => {
  if (mouse.wheel(game, e)) return
  e.preventDefault()
  zoomBy(clamp(e.deltaY * (e.deltaMode ? 0.04 : 0.00167), -0.3, 0.3))
}
const padLabels = new Map()
let touchRun = false
$('run').onclick = () => {
  touchRun = !touchRun
  $('run').setAttribute('aria-pressed', String(touchRun))
}
let guardPointer = null
// A finger held on the Space pad or on the gust gauge holds the sheet eased.
let easePointer = null
document.addEventListener('pointerdown', (e) => {
  if (e.target.closest?.('#pads [data-k=" "], .hxSwell, .heelMeter')) easePointer = e.pointerId
})
for (const kind of ['pointerup', 'pointercancel'])
  document.addEventListener(kind, (e) => {
    if (e.pointerId === easePointer) easePointer = null
  })
window.addEventListener('blur', () => (easePointer = null))
function touch(keepStick = false) {
  guardPointer = null
  $('run').hidden = !!(
    game.s.below ||
    game.s.room ||
    game.s.port < 0 ||
    game.kites ||
    game.fight ||
    game.s.trial
  )
  if ($('run').hidden || menu) touchRun = false
  $('run').setAttribute('aria-pressed', String(touchRun))
  $('run').textContent = game.swimming ? 'Fast' : 'Run'
  padLabels.clear()
  if (!keepStick) stickX = stickZ = 0
  $('touch').hidden = !playing || !matchMedia('(pointer:coarse)').matches
  $('pads').innerHTML = (
    game.fight
      ? [
          ['q', 'Lock'],
          ['e', 'Next'],
          ['r', 'Guard'],
          [' ', 'Dodge'],
          ['f', 'Hit'],
        ]
      : game.kites
        ? [
            ['e', 'Menu'],
            [' ', 'Jump'],
          ]
        : game.s.below
          ? [
              ['q', 'Guide'],
              [' ', 'Dash'],
              ['r', 'Leave'],
              ['m', 'Chart'],
              ['e', 'Act'],
            ]
          : game.dive
            ? [
                ['q', 'Look'],
                [' ', 'Dash'],
                ['r', 'Surface'],
              ]
            : game.s.room
              ? [
                  ['r', 'Leave'],
                  ['e', 'Act'],
                ]
              : game.s.skiff
                ? [
                    ['q', 'Home'],
                    [' ', 'Stroke'],
                    ['f', 'Pivot'],
                    ['c', 'Fire'],
                    ['e', 'Land'],
                    ['r', 'Tow'],
                  ]
                : game.s.port < 0
                  ? [
                      ['q', 'Look'],
                      [' ', 'Gust'],
                      ['f', 'Trim'],
                      ...(game.s.ship.trade.approach?.cut != null ? [['r', 'Lead']] : []),
                      ['c', 'Fire'],
                      ['e', 'Act'],
                    ]
                  : game.swimming
                    ? [
                        ['q', 'Shore'],
                        [' ', 'Kick'],
                        ['e', 'Board'],
                      ]
                    : [
                        ['q', 'Look'],
                        ['shift', 'Roll'],
                        [' ', 'Jump'],
                        ['r', game.s.port >= 3 ? 'Pier' : 'Line'],
                        ['f', 'Staff'],
                        ['e', 'Act'],
                      ]
  )
    .map(([a, b]) => {
      padLabels.set(a, b)
      return `<button data-k="${a}">${b}</button>`
    })
    .join('')
}
// Wait for the tap to finish before replacing the pads with a dialog.
// Otherwise its synthetic click can land on the newly opened backdrop.
function padInput(e) {
  const k = e.target.dataset.k
  if (!k) return
  if (game.fight && k === 'r' && e.type === 'pointerdown') {
    guardPointer = e.pointerId
    e.target.setPointerCapture(e.pointerId)
  }
  const opensPanel =
    (k === 'e' &&
      (!!game.kites ||
        [
          'market',
          'station',
          'hailShip',
          'sandbar',
          'quay',
          'flotsam',
          'hail',
          'passages',
          'door',
          'court',
          'factor',
          'portVisit',
          'host',
          'shelf',
          'workshop',
          'country',
        ].includes(game.action?.[1]))) ||
    (!!game.s.below && ['e', 'm', 'r'].includes(k))
  if ((e.type === 'click') !== opensPanel) return
  sound.start()
  press(k)
}
$('pads').addEventListener('lostpointercapture', (e) => {
  if (e.pointerId === guardPointer) guardPointer = null
})
$('pads').onpointerdown = padInput
$('pads').onclick = padInput
$('stick').onpointerdown = (e) => {
  $('stick').setPointerCapture(e.pointerId)
  moveStick(e)
}
function moveStick(e) {
  let el = $('stick')
  if (!el.hasPointerCapture(e.pointerId)) return
  let r = el.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2,
    h = Math.max(32, Math.hypot(x, z))
  stickX = x / h
  stickZ = -z / h
  el.firstChild.style.transform = `translate(${stickX * 32}px,${-stickZ * 32}px)`
}
$('stick').onpointermove = moveStick
$('stick').onlostpointercapture = () => {
  stickX = stickZ = 0
  $('stick').firstChild.style.transform = ''
}
window.onblur = () => {
  mouse.cancel()
  keys.clear()
  saveGame()
  if (playing) open('pause')
  sound.suspend()
}
window.onfocus = () => {
  if (sound.ctx) sound.start()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.suspend()
  else if (sound.ctx && document.hasFocus()) sound.start()
})
window.addEventListener('pagehide', saveGame)
window.onresize = () => {
  apply()
  touch()
}
function key(k) {
  return keys.has(k) ? 1 : 0
}
function tick(dt) {
  let s = game.s,
    sea = s.port < 0,
    x = key('d') - key('a') + stickX + pad.x,
    z = key('w') - key('s') + stickZ + pad.z
  let pilotSlow = false,
    pilotGuard
  if (lab) {
    const controls = lab.drive(game)
    if (!playing || sea !== s.port < 0) return
    if (controls) {
      pilotGuard = !!controls.guard
      pilotSlow = controls.slow
      x = controls.x
      z = controls.z
    }
  }
  let rot = key('arrowright') - key('arrowleft') + pad.turn
  if (game.fight) {
    if (!game.fight.lock) s.yaw += rot * dt * 2.7
    return game.tick(dt, {
      x,
      z,
      guard: pilotGuard ?? !!(key('r') || mouse.guarding || pad.guard || guardPointer !== null),
    })
  }
  if (s.below) {
    if (rot) game.guided = false
    s.below.yaw += (rot * dt * 2.7 * config.sense) / 100
    view.pitch = clamp(view.pitch + (key('arrowdown') - key('arrowup') + pad.tilt) * dt, -0.055, 1)
    return game.tick(dt, { x, z })
  }
  if (s.room || game.dive) {
    let a = game.dive || s.room
    a.yaw += (rot * dt * 2.38 * config.sense) / 100
    if (!game.dive) a.yaw = clamp(a.yaw, -0.38, 0.38)
    game.tick(dt, { x, z })
    return
  }
  cameraTime -= dt
  if (rot) cameraTime = 1.8
  s.yaw += (rot * dt * 2.7 * config.sense) / 100
  view.pitch = clamp(view.pitch + (key('arrowdown') - key('arrowup') + pad.tilt) * dt, -0.055, 1)
  if (game.motion?.kind === 'climb') {
    s.yaw += wrap(game.motion.yaw - s.yaw) * (1 - Math.exp(-9 * dt))
  }
  if (game.reel && cameraTime <= 0) {
    s.yaw += clamp(
      wrap(bearing(game.reel.from, game.reel.to) - s.yaw) * (1 - Math.exp(-6 * dt)),
      -dt * 4.7,
      dt * 4.7,
    )
  }
  if (s.trial && cameraTime <= 0) {
    const q = steps[s.trial.step]
    if (q && dist(s, q) > 1.5) s.yaw += wrap(bearing(s, q) - s.yaw) * (1 - Math.exp(-4 * dt))
  }
  if (sea && cameraTime <= 0 && view.reach < 0.12) s.yaw += wrap(s.heading - s.yaw) * (1 - Math.exp(-5 * dt))
  const stalk =
    s.port === 2 &&
    s.hunt === 3 &&
    !has(s, 'bezoar') &&
    (stickX || stickZ) &&
    Math.hypot(stickX, stickZ) < 0.72
  game.tick(dt, {
    x: clamp(x, -1, 1),
    z: clamp(z, -1, 1),
    sprint: !!(key('shift') || pad.sprint || touchRun),
    slow: pilotSlow || key('c') || pad.slow || stalk,
    // Held at sea, Space lets the sheet fly to spill a gust.
    ease: !!(key(' ') || pad.ease || easePointer !== null),
  })
}
let dropAt = 0,
  dropText = ''
function drop() {
  // Looking ahead over an edge is a small simulation. A few times a second will do.
  const now = performance.now()
  if (now > dropAt) {
    dropAt = now + 150
    dropText = prospect(game.s)
  }
  return dropText
}
function set(id, markup) {
  let el = $(id)
  if (handheld && id === 'hint' && markup.includes('<kbd>')) {
    markup = markup.replace(/<kbd>([^<]+)<[/]kbd>/g, (tag, key) => {
      const label =
        padLabels.get(key === 'Space' ? ' ' : key.toLowerCase()) ||
        { 'A D': 'Stick', W: 'Up', J: 'Book', X: 'Roll', 'S Space': 'Back + Jump' }[key]
      return label ? '<kbd>' + label + '</kbd>' : tag
    })
  }
  if (el._html !== markup) {
    el.innerHTML = markup
    el._html = markup
  }
}
const surveyInfo = document.createElement('div')
surveyInfo.id = 'surveyInfo'
surveyInfo.hidden = true
$('hud').appendChild(surveyInfo)
const bridge = mountBridge($('hud'))
helm = mountHelm($('hud'))
const orderStrip = mountOrders($('hud'))
const heelGauge = mountHeel($('hud'), () => (handheld ? padLabels.get(' ') || 'Gust' : 'Space'))
const surveyBar = document.querySelector('#bar [data-a="survey"]')
const names = Array.from({ length: Math.max(16, oldGoaSites.length) }, (_, j) => {
  const p = oldGoaSites[j]
  const el = document.createElement('button')
  el.dataset.a = 'monument-' + j
  el.title = p ? 'Inspect ' + p.name : ''
  el.className = 'cityName'
  el.textContent = p?.name ?? ''
  el.hidden = true
  $('hud').append(el)
  return el
})
function surveyHUD(s) {
  const wide = view.overview > 0.52 && outdoors()
  surveyBar.hidden = !outdoors()
  surveyBar.classList.toggle('on', wide)
  document.body.classList.toggle('surveying', wide)
  surveyInfo.hidden = !view.site || !wide
  document.body.classList.toggle('readingCity', !surveyInfo.hidden)
  if (!wide && !surveyHUD.showing) return
  surveyHUD.showing = wide
  const occupied = []
  const district = localId(s) >= 3 ? portPlan(localId(s), s.country) : null
  for (const [j, el] of names.entries()) {
    const p = oldGoaSites[j]
    el.hidden = true
    if (!wide || view.site || view.scan > 0.025) continue
    let projection
    if (district) {
      const q = district.country
        ? district.places[j]
        : [
            district.stops[3],
            district.stops[2],
            district.stops[1],
            district.stops[0],
            district.places.find((q) => q.kind === 'pass'),
            ...district.places.filter((q) => q.kind === 'house'),
            district.stops[4],
            ...sightsIn(district.i).map((q) => ({ x: q.X, z: q.Z, label: q.name, goal: q.goal, top: q.top })),
          ][j]
      if (!q) continue
      const loc = q.n === 3 ? district.features[0] : q
      projection = view.project(loc.x, q.top ?? (q.n === 3 ? 18 : q.n === 4 ? 3 : 7), loc.z)
      el.dataset.a = 'track-' + (s.port < 0 ? 'market' : q.goal)
      el.textContent = q.label
      el.title = 'Mark ' + q.label
    } else if (regionOf(s) !== 1 && s.openVoyage) {
      const q = sightsIn(regionOf(s))[j]
      if (!q) continue
      projection = view.project(q.X, landHeight(regionOf(s), q.X, q.Z) + q.top, q.Z)
      el.dataset.a = 'track-' + q.goal
      el.textContent = q.name
      el.title = 'Mark ' + q.name
    } else {
      if (!p || regionOf(s) !== 1 || j === 3 || j === 4) continue
      el.dataset.a = 'monument-' + j
      el.title = 'Inspect ' + p.name
      el.textContent = p.name
      projection = view.project(ports[1].x + p.x, height(1, -p.x, p.z) + p.h + 1, ports[1].z + p.z)
    }
    const { x, y, visible } = projection
    if (
      !visible ||
      y < 95 ||
      y > innerHeight - 51 ||
      x < 72 ||
      x > innerWidth - 72 ||
      occupied.some((pt) => Math.abs(pt.x - x) < 147 && Math.abs(pt.y - y) < 44)
    )
      continue
    occupied.push({ x, y })
    el.hidden = false
    el.style.left = x + 'px'
    el.style.top = y + 'px'
  }
}
const hazards = document.createElement('div')
hazards.id = 'hazards'
$('hud').appendChild(hazards)
const papers = document.createElement('button')
papers.id = 'papersCall'
papers.dataset.a = 'co:offers'
papers.title = 'Captains and crew (N)'
$('hud').appendChild(papers)
const letterSlip = mountLetter($('hud'), (k) => {
  sound.fire(k)
  follow(game.s)
})
const bundleSlip = mountBundle()
let posted = ''
function hud(pose = game.s) {
  const f = game.s.company
  const show =
    !!f &&
    !game.fight &&
    !game.dive &&
    !game.kites &&
    !pose.room &&
    !pose.below &&
    !pose.skiff &&
    !pose.life.wreck &&
    !pose.trial &&
    view.overview < 0.32
  if (papers.hidden === show) papers.hidden = !show
  if (show) {
    const text = f.jobs.length
      ? 'Signed · ' + f.jobs.length
      : pose.port < 0
        ? 'Crew · ' + f.crew.length
        : 'Offers'
    if (posted !== text) {
      posted = text
      papers.textContent = text
      papers.dataset.a = f.jobs.length ? 'co:signed' : pose.port < 0 ? 'co:crew' : 'co:offers'
    }
  }
  letterSlip(game.s, show && !pose.country && pose.port >= 0 && !panel, performance.now())
  bundleSlip(game.s, show && !panel)
  set('hazards', dangerHUD(game, handheld))
  helm.frame(game)
  if (windActive() && (game.s.room || game.dive || game.s.below || game.fight || game.kites))
    bridge(pose, null, 0, 0, true)
  surveyHUD(pose)
  $('hud').classList.toggle('fighting', !!game.fight)
  if (game.fight) {
    $('mark').hidden = $('ringMark').hidden = true
    return battleHUD(game, view, set, handheld, navigator.getGamepads?.()?.[0])
  }
  $('rival0').hidden = $('rival1').hidden = true
  $('hud').classList.toggle('kiteRun', !!game.kites)
  if (game.kites) {
    const k = game.kites
    document.body.classList.remove('underSail', 'indoors', 'submerged', 'below')
    $('ringMark').hidden = $('mark').hidden = true
    set(
      'status',
      '<div class="strip">Kite chase · ' +
        k.index +
        '/5</div><div class="strip" id="objective">' +
        k.elapsed.toFixed(2) +
        ' s · ' +
        k.perfect +
        ' perfect</div>',
    )
    set(
      'tools',
      game.s.kiteBest
        ? '<span>Best · ' + game.s.kiteBest.time.toFixed(2) + ' s</span>'
        : '<span>E · Race menu</span>',
    )
    const action = handheld ? 'Jump' : navigator.getGamepads?.()?.[0] ? 'A' : 'Space'
    const split =
      k.delta == null ? '' : ' · ' + (k.delta < 0 ? '−' : '+') + Math.abs(k.delta).toFixed(2) + ' s'
    set(
      'hint',
      !k.elapsed
        ? '<span>' +
            (handheld || action === 'A' ? 'Stick up' : 'Hold W') +
            ' to run · ' +
            action +
            ' at the eaves</span>'
        : k.air
          ? ''
          : (k.flash > 0
              ? '<span class="kiteSplit">' + (k.clean ? 'Perfect' : 'Landed') + split + '</span>'
              : '') +
            '<span class="kiteGauge">' +
            action +
            '<i><b style="left:' +
            clamp((1 - k.margin / 3.8) * 100, 0, 100) +
            '%"></b></i>' +
            '<strong>' +
            (k.margin < 1.04 ? 'Now' : k.ready ? 'Leap' : 'Run') +
            '</strong></span>',
    )
    return
  }
  document.body.classList.toggle('below', !!game.s.below)
  if (game.s.below) {
    document.body.classList.remove('underSail', 'indoors', 'submerged')
    $('ringMark').hidden = true
    $('mark').hidden = true
    return caveHUD(game, set, $('compass'), handheld)
  }
  let s = game.s,
    sea = s.port < 0,
    g = target(s),
    a = game.action,
    p = ports[s.port],
    d = dist(s, g)
  document.body.classList.toggle('indoors', !!s.room || !!game.dive)
  document.body.classList.toggle('submerged', !!game.dive)
  if (s.room || game.dive) {
    document.body.classList.remove('underSail')
    const dive = game.dive
    $('ringMark').hidden = true
    $('mark').hidden = true
    if (dive) {
      let next = closestShell(dive)
      let side = next ? wrap(bearing(dive, next) - dive.yaw) : 0
      set(
        'status',
        '<div class="strip">Basket · ' +
          dive.count +
          (dive.camp ? (dive.count >= 5 ? ' · Ready' : '/5') : '/21') +
          (dive.combo > dive.elapsed ? ' · ×' + dive.chain : '') +
          '</div><div id="objective" class="strip">Air · ' +
          Math.ceil(dive.air) +
          ' s</div>',
      )
      $('breath').max = s.kit.item === 'gourd' ? 34 : 24
      $('breath').value = dive.air
      $('breath').style.accentColor = dive.air < 6 ? '#ef6744' : '#7ce1d0'
      set(
        'hint',
        '<span>' +
          (Math.abs(side) > 0.8
            ? (side > 0 ? 'Turn right' : 'Turn left') +
              (handheld ? ' · Look to face oyster' : ' · Q to face oyster')
            : 'Swim over the shells') +
          ' · ' +
          (dive.air < 6 ? 'Surface now!' : handheld ? 'Tap Surface' : 'R to surface') +
          '</span>',
      )
      set('tools', 'Space · ' + (dive.cool > 0 ? 'Dash in ' + dive.cool.toFixed(1) : 'Dash') + ' · Q to aim')
    } else {
      set(
        'status',
        '<div class="strip">' +
          p.name +
          ' · ' +
          resident(s)[1] +
          '</div><div id="objective" class="strip">' +
          (crafts[s.port] ?? resident(s)[0]) +
          '</div>',
      )
      set(
        'hint',
        a
          ? '<span><kbd>E</kbd>' + a[0] + '</span>'
          : '<span>Host on the left · Open book on the right</span>',
      )
      set('tools', '<span><kbd>R</kbd> Leave house</span><span><kbd>J</kbd> House book</span>')
    }
    return
  }
  let desc =
    game.beachPractice && !sea ? 'Shell beach · ' + ((s.shells?.length || 0) % 5) + '/5 for a pearl' : g.label
  if (s.port >= 0 && s.goal?.startsWith('hike') && inland(s.port, s.x, s.z)[0] > 21)
    desc += ' · ' + (s.shells?.length || 0) + ' shells'
  if (s.goal === 'dispatch' && s.order && s.order.due > s.time)
    desc += ' · ' + Math.ceil(s.order.due - s.time) + ' s'
  if (g.hint === 'F' && s.port === 1)
    desc += ' · ' + ['N', 'E', 'S', 'W'][s.mirrors[s.mirrors[0] === 1 ? 1 : 0]]
  if (s.port >= 0 && dist(g, p.tower) < 0.5 && d > 3 && d < game.range) desc = 'Cast a line to the hoist'
  if (s.done && allSold(s) && !s.trial && s.goal === 'auto') desc = 'Cabinet complete · all four sold'
  if (s.goal !== 'quay' && (game.motion?.edge || underfoot(s)))
    desc =
      game.chainUntil > s.time
        ? 'Roof run ×' + game.roofChain
        : game.motion?.kind === 'hang'
          ? 'Hanging from the eaves'
          : 'Rooftops · ' + (s.roofs?.length || 0) + ' explored'
  if (!sea && game.smashUntil > s.time && game.smash < 3)
    desc = 'Break ' + (3 - game.smash) + ' more · ' + Math.ceil(game.smashUntil - s.time) + ' s'
  if (!sea && game.smashUntil > s.time && game.smash >= 3)
    desc = 'Chain ×' + game.smash + ' · ' + Math.ceil(game.smashUntil - s.time) + ' s'
  const boat = s.skiff
  $('hint').classList.toggle('strokeHint', Boolean(boat))
  if (boat) {
    const chase = boat.watch
    const arrow =
      chase &&
      ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][
        (8 + Math.round((wrap(bearing(pose, chase) - pose.yaw) * 4) / Math.PI)) % 8
      ]
    desc =
      hulls[boat.type].name +
      ' · ' +
      (chase
        ? 'Watch ' + arrow + ' ' + Math.ceil(dist(s, chase)) + ' m'
        : Math.round(Math.abs(game.speed) * 1.94) + ' kn')
  }
  if (!sea || boat)
    set(
      'status',
      `<div class="strip">${icon('coin')}<b>${s.coins}</b> · ${p?.name || 'Arabian Sea'}</div><div class="strip" id="objective">${desc}</div>`,
    )
  if (sea && !boat)
    set(
      'status',
      '<div class="strip" id="objective">' +
        desc +
        '</div><div class="bridge">' +
        instruments(s, game) +
        '</div>',
    )
  let marker = $('mark'),
    off = wrap(bearing(pose, g) - pose.yaw)
  if (windActive()) bridge(pose, desc, d, off, false)
  helm.sail(game, pose, sea && !boat)
  orderStrip.frame(game, sea && !boat)
  heelGauge.frame(game, sea && !boat)
  let v = view.project(
    g.x,
    sea ? 4.17 : s.trial ? g.y + 1.28 : floor(s.port, g.x, g.z) + (g.hint === 'F' ? 3.28 : 2.67),
    g.z,
  )
  marker.style.left = (v.visible ? v.x : innerWidth * (off >= 0 ? 0.93 : 0.07)) + 'px'
  // When the destination is straight ahead its pin can obscure the player's face.
  const ahead = !sea && Math.abs(v.x - innerWidth * 0.5) < Math.max(43, innerHeight * 0.068)
  const pinY = ahead ? Math.min(v.y, innerHeight * 0.313) : v.y
  marker.style.top =
    (v.visible ? Math.max(Math.min(125, innerHeight * 0.28), pinY) : innerHeight * 0.48) + 'px'
  set(
    'mark',
    `<span>${!v.visible && off < 0 ? '◀ ' : ''}${Math.ceil(d)}${!v.visible && off >= 0 ? ' ▶' : ''}</span><i></i>`,
  )
  marker.hidden = d < 2.86 || !!s.trial || ((sea || ahead) && $('area').style.opacity === '1')
  let prompt = a ? `<span><kbd>E</kbd> ${a[0]}</span>` : ''
  if (sea && !a && s.openVoyage && pilotCall(s)) prompt = '<span>' + pilotCall(s, handheld) + '</span>'
  else if (sea && s.ship.trade.approach && !a) {
    const r = s.ship.trade.approach
    prompt =
      '<span>Landfall · ' +
      r.marks +
      '/3 marks' +
      (r.racing ? ' · ' + Math.max(0, 22 - r.elapsed).toFixed(1) + 's · need 2' : ' · 3 silver each') +
      '</span>'
  }
  if (sea && !s.ship.trade.surf && s.goal === 'outward' && !a && !s.ship.trade.approach && !s.ship.run) {
    prompt =
      regionOf(s) < 2 &&
      Math.abs(s.z - ports[regionOf(s)].z) > 37 &&
      Math.abs(s.z - ports[regionOf(s)].z) < 187 &&
      s.ship.trade.salvage !== 7
        ? '<span>Catch striped casks for speed & stores</span>'
        : handheld
          ? '<span>Stick up · Look to line up · Gust for speed</span>'
          : '<span><kbd>W</kbd> Sail · <kbd>Q</kbd> Align · <kbd>Space</kbd> Gust</span>'
  }
  if (sea && s.ship.run && s.ship.run.leg === 0 && s.ship.run.time < 3.5)
    prompt = handheld
      ? '<span>Stick up to sail · Look to line up</span>'
      : '<span><kbd>W</kbd> Sail · <kbd>Q</kbd> Line up · <kbd>F</kbd> Trim</span>'
  if (s.port === 1 && g.hint === 'F' && d < (s.id === 2 ? 4.6 : 3.35))
    prompt = '<span><kbd>F</kbd> Turn mirror clockwise</span>'
  if (!sea && s.port === 0 && !s.weighed && d < (s.id === 2 ? 4.6 : 3.35) && g.goal === 'cinnamon')
    prompt =
      s.mass === s.weight
        ? '<span>Level · <kbd>E</kbd> Lock balance</span>'
        : `<span><kbd>F</kbd> Slide weight · ${s.weight}/7 · ${s.mass > s.weight ? 'Too light' : 'Too heavy · cycle to reset'}</span>`
  if (game.wildRing || (game.canHook && dist(g, p.tower) < 1))
    prompt += `<span><kbd>R</kbd> Swing from the hoist</span>`
  if (s.port === 2 && s.hunt === 3 && !has(s, 'bezoar') && d < 10 && !a)
    prompt = handheld
      ? '<span>Tilt the stick gently · stop nearby</span>'
      : '<span>Hold C to creep · stop nearby</span>'
  if (!sea && s.time < 8 && !prompt && !game.reel)
    prompt = matchMedia('(pointer:coarse)').matches
      ? '<span>Move with the stick · drag to look</span>'
      : '<span><kbd>WASD</kbd> Move · drag to look</span>'
  if (!s.botica && s.port === 0 && dist(s, runGate) < 3 && !s.trial)
    prompt = '<span><kbd>F</kbd> Start pearl run</span>'
  if (!prompt && !sea && s.goal?.startsWith('hike') && s.time < 12)
    prompt = handheld
      ? '<span>Tap a tree · Look to face your goal</span>'
      : '<span>Hover or tap a tree · Q to face your goal</span>'
  if (s.trial) prompt = '<span>' + s.trial.step + ' / 5 · <kbd>E</kbd> Leave run</span>'
  if (a?.[1] === 'castLoad') {
    prompt = handheld
      ? '<span>Drag to aim · Act to throw</span>'
      : '<span><kbd>E</kbd> Throw ' + s.holding + ' · <kbd>F</kbd> Put down</span>'
    marker.hidden = true
  }
  if (a?.[1] === 'toss') {
    prompt = '<span>Turn to aim · <kbd>E</kbd> Throw ' + game.street.carried.kind + '</span>'
    marker.hidden = true
  }
  if (a?.[1] === 'throw') {
    prompt =
      '<span><kbd>Q</kbd> Line up · <kbd>E</kbd> Throw · ' +
      dist(s, game.street.goal).toFixed(1) +
      ' paces</span>'
    marker.hidden = true
  }
  const meter = $('ringMark'),
    r = game.reel
  meter.hidden = !!s.botica || !r || s.catches.includes(s.port)
  if (!meter.hidden) {
    prompt = ''
    meter.style.setProperty('--phase', r.t * 100 + '%')
    set(
      'ringMark',
      `<span>${r.tapped ? 'Missed · retry on the next swing' : (matchMedia('(pointer:coarse)').matches ? 'Jump' : navigator.getGamepads?.()?.[0] ? 'A' : 'Space') + ' in the green · catch a pearl'}</span><div class="balanceTrack"></div>`,
    )
  }
  if (a?.[1] === 'door') prompt = '<span><kbd>E</kbd> ' + a[0].replace('Enter The ', 'Enter the ') + '</span>'
  else if (
    !prompt &&
    !sea &&
    !s.goal?.startsWith('outer') &&
    !s.goal?.startsWith('cave') &&
    !s.goal?.startsWith('hike') &&
    !s.trial &&
    s.port < 3 &&
    !s.visits.length &&
    s.time < 17
  )
    prompt = handheld
      ? '<span>Find a household · tap Act at the door</span>'
      : '<span><kbd>J</kbd> Find a household · E at the door</span>'
  if (game.fallen || game.landed?.dur > 1) prompt = ''
  else if (!sea && !s.trial && !game.reel && !game.street?.held && !s.holding) {
    const m = game.motion
    const edge = approach(s)
    const fast = game.sprint > 0.42 || game.dash > 0 || game.roofAim > s.time
    const next = link(s, false, fast)
    const overhead = underfoot(s)
    if (overhead) marker.hidden = true
    if (m) {
      marker.hidden = true
      prompt =
        m.kind === 'hang' && (m.back || Math.cos(s.yaw - m.yaw) < -0.2)
          ? '<span><kbd>Space</kbd> Jump away · <kbd>X</kbd> Drop</span>'
          : m.kind === 'hang'
            ? '<span class="moves"><b><kbd>A D</kbd> Shimmy</b><b><kbd>W</kbd> Up</b><b><kbd>S Space</kbd> Kick off</b><b><kbd>X</kbd> Drop</b></span>'
            : (m.kind === 'leap' || m.kind === 'vault') && m.f > 0.48 && game.cool <= 0
              ? '<span><kbd>X</kbd> Roll on landing</span>'
              : ''
    } else if (midair(game)) prompt = '<span>' + midair(game) + '</span>'
    else if (game.jumpCount && game.vertical < -6 && !game.air?.style && game.cool <= 0.15)
      prompt = '<span><kbd>X</kbd> Roll on landing</span>'
    else if (a?.[1] === 'quay') prompt = '<span>' + (handheld ? 'Act · ' : '<kbd>E</kbd> ') + a[0] + '</span>'
    else if (next) prompt = '<span><kbd>Space</kbd> Leap to next roof</span>'
    else if (edge && !game.jumpCount) prompt += '<span><kbd>Space</kbd> Climb</span>'
    else if (!a && !game.jumpCount && !game.swimming && drop()) prompt = '<span>' + drop() + '</span>'
    else if (overhead && s.goal === 'quay')
      prompt = '<span>Move to the edge to drop back to the street</span>'
    else if (overhead)
      prompt =
        '<span>' +
        (link(s, true, true) ? '<kbd>Q</kbd> Aim for next roof' : 'Move toward a roof edge') +
        ' · ' +
        (s.roofs?.length || 0) +
        ' explored</span>'
    else if (!game.jumpCount && vaultAt(s)) prompt = '<span><kbd>Space</kbd> Vault rock</span>'
  }
  if (game.wading && !a) prompt = ''
  if (game.beachPractice && !sea) {
    marker.hidden = true
    if (!a && !game.swimming)
      prompt =
        s.time < 4 && !game.wading
          ? handheld
            ? '<span>Walk into the surf to swim</span>'
            : '<span><kbd>W</kbd> Walk into the surf to swim</span>'
          : ''
  }
  if (handheld && !game.fight && !sea && !s.room && !s.below && !game.swimming && !game.kites && !game.dive) {
    const key = $('pads').querySelector('[data-k="r"]')
    const word = s.alarm ? 'Parry' : s.port >= 3 ? 'Pier' : 'Line'
    if (key && key.textContent !== word) key.textContent = word
  }
  if (game.swimming) {
    marker.hidden = true
    prompt = a
      ? '<span><kbd>E</kbd> Climb aboard</span>'
      : s.life.wreck || bank(s.port, s.x, s.z) < -16
        ? '<span>Open water · <kbd>Q</kbd> Face shore</span>'
        : ''
  }
  if (a?.[1] === 'takeTender') prompt = '<span><kbd>E</kbd> ' + a[0] + '</span>'
  if (boat) {
    const beat = s.time - boat.last
    const stroke = beat >= 0.67 && beat < 1.13
    $('hint').style.setProperty('--pull', Math.min(1, beat / 1.35) * 100 + '%')
    const tools = stroke
      ? '<kbd>Space</kbd> Pull now · ×' + (boat.streak + 1)
      : handheld
        ? 'Time your stroke'
        : '<kbd>Space</kbd> Stroke · <kbd>F</kbd> Pivot'
    prompt = a
      ? handheld
        ? '<span><kbd>E</kbd> here</span>'
        : '<span><kbd>E</kbd> Step ashore</span>'
      : boat.watch
        ? '<span>' + Math.ceil(boat.remaining) + ' s · ' + tools + '</span>'
        : stroke
          ? '<span>' + tools + '</span>'
          : handheld
            ? '<span><kbd>Q</kbd> Face shore</span>'
            : '<span><kbd>Q</kbd> Face shore · <kbd>R</kbd> Tow</span>'
  }
  if (['hailShip', 'flotsam', 'rescueLine', 'pickLoad', 'fine'].includes(a?.[1]))
    prompt = '<span><kbd>E</kbd> ' + a[0] + '</span>'
  set('hint', prompt)
  let tool = sea
    ? `<span><kbd>A D</kbd> Steer</span><span><kbd>F</kbd> Trim</span><span><kbd>W</kbd> Sail</span><span><kbd>Space</kbd> ${game.lean > 0.04 || game.load > 0.3 ? 'Hold · ease sheet' : game.cool ? 'Gust in ' + game.cool.toFixed(1) : 'Gust'}</span>`
    : `<span>${icon('staff')}<kbd>F</kbd> Staff</span><span class="${game.canHook ? 'ready' : ''}">${icon('line')}<kbd>R</kbd> Line</span><span><kbd>Space</kbd> Jump</span><span><kbd>Shift</kbd> Run</span><span><kbd>X</kbd> Roll</span>`
  if (s.port >= 3)
    tool =
      '<span><kbd>R</kbd> Pier</span><span><kbd>M</kbd> District</span><span><kbd>Space</kbd> Jump</span><span><kbd>Shift</kbd> Run</span>'
  document.body.classList.toggle('underSail', sea)
  if (boat)
    tool =
      '<span><kbd>W S</kbd> Row</span><span><kbd>A D</kbd> Steer</span><span><kbd>Space</kbd> Stroke</span><span><kbd>F</kbd> Pivot</span><span><kbd>R</kbd> Tow</span>'
  else if (sea) {
    const air = reading(s)
    tool =
      '<span class="wind ' +
      (air.state === 'ride' ? 'ready' : '') +
      '"><b id="windNeedle">↑</b>' +
      (air.state === 'fair' ? 'Wind' : air.title) +
      '</span>' +
      tool
  }
  if (a?.[1] === 'throw')
    tool =
      '<span>Knock all three down · ' +
      (s.pots?.[s.port] ? 'Best ' + s.pots[s.port] + ' paces' : 'Win a pearl') +
      '</span>'
  if (!sea && game.attack && !game.attack.utility && game.swing > 0 && !game.s.trial)
    tool =
      '<span>' +
      (game.attack.n === 3
        ? 'Heavy finish'
        : game.attack.rush
          ? 'Running strike'
          : 'Staff · ' + game.attack.n + ' / 3') +
      '</span><span><kbd>F</kbd> Follow through</span>'
  if (a?.[1] === 'toss') tool = '<span>Follow the arc · throw with E</span>'
  if (game.swimming)
    set(
      'tools',
      '<span><kbd>Space</kbd> ' +
        (game.kickWait ? 'Kick in ' + game.kickWait.toFixed(1) : 'Kick') +
        '</span><span><kbd>Shift</kbd> Swim faster</span><span><kbd>Q</kbd> Face shore</span>',
    )
  else set('tools', tool + '<span><kbd>Q</kbd> Look</span>')
  if (sea) {
    const pin = $('crestPin'),
      wind = $('windNeedle')
    if (pin) pin.style.left = (swell(pose) * 100).toFixed(2) + '%'
    if (wind) wind.style.transform = 'rotate(' + wrap(windAngle(pose) - pose.yaw) + 'rad)'
  }
  if ((!windActive() || config.localMap) && !view.site) updateLocalMap($('compass'), pose, g)
}
let last,
  acc = 0,
  saveTime = 0
const display = new Presentation()
function nextWatch() {
  game.sight = null
  drawSight()
  if (!advancePassage(game)) return
  game.watch = null
  if (!game.s.ship.trade.crossing) game.seaTime = 0
  if (game.s.ship.trade.crossing) return open('crossing')
  game.nextPort = null
  game.s.destination = null
  if (game.s.bourse) exchange(game.s)
  saveGame()
  view.wasMenu = true
  view.pitch = 0.235
  cameraTime = 0
  close()
  locationTitle()
  $('msg').style.opacity = 0
  sound.fire('travel')
}
function sailWatch(dt) {
  const q = game.s.ship.trade.crossing
  if (!q) return
  const span = q.fast ? 3.6 : 9.5
  game.seaTime = (game.seaTime ?? 0) + dt
  tickGale(game, q, dt)
  if (q.phase === 'decision') return
  if (game.sight) {
    if (tickSight(game.sight, dt, !!game.sight.hold)) endSight()
    drawSight(game.sight)
    return
  }
  // Midnight, clear of the land. The pilot calls you up to take the star.
  if (watch / span >= 0.42 && canSight(q)) {
    game.steady = config.shake === 'Off'
    game.sight = newSight(q, game.steady)
    return drawSight(game.sight)
  }
  watch += dt
  const u = Math.min(1, watch / span)
  const f = q.fast ? u * 0.5 + (q.phase === 'in' ? 0.5 : 0) : u
  game.watch = f
  const line = $('sailed')
  const p = line.getPointAtLength(line.getTotalLength() * f)
  line.setAttribute('stroke-dashoffset', 100 * (1 - f))
  $('pinShip').setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')')
  $('watchDay').textContent = 'Day ' + Math.max(1, Math.ceil(q.days * f)) + ' / ' + q.days
  $('logline').textContent =
    f < 0.26
      ? 'The last fishing boats turn back.'
      : f < 0.42
        ? 'The lamps of ' + ports[q.from].name + ' go under the horizon.'
        : f < 0.6 && q.sight?.grade === 'true'
          ? q.sight.saved
            ? 'We hold the star. ' + (q.sight.saved > 1 ? 'Two days' : 'A day') + ' saved.'
            : 'We hold the star and lose no time.'
          : f < 0.74
            ? q.following
              ? 'The wind holds through both watches.'
              : 'We tack against the wind through the night.'
            : q.sight?.lead
              ? 'The pilot takes soundings. ' + ports[q.to].name + ' lies dead ahead.'
              : 'The pilot takes soundings. Land ahead.'
  if (u >= 1) nextWatch()
}
// Up on a landmark. Hold what you came to find in the middle of the view.
function lookOut(v, dt) {
  const o = v.look
  if (o.done) return
  const turn = key('d') + key('arrowright') - key('a') - key('arrowleft')
  if (tickOutlook(o, dt, clamp(turn, -1, 1))) {
    sound.fire('chime')
    sighted(game, v)
  }
  const arc = $('outlookArc')
  if (!arc) return
  $('outlookName').textContent = o.found ? o.target.name[0].toUpperCase() + o.target.name.slice(1) : ''
  $('outlookClue').textContent = o.found ? 'There. You could find it again in the dark.' : clue(o)
  arc.setAttribute('stroke-dasharray', (o.found ? 100 : clamp(o.held * 200, 0, 100)) + ' 100')
  arc.parentNode.parentNode.classList.toggle('found', o.found)
  if (o.found && (o.after = (o.after ?? 0) + dt) > 1.5) {
    o.done = true
    open('sight')
  }
}
let lookX = null
function looking() {
  return panel === 'sight' && !!game.view?.look && !game.view.look.done
}
$('overlay').addEventListener('pointerdown', (e) => {
  if (!looking() || e.target.closest('button')) return
  lookX = { id: e.pointerId, x: e.clientX, y: e.clientY }
  $('overlay').setPointerCapture(e.pointerId)
})
$('overlay').addEventListener('pointermove', (e) => {
  const o = game.view?.look
  if (!lookX || lookX.id !== e.pointerId || !o || o.found) return
  const k = (e.pointerType === 'touch' ? 0.0062 : 0.004) * (config.sense / 100)
  o.yaw = wrap(o.yaw - (e.clientX - lookX.x) * k)
  o.pitch = clamp(o.pitch - (e.clientY - lookX.y) * k * 0.6, -0.12, 0.62)
  lookX.x = e.clientX
  lookX.y = e.clientY
})
for (const kind of ['pointerup', 'pointercancel']) $('overlay').addEventListener(kind, () => (lookX = null))
function endSight() {
  const q = game.s.ship.trade.crossing
  if (q) keepSight(q, game.sight)
  if (q?.sight.grade === 'true') sound.fire('silver')
  const heading = $('overlay').querySelector('.frontTitle small, .frontTitle .legend')
  if (q && heading?.textContent.startsWith('At sea')) heading.textContent = 'At sea · ' + q.days + ' days'
  game.sight = null
  drawSight()
  saveGame()
}
function holdSight(on) {
  if (!game?.sight || game.sight.hold === on) return
  game.sight.hold = on
  if (on) sound.fire('cloth')
}
holdButton().addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.currentTarget.setPointerCapture?.(e.pointerId)
  sound.start()
  holdSight(true)
})
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'])
  holdButton().addEventListener(kind, () => holdSight(false))
document.querySelector('.sightSkip').addEventListener('click', endSight)
function frame(now) {
  // The first RAF timestamp can predate the end of scene construction.
  const elapsed = now - (last ?? now)
  const wall = clamp(elapsed / 1000, 0, 0.1)
  const dt = lab ? lab.advance(wall, panel) : wall
  last = now
  pad.sample(panel === 'caveTrial' ? panel : panel ? 'panel' : menu ? 'title' : 'play', press, click)
  if (playing && !view.site) {
    if (game.s.company && game.s.company.day < Math.floor(game.s.ship.day) + 1 && !game.s.ship.trade.crossing)
      advanceFleet(game.s)
    // A heavy blow holds the simulation for a few hundredths of a second.
    acc += dt - stall(dt)
    while (acc + 1e-10 >= step && playing) {
      display.sample(game)
      tick(step)
      acc -= step
    }
    if ((saveTime += dt) > 4) {
      saveTime = 0
      saveGame()
    }
  }
  if (game.dialog) game.dialog.time += dt
  settle(wall)
  thunder(game.s)
  adapt(wall)
  if (!playing) {
    display.owner = null
    acc = 0
  }
  let pose = playing ? display.state(game, acc) : game.s
  if (panel === 'crossing') sailWatch(dt)
  if (panel === 'crossing' && underway(game.s)) pose = passagePose(game.s, game)
  if (game.counter && panel === 'market') {
    game.counter.clock += dt
    game.idle = (game.idle || 0) + dt
    pose = placeAt(game.s)
  }
  if (panel === 'haggle') runHaggle(dt)
  if (panel === 'sight' && game.view?.look) lookOut(game.view, dt)
  mouse.draw(game)
  // Retain a static background while reading. The controller, CSS transitions
  // and sound keep running. Animated scenes still render normally.
  if (game.onDeck) {
    const d = game.onDeck,
      held = key('w') + key('arrowup') - key('s') - key('arrowdown')
    if (held || (d.goal != null && Math.abs(d.goal - d.z) < 0.05)) d.goal = null
    d.step = held ? Math.sign(held) : d.goal != null ? Math.sign(d.goal - d.z) : 0
  }
  if (panel !== 'sight') game.view = null
  const frozen =
    !game.onDeck &&
    panel &&
    !['crossing', 'sight', 'haggle'].includes(panel) &&
    !(game.counter && panel === 'market') &&
    !(game.desk && panel === 'quay') &&
    !game.dialog &&
    !game.fitting &&
    !game.yard
  if (!frozen || stillPanel !== panel) view.render(game, frozen ? 0 : dt, menu, config, pose)
  stillPanel = frozen ? panel : null
  identify(now)
  shadeTone()
  if (playing) hud(pose)
  if (lab) lab.report(now, elapsed, game)
  requestAnimationFrame(frame)
}
apply()
title()
function startBotica(fresh = false) {
  excursion = false
  const prior = !fresh && read('botica' + id)
  if (prior?.botica) {
    start(false, prior)
    if (!panel && game.s.room && indoors(game.s.room) === 'host') speak('host')
    return
  }
  const s = newRun(id, seed())
  Object.assign(s, {
    botica: true,
    port: 1,
    visited: [1],
    goal: 'market',
    x: ports[1].x,
    z: ports[1].z,
    y: 1.22,
    coins: 115,
    bag: { pearl: 2 },
  })
  start(false, s)
  exchange(s)
  welcome(game, 0)
  Object.assign(s.room, { x: -2.45, z: -0.64 })
  speak('host')
}
if (!labMode && new URLSearchParams(location.search).get('practice') === 'botica') startBotica()
function startTrader() {
  const state = read('trader' + id)
  if (state?.merchant) {
    start(false, state)
    if (!panel && station(game.s)) open('market')
    return
  }
  const s = newRun(id, seed())
  Object.assign(s, {
    merchant: true,
    x: 4.38,
    z: 2,
    y: 1.22,
    heading: Math.PI / 2,
    yaw: Math.PI / 2,
    coins: 96,
  })
  start(false, s)
  open('market')
}
if (!labMode && new URLSearchParams(location.search).has('atlas')) open('atlas')
if (!labMode && new URLSearchParams(location.search).get('practice') === 'trade') startTrader()
if (!labMode && new URLSearchParams(location.search).get('practice') === 'expeditions') open('caves')
if (!labMode && new URLSearchParams(location.search).get('practice') === 'goa') startGoa()
function startGoa() {
  const s = newRun(id, 17)
  Object.assign(s, { port: -1, x: 24, z: 1042, heading: -0.68, yaw: 0.82, coins: 96, goal: 'market', y: 0 })
  excursion = true
  start(false, s)
  s.ship.from = 1
  view.reach = view.overview = 0.795
  view.pitch = 0.022
}
const chartVisit = entries.find((p) => p.slug === new URLSearchParams(location.search).get('port'))
if (!labMode && chartVisit) {
  const p = chartVisit
  excursion = true
  const s = newRun(id, 1679)
  startInPort(s, p.id)
  const beachView = p.id === 4 && new URLSearchParams(location.search).has('shore')
  if (beachView) Object.assign(s, { x: -46, z: 5.4, yaw: -1.54, heading: -1.54, time: 3, goal: 'door-4-0' })
  if (new URLSearchParams(location.search).has('boats')) Object.assign(s, besideBoat(p.id))
  if (new URLSearchParams(location.search).has('roofs')) Object.assign(s, roofStart(p.id))
  if (new URLSearchParams(location.search).has('quay')) {
    const a = stations(s)
    Object.assign(s, {
      x: p.x + 0.6,
      z: a.clerk.z - p.sign * 2.9,
      yaw: p.sign === 1 ? -2.88 : -0.26,
      goal: 'quay',
      time: 3.1,
    })
  }
  const stall = new URLSearchParams(location.search).get('stall')
  if (p.id >= 3 && /^[012]$/.test(stall)) {
    const q = portPlan(p.id).stops[Number(stall)]
    Object.assign(s, { x: q.x, z: q.z - 2.3, yaw: Math.PI, heading: Math.PI, goal: q.goal })
  }
  const previewDoor = Number(new URLSearchParams(location.search).get('visit'))
  if (p.id >= 3 && Number.isInteger(previewDoor) && previewDoor >= 2 && previewDoor <= 9) {
    const person = province(p.id).people[previewDoor - 2]
    const q = portPlan(p.id, person.country).places.find((q) => q.id === previewDoor)
    const yaw = q.house?.side === 1 ? 0 : Math.PI
    Object.assign(s, { country: person.country, x: q.x, z: q.z, yaw, heading: yaw, goal: q.goal })
  }
  start(false, s)
  view.pitch = 0.155
  if (new URLSearchParams(location.search).has('fleet')) {
    const b = seaTraffic(s)[0]
    Object.assign(s, {
      port: -1,
      foreignSea: p.id >= 3 ? p.id : null,
      x: b.x - 10,
      z: b.z - p.sign * 7,
      y: 0,
      goal: 'market',
    })
    s.yaw = bearing(s, b) - 0.29
    s.heading = s.yaw - 0.25
    cameraTime = 4
    view.pitch = 0.23
    touch()
  }
  if (beachView) view.pitch = 0.102
  if (new URLSearchParams(location.search).has('boats')) view.pitch = 0.346
  if (new URLSearchParams(location.search).has('lookout')) view.reach = view.overview = 0.8
}
if (!labMode && new URLSearchParams(location.search).get('practice') === 'sail') {
  excursion = true
  const s = newRun(id, 1)
  Object.assign(s, {
    port: -1,
    x: 28,
    z: -57,
    y: 0,
    heading: 0.4,
    yaw: 0.61,
    wind: 0.37,
    time: 4,
    goal: 'market',
  })
  start(false, s)
  s.ship.from = 0
  view.pitch = 0.14
}
if (!labMode && new URLSearchParams(location.search).get('practice') === 'beach') startBeach()
function startBeach() {
  excursion = true
  const shore = newRun(id, 1679)
  Object.assign(shore, { port: 0, x: 40, z: 44.75, heading: 3.42, yaw: 3.42 })
  shore.y = floor(0, shore.x, shore.z)
  start(false, shore)
  game.beachPractice = true
  view.pitch = 0.375
}
if (!labMode && new URLSearchParams(location.search).get('practice') === 'bandits') {
  excursion = true
  start(false)
  startFight(game, true)
}
requestAnimationFrame(frame)
$('loading').hidden = true
if (import.meta.env.DEV)
  window.preview = {
    sound,
    get game() {
      return game
    },
    view,
    start,
    click,
    tick,
    get panel() {
      return panel
    },
  }

if (import.meta.env.DEV && labMode) {
  import('../tests/lab.js').then(({ installLab }) => {
    lab = installLab({
      view,
      config,
      click,
      panel: () => panel,
      reset(state) {
        excursion = true
        start(false, state)
        acc = 0
        display.owner = null
        view.wasMenu = true
        view.zoom = 1
        view.t = 0
        return game
      },
      ready() {
        touch()
        view.pitch = 0.21
        view.wasMenu = true
        cameraTime = 0
        locationTitle()
      },
      quality(value) {
        config.quality = value
        resolution = 1
        apply()
      },
      supply() {
        takeTender(game.s, 'stock')
        close()
      },
    })
    window.preview.report = lab.snapshot
  })
}
