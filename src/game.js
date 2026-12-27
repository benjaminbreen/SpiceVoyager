import { gifted, gustRest, gustTime, jumps, once, pace as skillPace } from './skills.js'
import { slowSky } from './squalls.js'
import { brace as bodyContact } from './contact.js'
import { solidsAt, substance } from './solids.js'
import { cleanupTick } from './cleanup.js'
import { crossingTick } from './crossings.js'
import { livestockTick } from './livestock.js'
import { foliageTick, plantContact } from './plantContact.js'
import { peopleContact } from './peopleContact.js'
import { movers } from './impacts.js'
import { braceAction, brace, standTick, standAction, rightStand, settleStand } from './topple.js'
import { skidTick } from './skids.js'
import { carrierTick, settleSpill, spillAction, spillPress } from './spills.js'
import { dockAction, dockPress, dockTick, settleDock } from './dockIncident.js'
import { herdAction, herdPress, herdTick, settleHerd } from './herding.js'
import { nextEvent, quayDay } from './daily.js'
import { shoreDay } from './daylight.js'
import { landmark } from './goodname.js'
import { nearSight } from './landmarks.js'
import { callAction, answerCall, restTick, moodTick } from './manners.js'
import { reportAssault, watchTick, guardPrompt, payWatch } from './watch.js'
import { cargoTick, cargoAction, handleCargo, dropCargo } from './looseCargo.js'
import {
  register,
  trafficTick,
  shoreRescue,
  castRescueLine,
  fireGun,
  nearestShip,
  tenderPapers,
  hookReach,
} from './shipping.js'
import { vitality, breath, swimWreck, plunge } from './survival.js'
import { airborne, tuck, fall, enter, collapse, recovery, floored, waterAt } from './drop.js'
import { skidding, balance, pickup, ROLL } from './footwork.js'
import { stepLength } from './gait.js'
import { berth, hullOf } from './hulls.js'
import { fieldAction } from './farmRoutes.js'
import { fieldAt, fieldJobs } from './countryWork.js'
import { benchAt } from './bench.js'
import { wayUp, hitsLighter, passing, quayObstacle, workBoat } from './quay.js'
import { tenderAction, tenderPress, takeTender, driveTender } from './smallboats.js'
import { neighbour } from './neighbours.js'
import { foreign, localId } from './gazetteer.js'
import { portPlan, spotAt } from './portPlan.js'
import { showSample } from './trade.js'
import { advanceStores } from './commerce.js'
import { castLead, lighterOffer, quayWatch } from './landfall.js'
import { officerOf } from './cast.js'
import { boardFor, ensureTrade, landed, offshore, roadstead, traffic } from './trade.js'
import {
  bed,
  inBay,
  nearBoat,
  waterStep,
  immersion,
  restoreWater,
  resetWater,
  kickOff,
  swimSpeed,
  strideContact,
} from './swimming.js'
import { fightPress, fightTick } from './combat.js'
import { roadTick, passGate, challengeBandits, campReady } from './road.js'
import { actionStep, beginSwing, burst, mayStrike } from './action.js'
import { begin, held } from './specials.js'
import { capacity, crewSteer, manifest, swell, sailing, changeTrim, reachPort } from './passage.js'
import {
  visitRoof,
  catchLedge,
  approach,
  underfoot,
  startMove,
  controlMove,
  advance,
  canStep,
  clearOf,
  ground,
  surfaceAt,
} from './parkour.js'
import { bank, pushToSea, regionOf, site, camp } from './coasts.js'
import { atLanding, fetchUp, seawardOf } from './aground.js'
import {
  adoptBoat,
  anchorAction,
  anchorTick,
  cargoToLand,
  climbAboard,
  dropAnchor,
  sendForShip,
} from './anchor.js'
import { mouthOf } from './mouths.js'
import { portCaveInfo } from './islands.js'
import { wildAction, actWild, wildPress, wildTick, enterPortCave } from './caverns.js'
import { Street } from './physics.js'
import { welcome, roomAction, indoorPress, stepInside } from './work.js'
import { inline, nearestDoor, surfing, seaState } from './world.js'
import { dolphinTick } from './dolphins.js'
import { orderOn, giveOrder } from './orders.js'
import {
  currents,
  ports,
  priest,
  pt,
  clamp,
  dist,
  walkable,
  floor,
  target,
  bearing,
  towards,
  wrap,
} from './world.js'
export class Game {
  constructor(save, emit = () => {}) {
    this.s = save
    manifest(save)
    ensureTrade(save)
    vitality(save)
    // Recover old saves stranded above the shoreline on a removed platform.
    if (save.goal === 'ballast') {
      save.goal = 'market'
      if (
        save.port >= 0 &&
        !save.room &&
        !save.country &&
        save.y > 3 &&
        !surfaceAt(save.port, save.x, save.z)
      ) {
        const p = save.port >= 3 ? { x: 0, z: -15 } : ports[save.port].dock
        Object.assign(save, { x: p.x, z: p.z, y: floor(save.port, p.x, p.z) })
      }
    }
    // Before the ship's boat was kept, a ship off a beach had no boat of her own.
    if (save.moor?.beach && !save.moor.boat && save.port >= 0 && !save.life?.wreck) adoptBoat(save)
    if (save.skiff && save.skiff.hull == null) {
      const { home, arm, skill, hp, max } = tenderPapers(save, save.skiff)
      Object.assign(save.skiff, { flag: home, arm, skill, hull: hp, maxHull: max })
    }
    save.kit ??= { coat: 'home', feet: 'boots', item: 'none', head: 'hair' }
    save.kit.head ??= 'hair'
    // The climbing line is gone. Whoever bought one has its price back.
    if (save.owned?.includes('coil')) {
      save.owned = save.owned.filter((k) => k !== 'coil')
      save.coins += 14
    }
    if (save.kit.item === 'coil') save.kit.item = 'none'
    this.hit = this.landing = this.hitLock = this.kickoff = this.rollBuffer = 0
    this.motion = null
    this.vx = this.vz = this.grace = this.jumpBuffer = this.dash = this.rollAim = 0
    // The larger houses can cover an old save point. Keep progress and move to the nearest clear spot.
    if (
      !save.life.wreck &&
      !save.wild &&
      save.port >= 0 &&
      save.port < 3 &&
      !save.room &&
      !(save.y > 4.7 && surfaceAt(save.port, save.x, save.z)) &&
      !(bed(save) < 0.16 && inBay(save, save.x, save.z)) &&
      !walkable(save.port, save.x, save.z, Infinity)
    ) {
      recover: for (let r = 0.25; r < 9; r += 0.25)
        for (let j = 0; j < 32; j++) {
          const x = save.x + Math.cos((j * Math.PI) / 16) * r,
            z = save.z + Math.sin((j * Math.PI) / 16) * r
          if (walkable(save.port, x, z, 2)) {
            Object.assign(save, { x, z, y: floor(save.port, x, z) })
            break recover
          }
        }
    }
    save.visits ??= []
    save.notes ??= []
    this.emit = emit
    this.speed = save.skiff?.speed ?? 0
    this.rudder = this.heel = 0
    this.jumpCount = 0
    this.vertical = 0
    this.sprint = 0
    this.bound = 0
    this.stride = 0
    this.impacts = []
    this.herd = {}
    this.recoil = 0
    this.swing = 0
    this.roll = 0
    this.boost = 0
    this.gustKick = 0
    this.cool = 0
    this.feet = 0
    if (!save.wild && localId(save) < 3) restoreWater(this)
    else {
      resetWater(this)
      if (!save.wild) portPlan(localId(save))
    }
    if (save.life.wreck) {
      this.swimming = true
      this.wading = 1
    }
    delete save.below
    delete save.caves
  }
  reportAssault(p, cause) {
    reportAssault(this, p, cause)
  }
  // A short performance over whatever else the body is doing.
  emote(name, seconds) {
    this.emotion = { name, at: this.s.time, until: this.s.time + seconds }
  }
  notice(text) {
    this.emit('notice', text)
  }
  settleStreet() {
    settleStand(this)
    settleDock(this)
    settleHerd(this)
    settleSpill(this)
  }
  get action() {
    if (this.s.life.over) return null
    // Swimming out to a ship at anchor.
    const swims = this.swimming || this.s.life.wreck?.dive
    if (swims && this.s.moor && nearBoat(this.s) < 1.75) return ['Climb aboard', 'boardShip']
    if (this.s.life.wreck) return null
    if (this.fight || this.motion || this.over) return null
    if (this.s.wild) return wildAction(this)
    const watch = guardPrompt(this.s)
    if (watch) return watch
    if (!this.s.holding && !this.local?.held && !this.jumpCount && !this.swimming && shoreRescue(this.s))
      return ['Cast a line to the survivors', 'rescueLine']
    if (this.s.holding) return ['Throw ' + this.s.holding, 'castLoad']
    if (this.s.port < 0) {
      const s = this.s
      const bar = lighterOffer(s)
      if (bar && (bar.need || s.ship.trade.approach.grounded))
        return ['Sound the bar · ' + bar.depth + ' ft / need ' + bar.d + ' ft', 'sandbar']
      if (register(s).salvage.some((o) => dist(s, o) < hookReach(s)))
        return ['Survivors and cargo', 'flotsam']
      const landing = s.skiff
        ? tenderAction(s)
        : s.foreignSea >= 3
          ? Math.hypot(s.x, s.z + 22) < 15
          : bank(regionOf(s), s.x, s.z) > -5.1
      // Where she could anchor, a ship has to be close by to be hailed.
      const ship = !landing && nearestShip(s, !s.skiff && anchorAction(this) ? 9 : 16)
      if (ship) return ['Hail ' + ship.name, 'hailShip']
    }
    if (this.s.port >= 0 && !this.atBench && !this.local?.held) {
      const assist =
        dockAction(this) ??
        braceAction(this) ??
        (this.s.strays?.lead >= 0 ? herdAction(this) : null) ??
        standAction(this) ??
        spillAction(this) ??
        herdAction(this)
      if (assist) return assist
    }
    const load = cargoAction(this)
    const call = !this.jumpCount && !this.swimming && callAction(this.s)
    if (underfoot(this.s)) return load ?? null
    if (
      load &&
      (this.s.port >= 3 || dist(this.s, site(this.s.port, 174, 11)) > 1.95) &&
      dist(this.s, load[2]) < 1.18 &&
      // Beside a beached boat, boarding comes before a stone underfoot.
      !(this.s.moor?.beach && dist(this.s, this.s.moor.beach) < 1.6) &&
      Math.cos(bearing(this.s, load[2]) - this.s.heading) > 0.6
    )
      return load
    let s = this.s,
      i = s.port
    if (!this.jumpCount && !this.local?.held) {
      const boat = tenderAction(s)
      if (boat || s.skiff) return boat
    }
    const bench = !call && (benchAt(this) ?? fieldAt(this))
    if (bench)
      return [
        this.atBench
          ? 'Step back'
          : 'Watch ' + bench.name + ' ' + ((bench.field && fieldAction(bench, s)?.task) || bench.task),
        'bench',
        bench,
      ]
    if (localId(s) >= 3) {
      const p = foreign(localId(s))
      if (i < 0) {
        if (offshore(s) && !s.ship.trade.approach) return ['Plot an ocean passage', 'passages']
        if (Math.hypot(s.x, s.z + 22) < 15 && !crewSteer(this)) return ['Land at ' + p.name, 'arrival']
        return anchorAction(this)
      }
      if (s.room) return roomAction(s)
      if (this.jumpCount) return null
      const q = spotAt(i, s.x, s.z, s.country, s.time)
      if (q?.kind === 'pass') return [q.label, 'country']
      if (q?.kind === 'cave') return ['Go into the ' + inline(q.label), 'port-cave']
      if (q?.kind === 'house') return ['Enter ' + q.label, 'workshop', q.id]
      if (q?.kind === 'walker')
        return ['Talk to ' + q.label + ' · ' + neighbour(i, q.id).craft, 'factor', q.id + 1]
      if (!q) {
        if (s.country && campReady(s, i)) return ['Challenge the backcountry raiders', 'bandit-camp']
        if (call) return call
        if (wayUp(s)) return ['Climb to the roofs', 'ladder']
        const view = nearSight(s)
        return view ? ['Look over ' + landmark(view.name), 'sight', view] : (load ?? null)
      }
      if (q.n === 4)
        return s.moor
          ? ['Send for your ship', 'sendShip']
          : [boardFor(s, i === 8 ? 'Take the surf boat' : 'Board your boat'), 'launch']
      if (q.n === 3) return ['See ' + officerOf(i).name + ', the ' + officerOf(i).craft, 'portVisit']
      if (q.n === 0) return s.alarm?.port === s.port ? null : [q.label + ' · trade', 'market']
      return ['Speak with ' + p.contacts[q.n][0], 'factor', q.n]
    }
    if (this.swimming) return nearBoat(s) < 1.75 ? ['Climb aboard', 'sail'] : null
    if (s.room) return roomAction(s)
    if (this.street?.held) return this.street.prompt(this)
    const door = nearestDoor(s)
    if (door && dist(s, door) < 1.64) return ['Enter ' + door.title, 'door', door.id]
    if (i < 0) {
      const area = regionOf(s)
      if (!s.ship.trade.approach) {
        if (offshore(s)) return ['Plot an ocean passage', 'passages']
        if (area < 2 && dist(s, traffic(area, s.time)) < 10) return ['Hail the supply boat', 'hail']
      }
      if (bank(area, s.x, s.z) > -5.1 && !crewSteer(this) && dist(s, ports[area]) < 34)
        return ['Land at ' + ports[area].name, 'land', area]
      return anchorAction(this)
    }
    if (dist(s, site(i, 174, 11)) < 1.95 && s.ship.water < capacity(s.ship))
      return ['Fill the jars at the well', 'well']
    if (dist(s, mouthOf(i)) < 4.5) return ['Go into the ' + inline(portCaveInfo(i).name), 'port-cave']
    if (camp[i] && campReady(s, i) && dist(s, site(i, camp[i][0], camp[i][1])) < 5.5)
      return ['Challenge the hill bandits', 'bandit-camp']
    let p = ports[i]
    if (dist(s, p.dock) < 7.7)
      return s.moor ? ['Send for your ship', 'sendShip'] : [boardFor(s, 'Set sail'), 'sail']
    if (i === 1 && dist(s, priest) < 3.6) return ['Speak with Bento', 'talk']
    if (dist(s, p.market) < 3.8 && s.alarm?.port !== s.port) return ['Visit the market', 'market']
    const other = call || this.street?.prompt(this) || load
    if (!other && wayUp(s)) return ['Climb to the roofs', 'ladder']
    const view = !other && nearSight(s)
    return view ? ['Look over ' + landmark(view.name), 'sight', view] : (other ?? null)
  }
  act() {
    if (this.s.room) return indoorPress(this, 'e')
    let s = this.s,
      a = this.action
    if (!a) {
      const to = target(s)
      this.notice(to.label + ' · ' + Math.round(dist(s, to)) + ' paces ' + towards(bearing(s, to)))
      return
    }
    let [, what, i] = a
    if (what.startsWith('wild-')) return actWild(this, what, i)
    if (what === 'port-cave') return enterPortCave(this, s.port)
    if (what === 'bandit-camp') return challengeBandits(this)
    if (what === 'sandbar') return this.emit('sandbar')
    if (what === 'anchor') return cargoToLand(s) ? this.emit('anchor') : dropAnchor(this)
    if (what === 'boardShip') return climbAboard(this)
    if (what === 'sendShip') return sendForShip(this)
    if (what === 'rescueLine') return castRescueLine(this)
    if (what === 'brace') return brace(this, a)
    if (what === 'right-stall') return rightStand(this)
    if (what === 'dock-catch') return dockPress(this, a)
    if (what === 'spill' || what === 'gather') return spillPress(this, a)
    if (what === 'herd') return herdPress(this, a)
    if (what === 'fine') return payWatch(this)
    if (what === 'castLoad' || what === 'pickLoad') return handleCargo(this, a)
    if (what === 'hailShip' || what === 'flotsam') return this.emit(what)
    if (what === 'bench') {
      this.atBench = this.atBench ? null : i
      this.benchSince = s.time
      return
    }
    if (what === 'ladder') {
      const { x, z, yaw } = wayUp(s)
      Object.assign(s, { x, z, yaw, heading: yaw })
      // One press goes all the way. The motion still reads the stick.
      if (startMove(this) && this.motion.kind === 'climb') this.motion.pull = true
      return
    }
    if (what === 'caller') return answerCall(this)
    if (what === 'sight' || what === 'portVisit') {
      if (s.goal === i?.goal || (what === 'portVisit' && s.goal === 'landmark')) s.goal = 'auto'
      if (what === 'sight') once(s, 'sight-' + i.name, 6, 'New sight')
      return this.emit(what, i)
    }
    if (what === 'takeTender') return takeTender(this, i)
    if (what === 'beachTender') return tenderPress(this, 'e')
    if (localId(s) >= 3) {
      const p = foreign(localId(s))
      if (what === 'workshop') return welcome(this, i)
      if (what === 'country') {
        this.settleStreet()
        s.country = !s.country
        if (!s.country) passGate(s)
        const exit = portPlan(s.port, s.country).places.find((q) => q.kind === 'pass')
        Object.assign(s, {
          x: exit.x,
          z: exit.z,
          y: 1.36,
          yaw: s.country ? Math.PI : 0,
          heading: s.country ? Math.PI : 0,
        })
        const next = Number(s.goal?.split('-')[2])
        if (s.country && !neighbour(s.port, next)?.country) s.goal = 'door-' + s.port + '-5'
        if (!s.country && (s.goal === 'town' || neighbour(s.port, next)?.country)) s.goal = 'market'
        this.stride = this.jumpCount = this.vertical = 0
      } else if (what === 'arrival') {
        Object.assign(s, {
          x: 0,
          z: -15,
          port: p.id,
          y: 1.36,
          heading: Math.PI,
          yaw: Math.PI,
          foreignSea: null,
          goal: s.arrivalGoal || 'market',
        })
        s.ship.from = p.id
        if (!s.visited.includes(p.id)) s.visited.push(p.id)
        landed(this)
      } else if (what === 'launch') {
        this.settleStreet()
        advanceStores(s)
        if (p.id === 8) s.ship.trade.surf = true
        Object.assign(s, {
          x: 0,
          z: -23,
          port: -1,
          y: 0,
          heading: 0,
          yaw: 0,
          foreignSea: p.id,
          goal: 'outward',
        })
        s.ship.from = p.id
      } else if (what === 'factor') {
        s.contact = i - 1
        const order = showSample(s, s.contact)
        if (order) {
          this.emit('save')
          this.notice(order.buyer + ' has seen the sample · +' + order.bonus + ' silver on sale')
        }
        return this.emit('factor')
      } else return this.emit(what)
      this.speed =
        this.vx =
        this.vz =
        this.boost =
        this.cool =
        this.heel =
        this.rudder =
        this.helm =
        this.lean =
        this.load =
        this.eased =
          0
      this.over = null
      this.easeHeld = false
      this.emit('travel', p.name)
      return this.emit('save')
    }
    switch (what) {
      case 'passages':
      case 'hail':
        return this.emit(what)
      case 'well':
        s.ship.water = capacity(s.ship)
        this.notice('Fresh water stowed')
        this.emit('save')
        return
      case 'lift':
      case 'toss':
        return this.street.lift(this)
      case 'door':
        return welcome(this, i)
      case 'sail': {
        this.settleStreet()
        advanceStores(s)
        const boarding = this.swimming
        resetWater(this)
        this.vx = this.vz = this.vertical = this.jumpCount = 0
        s.ship.from = s.port
        this.rudder = this.heel = this.helm = 0
        let p = ports[s.port]
        Object.assign(s, p.dock, {
          x: p.dock.x + (boarding ? berth(s) : 0),
          y: 0,
          port: -1,
          heading: p.sign > 0 ? Math.PI : 0,
        })
        s.yaw = s.heading
        this.speed = 1
        if (s.course || s.goal === 'returnPier') s.goal = s.course ? 'outward' : 'market'
        this.emit('travel', ports[s.ship.from].sub)
        break
      }
      case 'land': {
        let p = ports[i]
        Object.assign(s, pt(p.x, p.z + p.sign * (p.r + 1)), {
          port: i,
          heading: p.sign > 0 ? 0 : Math.PI,
          y: 1.24,
        })
        s.yaw = s.heading
        if (!s.visited.includes(i)) s.visited.push(i)
        this.emit('travel', p.name)
        landed(this)
        reachPort(this, i)
        break
      }
      case 'market':
        this.emit('market')
        break
      case 'talk':
        this.emit('talk')
        break
    }
    if (what === 'land' || what === 'sail') {
      this.vx = this.vz = this.grace = this.jumpBuffer = this.rollAim = this.dash = this.speed = 0
      this.vertical = 0
      this.roll = 0
      this.boost = 0
      this.cool = 0
      this.jumpCount = 0
      this.lean = this.load = this.eased = 0
      this.over = null
      this.easeHeld = false
    }
    this.emit('save')
  }
  // The strike button goes down and comes up again. A tap strikes, and a hold
  // does one of the moves in specials.js. Where neither fits, it is a plain press.
  pressStrike(aim = null) {
    const c = this.fight
    if (c ? c.finished || c.between || c.result : !mayStrike(this) || floored(this))
      return this.press('f', aim)
    this.idle = 0
    this.sitting = null
    this.windup = { time: 0, down: 0, aim }
  }
  letStrike(aim) {
    const w = this.windup,
      key = held(this)
    this.windup = null
    if (!w) return
    if (key) return begin(this, key) ? null : key
    if (!w.loading || w.down < 0.25) this.press('f', aim === undefined ? w.aim : aim)
  }
  press(key, aim) {
    if (this.atBench && key !== 'e') this.atBench = null
    if (this.s.life.over) return
    if (key === 't') {
      if (this.sitting) this.sitting = null
      else this.idle = Infinity
      return
    }
    this.idle = 0
    this.sitting = null
    if (this.s.life.wreck) {
      if (key === ' ' || key === 'shift') kickOff(this)
      if (key === 'e' && this.action) this.act()
      return
    }
    if (this.fight) return fightPress(this, key, aim)
    if (this.s.wild) return wildPress(this, key, aim, beginSwing)
    let s = this.s,
      sea = s.port < 0
    if (s.room) return indoorPress(this, key)
    if (this.motion) return controlMove(this, key)
    if (sea && key === 'c') return fireGun(this)
    if (sea && key === 'e' && ['hailShip', 'flotsam'].includes(this.action?.[1])) return this.act()
    if (s.skiff) return tenderPress(this, key)
    if (this.swimming) {
      if (key === ' ' || key === 'shift') kickOff(this)
      if (key === 'e' && this.action) return this.act()
      return
    }
    if (s.holding && (key === 'f' || key === 'r')) return dropCargo(this)
    if (key === 'e') return this.act()
    if (this.street?.held && ['f', 'r', 'shift'].includes(key)) return this.street.lift(this)
    if (sea) {
      if (key === 'r') return castLead(this)
      if (key === '1' || key === '2') return giveOrder(this, key)
      if (key === 'f') return changeTrim(this)
      // With a gust in the sail Space is for the sheet, not for a burst of speed.
      if (key === ' ' && (this.load > 0.3 || this.lean > 0.1 || this.over)) return
      if ((key === ' ' || key === 'shift') && this.cool <= 0) {
        this.boost = gustTime(s, 1.45)
        this.gustKick = Math.max(this.gustKick || 0, 0.72)
        this.emit('gust')
        const surf = surfing(s)
        this.cool =
          (surf ? 1.3 : 2.6) *
          gustRest(s) *
          (s.kit.coat === 'pilot' ? 0.65 : 1) *
          (orderOn(this, 'cook') || orderOn(this, 'purser') ? 1.35 : 1)
        const h = s.ship
        const wave = this.speed > 4 && h.mode !== 1 ? swell(s) : 0
        if (wave > 0.78) {
          if (!h.chain) h.savedCrest = false
          h.chain = Math.min(8, h.chain + 1)
          h.lastRide = s.time
          if (h.chain === 3) once(s, 'crest-' + h.trade.legs, 5, 'Rode three crests')
          if (h.chain === 5) once(s, 'crest5-' + h.trade.legs, 10, 'Rode five crests')
          this.boost += 0.42 + 0.12 * h.chain
          this.gustKick = Math.min(1.4, 0.75 + 0.1 * h.chain)
          this.cool *= 0.62
          this.emit('crest', h.chain)
          this.notice(
            h.chain >= 5
              ? 'Mastered the swell ×' + h.chain + ' · flying'
              : 'Caught the crest ×' + h.chain + ' · faster recharge',
          )
        } else if (wave >= 0.6 && h.chain && !h.savedCrest && gifted(s, 'swell')) {
          // One shoulder of the wave keeps the run alive. Only a crest gives the kick.
          h.savedCrest = true
          h.lastRide = s.time
          this.notice('Dewi held the swell ×' + h.chain + ' · catch the next crest')
        } else h.chain = 0
        if (surf) {
          this.boost += 0.8
          this.gustKick = Math.max(this.gustKick || 0, 1.05)
          this.notice('Running with the squall · extra gust')
        }
      }
      return
    }
    if (floored(this) && !this.swimming) return
    if (s.port >= 3 && (key === 'f' || key === 'r')) {
      if (key === 'f' && this.swing > 0 && this.swing < 0.19 && this.attack) {
        this.attack.queued = true
        this.attack.queuedAim = aim
      }
      if (key === 'f' && this.swing <= 0 && !this.roll) {
        if (aim?.prop) s.heading = aim.yaw
        beginSwing(this, aim)
      }
      if (key === 'r') {
        s.goal = 'outward'
        this.notice('The way back to the pier is marked')
      }
      return
    }
    if (key === ' ' && startMove(this)) return
    if (key === ' ' && this.grace > 0) this.jumpCount = 0
    if (key === ' ' && this.jumpCount >= jumps(s) && this.vertical < 0) {
      this.jumpBuffer = 0.132
      return
    }
    if (key === ' ' && this.jumpCount < jumps(s)) {
      this.grace = this.jumpBuffer = 0
      this.jumpCount++
      this.bound =
        this.jumpCount === 1 && this.sprint > 0.42 && this.speed > 6.45
          ? Math.sin(this.stride) > 0
            ? 1
            : -1
          : 0
      this.vertical = this.bound ? 9.28 : s.life.limp > 0 ? 6.7 : 8.65
      this.leapt = {
        kind: this.jumpCount > 1 ? 'flip' : this.bound ? 'bound' : this.speed > 2.6 ? 'run' : 'stand',
        t: s.time,
        n: (this.leapt?.n ?? 0) + 1,
      }
      this.skid = null
      this.emit('jump')
    }
    if (key === 'shift' && tuck(this)) return
    if (key === 'shift' && this.jumpCount && this.vertical < 0) {
      this.rollBuffer = 0.32
      return
    }
    if (key === 'shift' && this.cool <= 0) {
      this.rollAim = 1
      this.roll = ROLL
      this.rolled = {
        kind: this.sprint > 0.5 && this.speed > 7 ? 'dive' : 'tuck',
        side: Math.sin(this.stride) > 0 ? 1 : -1,
      }
      this.skid = this.landed = null
      this.cool = s.kit.feet === 'soft' ? 0.47 : 0.78
      this.emit('roll')
    }
    if (key === 'f' && this.swing > 0 && this.swing < 0.19 && this.attack) {
      this.attack.queued = true
      this.attack.queuedAim = aim
    }
    if (key === 'f' && this.swing <= 0 && !this.roll) {
      if (aim?.prop) s.heading = aim.yaw
      beginSwing(this, aim)
    }
  }
  get street() {
    const s = this.s
    if (s.port < 0 || s.port >= 3) return null
    if (this.local?.port !== s.port || this.local.room !== s.room) this.local = new Street(s)
    return this.local
  }
  tick(dt, input) {
    if (this.atBench) {
      this.idle = 0
      if (Math.hypot(input.x || 0, input.z || 0) > 0.12 || this.atBench !== (benchAt(this) ?? fieldAt(this)))
        this.atBench = null
    }
    if (this.s.life.over) return
    if (this.fallen) {
      if (this.s.life.health > 0) this.fallen = null
      else return collapse(this, dt)
    }
    if (this.s.holding && this.s.port < 0) dropCargo(this)
    if (this.s.life.wreck) {
      swimWreck(this, dt, input)
      if (!this.s.life.over) {
        trafficTick(this, dt)
        cargoTick(this, dt)
      }
      return
    }
    const walkX = this.s.x,
      walkZ = this.s.z
    this.stepGame(dt, input)
    const s = this.s
    if (s.life.over || s.life.wreck) return
    if (s.port >= 0) crossingTick(this, dt)
    const unloading = s.port >= 0 && skidTick(this, dt)
    if (s.port >= 0 || s.strays) herdTick(this, dt)
    livestockTick(this, dt)
    if (s.port >= 0) foliageTick(this)
    const moving = movers(this, (this.movingLoads ??= []))
    if (s.port >= 0 || s.topple) standTick(this, dt, moving)
    if (s.port >= 0 || s.spill || s.fallenLoad) carrierTick(this, dt, moving)
    cleanupTick(this, dt)
    breath(this, dt)
    if (!s.wild) {
      watchTick(this, dt)
      roadTick(this)
    }
    restTick(this, dt, input)
    anchorTick(this, dt)
    // The day goes on ashore, and quickly while you sit and watch it.
    if (s.port >= 0) {
      const incident = unloading || s.strays || s.spill || s.topple || (s.dockFall && !s.dockFall.result)
      const days = (dt / shoreDay) * (this.sitting && !incident ? 5 : 1)
      const event = nextEvent(s)
      const time = s.ship.day % 1
      s.ship.day += days
      if (
        event &&
        time + days + 1e-9 >= (event.hour - 8) / 24 &&
        !s.country &&
        !s.room &&
        !this.fight &&
        !s.wild &&
        !this.atBench &&
        !s.skiff
      ) {
        const q = quayDay(s)
        if (event.run) {
          const r = event.run
          const who = fieldJobs(s.port)[r.worker].name
          if (r.loss === 2 || (r.goods && r.worker === 1 && r.loss))
            this.notice(who + ' reached the market empty-handed')
          else
            this.notice(
              who +
                (r.loss ? ' saved half the ' : ' brought ') +
                r.produce +
                (r.goods
                  ? ' · ' + q.name + ' now ' + q.price + ' silver'
                  : q.provisions
                    ? ' · Cheaper ship’s stores'
                    : ' · Stores already spoken for'),
            )
        } else if (event.loading && q.stock)
          this.notice(q.merchant + ' is loading ' + q.name.toLowerCase() + ' at the quay')
        else if (event.hoist === 3 && q.loaded)
          this.notice(q.name + ' · ' + q.loaded + ' aboard, ' + q.stock + ' left for sale')
      }
    }
    if (s.port >= 0 || s.dockFall) dockTick(this, dt, moving)
    if (s.port >= 0) peopleContact(this, walkX, walkZ, dt)
    moodTick(this)
    if (s.life.over || s.room || s.wild || this.fight || s.ship.trade.crossing) return
    if (!s.country) trafficTick(this, dt)
    dolphinTick(this, dt, seaState(s))
    if (!s.life.wreck && !s.life.over) cargoTick(this, dt)
  }
  stepGame(dt, input) {
    if (this.s.ship.trade.crossing) return
    if (this.s.skiff) return driveTender(this, dt, input)
    if (
      (this.swimming || this.wading) &&
      (this.s.port < 0 || this.s.room || this.s.wild || this.fight || this.motion)
    )
      resetWater(this)
    if (this.fight) return fightTick(this, dt, input)
    if (this.s.wild) {
      wildTick(this, dt, this.attack?.special ? { ...input, x: 0, z: 0 } : input)
      actionStep(this, dt)
      return
    }
    if (this.s.room || this.s.port < 0 || this.motion) {
      if (this.attack) {
        this.attack = null
        this.swing = 0
        this.nextChain = 0
      }
      this.sprint = this.bound = 0
    }
    this.travel(dt, input)
    if (this.s.life.over || this.s.life.wreck) return
    actionStep(this, dt)
    if (localId(this.s) >= 3) return
    if (!this.motion) {
      if (this.s.room || (!this.swimming && this.s.port >= 0 && dist(this.s, ports[this.s.port]) < 29))
        this.street?.step(this, dt)
      else if (this.local?.held) this.local = null
    }
  }
  landRoll() {
    if (this.rollBuffer > 0.175) {
      this.dash = 1.02
      this.emit('whoosh')
      this.notice('Clean landing · quick stride')
    }
    this.jumpBuffer = 0
    this.rollBuffer = this.landing = 0
    this.roll = ROLL
    this.rolled = { kind: 'land', side: Math.sin(this.stride) > 0 ? 1 : -1 }
    this.cool = 0.72
    this.emit('roll')
  }
  travel(dt, input) {
    let s = this.s
    s.time += dt
    slowSky(s, dt)
    if (s.ship.trade.arrival?.rival) quayWatch(this, dt)
    if (s.room) return stepInside(this, dt, input)
    this.releaseWall = Math.max(0, (this.releaseWall || 0) - dt)
    this.kickoff = Math.max(0, this.kickoff - dt)
    this.rollBuffer = Math.max(0, this.rollBuffer - dt)
    this.hit = Math.max(0, this.hit - dt * 2.35)
    this.hitLock = Math.max(0, this.hitLock - dt)
    this.landing = Math.max(0, this.landing - dt * 3)
    this.dash = Math.max(0, this.dash - dt)
    this.grace = Math.max(0, this.grace - dt)
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt)
    if (this.motion) {
      this.vx = this.vz = 0
      return advance(this, dt, input)
    }
    this.gustKick = Math.max(0, (this.gustKick || 0) - dt * 1.45)
    for (let key of ['cool', 'swing', 'roll', 'boost', 'fear']) this[key] = Math.max(0, this[key] - dt)
    let { x, z, slow } = input,
      mag = Math.min(1, Math.hypot(x, z))
    if (s.port < 0) {
      const beforeX = s.x,
        beforeZ = s.z
      if (!sailing(this, dt, x, z, !!input?.ease)) return
      const port = regionOf(s)
      const room = passing(hullOf(s).beam)
      if (hitsLighter(port, s.x, s.z, beforeX, beforeZ, room)) {
        // A glancing contact slides the larger vessel along the gunwale.
        // A square hit deflects seaward so a cross-pier course stays navigable.
        const boat = workBoat(port)
        const direction = port === 1 || port === 2 ? 1 : -1
        const step = Math.hypot(s.x - beforeX, s.z - beforeZ)
        const z = Math.max(0, direction * (beforeZ - boat.z) - 1.53)
        const along = Math.min(1, z / room)
        s.x = beforeX - Math.sign(beforeX - boat.x) * step * along
        s.z = beforeZ + direction * step * Math.sqrt(1 - along * along)
      }
      const vx = (s.x - beforeX) / dt,
        vz = (s.z - beforeZ) / dt
      if (s.foreignSea >= 3) {
        const p = portPlan(s.foreignSea)
        s.x = clamp(s.x, -300, 300)
        const shoal = Math.min(-17, p.edge(s.x) - 3.6)
        const touching = s.z > shoal || p.distance(s.x, s.z) > -3
        s.z = clamp(s.z, -293, shoal)
        if (p.distance(s.x, s.z) > -3) {
          if (p.distance(beforeX, s.z) <= -3) s.x = beforeX
          else if (p.distance(s.x, beforeZ) <= -3) s.z = beforeZ
          else {
            s.x = beforeX
            s.z = beforeZ
          }
        }
        if (touching)
          fetchUp(this, 'sand', ...seawardOf(s.foreignSea, s.x, s.z), vx, vz, dt, atLanding(s, s.foreignSea))
        if (!s.life.wreck) roadstead(this, dt, vx, vz)
        return
      }
      const off = pushToSea(s)
      if (off) fetchUp(this, 'sand', ...off, vx, vz, dt, atLanding(s, port))
      if (s.life.wreck) return
      roadstead(this, dt, vx, vz)
      if (s.life.wreck) return
      currents.forEach((p, i) => {
        if (dist(p, s) < 2.7 && !s.gusts.includes(i)) {
          s.gusts.push(i)
          this.boost = gustTime(s, 1.7)
          this.gustKick = Math.max(this.gustKick || 0, 0.95)
          this.emit('gust')
          this.cool = 0
          this.emit('chime')
          this.notice('Fair wind · gust recharged')
        }
      })
    } else {
      const legs = recovery(this, dt)
      if (legs < 0.05) mag = 0
      const limping = s.life.limp > 0 && !this.swimming
      let a = s.yaw + Math.atan2(x, z)
      const slipping = skidding(this, dt, mag, a)
      if (slipping) a = s.heading
      else if (s.holding || this.local?.carried)
        s.heading += wrap(s.yaw - s.heading) * (1 - Math.exp(-dt * 22))
      else if (this.attack?.special) a = s.heading
      else if (mag && !this.roll && this.attack && !this.attack.aim?.prop && this.attack.phase < 0.18)
        s.heading += wrap(a - s.heading) * (1 - Math.exp(-dt * 45))
      else if (mag && !this.roll && (!this.swing || this.swing < 0.094))
        s.heading += wrap(a - s.heading) * (1 - Math.exp(-dt * 21))
      if (this.roll) {
        if (this.rollAim && mag > 0.1) s.heading = a
        else if (mag > 0.1 && this.roll > 0.17) s.heading += clamp(wrap(a - s.heading), -dt * 2.3, dt * 2.3)
        this.rollAim = 0
        a = s.heading
      }
      this.creep = !!slow
      if (s.time < this.stumbleUntil) mag *= Math.max(0, 1 - (this.stumbleUntil - s.time) * 4)
      const fast = !slow && !this.roll && !limping && (this.bound || (input.sprint && mag > 0.27))
      this.sprint += ((fast ? 1 : 0) - this.sprint) * (1 - Math.exp(-dt * (fast ? 13 : 18)))
      const flow =
        this.chainUntil > s.time && this.roofChain >= 2 ? 1 + Math.min(0.18, 0.05 * (this.roofChain - 1)) : 1
      const pace = slow
        ? 2.35
        : (6.3 + 3.82 * this.sprint) * skillPace(s) * flow * (s.kit.feet === 'runner' ? 1.18 : 1)
      this.speed = this.roll
        ? s.kit.head === 'scarf'
          ? 12.6
          : 9.3
        : mag *
          (limping ? Math.min(pace, 3.1) : pace) *
          legs *
          (1 - 0.5 * this.hit) *
          (this.swing > 0.24 ? 0.4 : 1) *
          (this.windup?.time > 0.14 ? 0.45 : 1)
      if (this.attack?.special) this.speed = this.lunge || 0
      if (s.holding) {
        this.speed *= s.holding === 'keg' ? 0.72 : 0.92
        if (this.roll) dropCargo(this)
      }
      if (this.swimming) {
        this.speed = swimSpeed(this, mag, input)
        if (!mag) a = s.heading
      } else if (!this.jumpCount) this.speed *= 1 - 0.53 * this.wading
      if (this.kickoff > 0) {
        this.speed = 7.6
        a = s.heading = this.launchYaw ?? s.heading
      }
      const ox = s.x,
        oz = s.z
      // Catch the first input quickly. Keep a little of the takeoff velocity in the air.
      const direct = this.roll || this.kickoff || this.attack?.special
      const desired = this.speed * (direct ? 1 : 1 + 0.38 * this.dash)
      const pull = this.swimming
        ? 1 - Math.exp(-dt * (mag || this.kick ? 9 : 4.7))
        : direct
          ? 1
          : 1 -
            Math.exp(
              -dt *
                (this.jumpCount
                  ? this.air?.style
                    ? 0.6
                    : this.bound
                      ? mag
                        ? 8
                        : 2
                      : mag
                        ? 15
                        : 6
                  : pickup(this, desired)),
            )
      if (!slipping) {
        this.vx += (Math.sin(a) * desired - this.vx) * pull
        this.vz += (-Math.cos(a) * desired - this.vz) * pull
      }
      if (!mag && !direct && Math.hypot(this.vx, this.vz) < 0.055) this.vx = this.vz = 0
      let nx = s.x + this.vx * dt,
        nz = s.z + this.vz * dt
      if (quayObstacle(s, nx, s.z)) nx = s.x
      if (quayObstacle(s, nx, nz)) nz = s.z
      if (s.port >= 3) {
        const step = (x, z) =>
          canStep(s, x, z) ||
          (!s.country &&
            (portPlan(s.port).strand(x, z) != null ||
              (this.jumpCount && portPlan(s.port).distance(x, z) < 1.1)))
        if (step(nx, s.z)) s.x = nx
        if (step(s.x, nz)) s.z = nz
      } else if (canStep(s, nx, s.z) || waterStep(this, nx, s.z)) s.x = nx
      if (s.port < 3 && (canStep(s, s.x, nz) || waterStep(this, s.x, nz))) s.z = nz
      const attempted = Math.hypot(this.vx, this.vz)
      const rejectedX = s.x === ox ? -this.vx : 0,
        rejectedZ = s.z === oz ? -this.vz : 0
      const wall = !this.swimming && clearOf(s, ox, oz)
      const lost = Math.hypot(rejectedX, rejectedZ)
      const normalX = wall ? wall.x : lost ? rejectedX / lost : 0,
        normalZ = wall ? wall.z : lost ? rejectedZ / lost : 0
      const approachSpeed = wall ? -(normalX * this.vx + normalZ * this.vz) : lost
      const plantForce = this.swimming ? undefined : plantContact(this, ox, oz, dt)
      if (wall) {
        // Keep the part of the stride that runs along the face.
        const into = Math.min(0, this.vx * wall.x + this.vz * wall.z)
        this.vx -= wall.x * into
        this.vz -= wall.z * into
      }
      const moved = Math.hypot(s.x - ox, s.z - oz)
      const blocked = attempted > 1 && moved < attempted * dt * 0.61 && !this.jumpCount
      if (s.x === ox) this.vx = 0
      if (s.z === oz) this.vz = 0
      if (
        blocked &&
        input.sprint &&
        !this.releaseWall &&
        !this.roll &&
        !this.wading &&
        approach(s) &&
        startMove(this)
      )
        return
      if ((wall || lost) && !this.jumpCount && !this.swimming && !this.wading) {
        const point =
          wall?.point ??
          (approachSpeed > 1.35 && solidsAt(s)?.strike(s.x, s.y + 0.74, s.z, -normalX, 0, -normalZ, 0.57))
        const knock =
          plantForce ??
          bodyContact(this, point, normalX, normalZ, approachSpeed, substance(wall?.tag ?? point?.tag))
        if (knock > 0.48) {
          this.vx += normalX * knock * 1.85
          this.vz += normalZ * knock * 1.85
        }
      }
      if (blocked && !this.wading && !this.blocked && this.speed > 4 && this.hitLock <= 0) {
        this.hit = 1
        this.dash = 0
        this.hitLock = 0.76
        this.roll = 0
        this.hitSide = Math.sign(Math.cos(a) * (nx - s.x) + Math.sin(a) * (nz - s.z)) || 1
      }
      this.blocked = blocked
      this.speed = moved / dt
      if (this.jumpCount && this.vertical < 0 && (mag > 0.25 || input.sprint) && catchLedge(this)) return
      this.vertical -= 22 * dt
      s.y += this.vertical * dt
      let y = ground(s)
      if (!this.jumpCount && s.y > y && s.y - y < 0.7 && y > 3 && surfaceAt(s.port, s.x, s.z, s.country))
        s.y = y
      if (y < 0) y = Math.max(y, bed(s))
      if (
        s.port >= 3 &&
        !s.country &&
        y === 1.36 &&
        !portPlan(s.port).free(s.x, s.z) &&
        portPlan(s.port).distance(s.x, s.z) < 1.1
      ) {
        y = -4
        if (s.y < -0.45) {
          const speed = -this.vertical
          const depth = waterAt(s)
          plunge(this)
          this.struck = null
          if (speed > 4.6) enter(this, speed, depth)
          return
        }
      }
      if (!this.swimming && !this.jumpCount && this.vertical <= 0 && y < 1.25 && s.y - y < 0.22) s.y = y
      const floating = s.port < 3 && immersion(this, dt, y)
      if (this.struck) {
        const { speed, depth } = this.struck
        this.struck = null
        if (depth > 0.94) enter(this, speed, depth)
        if (this.fallen) return
      }
      if (!floating) {
        if (s.y <= y) {
          if (!this.wading && this.vertical < -7 && this.bound) burst(this, { ...s, y: y + 0.04 }, 'dust')
          if (!this.wading && this.vertical < -5) {
            this.landing = Math.min(1, -this.vertical / 13)
            this.emit('land')
          }
          const buffered = this.rollBuffer > 0 && this.vertical < -6 && this.cool <= 0
          s.y = y
          fall(this, -this.vertical, buffered)
          if (s.life.over || this.fallen) return
          if (buffered) this.landRoll()
          this.vertical = 0
          s.y = y
          if (
            this.jumpCount &&
            y > 0.5 &&
            y <= 3.05 &&
            !this.swimming &&
            !this.wading &&
            !canStep(s, s.x, s.z)
          ) {
            const ok = (tx, tz) =>
              s.port >= 3 ? portPlan(s.port, s.country).free(tx, tz) : walkable(s.port, tx, tz, s.y)
            eject: for (let r = 0.2; r <= 2.0; r += 0.2)
              for (let j = 0; j < 16; j++) {
                const tx = s.x + Math.cos((j * Math.PI) / 8) * r,
                  tz = s.z + Math.sin((j * Math.PI) / 8) * r
                if (ok(tx, tz)) {
                  s.x = tx
                  s.z = tz
                  s.y = ground(s)
                  break eject
                }
              }
          }
          if (this.jumpCount && y > 4.7) {
            const roof = surfaceAt(s.port, s.x, s.z, s.country)
            if (roof && roof.y === y) visitRoof(this, roof.r)
          }
          this.jumpCount = this.grace = this.bound = 0
          if (this.jumpBuffer > 0 && !this.roll) {
            this.jumpBuffer = 0
            this.bound = this.sprint > 0.5 && this.speed > 6.45 ? (Math.sin(this.stride) > 0 ? 1 : -1) : 0
            this.vertical = this.bound ? 9.28 : 8.65
            this.jumpCount = 1
            this.leapt = { kind: this.bound ? 'bound' : 'run', t: s.time, n: (this.leapt?.n ?? 0) + 1 }
            this.emit('jump')
          }
        } else if (this.vertical < 0) {
          if (!this.jumpCount) this.grace = 0.105
          this.jumpCount = Math.max(1, this.jumpCount)
        }
        if (!this.jumpCount && !this.roll && this.speed > 0) {
          const oldStep = Math.floor(this.stride / Math.PI)
          this.stride += (Math.PI * moved) / stepLength(this.speed)
          if (Math.floor(this.stride / Math.PI) !== oldStep) {
            if (s.port >= 3) this.emit('step')
            else strideContact(this)
          }
        }
      }
      airborne(this, dt, mag)
      balance(this, dt)
    }
  }
}
