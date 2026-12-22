import { inline } from './world.js'
import { button } from './journal.js'
import { dist } from './world.js'
import { effort } from './survival.js'
import { regionOf } from './coasts.js'
import { entries } from './gazetteer.js'
import { consignments } from './consignments.js'
import {
  houses,
  attitude,
  nearestShip,
  aimShip,
  register,
  weapon,
  arms,
  seaPrice,
  shipBid,
  tenderPapers,
  seaTraffic,
} from './shipping.js'

const notice = (t) => '<p class="caption">' + t + '</p>'
const money = (n) => n + ' silver'
const flag = (i) => {
  const [name, a, b] = houses[i]
  return '<span class="ownerMark" style="--field:' + a + ';--stripe:' + b + '"></span>' + name
}
export function dangerPage(s, k) {
  const l = s.life,
    w = register(s),
    i = regionOf(s)
  if (k === 'overboard')
    return [
      'Game over',
      'Day ' + (1 + Math.floor(s.ship.day)) + ' · ' + entries[l.over.port].name,
      '<p>' +
        l.over.cause +
        '</p>' +
        notice(
          'Resume at the last local landing tomorrow. The cost is ' +
            money(l.over.fee) +
            '. You keep your equipment and reputation.',
        ) +
        '<div class="flex">' +
        button('rescue', 'Return to the landing', true) +
        button('title', 'Title screen') +
        '</div>',
    ]
  if (k === 'flotsam') {
    const prize = w.salvage.find((o) => dist(o, s) < 5.6)
    if (!prize) return ['Wreckage', 'Drifting', button('close', 'Return')]
    return [
      'Off the wreck',
      flag(prize.home),
      '<p>' +
        prize.crew +
        ' crew are clinging to a spar beside the drifting ' +
        inline(consignments[prize.cargo].name) +
        '. There is room for one load.</p>' +
        '<div class="flex">' +
        button('sea-aidCrew', 'Rescue crew · +2 standing', true) +
        button('sea-loot', 'Take cargo · ' + prize.value + ' silver · −1 standing') +
        '</div>',
    ]
  }
  if (k === 'hailShip') {
    const b = nearestShip(s, 16)
    if (!b) return ['Out of reach', 'At sea', button('close', 'Return')]
    const price = seaPrice(s, b),
      cost = consignments[b.cargo].cost + Math.ceil(price * 0.47)
    const state = attitude(s, b)
    const bid = shipBid(s, b)
    const buy = (a, text, n) =>
      s.coins >= n ? button(a, text + ' · ' + n) : notice(text + ' · short by ' + money(n - s.coins))
    return [
      b.name,
      entries[b.home].name + ' → ' + entries[b.to].name + ' · ' + money(s.coins),
      (!b.withdrawn && b.master != null && s.company
        ? button('co:hail:' + b.master, 'Speak with ' + s.company.captains[b.master].name, true)
        : '') +
        '<h3>' +
        flag(b.home) +
        '</h3><p>' +
        state +
        ' · ' +
        b.kind +
        ' · ' +
        b.crew +
        ' aboard</p>' +
        notice('Hull ' + Math.ceil(b.hp) + ' / ' + b.max + ' · ' + arms[b.arm].name + ' · ' + b.skill) +
        '<div class="tag">In the hold</div><p>' +
        (b.id === 'kite'
          ? s.ship.trade.approach?.rival?.key === 19
            ? 'Painted chintz'
            : 'Indigo-blue cloth'
          : consignments[b.cargo].name) +
        ' × ' +
        b.hold +
        '</p>' +
        (b.withdrawn
          ? notice('She has yielded. No trade until the next landfall.')
          : state === 'Hostile'
            ? buy('sea-peace', 'Buy safe conduct', 22)
            : b.id === 'kite'
              ? notice('Aminah has orders for two bales at the Aceh scales.') +
                (!b.helped && s.ship.water >= 24 && !s.ship.trade.favour
                  ? button('sea-share', 'Share 12 water for a boat at the bar', true)
                  : '')
              : (b.hold
                  ? '<div class="flex">' +
                    buy('sea-stores', 'Replenish stores & shot', price) +
                    (!s.skiff && !s.quay?.lot ? buy('sea-freight', 'Buy one lot', cost) : '') +
                    '</div>' +
                    notice('Water +26 · food +22 · shot +3 · hull +' + (b.skill === 'carpenter' ? 22 : 8))
                  : notice('Hold empty')) +
                (bid
                  ? button('sea-sell', 'Sell ' + consignments[s.quay.lot.id].name + ' · ' + money(bid))
                  : '') +
                (!b.helped && s.ship.water >= 26 ? button('sea-aid', 'Give 12 water · +2 standing') : '')) +
        button('close', 'Cast off'),
    ]
  }
  let body = '<div class="flex">'
  if (s.port >= 0 && l.health < 100 && !s.alarm) body += button('treat', 'Rest at the inn · 1 day')
  body +=
    '</div>' +
    notice(
      'Push loose casks or strike with the staff. Carry smaller loads with E. Press E again to throw or F to put one down. Tap Roll just before landing. When the watch winds up, tap R to parry, roll away or pay the fine.',
    ) +
    '<h3>Coastal traffic</h3>' +
    notice(
      'Hail within 16 paces. Aim the camera and use C to fire. Hostile colours may open fire. Look for the survivor waving from a spar. Swim steadily to conserve strength.',
    )
  for (const b of seaTraffic(s))
    body +=
      '<div class="entry"><div class="grow"><b>' +
      flag(b.home) +
      '</b> · ' +
      (b.hp ? attitude(s, b) : 'Sunk') +
      '<div class="caption">' +
      b.kind +
      ' · ' +
      consignments[b.cargo].name +
      ' → ' +
      entries[b.to].name +
      ' · ' +
      arms[b.arm].name +
      '</div></div></div>'
  return ['Harbour watch', entries[i].name + ' · ' + l.health + ' health · ' + l.ammo + ' shot', body]
}
const bar = (name, n, other = '', capacity = 100) =>
  '<span>' +
  name +
  ' <b>' +
  Math.ceil(n) +
  '</b> ' +
  other +
  '</span><i style="--amount:' +
  Math.min(100, (100 * n) / capacity) +
  '%"></i>'
export function dangerHUD(g, handheld) {
  const s = g.s,
    l = s.life
  if (g.fight || g.dive || g.kites || s.room || s.trial || s.below || !l) return ''
  let out = ''
  if (l.health < 100 || s.alarm) out += bar('Health', l.health, l.limp > 0 ? '· limping' : '')
  if (g.swimming) {
    // After a capsize, say how long the swimmer can keep this up.
    const left = l.wreck?.capsized ? '· ' + Math.ceil(l.breath / effort(g)) + ' s left · ' : ''
    out += bar('Strength', l.breath, l.wreck ? left + Math.ceil(dist(s, l.wreck.shore)) + ' to shore' : '')
  }
  if (s.alarm) {
    const w = s.alarm
    out +=
      w.mode === 'called'
        ? 'Watch alerted'
        : w.mode === 'wind'
          ? '<strong>Parry · ' + (handheld ? 'now' : 'R') + '</strong>'
          : w.mode === 'stagger'
            ? 'Guard staggered'
            : 'Watch · ' + Math.ceil(dist(w, s)) + ' paces'
    out += ' · ' + w.hp + ' / 4'
  }
  if (s.port < 0) {
    const w = register(s)
    const lock = aimShip(s),
      b = lock ?? nearestShip(s, 32)
    if (s.skiff)
      out +=
        bar('Hull', s.skiff.hull, '/ ' + s.skiff.maxHull, s.skiff.maxHull) +
        '<span>' +
        arms[weapon(s)].name +
        ' · ' +
        s.skiff.skill +
        '</span>'
    if (w.snared > 0) out += '<strong>Fouled rigging</strong>'
    if (b) {
      out +=
        '<span>' +
        flag(b.home) +
        '</span><span>' +
        b.kind +
        ' · ' +
        attitude(s, b) +
        ' · ' +
        Math.round(dist(s, b)) +
        ' paces</span>'
      out += bar('Their hull', b.hp, '/ ' + b.max, b.max)
      const gun = arms[weapon(s)]
      out +=
        '<span>' +
        (!lock ? (dist(s, b) > gun.range ? 'Out of range' : 'Face ship') : handheld ? 'Fire' : 'C') +
        ' · ' +
        gun.name +
        ' · ' +
        (w.cool > 0 ? w.cool.toFixed(1) + 's' : l.ammo + ' shot') +
        '</span>'
    }
    const survivor = w.salvage.find((q) => dist(s, q) < 35)
    if (survivor)
      out +=
        '<span>Survivors · ' +
        Math.round(dist(s, survivor)) +
        ' paces · ' +
        Math.ceil(95 - s.time + survivor.at) +
        's</span>'
    if (w.ships.some((b) => b.alert > 0)) out += '<strong>Incoming fire · turn!</strong>'
  } else if (g.action?.[1] === 'takeTender') {
    const b = tenderPapers(s, g.action[2])
    out +=
      flag(b.home) +
      '<span>' +
      b.crew +
      ' crew · ' +
      arms[b.arm].name +
      '</span><span>' +
      consignments[b.cargo].name +
      ' → ' +
      entries[b.to].name +
      '</span>'
  }
  return out
}
