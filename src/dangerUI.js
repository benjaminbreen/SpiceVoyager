import { inline } from './world.js'
import { button, fold, group, note, row } from './parts.js'
import { priceTag } from './silver.js'
import { dist } from './world.js'
import { effort } from './survival.js'
import { regionOf } from './coasts.js'
import { entries } from './gazetteer.js'
import { goodInfo } from './goods.js'
import { patches } from './company.js'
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
  hookReach,
} from './shipping.js'

const manifest = (b) => (b.manifest != null ? goodInfo(b.manifest).name : consignments[b.cargo].name)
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
    const prize = w.salvage.find((o) => dist(o, s) < hookReach(s))
    if (!prize) return ['Wreckage', 'Drifting', button('close', 'Return')]
    return [
      'Off the wreck',
      flag(prize.home),
      '<p>' +
        prize.crew +
        ' crew are clinging to a spar' +
        (prize.value
          ? ' beside the drifting ' + inline(manifest(prize)) + '. There is room for one load.'
          : '. The hold was empty.') +
        '</p>' +
        '<div class="flex">' +
        button('sea-aidCrew', 'Rescue crew · +2 standing', true) +
        (prize.value ? button('sea-loot', 'Take cargo · ' + prize.value + ' silver · −1 standing') : '') +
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
    const buy = (a, name, line, n) =>
      row(
        name,
        line,
        s.coins >= n
          ? button(a, priceTag('Buy', n))
          : '<small class="figure">' + priceTag('Costs', n) + '</small>',
      )
    const hold = manifest(b)
    const master = !b.withdrawn && b.master != null && s.company ? s.company.captains[b.master] : null
    const sells =
      b.withdrawn || state === 'Hostile' || b.manifest != null || !b.hold
        ? ''
        : buy(
            'sea-stores',
            'Stores and shot',
            'Water +26, food +22, shot +3, hull +' + (b.skill === 'carpenter' ? 22 : 8) + '.',
            price,
          ) +
          (!s.skiff && !s.quay?.lot
            ? buy('sea-freight', hold, 'One lot of the ' + b.hold + ' aboard.', cost)
            : '')
    const deals = b.withdrawn
      ? note('She has yielded. No trade until the next landfall.')
      : state === 'Hostile'
        ? buy('sea-peace', 'Safe conduct', 'They let you pass.', 22)
        : b.manifest != null
          ? note(
              b.hold
                ? 'This shipment is for the market in ' + entries[b.to].name + '.'
                : 'The cargo has gone ashore.',
            ) +
            (!b.helped && b.to === 9 && s.ship.water >= 24 && !s.ship.trade.favour
              ? row('Share 12 water', 'A boat will meet you at the bar.', button('sea-share', 'Give'))
              : !b.helped && s.ship.water >= 26
                ? row('Share 12 water', 'Your standing rises by 2.', button('sea-aid', 'Give'))
                : '')
          : group('She sells', sells) +
            (sells ? '' : note('Her hold is empty.')) +
            (bid
              ? group(
                  'She buys',
                  row(
                    consignments[s.quay.lot.id].name,
                    'From your deck.',
                    button('sea-sell', priceTag('Sell', bid)),
                  ),
                )
              : '') +
            (!b.helped && s.ship.water >= 26
              ? group('Help her', row('12 water', 'Your standing rises by 2.', button('sea-aid', 'Give')))
              : '')
    return [
      b.name,
      entries[b.home].name + ' → ' + entries[b.to].name,
      '<div class="bills"><p>' +
        flag(b.home) +
        '. ' +
        state +
        '.</p>' +
        notice(
          [
            b.kind,
            b.crew + ' aboard',
            hold + ' × ' + b.hold,
            'hull ' + Math.ceil(b.hp) + ' of ' + b.max,
            arms[b.arm].name.toLowerCase(),
          ].join(' · '),
        ) +
        deals +
        '</div>' +
        (master
          ? '<div class="flex shopFoot">' +
            button('co:hail:' + b.master, 'Speak with ' + master.name) +
            '</div>'
          : ''),
    ]
  }
  let body = ''
  if (s.port >= 0 && l.health < 100 && !s.alarm)
    body +=
      '<p>You are hurt. A day at the inn mends it.</p><div class="flex">' +
      button('treat', 'Rest at the inn · 1 day') +
      '</div>'
  const ships = seaTraffic(s)
  if (!ships.length) body += '<p>No ship is in sight.</p>'
  for (const b of ships)
    body +=
      '<div class="entry"><div class="grow"><b>' +
      flag(b.home) +
      '</b> · ' +
      (b.hp ? attitude(s, b) : 'Sunk') +
      ' <div class="caption">' +
      (b.master != null ? b.name + ' · ' + (patches[b.patch]?.name ?? 'dyed') + ' patch · ' : '') +
      b.kind +
      ', bound for ' +
      entries[b.to].name +
      ' with ' +
      inline(manifest(b)) +
      ' · armed with ' +
      arms[b.arm].name.toLowerCase() +
      '</div></div></div>'
  body += fold(
    'Hailing or fighting a ship',
    '<p class="caption">Sail within 16 paces of a ship and press E to hail her. To fire, turn the camera on her and press C. A hostile ship may fire first. If someone is waving from a spar in the water, sail close to take them aboard.</p>',
  )
  return [
    'Ships in sight',
    entries[i].name + ' · your health ' + Math.round(l.health) + ' · ' + l.ammo + ' shot',
    body,
  ]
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
  if (g.fight || s.room || !l) return ''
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
        : w.mode === 'halt'
          ? '<strong>' + (s.coins >= w.fee ? 'Pay, run or fight' : 'Run or fight') + '</strong>'
          : w.mode === 'stagger'
            ? 'Guard staggered'
            : 'Watch · ' + Math.ceil(dist(w, s)) + ' paces'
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
        (b.master == null
          ? flag(b.home)
          : s.company.captains[b.master].name + ' of ' + entries[b.home].name) +
        '</span><span>' +
        b.kind +
        ' · ' +
        attitude(s, b) +
        ' · ' +
        Math.round(dist(s, b)) +
        ' paces</span>'
      if (b.manifest != null && b.hold)
        out += '<span>' + inline(manifest(b)) + ' × ' + b.hold + ' → ' + entries[b.to].name + '</span>'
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
