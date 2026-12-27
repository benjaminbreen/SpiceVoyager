import { resolveSpill, spillChoices } from './spills.js'
import { patient, please, treat } from './gifts.js'
import { toolOf } from './tools.js'
import { trade, placeAt } from './townActs.js'
import { clockTime } from './daily.js'
import { waitAtMarket } from './portHours.js'
import { daylight, hourOf } from './daylight.js'
import {
  DAY,
  NIGHT,
  begin,
  chooseBeat,
  due,
  keepBeat,
  logOf,
  steered,
  tickBeat,
  waiting,
  wordsFor,
} from './seaEvents.js'
import { underway, passagePose, tickGale, drawBeat, connectBeat } from './passageView.js'
import { book, bookAction, atRail, captainTalk, marketCall } from './companyBook.js'
import { appearance, passerby } from './appearance.js'
import { strangers, advanceFleet } from './company.js'
import { marketAction } from './trade.js'
import { defaultBuyer } from './commerce.js'
import { castLead, crossBar } from './landfall.js'
import { anchorPage, sandbarPage, pilotCall } from './freightBook.js'
import { dropAnchor } from './anchor.js'
import { dangerHUD, dangerPage } from './dangerUI.js'
import { trusted, takeLetter } from './goodname.js'
import {
  openHaggle,
  haggleTick,
  openHouse,
  reply,
  shake,
  press as pressDeal,
  handFreight,
  showing,
  stage as places,
} from './haggle.js'
import { hagglePage, drawHaggle, drawPatience } from './haggleUI.js'
import { sightsIn } from './landmarks.js'
import { recover } from './survival.js'
import { prospect, midair } from './drop.js'
import { dealAtSea, recoverCrew, seaTraffic, attitude, arms, homeFlag, houses } from './shipping.js'
import { consignments } from './consignments.js'
import { goodInfo } from './goods.js'
import { houseDeal } from './house.js'
import { officerOf, merchantOf } from './cast.js'
import { buyFromMaker, makerLot } from './makers.js'
import { shopDeal, shopSample, shopWait } from './shopRows.js'
import { purses, rollPurses } from './silver.js'
import { province, household } from './neighbours.js'
import { harbourBook, beginnings, pilotFee, opening } from './portBook.js'
import { keepTime, showScene } from './portScenes.js'
import { page as windPage, wheel, connectWheel, mountBridge, tones, switcher } from './windrose.js'
import { helmActive, dressHelm, helmSet, helmOptions, helmTitle, crest, mountHelm } from './helm.js'
import {
  astrolabeActive,
  dressAstrolabe,
  astrolabeTitle,
  mountAstrolabe,
  drawAstrolabeCompass,
} from './astrolabe.js'
import { develop } from './portraits.js'
import { impact, jolt, settle, shakeLevels, stall } from './impact.js'
import { giveOrder } from './orders.js'
import { mountOrders } from './ordersUI.js'
import { mountHeel } from './heelUI.js'
import { lightning, reading } from './squalls.js'
import { startParley, parleyLink } from './parley.js'
import { ledger as openDeals } from './deals.js'
import { button } from './parts.js'
import { merchantPage } from './merchantBook.js'
import { holdPage, connectHold, pinHold, holdAct, openHold } from './holdPage.js'
import { closeStage } from './pieceStage.js'
import { dealsPage } from './dealsBook.js'
import { exchange } from './exchange.js'
import { landmarks as oldGoaSites } from './velha.js'
import { routePage, embark } from './routeUI.js'
import { buy, returnLot, advancePassage, passageChoice, station, offshore } from './trade.js'
import { regionOf, landHeight, allPorts as ports } from './coasts.js'
import { entries, localId } from './gazetteer.js'
import { portPlan } from './portPlan.js'
import { streetRoute } from './portWalk.js'
import { mouseAim } from './mouseAim.js'
import { battleHUD } from './fightUI.js'
import { mountHold } from './holdUI.js'
import { peering, specials } from './specials.js'
import { movesOf } from './tools.js'
import { mastered } from './skills.js'
import { leaveFight, wordsOf } from './combat.js'
import { chosen } from './pouch.js'
import { enterIsland, wildGoal } from './caverns.js'
import { wildIslands } from './islands.js'
import { Presentation, step } from './presentation.js'
import { manual, instruments } from './ledger.js'
import { shipPage, connectShip, pinShip, shipAct, openShip } from './shipPage.js'
import { fieldAction } from './farmRoutes.js'
import { stock, victual, yardFee, buyBasket, swell, helmHint } from './passage.js'
import { height, bank } from './coasts.js'
import { handheld } from './mesh.js'
import {
  characterAct,
  characterKey,
  characterPage,
  connectCharacter,
  mountLevel,
  openCharacter,
} from './character.js'
import { besideBoat, hulls } from './smallboats.js'
import { vaultAt, approach, link, underfoot, roofStart } from './parkour.js'
import { resident } from './households.js'
import { leave } from './work.js'
import { windAngle } from './world.js'
import { Pad } from './pad.js'
import { View } from './view.js'
import { Game } from './game.js'
import {
  newRun,
  people,
  pt,
  dist,
  clamp,
  bearing,
  target,
  wrap,
  floor,
  towards,
  whale,
  inline,
} from './world.js'
import { Sound } from './audio.js'
import { soundScene } from './soundscape.js'
import { tracks as soundtrack } from './score.js'
import { layPortMap, updateLocalMap, placesIn } from './chart.js'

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
  book: 'M12 6c-3-3-7-3-10-3v15c4 0 7 0 10 3 3-3 6-3 10-3V3c-4 0-7 0-10 3v15',
  pause: 'M8 4v16m8-16v16',
  help: 'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.1',
}
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${shapes[k]}"/></svg>`
const btn = (id, title, k) =>
  `<button type="button" class="round" title="${title}" aria-label="${title}" data-a="${id}">${icon(k || id)}</button>`
function read(k) {
  try {
    return JSON.parse(localStorage.getItem('monsoon.' + k))
  } catch {
    return null
  }
}
function store(k, v) {
  try {
    localStorage.setItem('monsoon.' + k, JSON.stringify(v))
  } catch {
    flash('Storage unavailable · this play session will not save')
  }
}
const preferences = read('settings') || {}
const config = {
  layout: 'astrolabe',
  tone: 'dark',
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
  face: 'signal',
  feedback: 'lively',
  // Camera shake and hit-stop: Full, Gentle or Off.
  shake: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Off' : 'Full',
  ...preferences,
  // Previous versions stored false even when the player never opened Settings.
  mapRevision: 1,
  localMap: preferences.mapRevision ? preferences.localMap !== false : true,
  ...(preferences.astrolabeFirst ? {} : { layout: 'astrolabe', face: 'signal', tone: 'dark' }),
  astrolabeFirst: 1,
}
if (config.layout !== 'helm') config.layout = 'astrolabe'
const richUI = () => helmActive() || astrolabeActive()
// Set once the HUD is mounted. flash() can run before that.
let helm = null,
  astrolabe = null
const seed = () => Math.floor(Math.random() * 99999) + 1
let excursion = false,
  firstPort = 8
let save = voyageSave(read('v1')),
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
    !!game &&
    playing &&
    !panel &&
    (!!game.s.room || daylight(hourOf(game.s)).night > (nightTone ? 0.35 : 0.6))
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
  document.body.dataset.layout = 'windrose'
  dressHelm(config)
  dressAstrolabe(config)
  applyTone()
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
// Saves from the earlier story game are left alone and not offered. A saved
// voyage from before 22 December 2026 is marked by its old flag.
function voyageSave(v) {
  if (v?.openVoyage) Object.assign(v, { version: 2, openVoyage: undefined })
  return v?.version === 2 ? v : null
}
function saveGame() {
  if (!excursion && !menu && !game.motion) {
    save = structuredClone(game.s)
    if (game.fight) Object.assign(save, game.fight.back)
    store('v1', save)
  }
}
function title() {
  $('hud').classList.remove('fighting')
  $('rival0').hidden = $('rival1').hidden = true
  document.body.classList.remove('submerged', 'indoors', 'below')
  $('start').innerHTML = (astrolabeActive() ? astrolabeTitle : helmTitle)(id, save, btn)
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
    novice: true,
  })
}
function start(useSave, scenario) {
  view.overview = view.reach = 0
  view.spyglass = false
  view.glass = 0
  view.zoom = 1
  view.site = null
  view.scan = 0
  clearTimeout(msgTimer)
  $('msg').style.opacity = 0
  game = new Game(scenario ?? (useSave ? structuredClone(save) : newRun(id, seed())), event)
  game.nextPort = game.s.destination
  exchange(game.s)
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
}
function flash(m) {
  if (astrolabe?.notice(m) || helm?.notice(m)) return
  clearTimeout(msgTimer)
  $('msg').textContent = m
  $('msg').style.opacity = 1
  msgTimer = setTimeout(() => ($('msg').style.opacity = 0), 3300)
}
function locationTitle(chamber) {
  const p = game.s.wild ?? ports[game.s.port],
    coastal = ports[regionOf(game.s)]
  clearTimeout(areaTimer)
  if (game.s.room) {
    $('area').innerHTML = resident(game.s)[0] + '<span class="small">' + p.name + '</span>'
  } else if (game.s.wild) {
    const { name, sub, mode, caveName } = game.s.wild
    $('area').innerHTML =
      (mode === 'cave' ? caveName : name) + '<span class="small">' + sub.split(' · ')[0] + '</span>'
  } else if (game.s.country) {
    $('area').innerHTML = province(game.s.port).name + '<span class="small">' + p.name + '</span>'
  } else
    $('area').innerHTML =
      `${p?.name || (game.s.ship.trade.approach ? 'Landfall · ' + coastal.name : coastal.sub)}<span class="small">${p?.sub || (game.s.ship.trade.approach ? coastal.sub : 'Local waters')}</span>`
  // Both interfaces show their own card for a wild place.
  $('area').style.opacity = game.s.wild && richUI() ? 0 : 1
  areaTimer = setTimeout(() => ($('area').style.opacity = 0), 2100)
  helm?.arrive($('area'), game.s, !!game.s.room)
  astrolabe?.arrive($('area'), game.s, !!game.s.room)
}
let stopTalking = null
let returnToCounter = null
// At a house counter: the row lying open, and what the last deal there came to.
let counterState = {}
function endTalk() {
  stopTalking?.()
  stopTalking = null
}
function speak(source, resume) {
  if (!['market', 'host', 'factor', 'talk'].includes(source) || !parleyLink(game.s, source)) return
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
    go: (k) => (k === 'close' ? close() : k.startsWith('haggle-') ? click(k) : open(k)),
  })
}
// Thunder follows its flash by the time sound takes to cover the distance.
let stroke = null
const rolls = []
function thunder(s) {
  const heard = playing && !menu && !s.room && !game.fight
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
    const force = typeof v === 'number' ? v : (v?.force ?? 2) / (1 + 0.45 * (v?.distance ?? 0))
    if (s.port < 0 && !s.skiff) jolt(0.28 + 0.16 * force, { hold: force >= 2 ? 0.035 + 0.012 * force : 0 })
    else jolt(0.09 * force, { rumble: 0.1 * force, hold: v?.strike ? 0.033 : 0 })
  } else if (k === 'aground')
    jolt(0.25 + 1.1 * v.force, { hold: 0.05 * v.force, punch: 1, rumble: v.kind === 'sand' ? 0.9 : 0.5 })
  else if (k === 'land' && game.landing > 0.45)
    jolt(0.55 * game.landing, { hold: game.landing > 0.8 ? 0.03 : 0 })
  else if (k === 'crest') jolt(0.14 + 0.035 * Math.min(v || 1, 8), { punch: 0.72, rumble: 0.28 })
  else if (k === 'gust') jolt(0.14, { punch: 0.48, rumble: 0.16 })
  else if (k === 'ordnance' && v?.distance < 3) jolt(0.46, { punch: 0.68, rumble: 0.62 })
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
  if (k === 'crest') return sound.fire('crest', v)
  if (['rainOn', 'frontHit', 'laidOver', 'capsize'].includes(k)) return
  if (['overboard', 'flotsam', 'hailShip', 'spill'].includes(k)) return open(k)
  if (k === 'factor' || (k === 'host' && game.s.port >= 3 && !richUI())) return speak(k)
  if (k === 'sight') {
    // Close the card facing the landmark.
    game.s.yaw = bearing(game.s, { x: v.X, z: v.Z })
    game.view = { ...v }
    return open(k)
  }
  if (k === 'portVisit') return open(k)

  if (['hail', 'passages', 'crossing', 'sandbar', 'anchor'].includes(k)) return open(k)
  if (k === 'swimMode') return touch(true)
  if (k === 'road') {
    mouse.cancel()
    // In the street it mostly starts where you stand, and the view only draws in.
    view.wasMenu = !!game.fight?.cut
    cameraTime = 0
    $('area').style.opacity = $('msg').style.opacity = 0
    keys.clear()
    touch()
    return
  }
  if (k === 'fightResult') {
    sound.fire(game.fight.win ? 'chime' : 'miss')
    return open('fightResult')
  }
  if (k === 'victory') {
    $('area').style.opacity = 0
    return sound.fire('burst')
  }
  if (k === 'save') return saveGame()
  if (['host', 'folio'].includes(k)) {
    $('area').style.opacity = 0
    return open(k)
  }
  if (k === 'notice') return flash(v)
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
    view.spyglass = false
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
    if (
      richUI() &&
      game.s.port < 0 &&
      !game.s.wild &&
      !game.s.course &&
      !game.s.ship.trade.surf &&
      !game.s.ship.trade.approach
    )
      return open('passages')
  }
  if (k === 'market') return open(k)
  if (k === 'talk') {
    game.dialog = { market: false }
    return speak('talk')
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
  game.counter = null
  if (game.s.ship.trade.crossing) return
  if (panel === 'passages' && game.s.port < 0 && offshore(game.s)) {
    game.s.ship.trade.declined = true
    if (game.s.goal === 'outward') game.s.goal = 'market'
  }
  if (panel === 'fightResult' && game.fight?.finished) return click('road-out')
  game.yard = null
  leaveHold()
  game.onDeck = null
  game.book = null
  game.dialog = null
  game.fitting = null
  if (panel === 'pause' && wheelKey && !menu && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
const counterOpen = (s) => s.port >= 0 && !s.room && !s.country && dist(s, places(s.port).mid) < 9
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
  Object.assign(h, { before, freight })
  startHaggle(h)
}
// A dealer in a house, or at the stall, over one costly thing.
function beginBargain(op) {
  const [, how, key] = op.split('-'),
    s = game.s,
    before = [...s.ship.trade.lots],
    id = s.room ? household(s).key : s.port + '-m',
    h = openHouse(s, id, key, how === 'buy', how === 'bond')
  if (h) startHaggle(Object.assign(h, { before }))
}
function startHaggle(h) {
  const s = game.s
  if (!s.room) {
    const mark = places(s.port).hero
    Object.assign(s, { x: mark.x, z: mark.z, heading: Math.PI - mark.yaw, yaw: s.port < 3 ? 0 : Math.PI })
  }
  game.speed = game.vx = game.vz = 0
  game.sitting = game.emotion = null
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
  if ((h.sold || h.freight) && !game.s.room) haulAway(h.before)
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
  if (change === 'stop') return open(h.deal && game.s.room ? 'host' : 'market')
  if (change === 'late') return dealt(h, false)
  if (change === 'clasp') saveGame()
  if (change)
    sound.fire(
      {
        tell: 'click',
        close: 'click',
        clasp: 'cloth',
        count: 'silver',
        done: h.sold?.over ? 'chime' : 'paper',
      }[change],
    )
  if (change || before !== showing(h)) drawHaggle(game.s, h, !change)
}
let watch = 0
let wheelKey = null,
  heldDial = null
// Redraws the traveler's page, then puts the focus and the scroll where they were.
function drawCharacter({ focus, scroll } = {}) {
  const root = $('overlay'),
    top = root.querySelector('.charBody')?.scrollTop ?? 0
  const same = root.querySelector('.charPage')?.dataset.tab === game.fitting.tab
  if (same) root.dataset.motion = 'still'
  root.innerHTML = characterPage(game.s, game.fitting)
  connectCharacter(root, game.s, game.fitting)
  const body = root.querySelector('.charBody')
  if (same) body.scrollTop = top
  if (scroll) body.querySelector(`[data-slot="${scroll}"]`)?.scrollIntoView({ block: 'nearest' })
  if (focus) root.querySelector(`[data-a="${focus}"]`)?.focus({ preventScroll: true })
}
function drawShip({ focus } = {}) {
  const root = $('overlay'),
    top = root.querySelector('.charBody')?.scrollTop ?? 0
  const same = root.querySelector('.shipPage')?.dataset.tab === game.yard.tab
  if (same) root.dataset.motion = 'still'
  root.innerHTML = shipPage(game.s, game.yard)
  connectShip(root, game.s, game.yard)
  if (same) root.querySelector('.charBody').scrollTop = top
  root.querySelector('.garment.tried')?.scrollIntoView({ block: 'nearest' })
  if (focus) root.querySelector(`[data-a="${focus}"]`)?.focus({ preventScroll: true })
}
function drawHold({ focus } = {}) {
  const root = $('overlay'),
    top = root.querySelector('.charBody')?.scrollTop ?? 0
  const same = root.querySelector('.holdPage')?.dataset.tab === game.hold.tab
  if (same) root.dataset.motion = 'still'
  root.innerHTML = holdPage(game.s, game.hold)
  connectHold(root, game.s, game.hold, click)
  if (same) root.querySelector('.charBody').scrollTop = top
  root.querySelector('.load.on')?.scrollIntoView({ block: 'nearest' })
  if (focus) root.querySelector(`.charSheet [data-a="${focus}"]`)?.focus({ preventScroll: true })
}
function leaveHold() {
  if (!game.hold) return
  game.hold = null
  closeStage()
}
// Pages with something to pay for show the player's silver at the top.
const till = ['spill', 'deals', 'portVisit', 'hailShip', 'sandbar']
function open(k, said = '') {
  if (game.atBench) game.atBench = null
  // The houses list and the port map are one page.
  if (k === 'journal' || (k === 'folio' && !game.s.room)) k = 'map'
  if (game.s.life.over) k = 'overboard'
  if (game.s.life.wreck && !game.s.life.over && !['pause', 'settings', 'help'].includes(k))
    return flash('Swim for shore · Q to face land')
  if (!['settings', 'help'].includes(k)) returnToCounter = null
  endTalk()
  if (view.site) view.site = null
  view.spyglass = false
  game.windup = null
  if (game.s.ship.trade.crossing && k !== 'crossing') return
  if (game.s.skiff && ['ship', 'passages'].includes(k)) return flash('Return to your ship first')
  if (k === 'crossing') {
    watch = 0
    const q = game.s.ship.trade.crossing
    // Something on the way is met at night, half way across.
    game.watch = q.fast && q.phase !== 'out' ? 0.5 : 0
    if (q.phase === 'out') Object.assign(game, { seaTime: 0, seaRun: 0, gale: 0, rough: 1, way: 1 })
  }
  mouse.cancel()
  if (game.fight) k = game.fight.finished ? 'fightResult' : 'fightPause'
  if (k !== 'company') {
    game.book = null
    game.onDeck = null
  }
  if (k !== 'ship') game.yard = null
  if (k !== 'bag') leaveHold()
  if (k !== 'sight') game.view = null
  if (k !== 'haggle') endHaggle()
  if (k !== 'market') game.counter = null
  else if (counterOpen(game.s)) game.counter ??= { clock: 0 }
  if (k === 'ship' && (game.motion || game.s.room))
    return flash('Finish this activity or step outdoors first')
  if (k === 'ship' && game.s.wild) return flash('Your ship is at anchor. Go back to the shore first')
  if (k === 'folio' || k === 'map') sound.fire('paper')
  playing = false
  keys.clear()
  stillPanel = null
  const previousPanel = panel,
    speaking = game.dialog
  panel = k
  wheelKey = null
  game.dialog = k === 'haggle' && game.s.room ? { market: false, time: 0, length: 0 } : null
  if (k !== 'host' || previousPanel !== 'host') counterState = k === 'host' && said ? { said } : {}
  if (k !== 'kit') game.fitting = null
  touch()
  let s = game.s,
    h = people[s.id],
    p = ports[s.port]
  let name,
    sub = 'Monsoon  /  Indian Ocean',
    body = '',
    head = ''
  const cash = `${icon('coin')} ${s.coins} silver`
  let buttons = (list) => list.map(([a, b]) => `<button data-a="${a}">${b}</button>`).join('')
  if (k === 'company') {
    const root = $('overlay')
    root.dataset.panel = k
    root.classList.remove('underway')
    root.hidden = false
    const held = root.contains(document.activeElement) && document.activeElement.dataset.a
    root.innerHTML = book(game, richUI())
    if (game.onDeck && richUI()) game.onDeck.visitors = atRail(s)
    if (held) root.querySelector(`[data-a="${held}"]`)?.focus({ preventScroll: true })
    const form = root.querySelector('#captainTalk')
    if (form)
      form.onsubmit = (e) => {
        e.preventDefault()
        captainTalk(game, form, saveGame, () => open('company'))
      }
    return
  }
  if (k === 'kit') {
    const root = $('overlay')
    root.dataset.panel = k
    root.dataset.motion = previousPanel === k ? 'still' : 'enter'
    root.classList.remove('underway')
    root.hidden = false
    game.fitting ??= openCharacter(s)
    drawCharacter()
    return root.firstChild.focus({ preventScroll: true })
  }
  if (k === 'ship') {
    const root = $('overlay')
    root.dataset.panel = k
    root.dataset.motion = previousPanel === k ? 'still' : 'enter'
    root.classList.remove('underway')
    root.hidden = false
    game.yard ??= openShip()
    drawShip()
    return root.firstChild.focus({ preventScroll: true })
  }
  if (k === 'bag') {
    const root = $('overlay')
    root.dataset.panel = k
    root.dataset.motion = previousPanel === k ? 'still' : 'enter'
    root.classList.remove('underway')
    root.hidden = false
    game.hold ??= openHold(s)
    drawHold()
    return root.firstChild.focus({ preventScroll: true })
  }
  if (k === 'spill') {
    const a = s.spill
    const { who, fee, prize, canSteal, left } = spillChoices(game)
    name = who + '’s ' + a.produce
    sub = a.recovered + ' of ' + a.count + ' saved · Bound for market'
    body =
      '<p>' +
      (left
        ? 'Pick up what you can reach. ' + who + ' will keep gathering the rest.'
        : a.cargo === 'water'
          ? 'The jar is lost.'
          : 'Nothing else can be saved.') +
      (a.credit
        ? left
          ? ' Helping or paying can restore your standing.'
          : ' Paying for the damage can restore your standing.'
        : '') +
      '</p><div class="flex">' +
      (left ? button('spill-help', 'Lend a hand', true) : '') +
      (a.cause?.player === false ? '' : button('spill-pay', 'Pay ' + fee + ' silver', !left, s.coins < fee)) +
      (left
        ? button(
            'spill-steal',
            (a.goods && a.cargo !== 'dates' ? 'Steal & trade for ' : 'Steal · ') + prize,
            false,
            !canSteal,
          )
        : '') +
      button('close', 'Walk on') +
      '</div>'
  } else if (['overboard', 'flotsam', 'hailShip', 'harbour'].includes(k)) {
    ;[name, sub, body] = dangerPage(s, k)
  } else if (k === 'atlas') {
    ;[name, sub, body] = beginnings(id, firstPort, !!save, richUI())
  } else if (k === 'sandbar') {
    ;[name, sub, body] = sandbarPage(s)
  } else if (k === 'anchor') {
    ;[name, sub, body] = anchorPage(s)
  } else if (['passages', 'crossing', 'hail'].includes(k)) {
    ;[name, sub, body] = routePage(game, k, richUI())
  } else if (k === 'fightPause' || k === 'fightResult') {
    const c = game.fight,
      pause = k === 'fightPause',
      words = wordsOf(c),
      foeTitle = c.title ?? 'Robbers on the road'
    name = pause ? foeTitle : c.win ? foeTitle + ' defeated' : 'Defeated'
    sub = c.sub ?? ports[s.port].name + ' · the road inland'
    body = '<p>' + (pause ? words.wants : c.win ? words.won : words.lost) + '</p>'
    if (pause)
      body +=
        '<p>Guard the amber flash just before contact to open a counter. Dodge the red rush. Chain three hits against a raised shield.</p><p class="caption">Q locks on or releases · E switches target · F strikes, hold it for a special move · hold R to guard · Space or X dodges · C uses what is in your pouch. Move sideways to sidestep.</p>'
    if (pause && !handheld)
      body +=
        '<p>Left click to strike, hold for a special move. Right click guards. Middle click locks on and the wheel switches opponents. With hybrid aiming, point high or low, or flick as you release.</p><label class="row">Mouse attacks <select data-field="mouseAim">' +
        ['Hybrid', 'Assisted']
          .map((v) => '<option ' + (config.mouseAim === v ? 'selected' : '') + '>' + v + '</option>')
          .join('') +
        '</select></label>'
    body +=
      '<div class="flex">' +
      (pause ? button('close', 'Resume', true) : '') +
      button('road-out', pause ? words.yields : 'Walk on', !pause) +
      '</div>'
  } else if (['host', 'folio'].includes(k)) {
    ;[name, sub, body] = harbourBook(s, k, richUI(), counterState)
  } else if (k === 'settings') {
    name = 'Settings'
    sub = 'Appearance & sound'
    const opts = (key, arr) =>
      `<select aria-label="${key}" data-field="${key}">${arr.map((v) => `<option ${config[key] === v ? 'selected' : ''}>${v}</option>`).join('')}</select>`
    const slider = (key, l, min, max) =>
      `<label class="row">${l}<input data-field="${key}" type="range" min="${min}" max="${max}" value="${config[key]}"></label>`
    body = `<div class="tag">Interface</div>${switcher(config.layout)}${tones(config)}${helmActive() ? helmOptions(config) : ''}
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
 <div class="row tune"><label>Music <input type="checkbox" data-field="music" ${config.music ? 'checked' : ''}></label>
 <select aria-label="Soundtrack" data-field="soundtrack"><option value="auto">Follow the voyage</option>
 ${Object.entries(soundtrack)
   .map(
     ([key, track]) =>
       `<option value="${key}" ${config.soundtrack === key ? 'selected' : ''}>${track.title}</option>`,
   )
   .join('')}</select></div></section></div>
 <div class="flex shopFoot">${buttons([['help', 'Controls']])}</div>`
  } else if (k === 'help' || k === 'sources') {
    ;[name, sub, body] = manual(k)
  } else if (k === 'market') {
    ;[name, sub, body] = merchantPage(s, richUI())
    if (richUI()) head = crest(merchantOf(localId(s)), name, sub, s.coins, parleyLink(s, k))
    body =
      (head ? '' : parleyLink(s, k)) +
      body +
      '<div class="flex shopFoot">' +
      (s.company ? marketCall(s) : '') +
      button('deals', 'Your deals' + (openDeals(s).length ? ' · ' + openDeals(s).length : '')) +
      buttons([
        ['map', 'Port map'],
        ['sources', 'History'],
      ]) +
      '</div>'
  } else if (k === 'deals') {
    ;[name, sub, body] = dealsPage(s)
  } else if (k === 'haggle' && game.haggle) {
    ;[name, sub, body] = hagglePage(s, game.haggle)
  } else if (k === 'sight' && game.view) {
    name = game.view.name
    sub = s.wild?.caveName ?? p.name
    body = '<p>' + game.view.about + '</p><div class="flex">' + button('close', 'Walk on', true) + '</div>'
  } else if (k === 'map' || (k === 'portVisit' && localId(s) >= 3)) {
    ;[name, sub, body] = harbourBook(s, k)
  }
  if (k === 'host') {
    if (richUI()) head = crest(household(s), name, sub, s.coins, '')
    else body = parleyLink(s, k) + body
    // The greeting is said once, and a deal is answered. Opening a row is neither.
    game.dialog = previousPanel === k && !counterState.said ? speaking : opening(body)
  }
  const oldPanel = $('overlay').querySelector('.panel')
  const oldScroll = oldPanel?.querySelector('.leafBody')?.scrollTop || 0
  const useWheel = k === 'pause'
  const root = $('overlay'),
    oldScene = root.querySelector('.horizonCut')
  root.dataset.motion = previousPanel === k ? 'still' : previousPanel ? 'switch' : 'enter'
  root.innerHTML = useWheel
    ? wheel(game, excursion)
    : windPage(k, name, sub, body, btn('close', 'Close'), {
        crest: head,
        silver: till.includes(k) ? s.coins : null,
      })
  if (useWheel) wheelKey = connectWheel(root, click, () => sound.fire('notch'))
  $('overlay').hidden = false
  $('overlay').dataset.panel = k
  $('overlay').classList.toggle('underway', k === 'crossing')
  if (k === 'overboard' || k === 'rendezvous' || k === 'crossing')
    $('overlay').querySelector('[data-a=close]').remove()
  if (previousPanel === k && oldPanel?.querySelector('.leafBody')) {
    const body = root.querySelector('.leafBody')
    if (body) body.scrollTop = k === 'market' && s.ship.trade.cleared ? 0 : oldScroll
  }
  if (k === 'map') layPortMap(root, s)
  keepTime(previousPanel === k ? oldScene : null, root.querySelector('.horizonCut'))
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
  if (panel === 'spill' && a.startsWith('spill-')) {
    close()
    return resolveSpill(game, a.slice(6))
  }
  if (a === 'leave-bench') {
    game.atBench = null
    return
  }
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
    const looks = []
    if (!game.book && game.s.port >= 0) {
      const i = game.s.port
      if (view.remote?.i === i) for (const p of view.remote.traffic) p.root.visible && looks.push(p.look)
      else if (i < 3)
        ['boatman', 'fish seller', 'merchant'].forEach((craft, j) =>
          looks.push({
            ...appearance({ port: i, model: 4 + j, key: i + '-street-' + j, craft }),
            craft,
          }),
        )
      if (view.working?.root.visible)
        for (const npc of view.working.hands) npc.look.port === i && looks.push(npc.look)
      if (i >= 3)
        for (let slot = 0; slot < ([5, 6].includes(i) ? 1 : 3); slot++)
          looks.push(passerby(i, slot, true, game.s.seed, true))
    }
    const walkers = strangers(game.s, looks)
    const result = bookAction(game, a.slice(3), walkers)
    if (!result) return flash('Return to the ship or step outside first')
    if (result === 'save') {
      saveGame()
      sound.fire('paper')
    }
    return open('company')
  }
  if (a === 'treat' && panel === 'harbour' && game.s.port >= 0 && !game.s.alarm) {
    game.settleStreet()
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
    if (panel === 'map') layPortMap($('overlay'), game.s)
    sound.fire('paper')
    return
  }
  if (a === 'survey') {
    if (panel === 'pause') close()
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
    if (a === 'skipsea' && t.crossing?.phase !== 'decision') {
      // Something rare is not slept through.
      const at = waiting(s, t.crossing)
      if (at == null) return nextWatch()
      watch = watchSpan(t.crossing) * (t.crossing.fast ? at * 2 - 1 : at)
      return
    }
    if (a.startsWith('risk-') && passageChoice(game, a.slice(5))) open('crossing')
    return
  }
  if (panel === 'market' && a.startsWith('introduce-')) {
    if (takeLetter(s, Number(a.slice(10)))) {
      sound.fire('paper')
      saveGame()
    }
    return open('market')
  }
  if (panel === 'market' && a === 'please') {
    if (!please(s)) return
    sound.fire('silver')
    saveGame()
    flash(officerOf(s.port).name + ' has your present, and asks a quarter of the duty')
    return open('market')
  }
  if (panel === 'market' && a === 'treat-letter') {
    const letter = treat(s, true)
    if (!letter) return open('market')
    sound.fire('paper')
    saveGame()
    flash('A letter to ' + letter.name + ' in ' + letter.port)
    return open('market')
  }
  if (panel === 'market' && a === 'treat') {
    const p = patient(s),
      fee = treat(s)
    if (!fee) return
    sound.fire('silver')
    saveGame()
    flash(p.name + ' is on the mend · +' + fee + ' silver')
    return open('market')
  }
  if (panel === 'market' && a.startsWith('house-')) {
    const message = houseDeal(s, a.slice(6))
    if (message) {
      sound.fire('silver')
      if (a === 'house-sealed') game.nextPort = s.destination
      saveGame()
      flash(message)
    }
    open('market')
    return
  }
  if (a === 'maker-buy' && s.room && panel === 'host') {
    const lot = makerLot(s)
    counterState = {}
    if (buyFromMaker(s)) {
      counterState.said = 'You bought the ' + inline(lot.name) + ' for ' + lot.cost + ' silver.'
      sound.fire('silver')
      saveGame()
    }
    return open(panel)
  }
  if (a.startsWith('home-') && s.room && panel === 'host') {
    const op = a.slice(5),
      who = household(s).key,
      row = op === 'open-' ? 'home-open-' + counterState.asked : a
    if (op.startsWith('haggle-')) return beginBargain(op)
    if (op.startsWith('see-'))
      return speak('host', { mode: 'inspect', focus: op.slice(4), draft: '', message: '' })
    if (op.startsWith('open-')) {
      const asked = op.slice(5)
      counterState = { asked: counterState.asked === asked ? '' : asked }
      sound.fire('click')
    } else {
      const wait = op === 'wait',
        sample = op.startsWith('try-') && shopSample(s, who, op.slice(4))
      if (wait) game.settleStreet()
      // A sample is read with its row still open.
      counterState = sample
        ? { asked: counterState.asked }
        : { said: wait ? shopWait(s, who) : shopDeal(s, who, op) || 'The terms no longer hold.' }
      sound.fire(sample ? 'prick' : wait || op.startsWith('send-') ? 'paper' : 'silver')
      saveGame()
    }
    open(panel)
    const root = $('overlay')
    root.querySelector('.askRow')?.scrollIntoView({ block: 'nearest' })
    return root.querySelector('[data-a="' + row + '"]')?.focus({ preventScroll: true })
  }
  if (a === 'port-aid' && s.port >= 3 && panel === 'portVisit' && game.action?.[1] === 'portVisit') {
    const key = 'pilot-' + s.port
    const fee = trusted(s, s.port, 3) ? 12 : pilotFee
    if (t.calls[key] !== t.legs && s.coins >= fee) {
      s.coins -= fee
      t.calls[key] = t.legs
      t.guide[s.port] = true
      stock(h)
      saveGame()
      sound.fire('silver')
    }
    return open('portVisit')
  }
  if (menu && panel === 'atlas' && (a === 'traveller-prev' || a === 'traveller-next')) {
    id = (id + (a === 'traveller-prev' ? people.length - 1 : 1)) % people.length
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
  if (a.startsWith('examine-') && panel === 'market') {
    return speak('market', { mode: 'inspect', focus: a.slice(8), draft: '', message: '' })
  }
  if (a === 'haggle' && panel === 'market') return beginHaggle()
  if (/^haggle-(buy|sell)-/.test(a) && panel === 'parley') return beginBargain(a)
  if (a === 'deal-back' && panel === 'haggle') {
    const sold = game.haggle?.sold,
      { buy } = game.haggle?.deal ?? {}
    if (s.room) return open('host', sold && `${buy ? 'Bought' : 'Sold'} for ${sold.cash} silver.`)
    return speak('market', { mode: 'stock', draft: '', message: '' })
  }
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
      if (s.course && s.course.to !== to) s.course = null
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
      const sold = op === 'sell' || op === 'private'
      sound.fire(sold || op === 'share' || op === 'advance' ? 'silver' : 'paper')
      if (sold) haulAway(before)
      if (t.lots.length > before.length) trade(game, t.lots.at(-1).key, true)
    } else flash('The terms have changed')
    return open('market')
  }
  if (panel === 'anchor' && a.startsWith('anchor-')) {
    close()
    dropAnchor(game, a === 'anchor-cargo')
    return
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
  if (a.startsWith('load-') && panel === 'market') {
    if (buy(s, Number(a.slice(5)))) {
      trade(game, Number(a.slice(5)), true)
      sound.fire('silver')
      saveGame()
    }
    return open('market')
  }
  if (a === 'unpack' && panel === 'market') {
    if (returnLot(s)) {
      if (game.haul?.out) {
        game.haul.keys.pop()
        game.haul.marks?.pop()
        if (!game.haul.keys.length) game.haul = null
      }
      if (game.counter) game.counter.deal = null
      sound.fire('cloth')
      saveGame()
    }
    return open('market')
  }
  if (a === 'wait-quay' && panel === 'market') {
    game.settleStreet()
    if (waitAtMarket(s)) {
      saveGame()
      sound.fire('paper')
    }
    return open('market')
  }
  if (a === 'basket' && panel === 'market') {
    if (buyBasket(s)) {
      sound.fire('silver')
      saveGame()
    }
    return open('market')
  }
  if (a === 'provision' && panel === 'market' && station(s)) {
    if (!victual(s)) return flash('You need ' + yardFee(s) + ' silver')
    saveGame()
    return open('market')
  }
  if (a === 'unload' && panel === 'market') {
    const before = [...t.lots]
    if (marketAction(s, 'private')) {
      haulAway(before)
      sound.fire(t.cleared.back ? 'burst' : 'silver')
      saveGame()
    }
    return open('market')
  }
  if (a === 'depart') {
    if (!s.quay?.lot && t.lots.length === 0 && !Object.keys(s.bag).length)
      flash('Sailing empty · buy a lot at the market')
    a = richUI() ? 'passages' : 'track-outward'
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
    game.nextIsland = null
    game.nextPort = s.destination = Number(a.slice(12))
    s.arrivalGoal = null
    return open('passages')
  }
  if (a.startsWith('island-')) {
    const idx = Number(a.slice(7))
    if (wildIslands[idx]) game.nextIsland = idx
    return open('passages')
  }
  if (a.startsWith('sail-island-')) {
    const idx = Number(a.slice(12))
    if (!s.ship.trade.approach && enterIsland(game, idx)) {
      game.nextIsland = null
      close()
      sound.fire('cloth')
      return saveGame()
    }
    return open('passages')
  }
  if (a.startsWith('ocean-')) {
    const next = embark(game, a)
    if (next) return open(next)
    close()
    if (s.course && s.port >= 0) aim()
    sound.fire('cloth')
    return saveGame()
  }
  if (a === 'road-out' && game.fight) {
    leaveFight(game)
    close()
    saveGame()
    return
  }
  if (panel === 'passages' && a === 'victual') {
    if (victual(s)) {
      sound.fire('silver')
      saveGame()
    }
    return open(panel)
  }
  if (panel === 'ship') {
    const did = shipAct(game, game.yard, a)
    if (did) {
      if (did.sound) sound.fire(did.sound)
      if (did.knock) sound.fire('thud')
      if (did.save) saveGame()
      if (!did.still) drawShip(did)
      return
    }
  }
  if (panel === 'bag') {
    const did = holdAct(game, game.hold, a)
    if (did) {
      if (did.sound) sound.fire(did.sound)
      if (did.save) saveGame()
      return drawHold(did)
    }
    if (a.startsWith('bound-')) return click('track-market')
  }
  if (panel === 'kit') {
    const did = characterAct(s, game.fitting, a)
    if (did) {
      if (did.sound) sound.fire(did.sound)
      if (did.save) saveGame()
      if (!did.still) drawCharacter(did)
      return
    }
    // A rare piece in the list opens under the lamp on the Cargo page.
    if (a.startsWith('rare-')) {
      open('bag')
      Object.assign(game.hold, { tab: 'rare', piece: a.slice(5) })
      return drawHold()
    }
  }
  if (a === 'prev' || a === 'next' || a.startsWith('hero-')) {
    id = a.startsWith('hero-')
      ? Number(a.slice(5))
      : (id + (a === 'prev' ? people.length - 1 : 1)) % people.length
    game.s.id = id
    title()
  } else if (a === 'continue') start(true)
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
  } else if (a === 'act') {
    game.act()
  } else if (a === 'menu') {
    open('pause')
  } else if (a === 'trim' && !panel) {
    game.press('f')
  } else if (a === 'layout-astrolabe' || a === 'layout-helm') {
    config.layout = a.slice(7)
    apply()
    if (menu) title()
    open('settings')
  } else if (a.startsWith('track-')) {
    if (s.room) leave(game)
    close()
    if (localId(s) >= 3 || a.startsWith('track-sight-')) view.reach = 0
    s.goal = a.slice(6)
    const remote = /^(?:door|stall)-(\d+)/.exec(s.goal)
    const remotePort = s.goal === 'garden' ? 1 : remote ? Number(remote[1]) : null
    if (remotePort != null && remotePort !== regionOf(s)) {
      game.nextPort = s.destination = remotePort
      s.arrivalGoal = s.goal
      s.goal = 'outward'
    }
    if (s.port < 0 && s.goal === 'outward' && offshore(s)) return open('passages')
    if (s.port < 0 && s.goal !== 'outward') s.course = null
    aim()
    saveGame()
  } else open(a)
}
// Every deal is done by pressing something, so the purses on the page are read
// before each press and rolled after it. Bargaining shows no purse. What was
// held before it began is kept for the page that follows.
let purseWas = new Map()
document.addEventListener(
  'click',
  () => {
    if (panel !== 'haggle') purseWas = purses()
  },
  true,
)
window.addEventListener('click', () => rollPurses(purseWas))
document.addEventListener('click', (e) => {
  let a = e.target.closest('[data-a]')?.dataset.a
  if (a) click(a)
  // A drag that ends outside the card turns the view, so it does not close the page.
  else if (e.target === $('overlay') && (panel !== 'haggle' || game.haggle?.phase === 'done')) click('close')
})
$('compass').onclick = () => {
  $('compass').blur()
  open(game.s.port < 0 && !game.s.skiff && !game.s.ship.trade.approach ? 'passages' : 'map')
}
$('bar').innerHTML =
  btn('ship', 'Your ship (V)', 'sail') +
  btn('map', 'Port map (M)') +
  btn('survey', 'Wide view (Z)') +
  btn('bag', 'Cargo & specimens (B)') +
  btn('settings', 'Settings') +
  btn('pause', 'Pause (Esc)')
function aim() {
  let s = game.s
  if (s.wild) {
    const w = s.wild
    s.yaw = bearing(s, wildGoal(w))
    view.pitch = 0.32
    cameraTime = 1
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
    s.heading = s.yaw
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
  return playing && !panel && !game.s.room && !game.fight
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
function canSpyglass() {
  return (
    outdoors() && game.s.port < 0 && !game.s.wild && !game.s.ship.trade.crossing && !game.yard && !game.dialog
  )
}
function toggleSurvey() {
  if (!outdoors()) return
  if (canSpyglass()) {
    view.spyglass = !view.spyglass
    view.reach = 0
    view.site = null
    view.zoom = 1
    sound.fire('click')
    return
  }
  view.spyglass = false
  view.site = null
  view.reach = view.reach > 0.1 ? 0 : 1
  view.zoom = 1
}
// The strike button comes up. Bowrey's glass marks the way to what he was looking at.
let glassPlace = null
function letGo() {
  if (!playing || panel || menu) {
    game.windup = null
    return
  }
  if (game.letStrike() === 'look' && glassPlace) {
    flash('Marked: ' + glassPlace.label)
    click('track-' + glassPlace.goal)
  }
}
// `hold` is for a button that will tell us when it is let go.
function press(k, hold = false) {
  if (game?.atBench && !panel) {
    game.atBench = null
    if (k === 'e' || k === 'escape') return
  }
  if (panel === 'pause' && wheelKey) return wheelKey(k)
  if (panel === 'parley') {
    if (/^[1-4]$/.test(k)) $('overlay').querySelectorAll('.tabs button')[Number(k) - 1]?.click()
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
    if (k === 'escape' && view.spyglass) {
      view.spyglass = false
      sound.fire('click')
      return
    }
    if (k === 'escape' && view.reach > 0) return toggleSurvey()
    if (k === 'q' || k === 'e') {
      view.spyglass = false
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
    const v = game.seaEvent
    if (v) {
      const {
        choices = [],
        hold,
        skip,
      } = v.kind === 'sight' ? { hold: true, skip: true } : wordsFor(v, game.s)
      if (choices.length) {
        const o = k === 'escape' ? choices.at(-1) : choices[k - 1]
        // The last of them is to do nothing, except when the ship is going down.
        return o && !(k === 'escape' && v.lost) ? answerBeat(o.a) : undefined
      }
      if (hold && (k === ' ' || k === 'enter')) return holdBeat(true)
      return skip && !v.over && k === 'escape' ? endBeat() : undefined
    }
    if (k === ' ' || k === 'enter') click('skipsea')
    return
  }
  if (game.fight) {
    if (['f', 'e', 'q', 'r', 'c', ' ', 'shift'].includes(k)) mouse.cancel()
    if (k === 'escape') return panel ? close() : open('fightPause')
    if (panel === 'fightResult' && (k === 'enter' || k === ' ')) return click('road-out')
    if (!panel) hold && k === 'f' ? game.pressStrike() : game.press(k)
    return
  }
  if (!menu && game.s.company && k === 'n' && (!panel || panel === 'company'))
    return panel ? close() : click('co:offers')
  if (!menu && k === 'v' && (!panel || panel === 'ship')) return panel ? close() : open('ship')
  if (panel === 'ship' && (k === 'arrowleft' || k === 'arrowright')) return click(k.slice(5))
  if (!menu && k === 'g' && (!panel || panel === 'kit')) return panel ? close() : open('kit')
  if (panel === 'kit' && k.startsWith('arrow')) {
    if (characterKey($('overlay'), k)) return
    return click(k === 'arrowleft' || k === 'arrowup' ? 'left' : 'right')
  }
  if (k === 'escape') {
    if (panel) close()
    else if (!menu) open('pause')
    return
  }
  if (panel) {
    if ((k === 'm' && (panel === 'map' || panel === 'passages')) || (k === 'b' && panel === 'bag')) close()
    return
  }
  if (menu) {
    if (k === 'arrowright' || k === 'd') click('next')
    if (k === 'arrowleft' || k === 'a') click('prev')
    if (k === 'enter') click(save && id === save.id ? 'continue' : 'atlas')
    return
  }
  if (k === 'q') aim()
  else if (k === 'm')
    open(game.s.port < 0 && !game.s.skiff && !game.s.ship.trade.approach ? 'passages' : 'map')
  else if (k === 'b' || k === 'h') open({ b: 'bag', h: 'help' }[k])
  else if (hold && k === 'f') game.pressStrike()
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
  if (k === 'tab' && panel === 'pause' && wheelKey && document.activeElement === document.body) {
    e.preventDefault()
    if (!e.repeat) close()
    return
  }
  if (k === 'tab' && !menu && !panel && !e.shiftKey && !game.fight) {
    e.preventDefault()
    if (!e.repeat) {
      open('pause')
      if (panel === 'pause') heldDial = { since: performance.now(), moved: false, wheelKey }
    }
    return
  }
  if (panel === 'pause' && wheelKey) {
    if (k === 'tab' && heldDial && e.repeat) {
      e.preventDefault()
      return
    }
    if ((k === 'enter' || k === ' ') && e.target.closest('button') && !e.target.closest('.windWheel')) return
    if (k.startsWith('arrow') || k === 'enter' || k === ' ') e.preventDefault()
  }
  if (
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
    if (!menu && !panel && game.s.port >= 0 && !game.s.room) {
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
    press(k, true)
  }
})
document.addEventListener('pointermove', (e) => {
  if (!heldDial || panel !== 'pause' || wheelKey !== heldDial.wheelKey) return
  heldDial.moved = true
  wheelKey('aim', e)
})
window.addEventListener('blur', () => {
  holdBeat(false)
  game.windup = null
  game.leadStart = null
  heldDial = null
})
document.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase())
  if (e.key.toLowerCase() === 'f') letGo()
  if (e.key === ' ' || e.key === 'Enter') holdBeat(false)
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
  if (view.reach > 0.2 || view.glass > 0.15) {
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
    let player = game.s.room || game.s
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
    const fine = view.glass > 0.3 ? 0.42 : 1
    player.yaw += (dx * (e.pointerType === 'touch' ? 0.009 : 0.005) * config.sense * fine) / 100
    if (game.s.room) {
      player.yaw = clamp(player.yaw, -0.38, 0.38)
      return
    }
    view.pitch = clamp(view.pitch + (dy * 0.004 * config.sense * fine) / 100, -0.055, 1)
    cameraTime = 2
  }
}
$('world').onlostpointercapture = () => {
  drag = null
  if (mouse.guarding || mouse.holding) mouse.cancel()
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
let guardPointer = null,
  strikePointer = null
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
  $('run').hidden = !!(game.s.room || game.s.port < 0 || game.fight)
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
          ['c', chosen(game.s).tag],
          ['r', 'Guard'],
          [' ', 'Dodge'],
          ['f', 'Hit'],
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
              ...(game.s.skiff.own ? [] : [['r', 'Tow']]),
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
                  ['r', 'Pier'],
                  ['f', toolOf(game.s).does],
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
  // The strike button works on the way up, so it can be held.
  if (k === 'f' && !game.s.skiff && game.s.port >= 0 && !game.s.room) {
    if (e.type !== 'pointerdown') return
    strikePointer = e.pointerId
    e.target.setPointerCapture(e.pointerId)
    sound.start()
    return press(k, true)
  }
  const opensPanel =
    (k === 'e' &&
      [
        'bench',
        'market',
        'spill',
        'hailShip',
        'sandbar',
        'anchor',
        'flotsam',
        'hail',
        'passages',
        'door',
        'factor',
        'portVisit',
        'host',
        'shelf',
        'workshop',
        'country',
        'sight',
        'talk',
      ].includes(game.action?.[1])) ||
    !['e', 'm', 'r'].includes(k)
  if ((e.type === 'click') !== opensPanel) return
  sound.start()
  press(k)
}
$('pads').addEventListener('pointercancel', (e) => {
  if (e.pointerId !== strikePointer) return
  strikePointer = null
  game.windup = null
})
$('pads').addEventListener('lostpointercapture', (e) => {
  if (e.pointerId === guardPointer) guardPointer = null
  if (e.pointerId !== strikePointer) return
  strikePointer = null
  letGo()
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
  if (panel === 'map') layPortMap($('overlay'), game.s)
}
function key(k) {
  return keys.has(k) ? 1 : 0
}
function tick(dt) {
  let s = game.s,
    sea = s.port < 0,
    x = key('d') - key('a') + stickX + pad.x,
    z = key('w') - key('s') + stickZ + pad.z
  let rot = key('arrowright') - key('arrowleft') + pad.turn,
    tilt = key('arrowdown') - key('arrowup') + pad.tilt
  // With the glass to his eye he stands still, and the same keys turn his head.
  if (peering(game)) {
    rot += x
    tilt -= z
    x = z = 0
  }
  if (game.fight) {
    if (!game.fight.lock) s.yaw += rot * dt * 2.7
    return game.tick(dt, {
      x,
      z,
      guard: !!(key('r') || mouse.guarding || pad.guard || guardPointer !== null),
    })
  }
  if (s.room) {
    let a = s.room
    a.yaw += (rot * dt * 2.38 * config.sense) / 100
    a.yaw = clamp(a.yaw, -0.38, 0.38)
    game.tick(dt, { x, z })
    return
  }
  cameraTime -= dt
  if (rot) cameraTime = 1.8
  const glassFine = view.glass > 0.3 ? 0.48 : 1
  s.yaw += (rot * dt * 2.7 * config.sense * glassFine) / 100
  view.pitch = clamp(view.pitch + tilt * dt * glassFine, -0.055, 1)
  if (game.motion?.kind === 'climb') {
    s.yaw += wrap(game.motion.yaw - s.yaw) * (1 - Math.exp(-9 * dt))
  }
  if (sea && cameraTime <= 0 && view.reach < 0.12 && !view.spyglass)
    s.yaw += wrap(s.heading - s.yaw) * (1 - Math.exp(-5 * dt))
  game.tick(dt, {
    x: clamp(x, -1, 1),
    z: clamp(z, -1, 1),
    sprint: !!(key('shift') || pad.sprint || touchRun),
    slow: key('c') || pad.slow,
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
const spyglassEl = document.createElement('div')
spyglassEl.id = 'spyglass'
spyglassEl.hidden = true
spyglassEl.innerHTML = `<div class="spyMask"></div><div class="spyReticle" aria-hidden="true"><svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="114" class="spyOuter"/><circle cx="120" cy="120" r="106" class="spyInner"/><line x1="120" y1="12" x2="120" y2="34"/><line x1="120" y1="206" x2="120" y2="228"/><line x1="12" y1="120" x2="34" y2="120"/><line x1="206" y1="120" x2="228" y2="120"/><circle cx="120" cy="120" r="18" class="spyLock"/><line x1="108" y1="120" x2="132" y2="120" class="spyCross"/><line x1="120" y1="108" x2="120" y2="132" class="spyCross"/></svg></div><div class="spyCard" aria-live="polite"></div>`
$('hud').appendChild(spyglassEl)
const spyCard = spyglassEl.querySelector('.spyCard')
let lastSpy = ''
// What he has in the glass on land.
function sightPlace(s) {
  let near = 0.24
  glassPlace = null
  for (const q of placesIn(s)) {
    const off = Math.abs(wrap(bearing(s, q) - s.yaw)) + dist(s, q) * 0.0002
    if (off < near && dist(s, q) > 4) {
      near = off
      glassPlace = q
    }
  }
  spyglassEl.classList.toggle('locked', !!glassPlace)
  const markup = glassPlace
    ? `<div class="spyHead"><strong>${glassPlace.label}</strong></div><div class="spyStats"><span><b>${Math.round(dist(s, glassPlace))}</b> paces ${towards(bearing(s, glassPlace))}</span><span>Let go to mark the way</span></div>`
    : `<div class="spyHead"><strong>Nothing named that way</strong></div><div class="spyStats"><span>${handheld ? 'Use the stick' : 'Drag, or A and D,'} to look round</span></div>`
  if (markup !== lastSpy) spyCard.innerHTML = lastSpy = markup
}
function spyglassHUD(s) {
  const ashore = peering(game)
  const on = (canSpyglass() || ashore) && view.glass > 0.16
  if (!ashore) glassPlace = null
  spyglassEl.hidden = !on
  document.body.classList.toggle('spying', on)
  if (!on) return
  spyglassEl.style.opacity = clamp((view.glass - 0.12) / 0.72, 0, 1).toFixed(3)
  const cx = innerWidth * 0.5,
    cy = innerHeight * 0.48,
    lensR = Math.min(innerWidth, innerHeight) * 0.37
  if (ashore) return sightPlace(s)
  let best = null,
    bestScore = Infinity
  for (const b of seaTraffic(s)) {
    if (!b.hp) continue
    const d = dist(s, b)
    if (d > 310 * (toolOf(s).sight ?? 1)) continue
    const pLow = view.project(b.x, 2.2, b.z)
    const pHigh = view.project(b.x, 5.2, b.z)
    const rLow = pLow.visible ? Math.hypot(pLow.x - cx, pLow.y - cy) : Infinity
    const rHigh = pHigh.visible ? Math.hypot(pHigh.x - cx, pHigh.y - cy) : Infinity
    const screenR = Math.min(rLow, rHigh)
    const off = Math.abs(wrap(bearing(s, b) - s.yaw))
    const inLens = screenR < lensR * 0.88 || (d > 45 && off < 0.18)
    const score = (Number.isFinite(screenR) ? screenR / lensR : off * 3) + d * 0.0005
    if (inLens && score < bestScore) {
      best = { b, d }
      bestScore = score
    }
  }
  spyglassEl.classList.toggle('locked', !!best)
  let markup
  if (best) {
    const { b, d } = best
    const stance = attitude(s, b)
    const tone = stance.toLowerCase()
    const [, c1, c2] = houses[b.home]
    const cargoName = !b.hold
      ? 'Empty'
      : b.manifest != null
        ? goodInfo(b.manifest).name + ' × ' + b.hold
        : consignments[b.cargo]?.name ?? 'General stores'
    const gunName = arms[b.arm]?.name ?? 'Unarmed'
    const hullPct = Math.max(1, Math.round((b.hp / b.max) * 100))
    const bound = b.anchored ? 'At anchor' : 'Bound for ' + (ports[b.to]?.name ?? 'open sea')
    markup = `<div class="spyHead"><span class="spyFlag" style="background:linear-gradient(135deg,${c1} 50%,${c2} 50%)"></span><strong>${b.name}</strong><em class="spyAtt ${tone}">${stance}</em></div><div class="spySub">${b.kind} · ${homeFlag(b.home)} · ${bound}</div><div class="spyStats"><span><b>${Math.round(d)}</b> paces ${towards(bearing(s, b))}</span><span>Cargo <b>${cargoName}</b></span><span>${gunName}</span><span>Hull <b>${hullPct}%</b></span></div>`
  } else {
    const deg = ((Math.round((s.yaw * 180) / Math.PI) % 360) + 360) % 360
    const card = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8]
    const w = regionOf(s) < 3 ? whale(s) : null
    const wd = w ? dist(s, w) : Infinity
    const pw = w && wd < 260 ? view.project(w.x, 1.0, w.z) : null
    const sawWhale = !!(pw?.visible && Math.hypot(pw.x - cx, pw.y - cy) < lensR * 0.85)
    const nearPort = ports[regionOf(s)]
    const pd = nearPort ? Math.round(dist(s, nearPort)) : 0
    markup = sawWhale
      ? `<div class="spyHead"><strong>Great Whale</strong><em class="spyAtt friendly">Breaching</em></div><div class="spySub">${Math.round(wd)} paces ${towards(bearing(s, w))} · Arabian Sea</div><div class="spyStats"><span>Drag or ← → to sweep</span><span>Z or Esc to lower</span></div>`
      : `<div class="spyHead"><strong>Spyglass · ${String(deg).padStart(3, '0')}° ${card}</strong><em class="spyAtt neutral">Horizon</em></div><div class="spySub">${nearPort ? nearPort.name + ' · ' + pd + ' paces ' + towards(bearing(s, nearPort)) : 'Open waters'}</div><div class="spyStats"><span>Sweep across sails to identify house, cargo &amp; guns</span><span>Z or Esc to lower</span></div>`
  }
  if (markup !== lastSpy) {
    lastSpy = markup
    spyCard.innerHTML = markup
  }
}
const bridge = mountBridge($('hud'))
helm = mountHelm($('hud'))
astrolabe = mountAstrolabe($('hud'))
const levelFrame = mountLevel($('hud'))
const holdFrame = mountHold($('hud'))
let knew = true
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
  const atSea = canSpyglass()
  surveyBar.hidden = !outdoors()
  surveyBar.title = atSea ? 'Spyglass (Z)' : 'Survey (Z)'
  surveyBar.classList.toggle('on', wide || !!view.spyglass)
  document.body.classList.toggle('surveying', wide)
  spyglassHUD(s)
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
    } else if (regionOf(s) !== 1) {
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
const counterCaption = document.createElement('div')
counterCaption.id = 'counterCaption'
$('hud').appendChild(counterCaption)
let posted = ''
function hud(pose = game.s) {
  const bench = game.atBench
  $('hud').classList.toggle('atBench', !!bench)
  if (bench) {
    set(
      'counterCaption',
      `<div><b>${bench.name} · ${bench.craft}</b><span>${(bench.field && fieldAction(bench, game.s)?.detail) || bench.detail}</span></div><button data-a="leave-bench">${handheld ? '' : '<kbd>E</kbd>'} Step back</button>`,
    )
    return
  }
  const f = game.s.company
  const show = !!f && !game.fight && !pose.room && !pose.skiff && !pose.life.wreck && view.overview < 0.32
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
  set('hazards', dangerHUD(game, handheld))
  helm.frame(game)
  const rose = levelFrame(game.s, menu)
  if (rose) {
    sound.fire('level')
    // The second move comes of itself. The rest of a level is a skill to choose.
    const taught = !knew && mastered(game.s)
    flash(
      'Level ' +
        rose +
        (taught
          ? ' · ' +
            specials[movesOf(game.s)[1]].name +
            ' learned: hold ' +
            (handheld ? 'the strike button' : 'F') +
            ' longer'
          : ' · choose a skill' + (handheld ? '' : ' · G')),
    )
  }
  knew = mastered(game.s)
  holdFrame(game, view)
  if (game.s.room || game.fight) bridge(pose, null, 0, 0, true)
  surveyHUD(pose)
  $('hud').classList.toggle('fighting', !!game.fight)
  if (game.fight) {
    $('mark').hidden = true
    astrolabe.frame(game, pose, '')
    return battleHUD(game, view, set, handheld, navigator.getGamepads?.()?.[0])
  }
  $('rival0').hidden = $('rival1').hidden = true
  let s = game.s,
    sea = s.port < 0,
    g = s.wild ? wildGoal(s.wild) : target(s),
    a = game.action,
    p = ports[s.port],
    d = dist(s, g)
  document.body.classList.toggle('indoors', !!s.room)
  if (s.room) {
    document.body.classList.remove('underSail')
    $('mark').hidden = true
    set(
      'status',
      '<div class="strip">' +
        p.name +
        ' · ' +
        resident(s)[1] +
        '</div><div id="objective" class="strip">' +
        resident(s)[0] +
        '</div>',
    )
    set(
      'hint',
      a
        ? '<span><kbd>E</kbd>' + a[0] + '</span>'
        : '<span>' + resident(s)[1] + ' is on the left · ' + resident(s)[3] + ' on the right</span>',
    )
    set('tools', '<span><kbd>R</kbd> Leave house</span><span><kbd>M</kbd> Port map</span>')
    astrolabe.frame(game, pose, resident(s)[0])
    return
  }
  let desc = !sea && game.sitting ? clockTime(hourOf(s)) + ' · ' + g.label : g.label
  if (game.motion?.edge || underfoot(s))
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
  // An island has no harbour to steer for, so Astrolabe leaves the strip out.
  bridge(pose, desc, d, off, !!s.wild && astrolabeActive())
  helm.sail(game, pose, sea && !boat)
  orderStrip.frame(game, sea && !boat)
  heelGauge.frame(game, sea && !boat)
  let v = view.project(g.x, sea ? 4.17 : floor(s.port, g.x, g.z) + (g.hint === 'F' ? 3.28 : 2.67), g.z)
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
  marker.hidden =
    d < 2.86 || !!s.wild || view.glass > 0.2 || ((sea || ahead) && $('area').style.opacity === '1')
  let prompt = a ? `<span><kbd>E</kbd> ${a[0]}</span>` : ''
  if (a?.[1] === 'market' && !handheld)
    prompt = '<span><kbd>E</kbd> ' + a[0] + ' · ' + clockTime(hourOf(s)) + '</span>'
  if (sea && !a && pilotCall(s)) prompt = '<span>' + pilotCall(s, handheld) + '</span>'
  if (sea && !s.ship.trade.surf && s.goal === 'outward' && !a && !s.ship.trade.approach)
    prompt = helmHint(game, handheld)
  if (!sea && s.time < 8 && !prompt)
    prompt = matchMedia('(pointer:coarse)').matches
      ? '<span>Move with the stick · drag to look</span>'
      : '<span><kbd>WASD</kbd> Move · drag to look</span>'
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
  if (a?.[1] === 'door') prompt = '<span><kbd>E</kbd> ' + a[0].replace('Enter The ', 'Enter the ') + '</span>'
  else if (!prompt && !sea && !s.goal?.startsWith('outer') && s.port < 3 && !s.visits.length && s.time < 17)
    prompt = handheld
      ? '<span>The port map lists who lives where · tap Act at a door</span>'
      : '<span><kbd>M</kbd> Port map · <kbd>E</kbd> at a door</span>'
  if (game.fallen || game.landed?.dur > 1) prompt = ''
  else if (!sea && !s.wild && !game.street?.held && !s.holding) {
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
    else if (next) prompt = '<span><kbd>Space</kbd> Leap to next roof</span>'
    else if (edge && !game.jumpCount) prompt += '<span><kbd>Space</kbd> Climb</span>'
    else if (!a && !game.jumpCount && !game.swimming && drop()) prompt = '<span>' + drop() + '</span>'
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
  if (handheld && !game.fight && !sea && !s.room && !game.swimming) {
    const key = $('pads').querySelector('[data-k="r"]')
    // The older ports have no pier to look back to. Its place is kept, so no other button moves.
    if (key) key.style.visibility = s.port >= 3 ? '' : 'hidden'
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
          : boat.own
            ? '<span><kbd>Q</kbd> Face ' + (s.moor?.landed ? 'your ship' : 'the beach') + '</span>'
            : handheld
              ? '<span><kbd>Q</kbd> Face shore</span>'
              : '<span><kbd>Q</kbd> Face shore · <kbd>R</kbd> Tow</span>'
  }
  if (['hailShip', 'flotsam', 'rescueLine', 'pickLoad', 'fine'].includes(a?.[1]))
    prompt = '<span><kbd>E</kbd> ' + a[0] + '</span>'
  set('hint', prompt)
  let tool = sea
    ? `<span><kbd>A D</kbd> Steer</span><span><kbd>F</kbd> Trim</span><span><kbd>W</kbd> Sail</span><span><kbd>Space</kbd> ${game.lean > 0.04 || game.load > 0.3 ? 'Hold · ease sheet' : game.cool ? 'Gust in ' + game.cool.toFixed(1) : 'Gust'}</span><span><kbd>Z</kbd> Spyglass</span>`
    : `<span>${icon('staff')}<kbd>F</kbd> ${toolOf(s).does}</span><span><kbd>Space</kbd> Jump</span><span><kbd>Shift</kbd> Run</span><span><kbd>X</kbd> Roll</span>`
  if (s.port >= 3)
    tool =
      '<span><kbd>R</kbd> Pier</span><span><kbd>M</kbd> District</span><span><kbd>Space</kbd> Jump</span><span><kbd>Shift</kbd> Run</span>'
  document.body.classList.toggle('underSail', sea)
  if (boat)
    tool =
      '<span><kbd>W S</kbd> Row</span><span><kbd>A D</kbd> Steer</span><span><kbd>Space</kbd> Stroke</span><span><kbd>F</kbd> Pivot</span>' +
      (boat.own ? '' : '<span><kbd>R</kbd> Tow</span>')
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
  if (!sea && game.attack && game.swing > 0)
    tool =
      '<span>' +
      (game.attack.n === 3
        ? 'Heavy finish'
        : game.attack.rush
          ? 'Running strike'
          : game.attack.aim?.shot
            ? 'Shot'
            : toolOf(s).does + ' · ' + game.attack.n + ' / 3') +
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
  astrolabe.frame(game, pose, desc)
  showScene($('vista'), s.port < 0 ? -1 : regionOf(s))
  if (astrolabeActive() && !view.site) drawAstrolabeCompass($('compass'), pose, g, config.localMap)
  else if (config.localMap && !view.site) updateLocalMap($('compass'), pose, g)
}
let last,
  acc = 0,
  saveTime = 0
const display = new Presentation()
function nextWatch() {
  clearBeat()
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
const watchSpan = (q) => (q.fast ? 3.6 : 9.5)
function sailWatch(dt) {
  const s = game.s,
    q = s.ship.trade.crossing
  if (!q) return
  const span = watchSpan(q)
  game.seaTime = (game.seaTime ?? 0) + dt
  tickGale(game, q, dt)
  if (q.phase === 'decision') return
  if (game.seaEvent) return runBeat(q, dt)
  const along = (at) => (q.fast ? at * 0.5 + (q.phase === 'in' ? 0.5 : 0) : at)
  // The pilot or the lookout calls you up.
  const kind = due(s, q, along(Math.min(1, watch / span)))
  if (kind) {
    game.steady = config.shake === 'Off'
    game.seaEvent = begin(kind, s, q, game.steady)
    if (kind === 'leak') game.hold = { leak: game.seaEvent, turn: 0 }
    hand = null
    return drawBeat(game.seaEvent, s)
  }
  watch += dt
  const u = Math.min(1, watch / span)
  const f = along(u)
  game.watch = f
  const line = $('sailed')
  const p = line.getPointAtLength(line.getTotalLength() * f)
  line.setAttribute('stroke-dashoffset', 100 * (1 - f))
  $('pinShip').setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')')
  $('watchDay').textContent = 'Day ' + Math.max(1, Math.ceil(q.days * f)) + ' / ' + q.days
  $('logline').textContent =
    f < 0.26
      ? 'The last fishing boats turn back.'
      : f < NIGHT
        ? 'The lamps of ' + ports[q.from].name + ' go under the horizon.'
        : f < 0.6 && q.sight?.grade === 'true'
          ? q.sight.saved
            ? 'We hold the star. ' + (q.sight.saved > 1 ? 'Two days' : 'A day') + ' saved.'
            : 'We hold the star and lose no time.'
          : f < 0.6 && q.leak
            ? 'The hold is baled dry.'
            : f < DAY || !q.day
              ? q.following
                ? 'The wind holds through both watches.'
                : 'We tack against the wind through the night.'
              : f < 0.9
                ? logOf(q)
                : q.sight?.lead
                  ? 'The pilot takes soundings. ' + ports[q.to].name + ' lies dead ahead.'
                  : 'The pilot takes soundings. Land ahead.'
  if (u >= 1) nextWatch()
}
// ── Something to do on the way ──
// Where the hand points, in pixels, while there is a lantern in it.
let hand = null
function aimOf(v) {
  if (v.kind !== 'leak' && !steered(v.kind)) return
  const x = key('d') + key('arrowright') - key('a') - key('arrowleft'),
    y = key('w') + key('arrowup') - key('s') - key('arrowdown')
  if (x || y) {
    hand = null
    return { x, y }
  }
  // Press the side of the screen to steer to, harder the further out.
  if (steered(v.kind)) return { x: v.hold && hand ? clamp((hand.x / innerWidth - 0.5) * 5, -1, 1) : pad.x }
  const b = v.box
  return hand && b && { to: { x: (hand.x - b.x0) / (b.x1 - b.x0), y: 1 - (hand.y - b.y0) / (b.y1 - b.y0) } }
}
function runBeat(q, dt) {
  const v = game.seaEvent,
    before = { ...v, boats: v.boat?.length }
  const over = tickBeat(v, dt, !!v.hold, aimOf(v))
  // It is settled when the outcome is known, and the last word stays up a moment.
  if (v.grade && !v.kept) {
    v.kept = v.grade === 'wrecked' ? {} : keepBeat(game, q, v)
    sound.fire(
      outcome[v.grade] ?? (v.kind === 'ship' ? 'silver' : 'miss'),
      v.grade === 'lost' ? { kind: 'plunge', power: 1.1, side: 0 } : 2,
    )
    if (v.grade !== 'wrecked') saveGame()
  }
  if (!v.grade) {
    const every = (n) => Math.floor(v.t / n) > Math.floor(before.t / n)
    if (v.kind === 'leak') {
      if (every(0.17)) sound.fire('spurt', { near: v.near, open: 1 - v.plug, side: v.spot.x - v.lamp.x })
      if (v.hold && v.found && every(0.38)) sound.fire('thud', 2.4)
    }
    if (v.kind === 'fish') {
      if (v.runs && !before.runs) sound.fire('splash', { kind: 'plunge', power: 0.9, side: v.side })
      else if (v.t > 1.45 && before.t <= 1.45) sound.fire('splash', { kind: 'plunge', power: 1, side: 0 })
      if (v.hold && every(0.42)) sound.fire('cloth')
    }
    rareSounds(v, before, every)
  }
  if (over) return endBeat()
  drawBeat(v, game.s)
}
function clearBeat() {
  game.seaEvent = null
  if (game.hold?.leak) game.hold = null
  drawBeat()
}
function endBeat() {
  const q = game.s.ship.trade.crossing,
    v = game.seaEvent
  if (q && v && (!v.kept || v.grade === 'wrecked')) {
    const got = keepBeat(game, q, v)
    if (got.grade === 'true') sound.fire('silver')
    if (got.grade === 'wrecked') return castUp()
  }
  const heading = $('overlay').querySelector('.frontTitle small, .frontTitle .legend')
  if (q && heading?.textContent.startsWith('At sea')) heading.textContent = 'At sea · ' + q.days + ' days'
  clearBeat()
  saveGame()
}
// The ship is gone and the passage with her. The next thing is the island.
function castUp() {
  clearBeat()
  game.watch = null
  game.seaTime = game.gale = 0
  game.nextPort = null
  saveGame()
  view.wasMenu = true
  close()
}
const outcome = {
  ...{
    quick: 'chime',
    slow: 'thud',
    lost: 'splash',
    caught: 'chime',
    on: 'click',
    left: 'click',
    gone: 'miss',
  },
  ...{
    taken: 'chime',
    rich: 'silver',
    some: 'chime',
    full: 'chime',
    salt: 'miss',
    split: 'thud',
    true: 'chime',
  },
  ...{ near: 'click', none: 'click', give: 'chime', sell: 'silver', rode: 'chime', battered: 'thud' },
  ...{ clear: 'chime', scraped: 'thud', wrecked: 'cloth' },
}
function rareSounds(v, before, every) {
  const plunge = (power, side = 0) => sound.fire('splash', { kind: 'plunge', power, side })
  if (v.kind === 'amber' && v.dipped && !before.dipped) plunge(0.6, 0.3)
  if (v.kind === 'hulk' && v.going && !before.going) sound.fire('cloth')
  if (v.kind === 'hulk' && v.boat.length > before.boats) sound.fire('thud', 2.2)
  if (v.kind === 'rain' && v.hold && v.belly > 0 && every(0.21))
    sound.fire('spurt', { near: 0.7, open: 0.5, side: 0 })
  if (v.kind === 'lead') {
    if (v.hold && !(v.slack > 0) && every(0.24)) sound.fire('notch')
    if (v.slack > 0 && !(before.slack > 0)) sound.fire('thud', 1.6)
  }
  if (v.kind === 'storm' && v.last && v.last !== before.last) {
    plunge(v.last.met === 'clean' ? 0.7 : 1.25, v.last.angle)
    if (v.last.met !== 'clean') sound.fire('thud', v.last.met === 'broad' ? 5 : 3)
  }
  if (v.kind === 'reef') {
    if (every(0.7)) plunge(0.35 + 0.5 * Math.min(1, v.run / 60), v.t % 1.4 < 0.7 ? -0.6 : 0.6)
    if (v.scraped !== before.scraped) sound.fire('thud', 4)
  }
  if (v.lost && !before.lost) sound.fire('thud', 6)
}
function holdBeat(on) {
  if (!game?.seaEvent || !!game.seaEvent.hold === on) return
  game.seaEvent.hold = on
  if (on) {
    sound.start()
    sound.fire('cloth')
  }
}
function answerBeat(a) {
  if (game.seaEvent) chooseBeat(game, game.s.ship.trade.crossing, game.seaEvent, a)
}
connectBeat({
  hold: holdBeat,
  skip: endBeat,
  choose: answerBeat,
  aim: (x, y) => (hand = { x, y }),
})
function frame(now) {
  // The first RAF timestamp can predate the end of scene construction.
  const elapsed = now - (last ?? now)
  const dt = clamp(elapsed / 1000, 0, 0.1)
  last = now
  pad.sample(panel ? 'panel' : menu ? 'title' : game.fight ? 'fight' : 'play', press, click, undefined, letGo)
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
  settle(dt)
  thunder(game.s)
  adapt(dt)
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
    !game.dialog &&
    !game.fitting &&
    !game.hold &&
    !game.yard
  if (!frozen || stillPanel !== panel) view.render(game, frozen ? 0 : dt, menu, config, pose)
  if (game.yard) pinShip($('overlay'), game.yard)
  if (game.hold) pinHold($('overlay'), game.hold)
  stillPanel = frozen ? panel : null
  identify(now)
  shadeTone()
  if (playing) hud(pose)
  develop(view.r)
  requestAnimationFrame(frame)
}
apply()
title()
if (new URLSearchParams(location.search).has('atlas')) open('atlas')
const chartVisit = entries.find((p) => p.slug === new URLSearchParams(location.search).get('port'))
if (chartVisit) {
  const p = chartVisit
  excursion = true
  const s = newRun(id, 1679)
  startInPort(s, p.id)
  // A morning excursion only chooses a time and a viewpoint. The
  // unloading crew, traffic and collision solver run as in a voyage.
  const morning = p.id === 4 ? new URLSearchParams(location.search).get('morning') : null
  if (morning !== null) {
    const [x, z, yaw] =
      morning === 'skids'
        ? [4.51, 0.61, -0.61]
        : morning === 'stall'
          ? [0.21, 6.37, 1.06]
          : [1.44, 0.22, 2.71]
    Object.assign(s, { x, z, yaw, heading: yaw })
  }
  const beachView = p.id === 4 && new URLSearchParams(location.search).has('shore')
  if (beachView) Object.assign(s, { x: -46, z: 5.4, yaw: -1.54, heading: -1.54, time: 3, goal: 'door-4-0' })
  if (new URLSearchParams(location.search).has('boats')) Object.assign(s, besideBoat(p.id))
  if (new URLSearchParams(location.search).has('roofs')) Object.assign(s, roofStart(p.id))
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
      z: b.z - (ports[p.id]?.sign ?? 1) * 7,
      y: 0,
      goal: 'market',
    })
    s.yaw = bearing(s, b) - 0.29
    s.heading = s.yaw - 0.25
    cameraTime = 4
    view.pitch = 0.23
    touch()
  }
  if (morning !== null) {
    game.s.ship.day = morning === 'skids' ? 0.046875 : 0.05
    view.pitch = morning === 'stall' ? 0.35 : 0.56
  }
  if (beachView) view.pitch = 0.102
  if (new URLSearchParams(location.search).has('boats')) view.pitch = 0.346
  if (new URLSearchParams(location.search).has('lookout')) view.reach = view.overview = 0.8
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
