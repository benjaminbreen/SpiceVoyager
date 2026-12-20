import { seals, trials, waypoint } from './caves'
import { portsOfCall } from './commissions'
import { dist, rng } from './world'
import { button } from './journal'
import { cargoCut, cut } from './prints'
import { horizon } from './windArt'
import { goodsForSale } from './trade'

const symbols = {
  entry: 'book',
  echo: 'stock',
  prism: 'compass',
  tide: 'sail',
  relic: 'feather',
  cache: 'case',
  spring: 'house',
  vault: 'silver',
}

function invitation(s, menu, excursion) {
  const cards = portsOfCall
    .map((region, i) => {
      const p = s.caves?.[i],
        local = !menu && i === s.port && !s.room
      const action = menu ? 'Set out' : p ? 'Rejoin' : 'Join'
      const text = region.brief
      return `<article class="fieldLetter">
      <div class="portPrint port${i}">${horizon[i]}<span>${cargoCut(6 + i)}</span></div>
      <small>${region.place} · ${region.client}</small>
      <h3>${region.name}</h3>
      <p>${text}</p>
      <div class="lotLabel">${cut('case')} ${goodsForSale[i + 6][0]} on consignment</div>
      <div class="dispatchButtons">${menu || local ? button('delve-' + i, action + ' ' + cut('right'), true) : ''}
      ${menu ? '' : button('track-cave' + i, local ? 'Mark desk' : 'Mark port')}</div>
    </article>`
    })
    .join('')
  return [
    'Expeditions',
    'Indian Ocean  /  1679',
    `<div class="portGrid">${cards}</div>
  <div class="dispatchFoot">${menu || excursion ? 'Practice · Your saved voyage stays untouched. Start from your voyage chart to keep your earnings.' : 'Meet an agent at the striped awning by the quay, or join from your current port.'}</div>`,
  ]
}

// Draw an ink plan of the actual district and mark the next turn.
function chart(g) {
  const { rooms, edges, seed } = g.cavern,
    p = g.progress
  const xs = rooms.map((r) => r.x),
    zs = rooms.map((r) => r.z)
  const left = Math.min(...xs),
    top = Math.min(...zs)
  const w = Math.max(...xs) - left,
    h = Math.max(...zs) - top
  const scale = Math.min(80 / w, 73 / h)
  const x = (r) => 50 + (r.x - left - w / 2) * scale,
    y = (r) => 47 + (r.z - top - h / 2) * scale
  const road = ({ a, b }) => `M${x(rooms[a])} ${y(rooms[a])}L${x(rooms[b])} ${y(rooms[b])}`
  const paths = edges.map(road).join(' ')
  const person = g.s.below
  const random = rng(seed ^ 772)
  const route = [waypoint(g)]
  const costs = g.cavern.distance[p.focus]
  while (route.at(-1).id !== p.focus) {
    const here = route.at(-1)
    const next = here.links.find((i) => Math.abs(costs[i] + dist(rooms[i], here) - costs[here.id]) < 0.01)
    if (next == null) break
    route.push(rooms[next])
  }
  const line = route.map((r) => `L${x(r)} ${y(r)}`).join('')
  return `<div class="rockChart">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="#935d35" stroke-width=".14" opacity=".43">
       <path d="M50 0v100M0 47h100 M3 0l94 94M3 94l94-94"/>
       <circle cx="50" cy="47" r="43"/><circle cx="50" cy="47" r="42"/><circle cx="50" cy="47" r="24"/>
      </g>
      <path d="M0 85Q20 92 42 90T74 89T103 83V100H0" fill="#95b3a5"/>
      <g stroke="#365b52" opacity=".6" stroke-width=".23" fill="none">
       ${Array.from({ length: 56 }, () => `<path d="M${100 * random()} ${91 + 9 * random()}q1.1 -1.1 2.2 0t2.2 0"/>`).join('')}
      </g>
      <g stroke-linecap="round" fill="none">
        <path d="${paths}" stroke="#9d7953" stroke-width="3.55"/><path d="${paths}" stroke="#f8eacd" stroke-width="2.97"/>
        <path d="M${x(person)} ${y(person)}${line}" stroke="#982f18" stroke-width=".8" stroke-dasharray=".82 1.35"/>
      </g>
      <g transform="translate(90 76)" stroke="#76552f" stroke-width=".32" fill="#f9ebd0"><circle r="3.3"/><path d="M0 -6L1 0 0 6-1 0ZM-5 0L0-1 5 0 0 1Z"/><path fill="#8e2916" d="M0-6L1 0H-1Z"/></g>
    </svg>
    ${rooms
      .map((r) => {
        const done = p.solved.includes(r.id),
          main = trials.includes(r.kind) || r.kind === 'vault'
        return `<button data-a="pin-${r.id}" style="left:${x(r)}%;top:${y(r)}%" aria-label="Walk to ${r.name}" title="${r.name}${done ? ' · Complete' : ''}" class="roomPin ${done ? 'solved' : main ? 'assignment' : ''} ${r.id === p.focus ? 'target' : ''}">${cut(done ? 'check' : symbols[r.kind])}</button>`
      })
      .join('')}
    <i aria-hidden="true" style="left:${x(person)}%;top:${y(person)}%;transform:translate(-50%,-50%) rotate(${person.yaw}rad)">▲</i>
    </div>`
}

function hearingPage(g, job) {
  const paper = job.papers
    .map(([title, line], i) => `<article><small>${i + 1} / ${title}</small><p>${line}</p></article>`)
    .join('')
  return [
    job.title,
    job.clerk + '  /  Lot ' + job.lot,
    `<div class="papers">${paper}</div>
    <p><i>“${job.question}”</i></p>
    <div class="dispatchButtons">${job.offers.map((v, i) => button('offer-bill-' + v, i + 1 + ' · ' + v + ' silver')).join('')}</div>
    <div class="dispatchFoot" role="status">${g.disputed ? 'The clerk sends the bill back. ' + job.reason : 'Choose a sum to submit the bill. The clerk will hear a revised offer.'}</div>`,
  ]
}

function witnessBook(g) {
  const { talk, rooms } = g.cavern
  const { solved } = g.progress
  const stories = talk.tale
    .map((line, i) => {
      const who = ['The night watch', 'A porter', 'The boatman'][i]
      const kind = ['entry', 'cache', 'relic'][i]
      if (i === 0 || rooms.some((r) => r.kind === kind && solved.includes(r.id)))
        return `<article><small>${who}</small><p>“${line}”</p></article>`
      const r = rooms.find((q) => q.kind === kind)
      return `<article><small>${who}</small>${button('pin-' + r.id, 'Ask at ' + r.name + ' →')}</article>`
    })
    .join('')
  return [
    talk.title,
    'Quayside talk  /  ' + portsOfCall[g.s.port].place,
    `<div class="testimony">${stories}</div><div class="dispatchButtons">${button('caveChart', 'Dispatch book')}</div>`,
  ]
}

function negotiate(g) {
  const { talk, rooms } = g.cavern
  const { bargain: b, solved } = g.progress
  const region = portsOfCall[g.s.port]
  const heading = 'Packing pay'
  const handle = [
    'grade the shells and pack them in straw',
    'dry the pepper and double the sacking',
    'wrap the cloth in oiled canvas',
  ][g.s.port]
  const ref = rooms.some((r) => r.kind === 'relic' && solved.includes(r.id))
  let quote, foot, actions
  if (b.paid != null) {
    quote = b.paid
      ? '“Agreed. I’ll have the men bring everything round to you.”'
      : '“I know a man who will do it for less. I’ll pay him instead.”'
    foot = b.paid
      ? 'You receive ' + b.paid + ' silver for packing.'
      : 'The broker hired another crew. You keep your freight order.'
    actions = button('surface', 'Return to port', true) + button('caveChart', 'Dispatch book')
  } else if (b.counter != null) {
    quote = '“Too dear. I can give you ' + b.counter + ' silver. You have until the cart leaves to decide.”'
    foot = 'One last offer. If the broker refuses, another crew takes the packing job.'
    actions =
      button('packing-' + b.counter, 'Accept ' + b.counter, true) +
      button('packing-' + b.final, 'Meet halfway · ' + b.final)
  } else {
    quote = '“I need someone to ' + handle + '. I can pay ' + talk.opening + ' silver. What do you say?”'
    foot = 'If the agent refuses, you have one more chance to agree. Your freight order is safe.'
    actions = talk.quotes.map((v, i) => button('packing-' + v, (i ? 'Ask ' : 'Take ') + v, !i)).join('')
  }
  const clue =
    b.paid != null
      ? ''
      : ref
        ? 'The last entry you copied lists ' + talk.last + ' silver for the same work.'
        : 'The clerk’s ledgers record what the last crew earned.'
  return [
    heading,
    region.client + '  /  ' + region.place,
    `<p><i>${quote}</i></p>${clue ? '<p>' + clue + '</p>' : ''}<div class="dispatchButtons">${actions}</div><div class="dispatchFoot">${foot}</div>`,
  ]
}

export function cavePage(k, g, menu, excursion) {
  const { s, cavern: m, progress: p } = g
  if (k === 'caves') return invitation(s, menu, excursion)
  const region = portsOfCall[s.port],
    at = region.name
  const back = button('close', 'Resume', true),
    leave = button('caveExit', 'Return to port')
  const sub = region.place + '  /  Commission ' + (p.level + 1)
  const bargain =
    p.bargain && p.bargain.paid == null ? button('caveBargain', 'Negotiate packing pay', true) : ''
  if (k === 'caveBargain') return negotiate(g)
  if (k === 'caveTalk') return witnessBook(g)
  if (k === 'caveExit')
    return [
      'Return to port?',
      sub,
      `<p>Your completed work stays on the books. ${p.timeLeft != null ? 'Collect a fresh dispatch when you return. ' : ''}${excursion ? 'This practice trip ends at the title screen.' : 'Rejoin from the chart or the agent’s awning.'}</p><div class="dispatchButtons">${button('surface', 'Return to port', true)} ${button('close', 'Stay')}</div>`,
    ]
  if (k === 'caveDepth')
    return [
      'Another commission?',
      sub,
      `<p>${region.client} has work in a different part of ${region.place}. Taking it closes any unfinished requests here. You keep your pay and freight orders.</p><div class="dispatchButtons">${button('deeper', 'Accept commission', true)} ${button('close', 'Stay here')}</div>`,
    ]
  if (k === 'caveHearing') return hearingPage(g, m.jobs[2])
  if (k === 'caveReceipt') {
    const [goods, cost] = goodsForSale[6 + s.port]
    return [
      'Account settled',
      sub,
      `<div class="dispatchReceipt">${cargoCut(6 + s.port)}<div><small>Paid in full · 80 silver</small><h3>${goods}</h3></div></div>
    <p>${region.receipt}</p><p>At the market in ${region.place}, take the lot on consignment without paying up front. The broker collects ${cost} silver when you sell it abroad.</p>
    <div class="dispatchButtons">${bargain} ${button('surface', 'Return to port')} ${button('caveChart', 'Local requests')} ${button('caveDepth', 'More work')}</div>`,
    ]
  }
  if (k === 'caveClue') {
    const job = m.jobs[0]
    return [
      'A second errand',
      job.title,
      `<p>${job.clue}</p><div class="dispatchButtons">${button('detour', 'Follow up · +' + job.bonus + ' silver', true)} ${button('returnFind', 'Return to ' + job.owner)}</div>`,
    ]
  }
  if (k === 'jobDone') {
    const job = m.jobs[g.lastJob]
    return [
      job.title,
      'Request complete  /  +' + job.pay + ' silver',
      `<p>${job.ending}</p>${g.foundPilot ? '<h3>A local pilot</h3><p>The boatmen offer to guide your next express sailing from ' + region.place + '. Choose the pilot at sea to keep your freight bonus.</p>' : ''}<div class="dispatchButtons">${back} ${button('caveChart', 'Dispatch book')}</div>`,
    ]
  }
  if (k === 'cavePause')
    return [
      'Expedition paused',
      sub,
      `<p>${excursion ? 'Practice · Choosing the title screen ends this trip.' : 'Your voyage records what you have earned.'}</p><div class="dispatchButtons">${back} ${button('caveChart', 'Dispatch book')} ${button('settings', 'Settings')} ${leave} ${button('title', 'Title screen')}</div>`,
    ]
  const jobs = m.jobs
    .map((j, i) => {
      const stage = p.stages[i],
        done = stage === j.route.length
      return `<article class="request"><div class="requestPay">${done ? '✓ Paid' : j.pay + ' silver'}</div><h3>${j.title}</h3>
    <p>${done ? j.ending : j.story}</p>
    ${done ? '' : button('job-' + i, stage + 1 + '/' + j.route.length + ' · ' + m.rooms[j.route[stage]].name + ' →', p.job === i)}
    ${j.limit && !done ? `<small> ${Math.ceil(p.timeLeft ?? j.limit)} s</small>` : ''}</article>`
    })
    .join('')
  const count = seals(g)
  const errands = m.rooms
    .filter((r) => trials.includes(r.kind))
    .map(
      (r) =>
        `<button class="taskStamp" data-a="pin-${r.id}">${cut(p.solved.includes(r.id) ? 'check' : symbols[r.kind])}${r.name.replace('The ', '')}</button>`,
    )
    .join('')
  return [
    at,
    sub + '  /  ' + s.coins + ' silver',
    `<div class="dispatchSpread"><section>
     ${chart(g)}
     <div class="inkLegend">▲ You &nbsp; · &nbsp; Select a stop to walk there.</div>
     <div class="dispatchButtons">${button('seal', p.open ? 'More work' : count === 3 ? 'Collect pay' : 'Next task · ' + count + '/3', true)} ${leave} ${button('caveTalk', 'Quayside talk')} ${bargain}</div>
    </section><section><small>${region.client}’s commission · ${p.open ? 'Paid' : count + '/3'}</small>
     <p>${region.brief}</p><nav class="taskLinks">${errands}</nav>
     <small>Local requests</small>${jobs}
     <div class="dispatchFoot">${p.stages.every((n, i) => n === m.jobs[i].route.length) ? 'All three requests paid.' : 'Finish all three requests for a local pilot on an express passage.'}</div></section></div>`,
  ]
}
function compass(game, canvas) {
  const c = canvas.getContext('2d'),
    p = game.s.below,
    progress = game.progress
  const { rooms, edges } = game.cavern
  const gold = '#ffcf76',
    aqua = '#80fbe3'
  c.save()
  c.clearRect(0, 0, 300, 300)
  c.translate(150, 150)
  function dot(x, y, r, fill, line, w = 2) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (line) {
      c.strokeStyle = line
      c.lineWidth = w
      c.stroke()
    }
  }
  dot(0, 0, 146, '#051d29e8', gold, 3)
  dot(0, 0, 137, null, '#f1e4b591')
  c.clip()
  c.save()
  c.rotate(-p.yaw)
  for (let i = 0; i < 32; i++) {
    c.fillStyle = i % 8 ? '#ebdaaa89' : gold
    c.fillRect(-1.5, -136, 3, i % 8 ? 6 : 15)
    c.rotate(Math.PI / 16)
  }
  const x = (r) => (r.x - p.x) * 3.1,
    y = (r) => (r.z - p.z) * 3.1
  c.lineCap = 'round'
  for (const { a, b } of edges) {
    c.beginPath()
    c.moveTo(x(rooms[a]), y(rooms[a]))
    c.lineTo(x(rooms[b]), y(rooms[b]))
    c.lineWidth = 17
    c.strokeStyle = '#355764'
    c.stroke()
  }
  for (const r of rooms) {
    dot(
      x(r),
      y(r),
      r.r * 2.5,
      progress.seen.includes(r.id) ? '#38777b' : '#254959',
      r.id === progress.focus ? gold : '#5e9896',
      3,
    )
    dot(x(r), y(r), 6, progress.solved.includes(r.id) ? aqua : trials.includes(r.kind) ? gold : '#cfdfca')
  }
  const next = waypoint(game),
    f = Math.min(1, 118 / Math.max(0.01, dist(p, next) * 3.1))
  dot(x(next) * f, y(next) * f, 11, null, gold, 4)
  c.restore()
  c.fillStyle = '#fff6c9'
  c.strokeStyle = '#091117'
  c.lineWidth = 3
  c.beginPath()
  c.moveTo(0, -19)
  c.lineTo(12, 12)
  c.lineTo(0, 7)
  c.lineTo(-12, 12)
  c.closePath()
  c.stroke()
  c.fill()
  c.restore()
}

export function caveHUD(g, set, canvas, touch) {
  const p = g.progress,
    r = g.cavern.rooms[p.focus],
    job = g.cavern.jobs[p.job],
    action = g.action
  const due = p.timeLeft != null ? ' · Boat in ' + Math.ceil(p.timeLeft) + ' s' : ''
  const task = job ? job.actions[p.stages[p.job]] + ' · ' : p.open && r.kind === 'vault' ? 'More work · ' : ''
  const client = portsOfCall[g.s.port]
  set(
    'status',
    `<div class="strip"><b>${client.place}</b> · ${p.open ? 'Paid' : seals(g) + '/3 tasks'}${due}</div><div id="objective" class="strip">${task}${r.name}</div>`,
  )
  const at = dist(r, g.s.below) < 3.7
  const act = action && !g.guided ? `<span><kbd>E</kbd> ${action[0]}</span>` : ''
  const guide = `<span><kbd>Q</kbd> ${g.guided ? 'Stop walking' : touch ? 'Walk to task' : 'Guide me'} &nbsp; <kbd>M</kbd> Dispatch book</span>`
  set('hint', act + (at ? '' : guide))
  set(
    'tools',
    `<span><kbd>Space</kbd> ${g.cool > 0 ? 'Run in ' + g.cool.toFixed(1) : 'Run'}</span><span><kbd>M</kbd> Book</span><span><kbd>R</kbd> Leave</span>`,
  )
  compass(g, canvas)
}
