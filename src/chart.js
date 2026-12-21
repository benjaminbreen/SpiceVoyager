import { portChart } from './portBook.js'
import { lots, precincts, cloisters, customs } from './velha.js'
import { regionOf } from './coasts.js'
import { drift, outposts, reefs, gate, traffic, approachMark } from './trade.js'
import { doors, ports, whale, has, dist, TAU, bearing, target } from './world'
import { lodge, outerEnd, site, height, trail, camp, cave, falls } from './coasts'
import { lookout } from './field'
import { mapSheet } from './mapSheet.js'
import { squalls } from './squalls.js'
const relief = mapSheet((c, i, west, north, width, depth) => {
  const im = c.createImageData(width, depth)
  const { x, z } = ports[i]
  for (let row = 0; row < depth; row++) {
    for (let col = 0; col < width; col++) {
      const dx = west + col - x,
        dz = north + row - z
      const u = i === 2 ? -dz : i === 0 ? dx : -dx,
        v = i === 2 ? dx : dz
      const h = height(i, u, v)
      if (h <= 0) continue
      const j = (row * width + col) * 4
      const shade = Math.max(0.56, Math.min(1.23, 1 + (height(i, u, v + 1) - h) * 0.24))
      const color =
        h < 0.78 ? [248, 210, 161] : i === 2 ? [208, 124, 75] : i === 1 ? [86, 153, 108] : [169, 183, 102]
      for (let k = 0; k < 3; k++) im.data[j + k] = shade * (color[k] + 1.8 * h)
      im.data[j + 3] = 255
    }
  }
  c.putImageData(im, 0, 0)
  c.translate(-west + 0.5, -north + 0.5)
  c.strokeStyle = '#ffdca3'
  c.lineWidth = 1.52
  {
    c.beginPath()
    for (let u = 12; u <= outerEnd[i][0]; u++) {
      let v = trail(i, u)

      const p = site(i, u, v)
      c.lineTo(p.x, p.z)
    }
    c.stroke()
    const end = site(i, ...outerEnd[i])
    c.fillStyle = '#ffeed2'
    c.fillRect(end.x - 2, end.z - 2, 4, 4)
  }
  c.fillStyle = '#86d9dd'
  if (i === 1)
    for (let [u, v] of falls) {
      let p = site(1, u - 6, v)
      c.beginPath()
      c.ellipse(p.x, p.z, 5, 4, 0, 0, Math.PI * 2)
      c.fill()
    }
  if (i === 1) {
    c.save()
    c.translate(x, z)
    c.strokeStyle = '#f4daab'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(0, 18)
    c.lineTo(0, -219)
    c.stroke()
    for (const p of [...lots, ...precincts, ...cloisters, ...customs]) {
      c.save()
      c.translate(p.x, p.z)
      c.rotate(-p.turn)
      c.fillStyle = p.name ? '#ffedc5' : '#974435'
      c.fillRect(-p.w / 2, -p.d / 2, p.w, p.d)
      c.restore()
    }
    c.restore()
  }
})
// At most 30 updates per game second. In port most map content is static.
// The timed refresh keeps changing activity (e.g. a moving contact) visible.
let lastMap
export function updateLocalMap(canvas, s, goal) {
  const a = lastMap
  if (
    a &&
    a.port === s.port &&
    a.region === regionOf(s) &&
    a.country === s.country &&
    a.goal === s.goal &&
    a.label === goal.label &&
    a.tone === document.body.dataset.tone &&
    a.theme === document.body.dataset.theme &&
    a.time <= s.time
  ) {
    const age = s.time - a.time
    if (age < 1 / 30 - 1e-7) return
    if (
      s.port >= 0 &&
      age < 0.5 &&
      Math.abs(a.x - s.x) + Math.abs(a.z - s.z) < 0.035 &&
      Math.abs(a.yaw - s.yaw) + Math.abs(a.heading - s.heading) < 0.002 &&
      a.gx === goal.x &&
      a.gz === goal.z
    )
      return
  }
  lastMap = {
    x: s.x,
    z: s.z,
    heading: s.heading,
    yaw: s.yaw,
    time: s.time,
    port: s.port,
    region: regionOf(s),
    country: s.country,
    goal: s.goal,
    label: goal.label,
    gx: goal.x,
    gz: goal.z,
    tone: document.body.dataset.tone,
    theme: document.body.dataset.theme,
  }
  drawChart(canvas, s, false, goal)
}
export function drawChart(canvas, s, large = false, goal) {
  if (large) return drawSurface(canvas, s, true)
  const region = regionOf(s)
  const scale =
    s.port < 0 ? (region >= 3 ? 1 : 1.48) : region >= 3 ? 3 : dist(s, ports[s.port]) > 31 ? 3.35 : 5.15
  drawSurface(canvas, s, false, scale)
  const c = canvas.getContext('2d'),
    r = canvas.width / 2
  c.save()
  c.translate(r, r)
  const dark = document.body.dataset.tone === 'dark'
  const ink = dark ? '#102427' : '#f7f1dc',
    trim = dark ? '#fff2ce' : '#172d2b'
  // Bed the rotating chart inside a fixed, ticked rim.
  c.beginPath()
  c.arc(0, 0, r - 11, 0, TAU)
  c.strokeStyle = trim
  c.lineWidth = 17
  c.stroke()
  c.strokeStyle = ink
  c.lineWidth = 12
  c.stroke()
  c.beginPath()
  for (let n = 0; n < 48; n++) {
    const a = (n * TAU) / 48,
      sn = Math.sin(a),
      cs = Math.cos(a)
    c.moveTo(sn * (r - 6), cs * (r - 6))
    const end = r - (n % 3 ? 9 : 14)
    c.lineTo(sn * end, cs * end)
  }
  c.lineWidth = 1.8
  c.strokeStyle = trim
  c.stroke()
  const north = (region === 1 ? Math.PI : 0) - s.yaw
  const nx = Math.sin(north) * (r - 22),
    ny = -Math.cos(north) * (r - 22)
  c.fillStyle = '#142628'
  c.beginPath()
  c.arc(nx, ny, 14, 0, TAU)
  c.fill()
  c.fillStyle = '#fff2ce'
  c.font = 'bold 19px Georgia'
  c.textAlign = 'center'
  c.fillText('N', nx, ny + 6)
  const dest = goal ?? target(s),
    angle = bearing(s, dest) - s.yaw
  const near = dist(s, dest) * scale
  if (near > 10) {
    c.save()
    const d = Math.max(27, Math.min(r - 50, near))
    c.translate(Math.sin(angle) * d, -Math.cos(angle) * d)
    c.rotate(Math.PI / 4)
    c.fillStyle = '#c03c21'
    c.fillRect(-8, -8, 16, 16)
    c.lineWidth = 3
    c.strokeStyle = '#fff6d9'
    c.strokeRect(-8, -8, 16, 16)
    c.restore()
  }
  c.rotate(s.heading - s.yaw)
  c.beginPath()
  c.moveTo(0, -18)
  c.lineTo(12, 12)
  c.lineTo(0, 7)
  c.lineTo(-12, 12)
  c.closePath()
  c.fillStyle = '#fff8df'
  c.fill()
  c.strokeStyle = '#16292b'
  c.lineWidth = 3
  c.stroke()
  c.restore()
}
function drawSurface(canvas, s, large, localScale) {
  if (regionOf(s) >= 3) return portChart(canvas, s, large, localScale)
  const region = regionOf(s),
    cx = ports[region].x,
    cz = ports[region].z,
    west = cx - 512,
    north = cz - 384,
    east = cx + 512,
    south = cz + 384
  let c = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height,
    r = w * 0.47
  c.clearRect(0, 0, w, h)
  c.save()
  const [ink, water, trim] = {
    windrose:
      document.body.dataset.tone === 'dark'
        ? ['#0b2427', '#1c3e40', '#ead1ab']
        : ['#f5edda', '#396061', '#2b3834'],
    calico: ['#211720', '#344842', '#f3e3bf'],
    imprint: ['#351524', '#7d3544', '#ecdeb5'],
    indigo: ['#20162f', '#432f68', '#f69a8c'],
    paper: ['#5b3521', '#996f45', '#f4dfaa'],
    jade: ['#0b2822', '#145a48', '#79edb7'],
  }[document.body.dataset.theme] || ['#271716', '#294340', '#edbe80']
  const scale = large ? Math.min(w / (east - west), h / (south - north)) * 0.98 : localScale
  const dir = region === 1 ? -1 : 1
  const map = (p) => {
    if (large) return [w * 0.5 + (p.x - cx) * scale * dir, h * 0.5 + (p.z - cz) * scale * dir]
    let a = bearing(s, p) - s.yaw,
      q = Math.min(r - 16, dist(p, s) * scale)
    return [w * 0.5 + Math.sin(a) * q, h * 0.5 - Math.cos(a) * q]
  }
  function disc(x, y, rad, color, line) {
    c.beginPath()
    c.arc(x, y, rad, 0, TAU)
    c.fillStyle = color
    c.fill()
    if (line) {
      c.strokeStyle = line
      c.lineWidth = 3
      c.stroke()
    }
  }
  if (!large) {
    disc(w / 2, h / 2, r + 3, ink, trim)
    disc(w / 2, h / 2, r - 7, water, trim)
    c.clip()
  } else {
    c.fillStyle = water
    c.fillRect(0, 0, w, h)
  }
  c.strokeStyle = '#f3df9a1c'
  c.lineWidth = 1
  for (let x = 0; x < w; x += 36) {
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x, h)
    c.stroke()
  }
  for (let y = 0; y < h; y += 36) {
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(w, y)
    c.stroke()
  }
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(scale, scale)
  if (!large) c.rotate(-s.yaw)
  else c.scale(dir, dir)
  c.translate(large ? -cx : -s.x, large ? -cz : -s.z)
  c.translate(-0.5, -0.5)
  relief(c, region, s, large ? 0 : r / scale + 2, [west, north, 1024, 768])
  c.restore()
  // Squalls: the rain as a hatched disc and the gust front as an arc ahead of
  // it. One beyond the edge of the round chart shows as a mark on the rim.
  if (s.port < 0 || large)
    for (const q of squalls(s)) {
      if (q.id === 'landfall' || q.e < 0.2) continue
      const [x, y] = map(q),
        rad = Math.max(4, q.r * scale),
        off = !large && q.d * scale > r - 16
      const along =
        (large ? Math.atan2(q.ux * dir, -q.uz * dir) : Math.atan2(q.ux, -q.uz) - s.yaw) - Math.PI / 2
      c.save()
      c.globalAlpha = 0.25 + 0.6 * q.e
      if (off) disc(x, y, 6, '#39424f', '#e9edf2')
      else {
        disc(x, y, rad, '#39424fb8')
        c.save()
        c.clip()
        c.strokeStyle = '#e9edf270'
        c.lineWidth = 1.5
        c.beginPath()
        for (let k = -rad * 2; k < rad * 2; k += 7) {
          c.moveTo(x + k, y - rad)
          c.lineTo(x + k - rad * 0.7, y + rad)
        }
        c.stroke()
        c.restore()
        c.strokeStyle = '#fff3cf'
        c.lineWidth = 2.5
        c.setLineDash([5, 4])
        c.beginPath()
        c.arc(x, y, rad * 1.45, along - 1, along + 1)
        c.stroke()
        c.setLineDash([])
      }
      c.restore()
    }
  c.textAlign = 'center'
  c.font = 'italic 19px Caslon'
  if (large || s.port < 0) {
    for (const q of reefs[region]) disc(...map(q), large ? 3 : 5, '#fa8057', '#692c1f')
    if (region < 2) disc(...map(traffic(region, s.time)), 5, '#ddffed', '#102b28')
    for (const [j, q] of [...outposts[region], { ...gate(region), name: 'Open sea' }].entries()) {
      if (!large && dist(s, q) > 140) continue
      const [x, y] = map(q)
      disc(x, y, 5, s.ship.trade.clear.includes(q.key) ? '#9cf6be' : '#ffe9ae', '#361e18')
      if (large) {
        c.font = '15px Caslon'
        c.fillStyle = '#fff5df'
        c.lineWidth = 3
        c.strokeStyle = '#23120c'
        const dy = j === 1 ? -14 : 21
        const offset = j === 0 ? (region === 0 ? -48 : -32) : j === 2 ? (region === 0 ? -29 : -42) : 0
        c.strokeText(q.name, x + offset, y + dy)
        c.fillText(q.name, x + offset, y + dy)
      }
    }
  }
  if (region < 2 && s.goal === 'outward' && !s.ship.run && !s.ship.trade.approach) {
    for (let j = 0; j < 3; j++)
      if (!(s.ship.trade.salvage & (1 << j))) disc(...map(drift(s, region, j)), 4, '#ff7941', '#fff7cc')
  }
  if (large && region === 1) {
    c.fillStyle = '#f5dbaf'
    c.font = 'italic 16px Caslon'
    c.fillText('Mandovi', w / 2 + 106, h / 2 - 39)
    c.font = '14px Caslon'
    c.fillText('N ↑', w - 28, 30)
  }
  if (s.ship.trade.approach && !s.ship.trade.approach.merchant) {
    for (let j = s.ship.trade.approach.index; j < 3; j++)
      disc(...map(approachMark({ ...s.ship.trade.approach, index: j })), 4, '#fed8aa', '#74382c')
  }
  if (s.ship?.run) {
    const r = s.ship.run
    c.save()
    if (!large) {
      c.beginPath()
      c.arc(w / 2, h / 2, w / 2 - 8, 0, Math.PI * 2)
      c.clip()
    }
    c.setLineDash([4, 4])
    c.lineWidth = 2
    c.strokeStyle = '#ffe2a4'
    c.beginPath()
    c.moveTo(...map(s))
    for (const m of [...r.points.slice(r.leg), ports[r.to].dock]) c.lineTo(...map(m))
    c.stroke()
    c.setLineDash([])
    for (const m of r.points.slice(r.leg)) disc(...map(m), 4, '#e04a22', '#fff1cf')
    c.restore()
  }
  for (let [i, p] of ports.entries()) {
    if (i !== region) continue
    if (large || dist(s, lodge(i)) * scale < r - 14) disc(...map(lodge(i)), 5, '#85f4cf', '#472e26')
    for (const [k, area] of [camp, cave, lookout].entries()) {
      const q = site(i, ...area[i])
      if (!large && dist(s, q) * scale > r - 14) continue
      disc(...map(q), large ? 4 : 6, ['#ff8759', '#392524', '#fff0ad'][k], '#643e29')
    }
    const [x, y] = map(p)
    if (large) {
      disc(x, y, 6, '#fff4bf', '#433125')
      c.fillStyle = '#fff3d6'
      c.font = '18px Caslon'
      const label = p.name + (i === s.bonus ? ' ★' : '')
      const dx = x,
        dy = y + 29
      c.strokeStyle = '#33251c'
      c.lineWidth = 3
      c.strokeText(label, dx, dy)
      c.fillText(label, dx, dy)
    } else if (i === s.port && dist(s, p) < 50) {
      for (const home of doors[i]) {
        const [u, v] = map(home)
        c.fillStyle = s.visits.includes(i + '-' + home.id) ? '#244137' : '#ffefd6'
        c.fillRect(u - 4, v - 4, 8, 8)
      }
      for (let q of [p.dock, p.market, p.tower])
        disc(...map(q), 7, q === p.market ? '#f68c74' : '#fffad6', '#193b3a')
    }
  }
  if (region === 0 && (s.port < 0 || large))
    if (!has(s, 'ambergris')) disc(...map(whale(s)), 8, '#a8fffa', '#264054')
  if (s.moor) disc(...map(s.moor.beach), 6, '#80ffff', '#18382d')
  if (!large) {
    c.restore()
    return
  }
  let [x, y] = map(target(s))
  c.save()
  c.translate(x, y)
  c.rotate(Math.PI * 0.25)
  c.fillStyle = '#ffd344'
  c.strokeStyle = '#74410f'
  c.lineWidth = 3
  c.fillRect(-8, -8, 16, 16)
  c.strokeRect(-8, -8, 16, 16)
  c.restore()
  c.save()
  c.translate(...map(s))
  c.rotate(s.heading + (region === 1 ? Math.PI : 0))
  c.beginPath()
  c.moveTo(0, -16)
  c.lineTo(11, 10)
  c.lineTo(0, 6)
  c.lineTo(-11, 10)
  c.closePath()
  c.fillStyle = '#fff8d6'
  c.fill()
  c.strokeStyle = '#2d2720'
  c.lineWidth = 2
  c.stroke()
  c.restore()
  c.restore()
}
