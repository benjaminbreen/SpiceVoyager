import { slowSky } from './squalls.js'
import { climbUp, unseen } from './outlook.js'
import { shoreDay } from './daylight.js'
import { vouch, regard, landmark } from './goodname.js'
import { nearSight } from './leads.js'
import { callAction, answerCall, handOver, parcelOf, parcelTick, restTick, moodTick } from './manners.js'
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
} from './shipping.js'
import { vitality, breath, swimWreck, plunge } from './survival.js'
import { airborne, tuck, fall, enter, collapse, recovery, floored, waterAt } from './drop.js'
import { skidding, balance, pickup, ROLL } from './footwork.js'
import { stepLength } from './gait.js'
import { wayUp, toRoof, quayAction, hitsLighter, quayObstacle, workBoat } from './quay.js'
import { tenderAction, tenderPress, takeTender, driveTender } from './smallboats.js'
import { neighbour } from './neighbours.js'
import { foreign, localId } from './gazetteer.js'
import { portPlan, spotAt } from './portPlan.js'
import { showSample, taskMarker, settleMarker, taskLabel } from './trade.js'
import { advanceStores } from './commerce.js'
import { castLead, lighterOffer, quayWatch } from './landfall.js'
import { ensureTrade, landed, offshore, roadstead, location, traffic, outposts } from './trade.js'
import { regionOf } from './coasts.js'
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
import { startFight, fightPress, fightTick } from './combat.js'
import { actionStep, beginSwing, burst } from './action.js'
import { kiteInput, kitePress, kiteLanded } from './kites.js'
import {
  caveAction,
  caveNames,
  cavePress,
  caveTick,
  descend,
  migrateExpedition,
  mouth,
  restoreCave,
} from './caves.js'
import { capacity, manifest, swell, sailing, changeTrim, checkMark, reachPort } from './passage.js'
import { lodge, inns, provisionsAt, chores, site } from './coasts.js'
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
import { bank, pushToSea, landHeight } from './coasts.js'
import { fieldAction, progress, gather, grapple, landing } from './field.js'
import { Street } from './physics.js'
import { welcome, roomAction, indoorPress, stepInside } from './work.js'
import { nearestDoor, surfing } from './world.js'
import { orderOn, giveOrder } from './orders.js'
import { strike } from './exchange.js'
import { label } from './lots.js'
import {
  steps,
  stepAt,
  runGate,
  vanes,
  solved,
  allSold,
  currents,
  ports,
  pt,
  clamp,
  dist,
  walkable,
  floor,
  pearls,
  pearlHeight,
  scales,
  tracks,
  goat,
  priest,
  whale,
  waves,
  price,
  qualifies,
  has,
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
    if (save.skiff && save.skiff.hull == null) {
      const { home, arm, skill, hp, max } = tenderPapers(save, save.skiff)
      Object.assign(save.skiff, { flag: home, arm, skill, hull: hp, maxHull: max })
    }
    save.kit ??= { coat: 'home', feet: 'boots', item: 'none', head: 'hair' }
    save.kit.head ??= 'hair'
    this.hit = this.landing = this.hitLock = this.kickoff = this.rollBuffer = 0
    this.motion = null
    this.vx = this.vz = this.grace = this.jumpBuffer = this.dash = this.rollAim = 0
    // The larger houses can cover an old save point. Keep progress and move to the nearest clear spot.
    if (
      !save.life.wreck &&
      save.port >= 0 &&
      save.port < 3 &&
      !save.room &&
      !save.trial &&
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
    save.weighed ??= save.opened || save.hit === 3
    save.mass ??= 2 + (save.seed % 5)
    save.weight ??= save.weighed ? save.mass : 0
    save.catches ??= []
    save.visits ??= []
    save.notes ??= []
    save.work ??= [0, 0, 0]
    save.deliveries ??= 0
    save.bestDive ??= 0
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
    this.cool = 0
    this.reel = null
    this.feet = 0
    this.sneak = 0
    this.fear = 0
    if (localId(save) < 3) restoreWater(this)
    else {
      resetWater(this)
      portPlan(localId(save))
    }
    if (save.life.wreck) {
      this.swimming = true
      this.wading = 1
    }
    migrateExpedition(save)
    if (save.below) restoreCave(this)
  }
  reportAssault(p) {
    reportAssault(this, p)
  }
  // A short performance over whatever else the body is doing.
  emote(name, seconds) {
    this.emotion = { name, at: this.s.time, until: this.s.time + seconds }
  }
  notice(text) {
    this.emit('notice', text)
  }
  get range() {
    return (this.s.id === 2 ? 17 : 13.5) + (this.s.kit.item === 'coil' ? 4 : 0)
  }
  get wildRing() {
    return localId(this.s) < 3 && !this.swimming && !this.reel && grapple(this.s)
  }
  get canHook() {
    if (this.swimming || localId(this.s) >= 3) return false
    if (this.wildRing) return true
    let s = this.s
    return (
      !s.room &&
      !s.trial &&
      s.port >= 0 &&
      (s.port !== 0 || s.weighed) &&
      (s.botica || s.port !== 1 || solved(s)) &&
      dist(s, ports[s.port].tower) < this.range &&
      dist(s, ports[s.port].tower) > 3.12 &&
      !this.reel
    )
  }
  // Now and then a find is heavy enough to keep apart from the common run.
  // The word comes a moment late so the ordinary message for the find is read first.
  strike(key) {
    const lot = strike(this.s, key, this.s.port >= 0 ? ports[this.s.port].name : 'sea')
    if (lot) {
      const text = 'A great piece · ' + label(lot).toLowerCase() + ' · kept apart · show it to a dealer'
      setTimeout(() => this.notice(text), 2600).unref?.()
      this.emit('save')
    }
    return lot
  }
  reward(key) {
    let s = this.s
    s.bag[key] = (s.bag[key] || 0) + 1
    this.strike(key)
    if (s.goal === key) s.goal = 'auto'
    this.emit('burst', key)
    this.emit('save')
  }
  get action() {
    if (this.s.life.over || this.s.life.wreck) return null
    if (this.kites || this.fight || this.motion) return null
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
      if (register(s).salvage.some((o) => dist(s, o) < 5.6)) return ['Survivors and cargo', 'flotsam']
      const landing = s.skiff
        ? tenderAction(s)
        : s.foreignSea >= 3
          ? Math.hypot(s.x, s.z + 22) < 15
          : bank(regionOf(s), s.x, s.z) > -5.1
      const ship = !landing && !s.ship.run && nearestShip(s, 16)
      if (ship) return ['Hail ' + ship.name, 'hailShip']
    }
    if (
      !this.jumpCount &&
      !this.reel &&
      !this.local?.held &&
      !this.street?.held &&
      !this.swimming &&
      !this.dive
    ) {
      const work = quayAction(this.s)
      if (work) return work
      if (toRoof(this.s)) return ['Climb to the roofs', 'ladder']
    }
    // Both hands are on the bundle.
    const burden = parcelOf(this.s)
    const load = burden ? null : cargoAction(this)
    const call = !this.jumpCount && !this.swimming && callAction(this.s)
    if (call && call[1] === 'parcel') return call
    if (underfoot(this.s)) return load ?? null
    if (
      load &&
      (this.s.port >= 3 || dist(this.s, site(this.s.port, 174, 11)) > 1.95) &&
      dist(this.s, load[2]) < 1.18 &&
      // Beside a beached boat, boarding comes before a stone underfoot.
      !(this.s.moor && dist(this.s, this.s.moor.beach) < 1.6) &&
      Math.cos(bearing(this.s, load[2]) - this.s.heading) > 0.6
    )
      return load
    let s = this.s,
      i = s.port
    if (!this.jumpCount && !this.reel && !this.local?.held) {
      const boat = tenderAction(s)
      if (boat || s.skiff) return boat
    }
    if (localId(s) >= 3) {
      const p = foreign(localId(s))
      if (i < 0) {
        if (offshore(s) && !s.ship.trade.approach) return ['Plot an ocean passage', 'passages']
        if (Math.hypot(s.x, s.z + 22) < 15) return ['Land at ' + p.name, 'arrival']
        return null
      }
      if (s.room) return roomAction(s)
      if (this.jumpCount) return null
      const q = spotAt(i, s.x, s.z, s.country, s.time)
      if (q?.kind === 'pass') return [q.label, 'country']
      if (q?.kind === 'house') return ['Enter ' + q.label, 'workshop', q.id]
      if (q?.kind === 'walker')
        return ['Talk to ' + q.label + ' · ' + neighbour(i, q.id).craft, 'factor', q.id + 1]
      if (!q) {
        if (call) return call
        if (wayUp(s) && !burden) return ['Climb to the roofs', 'ladder']
        const view = nearSight(s)
        return view ? ['Look over ' + landmark(view.name), 'sight', view] : (load ?? null)
      }
      if (q.n === 4) return [i === 8 ? 'Take the surf boat' : 'Board your boat', 'launch']
      if (q.n === 3) return ['Visit ' + p.landmark, 'portVisit']
      if (q.n === 0) return [q.label + ' · trade', 'market']
      return ['Speak with ' + p.contacts[q.n][0], 'factor', q.n]
    }
    if (this.swimming) return nearBoat(s) < 1.75 ? ['Climb aboard', 'sail'] : null
    if (s.below) return caveAction(this)
    if (this.dive) return null
    if (s.room) return roomAction(s)
    if (this.reel || s.trial) return null
    if (this.street?.held) return this.street.prompt(this)
    const item = i >= 0 && taskMarker(s)
    if (item && dist(s, item) < 2.25) return [taskLabel(s, item), 'shoreWork']
    if (i >= 0 && location(s)) return [location(s).name, 'station']
    if (i >= 0 && !this.jumpCount && dist(s, mouth(i)) < 2.17)
      return ['Join the ' + caveNames[i].slice(4), 'descend']
    const field = fieldAction(this)
    if (field) return field
    const door = nearestDoor(s)
    if (door && dist(s, door) < 1.64) return ['Enter ' + door.title, 'door', door.id]
    if (i < 0) {
      if (s.trail === 4 && !has(s, 'ambergris') && dist(s, waves[4]) < 6)
        return ['Scoop up ambergris', 'ambergris']
      const area = regionOf(s)
      if (!s.ship.run && !s.ship.trade.approach) {
        if (offshore(s)) return ['Plot an ocean passage', 'passages']
        if (area < 2 && dist(s, traffic(area, s.time)) < 10) return ['Hail the supply boat', 'hail']
      }
      let land = bank(area, s.x, s.z) > -5.1 ? area : -1
      if (land >= 0 && s.ship.trade.approach && dist(s, ports[area]) > 32) land = -1
      if (land >= 0) {
        const q = dist(s, ports[land]) < 34 ? null : outposts[land].find((q) => dist(s, q) < 87)
        return ['Land at ' + (q?.name ?? ports[land].name), 'land', land]
      }
      return null
    }
    if (dist(s, site(i, 174, 11)) < 1.95 && s.ship.water < capacity(s.ship))
      return ['Fill the jars at the well', 'well']
    if (s.ship.jobs?.[i] !== s.ship.runs && dist(s, provisionsAt(i)) < 2.6) return [chores[i], 'supply']
    if (dist(s, lodge(i)) < 3.5) return ['Visit ' + inns[i], 'court']
    let p = ports[i]
    if (s.moor && dist(s, s.moor.beach) < 3.6) return ['Board from the beach', 'sail']
    if (dist(s, p.dock) < 7.7) return ['Set sail', 'sail']
    if (dist(s, p.market) < 3.8) return ['Visit the market', 'market']
    if (i === 0 && !s.weighed && dist(s, scales) < (s.id === 2 ? 4.6 : 3.35))
      return ['Lock the balance', 'weigh']
    if (i === 0 && dist(s, p.tower) < 2.8 && !s.opened) return ['Open spice chest', 'cinnamon']
    if (i === 1 && (s.botica || s.bourse || !has(s, 'bark'))) {
      if (dist(s, priest) < 3.2) return ['Talk to Bento', 'priest']
      if (dist(s, p.tower) < 2.8 && s.asked && solved(s) && !s.letter) return ['Take the letter', 'letter']
    }
    if (i === 2 && !has(s, 'bezoar')) {
      if (s.hunt < 3 && dist(s, tracks[s.hunt]) < 2.9) return ['Inspect tracks', 'track']
      if (
        s.hunt === 3 &&
        !this.fear &&
        !(this.herd.tracked && s.time - this.herd.tracked.when < (this.herd.tracked.health ? 3 : 14)) &&
        dist(s, goat) < 4.8
      )
        return [this.sneak < 0.65 ? 'Stay still…' : 'Complete the hunt', 'hunt']
    }
    const other = call || (burden ? null : this.street?.prompt(this)) || load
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
    if (what === 'sandbar') return this.emit('sandbar')
    if (what === 'rescueLine') return castRescueLine(this)
    if (what === 'fine') return payWatch(this)
    if (what === 'castLoad' || what === 'pickLoad') return handleCargo(this, a)
    if (what === 'hailShip' || what === 'flotsam') return this.emit(what)
    if (what === 'quay') return this.emit('quay')
    if (what === 'ladder') {
      const { x, z, yaw } = wayUp(s)
      Object.assign(s, { x, z, yaw, heading: yaw })
      // One press goes all the way. The motion still reads the stick.
      if (startMove(this) && this.motion.kind === 'climb') this.motion.pull = true
      return
    }
    if (what === 'caller') return answerCall(this)
    if (what === 'parcel') return handOver(this)
    if (what === 'sight' || what === 'portVisit') {
      const r = regard(s),
        key = i?.key ?? s.port + '-home'
      // The first climb in each visit has something to find before the seal.
      this.outlook = what === 'sight' && unseen(s, key) ? climbUp(s, i) : null
      if (this.outlook) return this.emit(what, i)
      if (!r.seen.includes(key)) r.seen.push(key)
      vouch(s, 'sight')
      if (s.goal === i?.goal || (what === 'portVisit' && s.goal === 'landmark')) s.goal = 'auto'
      this.emit('save')
      return this.emit(what, i)
    }
    if (what === 'takeTender') return takeTender(this, i)
    if (what === 'beachTender') return tenderPress(this, 'e')
    if (localId(s) >= 3) {
      const p = foreign(localId(s))
      if (what === 'workshop') return welcome(this, i)
      if (what === 'country') {
        s.country = !s.country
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
        advanceStores(s)
        if (p.id === 8 && s.openVoyage) s.ship.trade.surf = true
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
      this.speed = this.vx = this.vz = this.boost = this.cool = this.heel = this.rudder = 0
      this.emit('travel', p.name)
      return this.emit('save')
    }
    switch (what) {
      case 'shoreWork':
        return settleMarker(this)
      case 'station':
      case 'passages':
      case 'hail':
        return this.emit(what)
      case 'descend':
        return descend(this)
      case 'cave':
        return cavePress(this, 'e')
      case 'well':
        s.ship.water = capacity(s.ship)
        this.notice('Fresh water stowed')
        this.emit('save')
        return
      case 'supply':
        s.ship.jobs ??= {}
        s.ship.jobs[s.port] = s.ship.runs
        s.ship.food = 100
        s.coins += 18
        s.earned += 18
        s.goal = 'inn' + s.port
        vouch(s, 'stores')
        this.notice(
          ['Salt fish packed', 'Rice sacks loaded', 'Caravan stores loaded'][s.port] + ' · 18 silver',
        )
        this.emit('silver')
        this.emit('save')
        this.finish()
        return
      case 'court':
        return this.emit('court')
      case 'survey':
        s.survey ??= []
        s.survey.push(s.port)
        s.coins += 45
        s.earned += 45
        s.goal = 'market'
        this.reward('pearl')
        this.notice('Route chest · 45 silver and a pearl')
        this.finish()
        return
      case 'trek':
        if (s.hikes?.[s.port] === 1) return startFight(this)
        return progress(this)
      case 'seal':
        return this.notice('A shepherd’s crook · seek the fire on the trail')
      case 'lift':
      case 'throw':
      case 'toss':
        return this.street.lift(this)
      case 'door':
        return welcome(this, i)
      case 'sail': {
        advanceStores(s)
        const boarding = this.swimming
        resetWater(this)
        this.vx = this.vz = this.vertical = this.jumpCount = 0
        s.ship.from = s.port
        if (s.goal?.startsWith('job')) s.goal = 'inn' + s.port
        this.rudder = this.heel = 0
        let p = ports[s.port]
        const offBeach = !!s.moor
        if (s.moor && (boarding || dist(s, s.moor.beach) < 3.6)) {
          Object.assign(s, {
            x: s.moor.x,
            z: s.moor.z,
            y: 0,
            port: -1,
            heading: s.moor.beach.heading + Math.PI,
          })
        } else
          Object.assign(s, p.dock, {
            x: p.dock.x + (boarding ? 3.86 : 0),
            y: 0,
            port: -1,
            heading: p.sign > 0 ? Math.PI : 0,
          })
        s.moor = null
        s.yaw = s.heading
        if (s.goal === 'market' && !offBeach && !s.ship.trade.lots.length) s.goal = 'auto'
        this.speed = 1
        if (s.goal === 'returnPier') s.goal = 'market'
        this.emit('travel', ports[s.ship.from].sub)
        break
      }
      case 'land': {
        let p = ports[i]
        const beach = landing(s, i)
        if (!beach && dist(s, p) >= 34) return this.notice('Find a sandy landing')
        if (beach) {
          s.moor = { x: s.x, z: s.z, beach }
          Object.assign(s, beach, { port: i })
        } else
          Object.assign(s, pt(p.x, p.z + p.sign * (p.r + 1)), {
            port: i,
            heading: p.sign > 0 ? 0 : Math.PI,
            y: 1.24,
          })
        s.yaw = s.heading
        if (!s.visited.includes(i)) s.visited.push(i)
        this.emit('travel', p.name)
        landed(this)

        if (beach && s.goal !== 'anchorage') {
          const q = outposts[i].find((q) => dist(s, q) < 95)
          if (q) {
            s.ship.trade.stop = q.j + 1
            s.goal = 'anchorage'
          }
        }
        reachPort(this, i)
        if (s.ship.receipt) this.emit('receipt')
        else this.finish()
        break
      }
      case 'market':
        this.emit('market')
        break
      case 'weigh':
        if (s.mass !== s.weight) {
          this.notice(
            s.weight < s.mass
              ? 'Too light · tap F to slide the weight'
              : 'Too heavy · slide past the end to reset',
          )
          break
        }
        s.weighed = true
        this.emit('burst', 'weight')
        this.emit('save')
        this.notice('Hoist released · press R to swing up')
        break
      case 'cinnamon':
        if (s.weighed) {
          s.opened = true
          this.reward('cinnamon')
        } else this.notice('Balance the cinnamon at the scales first.')
        break
      case 'ambergris':
        this.reward('ambergris')
        break
      case 'priest':
        this.emit('talk')
        break
      case 'letter':
        s.letter = true
        this.notice('A seal from Bahia · bring it to Bento')
        this.emit('chime')
        break
      case 'track':
        s.hunt++
        this.emit('chime')
        this.notice(
          [
            '',
            'Fresh tracks along the ridge',
            'A tuft of hair · grapple to the high rocks',
            'Wild goat ahead · hold C to creep or stop at a distance',
          ][s.hunt],
        )
        break
      case 'hunt':
        if (this.sneak >= 0.65) {
          this.reward('bezoar')
          this.emit('goat')
        }
        break
    }
    if (what === 'land' || what === 'sail') {
      this.vx = this.vz = this.grace = this.jumpBuffer = this.rollAim = this.dash = this.speed = 0
      this.vertical = 0
      this.roll = 0
      this.boost = 0
      this.cool = 0
      this.jumpCount = 0
    }
    this.emit('save')
  }
  talk() {
    let s = this.s
    if (s.port !== 1 || dist(s, priest) > 3.2 || has(s, 'bark')) return
    s.asked = true
    if (s.letter) this.reward('bark')
    else this.notice('Strike the brass mirrors · east, then north')
    this.emit('save')
  }
  sell(k) {
    let s = this.s
    if (!s.bag[k] || s.port < 0) return
    let value = price(s, k) * s.bag[k]
    s.earned += value
    s.coins += value
    s.sold[k] = (s.sold[k] || 0) + s.bag[k]
    delete s.bag[k]
    if (s.goal === 'market') s.goal = 'auto'
    this.emit('chime')
    this.emit('save')
  }
  finish() {
    if (this.s.botica) return false
    if (allSold(this.s) && !this.s.record) {
      this.s.record = this.s.time
      this.s.done = true
      this.emit('record')
      this.emit('save')
      return true
    }
    if (!this.s.done && qualifies(this.s)) {
      this.s.done = true
      this.emit('ending')
      this.emit('save')
      return true
    }
    return false
  }
  press(key, aim) {
    if (this.s.life.over) return
    if (key === 't') {
      if (this.sitting) this.sitting = null
      else this.idle = Infinity
      return
    }
    this.idle = 0
    this.sitting = null
    if (key === 'f' && !this.fight && parcelOf(this.s) && !this.s.room)
      return this.notice('Both hands are on the bundle')
    if (this.s.life.wreck) {
      if (key === ' ' || key === 'shift') kickOff(this)
      return
    }
    if (this.fight) return fightPress(this, key, aim)
    if (this.s.alarm && key === 'r' && this.s.port >= 0 && !this.s.room) {
      if (!(this.parryReady > this.s.time)) {
        this.parry = this.s.time + 0.37
        this.parryReady = this.s.time + 0.85
      }
      return
    }
    if (this.kites) return kitePress(this, key)
    let s = this.s,
      sea = s.port < 0
    if (s.below) return cavePress(this, key)
    if (s.room || this.dive) return indoorPress(this, key)
    if (this.motion) return controlMove(this, key)
    if (sea && key === 'c') return fireGun(this)
    if (sea && key === 'e' && ['hailShip', 'flotsam'].includes(this.action?.[1])) return this.act()
    if (s.skiff) return tenderPress(this, key)
    if (this.reel) {
      const r = this.reel
      if (!s.botica && key === ' ' && !r.tapped && !s.catches.includes(s.port)) {
        r.tapped = true
        if (r.t >= 0.38 && r.t <= 0.77) {
          s.catches.push(s.port)
          r.caught = true
          this.reward('pearl')
        }
      }
      return
    }
    if (key === 'e' && s.trial) {
      this.cancelRun()
      this.emit('save')
      return
    }
    if (this.swimming) {
      if (key === ' ' || key === 'shift') kickOff(this)
      if (key === 'e' && this.action) return this.act()
      return
    }
    if (s.holding && (key === 'f' || key === 'r')) return dropCargo(this)
    if (key === 'e') return this.act()
    if (this.street?.held && ['f', 'r', 'shift'].includes(key)) return this.street.lift(this)
    if (sea) {
      if (key === 'r' && s.openVoyage) return castLead(this)
      if (key === '1' || key === '2') return giveOrder(this, key)
      if (key === 'f') return changeTrim(this)
      // With a gust in the sail Space is for the sheet, not for a burst of speed.
      if (key === ' ' && (this.load > 0.3 || this.lean > 0.1 || this.over)) return
      if ((key === ' ' || key === 'shift') && this.cool <= 0) {
        this.boost = s.id === 1 ? 2.5 : 1.25
        this.emit('gust')
        const surf = surfing(s)
        this.cool =
          (surf ? 1.62 : 3.4) *
          (s.kit.coat === 'pilot' ? 0.65 : 1) *
          (orderOn(this, 'cook') || orderOn(this, 'purser') ? 1.35 : 1)
        if (this.speed > 4 && s.ship.mode !== 1 && swell(s) > 0.854) {
          const h = s.ship
          h.chain = Math.min(5, h.chain + 1)
          h.lastRide = s.time
          this.boost += 0.36 + 0.11 * h.chain
          this.cool *= 0.64
          if (h.run) {
            const extra = Math.min(h.chain, Math.max(0, 25 - (h.run.surf || 0)))
            h.run.bonus += extra
            h.run.surf = (h.run.surf || 0) + extra
          }
          this.emit('crest', h.chain)
          this.notice('Caught the crest ×' + h.chain + ' · faster recharge')
        } else s.ship.chain = 0
        if (surf) {
          this.boost += 0.7
          this.notice('Running with the squall · extra gust')
          if (s.order && !s.order.surf) {
            s.order.surf = true
            s.order.pay += 20
            this.notice('Squall bonus · freight worth 20 more')
          }
        }
      }
      return
    }
    if (s.port >= 3 && (key === 'f' || key === 'r')) {
      if (key === 'f' && this.swing <= 0) {
        if (aim?.prop) s.heading = aim.yaw
        beginSwing(this, false, aim)
      }
      if (key === 'r') {
        s.goal = 'outward'
        this.notice('Return route to the pier marked')
      }
      return
    }
    if (floored(this) && !this.swimming) return
    if (key === ' ' && startMove(this)) return
    if (key === ' ' && this.grace > 0 && !s.trial) this.jumpCount = 0
    if (key === ' ' && this.jumpCount >= (s.id === 0 ? 2 : 1) && this.vertical < 0 && !s.trial) {
      this.jumpBuffer = 0.132
      return
    }
    if (key === ' ' && this.jumpCount < (s.id === 0 ? 2 : 1)) {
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
    if (key === 'shift' && this.jumpCount && this.vertical < 0 && !s.trial) {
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
    if (key === 'r') {
      const to = this.wildRing
      if (to) {
        let lift = 4
        for (let j = 1; j < 32; j++) {
          const f = j / 32,
            x = s.x + (to.x - s.x) * f,
            z = s.z + (to.z - s.z) * f
          lift = Math.max(
            lift,
            (landHeight(s.port, x, z) - s.y - (to.y - s.y) * f + 0.26) / Math.sin(Math.PI * f),
          )
        }
        this.reel = { from: pt(s.x, s.z), y: s.y, to, lift, t: 0 }
        this.speed = this.vertical = this.roll = 0
        this.emit('hook')
        return
      }
      if (s.port === 0 && !s.weighed) {
        this.notice('Balance the cinnamon to release the hoist')
        return
      }
      if (!s.botica && s.port === 1 && !solved(s)) {
        this.notice(s.asked ? 'Light the tower to raise its hook' : 'Speak to Bento about the tower')
        return
      }
      if (!this.canHook) {
        this.notice('Move within ' + Math.floor(this.range) + ' paces of a hoist')
        return
      }
      this.speed = 0
      this.reel = { from: pt(s.x, s.z), y: s.y, to: ports[s.port].tower, t: 0 }
      this.vertical = 0
      this.roll = 0
      this.emit('hook')
    }
    if (key === 'f' && this.swing > 0 && this.swing < 0.19 && this.attack && !this.attack.utility) {
      this.attack.queued = true
      this.attack.queuedAim = aim
    }
    if (key === 'f' && this.swing <= 0 && !this.roll) {
      const reach = s.id === 2 ? 4.6 : 3.35
      const utility =
        (s.port === 0 && !s.weighed && dist(scales, s) < reach) ||
        (s.port === 1 && s.asked && !solved(s) && vanes.some((v) => dist(s, v) < reach))
      if (aim?.prop) s.heading = aim.yaw
      beginSwing(this, utility && !aim?.prop, aim)
      if (aim?.prop) return
      if (!s.botica && s.port === 0 && dist(s, runGate) < 3) {
        s.trial = { elapsed: 0, step: 0 }
        s.goal = 'trial'
        Object.assign(s, runGate)
        s.y = floor(0, s.x, s.z)
        s.heading = s.yaw = bearing(runGate, steps[0])
        this.roll = 0
        this.vertical = 0
        this.jumpCount = 0
        this.emit('pluck', 3)
        this.notice('Jump through five pearl lights · 22 seconds')
        return
      }
      if (s.port === 1 && s.asked && !solved(s)) {
        const j = vanes.findIndex((v) => dist(s, v) < (s.id === 2 ? 4.6 : 3.35))
        if (j < 0) return
        s.heading = bearing(s, vanes[j])
        s.mirrors[j] = (s.mirrors[j] + 1) % 4
        this.emit('mirror')
        let dir = ['North', 'East', 'South', 'West'][s.mirrors[j]]
        if (solved(s)) {
          this.emit('burst', 'light')
          this.notice('The hoist is ready at the tower')
        } else {
          this.notice(
            dir + ' · ' + (s.mirrors[0] === 1 ? 'aim the second mirror north' : 'aim the first mirror east'),
          )
          this.emit('pluck', j + 1)
        }
        this.emit('save')
        return
      }
      if (s.port !== 0 || s.weighed || dist(scales, s) >= (s.id === 2 ? 4.6 : 3.35)) return
      s.heading = bearing(s, scales)
      s.weight = (s.weight + 1) % 8
      this.emit('scale')
      this.emit('pluck', s.weight)
      this.emit('save')
    }
  }
  cancelRun() {
    let s = this.s
    if (!s.trial) return
    s.trial = null
    s.goal = 'auto'
    Object.assign(s, runGate)
    s.y = floor(0, s.x, s.z)
    this.vertical = 0
    this.roll = 0
    this.jumpCount = 0
  }
  get street() {
    const s = this.s
    if (s.port < 0 || s.port >= 3 || s.below || this.dive) return null
    if (this.local?.port !== s.port || this.local.room !== s.room) this.local = new Street(s)
    return this.local
  }
  tick(dt, input) {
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
    this.stepGame(dt, input)
    const s = this.s
    if (s.life.over || s.life.wreck) return
    breath(this, dt)
    watchTick(this, dt)
    restTick(this, dt, input)
    parcelTick(this)
    // The day goes on ashore, and quickly while you sit and watch it.
    if (s.openVoyage && s.port >= 0 && !s.trial) s.ship.day += (dt / shoreDay) * (this.sitting ? 5 : 1)
    moodTick(this)
    if (
      s.life.over ||
      s.room ||
      s.below ||
      s.trial ||
      this.fight ||
      this.dive ||
      this.kites ||
      s.ship.trade.crossing
    )
      return
    if (!s.country) trafficTick(this, dt)
    if (!s.life.wreck && !s.life.over) cargoTick(this, dt)
  }
  stepGame(dt, input) {
    if (this.s.ship.trade.crossing) return
    if (this.s.skiff) return driveTender(this, dt, input)
    if (this.dive?.camp) return stepInside(this, dt, input)
    if (
      (this.swimming || this.wading) &&
      (this.s.port < 0 ||
        this.s.room ||
        this.s.below ||
        this.s.trial ||
        this.fight ||
        this.kites ||
        this.reel ||
        this.motion)
    )
      resetWater(this)
    if (this.fight) return fightTick(this, dt, input)
    if (
      this.s.below ||
      this.s.room ||
      this.s.port < 0 ||
      this.motion ||
      this.reel ||
      this.kites ||
      this.s.trial
    ) {
      if (this.attack) {
        this.attack = null
        this.swing = 0
        this.nextChain = 0
      }
      this.sprint = this.bound = 0
    }
    if (this.s.below) return caveTick(this, dt, input)
    if (this.kites) {
      this.kites.flash = Math.max(0, (this.kites.flash || 0) - dt)
      const race = kiteInput(this, dt, input)
      if (race) {
        const jumping = !!this.motion
        this.travel(dt, race)
        if (jumping && !this.motion) kiteLanded(this)
      }
      return
    }
    this.travel(dt, input)
    if (this.s.life.over || this.s.life.wreck) return
    actionStep(this, dt)
    if (localId(this.s) >= 3) return
    if (!this.s.trial && !this.reel && !this.motion) {
      if (this.s.room || (!this.swimming && this.s.port >= 0 && dist(this.s, ports[this.s.port]) < 29))
        this.street?.step(this, dt)
      else if (this.local?.held) this.local = null
      gather(this)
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
    if (s.openVoyage && s.ship.trade.arrival?.rival) quayWatch(this, dt)
    if (s.room || this.dive) return stepInside(this, dt, input)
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
    for (let key of ['cool', 'swing', 'roll', 'boost', 'fear']) this[key] = Math.max(0, this[key] - dt)
    let { x, z, slow } = input,
      mag = Math.min(1, Math.hypot(x, z))
    if (this.reel) {
      this.vx = this.vz = this.jumpBuffer = this.grace = 0
      let r = this.reel
      r.t += dt / 0.94
      {
        let f = clamp((r.t - 0.1) / 0.9, 0, 1),
          u = f * f * (3 - 2 * f)
        s.x = r.from.x + (r.to.x - r.from.x) * u
        s.z = r.from.z + (r.to.z - r.from.z) * u
        s.y = r.y + ((r.to.y ?? 4.8) - r.y) * u + Math.sin(Math.PI * u) * (r.lift ?? 3.7)
        s.heading = bearing(r.from, r.to)
      }
      if (r.t >= 1) {
        if (r.to.yaw != null) s.yaw = s.heading = r.to.yaw
        this.reel = null
        this.jumpCount = 0
        this.emit('land')
        this.emit('save')
      }
      return
    }
    if (s.port < 0) {
      const beforeX = s.x,
        beforeZ = s.z
      if (!sailing(this, dt, x, z, !!input?.ease)) return
      const port = regionOf(s)
      if (hitsLighter(port, s.x, s.z, beforeX, beforeZ)) {
        // A glancing contact slides the larger vessel along the gunwale.
        // A square hit deflects seaward so a cross-pier course stays navigable.
        const boat = workBoat(port)
        const direction = port === 1 || port === 2 ? 1 : -1
        const step = Math.hypot(s.x - beforeX, s.z - beforeZ)
        const z = Math.max(0, direction * (beforeZ - boat.z) - 1.53)
        const along = Math.min(1, z / 1.86)
        s.x = beforeX - Math.sign(beforeX - boat.x) * step * along
        s.z = beforeZ + direction * step * Math.sqrt(1 - along * along)
      }
      if (s.foreignSea >= 3) {
        const p = portPlan(s.foreignSea)
        s.x = clamp(s.x, -300, 300)
        s.z = clamp(s.z, -293, Math.min(-17, p.edge(s.x) - 3.6))
        if (p.distance(s.x, s.z) > -3) {
          if (p.distance(beforeX, s.z) <= -3) s.x = beforeX
          else if (p.distance(s.x, beforeZ) <= -3) s.z = beforeZ
          else {
            s.x = beforeX
            s.z = beforeZ
          }
        }
        roadstead(this, dt)
        return
      }
      pushToSea(s)
      checkMark(this)
      roadstead(this, dt)
      currents.forEach((p, i) => {
        if (dist(p, s) < 2.7 && !s.gusts.includes(i)) {
          s.gusts.push(i)
          this.boost = s.id === 1 ? 2.9 : 1.7
          this.emit('gust')
          this.cool = 0
          this.emit('chime')
          this.notice('Fair wind · gust recharged')
        }
      })
      let w = whale(s)
      if (!has(s, 'ambergris') && s.trail < 4 && dist(s, w) < 13) {
        s.tail = (s.tail || 0) + (dt * 6.9) / dist(waves[s.trail], waves[s.trail + 1])
        if (s.tail >= 1) {
          s.trail++
          s.tail = 0
          this.emit('pluck', s.trail)
          this.emit('save')
          if (s.trail === 4) this.notice('A pale mass drifts in the wake · collect it with E')
        }
      }
    } else {
      const legs = recovery(this, dt)
      if (legs < 0.05) mag = 0
      const limping = s.life.limp > 0 && !this.swimming
      let a = s.yaw + Math.atan2(x, z)
      const slipping = skidding(this, dt, mag, a)
      if (slipping) a = s.heading
      else if (s.holding || (this.local?.carried && this.local.carried !== this.local.ball))
        s.heading += wrap(s.yaw - s.heading) * (1 - Math.exp(-dt * 22))
      else if (
        mag &&
        !this.roll &&
        this.attack &&
        !this.attack.aim?.prop &&
        !this.attack.utility &&
        this.attack.phase < 0.18
      )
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
      const fast =
        !slow &&
        !s.trial &&
        !this.kites &&
        !this.roll &&
        !limping &&
        (this.bound || (input.sprint && mag > 0.27))
      this.sprint += ((fast ? 1 : 0) - this.sprint) * (1 - Math.exp(-dt * (fast ? 13 : 18)))
      const pace = slow
        ? 2.35
        : (s.trial || this.kites ? 6.3 : 6.3 + 3.82 * this.sprint) *
          (s.kit.feet === 'runner' && !s.trial ? 1.18 : 1)
      this.speed = this.roll
        ? s.kit.head === 'scarf' && !s.trial
          ? 12.6
          : 9.3
        : mag *
          (limping ? Math.min(pace, 3.1) : pace) *
          legs *
          (1 - 0.5 * this.hit) *
          (this.swing > 0.24 ? 0.4 : 1)
      if (s.holding) {
        this.speed *= s.holding === 'keg' ? 0.72 : 0.92
        if (this.roll) dropCargo(this)
      }
      if (s.parcel && parcelOf(s)) this.speed *= 0.95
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
      const direct = this.roll || this.kickoff || s.trial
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
      if (s.trial) {
        s.x = nx
        s.z = nz
        s.trial.elapsed += dt
      } else if (s.port >= 3) {
        const step = (x, z) =>
          canStep(s, x, z) ||
          (!s.country &&
            (portPlan(s.port).strand(x, z) != null ||
              (this.jumpCount && portPlan(s.port).distance(x, z) < 1.1)))
        if (step(nx, s.z)) s.x = nx
        if (step(s.x, nz)) s.z = nz
      } else if (canStep(s, nx, s.z) || waterStep(this, nx, s.z)) s.x = nx
      if (s.port < 3 && !s.trial && (canStep(s, s.x, nz) || waterStep(this, s.x, nz))) s.z = nz
      const wall = !s.trial && !this.swimming && clearOf(s, ox, oz)
      if (wall) {
        // Keep the part of the stride that runs along the face.
        const into = Math.min(0, this.vx * wall.x + this.vz * wall.z)
        this.vx -= wall.x * into
        this.vz -= wall.z * into
      }
      const moved = Math.hypot(s.x - ox, s.z - oz)
      const attempted = Math.hypot(this.vx, this.vz)
      const blocked = !s.trial && attempted > 1 && moved < attempted * dt * 0.61 && !this.jumpCount
      if (s.x === ox) this.vx = 0
      if (s.z === oz) this.vz = 0
      if (
        blocked &&
        input.sprint &&
        !this.releaseWall &&
        !this.roll &&
        !this.wading &&
        !this.kites &&
        approach(s) &&
        startMove(this)
      )
        return
      if (blocked && !this.wading && !this.blocked && this.speed > 4 && this.hitLock <= 0) {
        this.hit = 1
        this.dash = 0
        this.hitLock = 0.76
        this.roll = 0
        burst(this, s, 'dust')
        this.hitSide = Math.sign(Math.cos(a) * (nx - s.x) + Math.sin(a) * (nz - s.z)) || 1
        this.emit('thud', 2)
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
      if (!s.trial && !this.swimming && !this.jumpCount && this.vertical <= 0 && y < 1.25 && s.y - y < 0.22)
        s.y = y
      const floating = s.port < 3 && immersion(this, dt, y)
      if (this.struck) {
        const { speed, depth } = this.struck
        this.struck = null
        if (depth > 0.94) enter(this, speed, depth)
        if (this.fallen) return
      }
      if (!floating) {
        if (s.trial) {
          const q = stepAt(s.x, s.z, Math.max(s.y, s.y - this.vertical * dt))
          y = q?.y ?? (dist(s, runGate) < 2.68 ? floor(0, s.x, s.z) : -2)
          if (s.y < -0.18 || s.trial.elapsed > 22) {
            this.cancelRun()
            this.notice('Back at the flag · strike it to retry')
            this.emit('miss')
            return
          }
          if (q && s.y <= y && this.vertical < 0 && q === steps[s.trial.step]) {
            s.trial.step++
            this.emit('pluck', s.trial.step)
            if (s.trial.step === steps.length) {
              let time = s.trial.elapsed
              let best = Math.min(s.bestRun || Infinity, time)
              this.cancelRun()
              let n = s.bestRun ? 1 : 4
              s.bestRun = best
              s.bag.pearl = (s.bag.pearl || 0) + n
              this.emit('burst', 'pearl')
              this.notice('Pearl run · ' + time.toFixed(2) + ' s · ' + n + ' pearl' + (n > 1 ? 's' : ''))
              this.emit('save')
              return
            }
          }
        }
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
          if (this.jumpCount && !s.trial && !this.kites && y > 4.7) {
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
          if (!this.jumpCount && !s.trial) this.grace = 0.105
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
      if (s.port === 2 && s.hunt === 3 && !has(s, 'bezoar')) {
        let d = dist(s, goat)
        if (d < 4 && this.speed > 3 && !this.fear) {
          this.fear = 2.5
          this.emit('goat')
          this.notice('Spooked! Stay still and let it return.')
        }
        this.sneak = d < 4.8 && !this.fear && this.speed < 3 ? this.sneak + dt : 0
      }
    }
    if (s.botica || s.port >= 3) return
    pearls.forEach((p, i) => {
      if (
        !this.kites &&
        !s.found.includes(i) &&
        dist(s, p) < 1.45 &&
        Math.abs(s.y + 0.82 - pearlHeight(i)) < 1.48
      ) {
        s.found.push(i)
        s.bag.pearl = (s.bag.pearl || 0) + 1
        this.emit('chime')
        this.strike('pearl')
        this.notice('Gulf pearl · trade it at a striped stall')
      }
    })
  }
}
