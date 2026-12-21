import { sailorCall } from './companyBook.js'
import { share, recruit } from './company.js'
import { requestFor } from './trade.js'
import { allPorts as ports } from './coasts.js'
import { windActive, exchangeStage } from './windrose.js'
import { parleyPage } from './calico.js'
import { cut } from './prints.js'
import { agree, proposal, freightTerms, proposalKey } from './bargains.js'
import { actors, contactAt, dayOf, titleOf, stoneIds } from './factors.js'
import {
  brief,
  mentioned,
  conclude,
  exchange,
  finding,
  inspect,
  inventory,
  quote,
  ready,
  receive,
  terms,
} from './exchange.js'

const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const btn = (a, t, on = false) =>
  '<button type="button" data-p="' + a + '" class="' + (on ? 'main' : '') + '">' + esc(t) + '</button>'
const describe = (list) =>
  Object.entries(list)
    .filter(([, n]) => n > 0)
    .map(([t, n]) => titleOf(t) + (n > 1 ? ' × ' + n : ''))
    .join(' · ') || 'None'
const errors = {
  busy: 'The line is busy. Try again in a minute.',
  credentials: 'The server’s API key was rejected. Check the OpenAI project and model access.',
  locked: 'Check the play code.',
  model: 'The configured model is unavailable to this project.',
  incomplete: 'The reply was incomplete. Nothing changed.',
  unconfigured: 'Live conversation needs a server key.',
  timeout: 'No reply in time. Your words are still here.',
  network: 'Could not reach the dialogue server.',
  provider: 'OpenAI could not complete the turn.',
  invalid: 'The proposed terms did not match the goods or evidence. Nothing changed.',
}
let code = ''
function portrait(item) {
  const ink = item.metal === 'silver' ? '#dbd9ce' : item.metal === 'copper' ? '#d89167' : '#dcba6f'
  const count = { vine: 12, star: 7, shell: 9, rose: 6 }[item.style]
  const petals = Array.from(
    { length: count },
    (_, n) =>
      '<g transform="rotate(' +
      (360 * n) / count +
      ')"><path d="M0 -6 Q-13 -21 0 -36 Q13 -21 0 -6 M0 -9L0 -30"/><circle cy="-39" r="1.4" fill="currentColor"/></g>',
  ).join('')
  return `<svg class="locket" viewBox="-51 -52 102 104" role="img" aria-label="Case with a ${item.style} design" style="color:${ink}"><g stroke="currentColor" fill="#311e18"><circle r="46" stroke-width="2"/><circle r="42"/><circle r="33"/><g stroke-width="1.6" fill="none">${petals}</g><circle r="11" fill="currentColor"/><circle r="8" fill="#713e31"/>${item.cut ? '<path d="M-8 3L-1 -1L6 -6L4 0L0 4Z" fill="#ead6aa"/>' : ''}<path d="M-6 -46v-4h12v4M-5 46v3h10v-3" stroke-width="2"/></g></svg>`
}
const visit = (k) => {
  const a = actors[k]
  const goal = k.endsWith('-m') ? 'stall-' + a.port : k === '1-b' ? 'garden' : 'door-' + k
  return (
    '<button class="callOn" data-a="track-' +
    goal +
    '">' +
    esc(a.name) +
    ' · ' +
    esc(a.craft) +
    '<span> · ' +
    ports[a.port].name +
    ' ↗</span></button>'
  )
}
export function ledger(s) {
  if (!s.bourse) return ''
  const w = exchange(s)
  const outstanding = Object.entries(w.people).filter(([, p]) => p.offer?.signed)
  return (
    '<div class="paperTrail"><div class="tag">Private trade · Day ' +
    w.day +
    '</div>' +
    '<p>' +
    esc(describe(inventory(s, 'you'))) +
    '</p>' +
    outstanding
      .map(
        ([k, p]) =>
          '<p><b>' +
          actors[k].name +
          ' · ' +
          ports[actors[k].port].name +
          ' · Day ' +
          p.offer.due +
          '</b><br>' +
          esc(terms(p.offer)) +
          '</p>' +
          visit(k),
      )
      .join('') +
    w.log
      .slice(-4)
      .reverse()
      .map((row) => '<div class="caption">' + row.day + ' &nbsp; ' + esc(row.text) + '</div>')
      .join('') +
    '</div>'
  )
}
export function parleyLink(s, panel) {
  const id = contactAt(s, panel)
  if (!actors[id]) return ''
  const o = s.bourse && exchange(s).people[id].offer
  return (
    '<button data-a="parley" class="callOn">' +
    (o?.signed ? 'Settle with ' : 'Speak with ') +
    actors[id].name +
    '<span> · ' +
    actors[id].craft +
    '</span></button>'
  )
}
export function startParley(g, source, root, { save, go, play, resume, settings }) {
  const s = g.s,
    id = contactAt(s, source),
    a = actors[id]
  const w = exchange(s),
    p = w.people[id]
  const calico = document.body.dataset.layout !== 'classic'
  const cases = () => stoneIds.filter((t) => [id, 'you'].includes(w.stones[t].owner))
  let focus = cases().find((t) => w.stones[t].owner === 'you') ?? cases()[0] ?? null
  const status = { connecting: true, enabled: false }
  let disposed = false,
    busy = false,
    draft = '',
    message = '',
    mode = 'talk',
    blade = false
  const freight = requestFor(s, s.port)
  if (freight?.signed && freight.buyer === a.name)
    message = 'Sample approved. Sell at the quay for ' + freight.bonus + ' extra silver.'
  if (resume) {
    mode = resume.mode
    focus = resume.focus
    draft = resume.draft
    message = resume.message
  }
  const controller = new AbortController()
  g.dialog = { emotion: 'relief', time: 0, length: 0, market: source === 'market' }
  const offerMarkup = () => {
    const o = p.offer
    if (!o) return ''
    return (
      '<div class="deed"><div class="tag">' +
      (o.signed ? 'Pledged' : o.posted ? 'Counter price' : 'Proposed terms') +
      ' · ' +
      (o.due === w.day ? 'Today' : 'Until day ' + o.due) +
      '</div>' +
      '<p>' +
      esc(terms(o)) +
      '</p><div class="moves">' +
      (ready(s, o) ? btn('settle', 'Exchange now', true) : '<i>Missing goods or silver</i>') +
      (!o.signed && o.days > 0 ? btn('promise', 'Pledge delivery') : '') +
      btn('decline', o.signed ? 'Break pledge' : 'Decline') +
      '</div></div>'
    )
  }
  function evidence() {
    if (!focus) return ''
    const item = w.stones[focus],
      mine = item.owner === 'you'
    return (
      '<div class="caseStudy">' +
      portrait(item) +
      '<section><b>' +
      titleOf(focus) +
      '</b> · ' +
      (mine ? 'Yours' : esc(a.name) + '’s') +
      '<div class="caption">' +
      item.style +
      ' motif · ' +
      (item.cut ? 'cut' : 'intact') +
      '</div>' +
      (mode === 'inspect' ? '' : btn('inspect', 'Examine')) +
      '</section></div>' +
      (mode === 'inspect'
        ? '<div class="moves">' +
          btn('case', 'Turn the case') +
          btn('weight', 'Weigh') +
          btn('paper', 'Read ticket') +
          (mine && !item.cut ? btn('core', blade ? 'Cut and lose value' : 'Use specimen knife', blade) : '') +
          '</div>'
        : '') +
      (mode === 'inspect'
        ? item.found.map((k) => '<div class="finding">' + esc(finding(item, k)) + '</div>').join('')
        : '')
    )
  }
  function speech() {
    const last = p.history.at(-1)?.reply ? p.history.at(-1) : null
    if (!last) {
      const news = p.heard.at(-1)
      return (
        '<div class="intro">' +
        (a.line ? '<p>“' + esc(a.line) + '”</p>' : '') +
        (news
          ? '<div class="caption">Word has reached ' +
            a.name +
            ' from ' +
            actors[news.from].name +
            ' about ' +
            titleOf(news.subject) +
            '.</div>'
          : '') +
        '<p>Wanted by day ' +
        p.deadline +
        ' · ' +
        titleOf(p.need) +
        '</p>' +
        '<p class="caption">' +
        (s.botica &&
        w.turn === 0 &&
        w.day === 1 &&
        id === '1-0' &&
        s.coins === 115 &&
        focus &&
        w.stones[focus].owner === 'you'
          ? 'A dealer called your piece a Goa stone. The case and its contents may have changed hands separately. '
          : '') +
        'On hand · ' +
        esc(describe(inventory(s, 'you'))) +
        '</p>' +
        (focus ? evidence() : '') +
        '<div class="caption">Ask for an opinion, name a price or seek an introduction. ' +
        a.name +
        ' knows ' +
        p.links.map((k) => actors[k].name).join(' and ') +
        '.</div></div>'
      )
    }
    return (
      '<div class="lastWord current"><span>' +
      esc(last.player) +
      '</span><p>“' +
      esc(last.reply) +
      '”</p></div>'
    )
  }
  function compose() {
    const o = proposal(s, id)
    if (!o) return voice()
    const q = freightTerms(s, id).find((r) => r.action === o.action && r.lot === o.lot)
    const verb = {
      reserve: 'Reserve',
      witness: 'Witness opening',
      sample: 'Send swatch',
      passage: 'Take passage',
    }[o.action]
    return (
      '<div class="shipment"><span>' +
      esc(q.subject) +
      '</span>' +
      btn('agree-freight-' + proposalKey(o), verb + (o.silver ? ' · ' + o.silver : ''), !o.posted) +
      (o.posted ? '' : btn('refuse-freight', 'Decline')) +
      '</div>' +
      voice()
    )
  }
  function voice() {
    if (status.connecting) return '<div class="caption">Connecting…</div>'
    if (!status.enabled)
      return (
        '<div class="caption lineState">' +
        (status.file
          ? 'Live speech needs the hosted game.'
          : status.problem
            ? 'Dialogue server unavailable.'
            : 'Live speech is off. Set OPENAI_API_KEY on the server.') +
        ' You can still inspect pieces and trade at posted prices. ' +
        (!status.file ? btn('retry', 'Reconnect') : '') +
        '</div>'
      )
    return (
      '<form id="voiceForm">' +
      (status.locked && !code
        ? '<input type="password" id="playCode" placeholder="Private play code" aria-label="Play code" required autocomplete="off">'
        : '') +
      '<div class="lineIn"><textarea id="words" placeholder="Speak to ' +
      a.name +
      '…" rows="2" aria-label="Your words" required maxlength="400">' +
      esc(draft) +
      '</textarea><button class="main" type="submit">' +
      (busy ? 'Waiting…' : calico ? 'Send' + cut('right') : 'Say it') +
      '</button></div>' +
      '<div class="caption lineState">' +
      (calico ? '<i></i>' : 'Live · ') +
      esc(status.model) +
      ' · Your words and scene go to OpenAI. Replies are fictional.</div></form>'
    )
  }
  function stockPage() {
    const yours = inventory(s, 'you'),
      theirs = inventory(s, id)
    const rows = [...new Set([...Object.keys(yours), ...Object.keys(theirs)])]
    return (
      '<div class="caption">' +
      a.name +
      ' has ' +
      p.cash +
      ' silver. Posted prices change with stock, news and demand.</div>' +
      rows
        .map((t) => {
          const bid = yours[t] && quote(s, id, t),
            ask = theirs[t] && quote(s, id, t, true)
          return (
            '<div class="row"><span>' +
            esc(titleOf(t)) +
            '<small class="caption">You × ' +
            (yours[t] || 0) +
            ' · ' +
            a.name +
            ' × ' +
            (theirs[t] || 0) +
            '</small></span>' +
            (p.offer?.signed
              ? ''
              : '<div class="moves">' +
                (bid ? btn('price-' + t, 'Sell · ' + bid.pay) : '') +
                (ask ? btn('buy-' + t, 'Buy · ' + -ask.pay) : '') +
                '</div>') +
            '</div>'
          )
        })
        .join('') +
      ledger(s) +
      btn('day', 'Wait until tomorrow')
    )
  }
  function draw(refocus = false) {
    if (disposed) return
    const focused = root.contains(document.activeElement) ? document.activeElement.dataset.p : null
    const active = cases()
    if (!active.includes(focus)) focus = active[0] ?? null
    if (calico) {
      root.dataset.motion = root.querySelector('.counter')?.dataset.leaf === mode ? 'still' : 'switch'
      root.innerHTML = (windActive() ? exchangeStage : parleyPage)({
        s,
        w,
        p,
        a,
        source,
        mode,
        focus,
        active,
        busy,
        blade,
        message,
        status,
        compose,
        record,
      })
    } else
      root.innerHTML =
        '<section class="panel counter" role="dialog" aria-label="Private trade with ' +
        esc(a.name) +
        '">' +
        '<div class="head"><div><div class="tag">' +
        esc(a.place) +
        ' · Day ' +
        w.day +
        ' · ' +
        s.coins +
        ' silver</div><h2>' +
        esc(a.name) +
        ' <i>' +
        esc(a.craft) +
        '</i></h2></div>' +
        btn('leave', 'Leave') +
        '</div>' +
        '<div class="moves tabs">' +
        ['talk', 'inspect', 'stock', 'book']
          .map((k, j) => btn(k, ['Talk', 'Examine', 'Trade', 'Record'][j], mode === k))
          .join('') +
        '</div>' +
        '<div class="scroll">' +
        (mode === 'talk'
          ? speech() + offerMarkup()
          : mode === 'stock'
            ? offerMarkup() + stockPage()
            : mode === 'book'
              ? record()
              : '') +
        (mode === 'talk' || mode === 'inspect'
          ? '<div class="moves focusRow">' +
            (active.length > 1
              ? active
                  .map((k) =>
                    btn(
                      'lot-' + k,
                      titleOf(k) + (w.stones[k].owner === 'you' ? ' · yours' : ' · ' + a.name + '’s'),
                      focus === k,
                    ),
                  )
                  .join('')
              : '') +
            '</div>'
          : '') +
        (mode === 'inspect'
          ? focus
            ? evidence() + '<p class="caption">' + a.name + ' sees each test. A cut cannot be undone.</p>'
            : '<p>No cased stones here. Ask who might have one.</p>'
          : '') +
        '</div><div role="status" class="counterNotice">' +
        esc(message) +
        '</div>' +
        (mode === 'talk' ? compose() : '') +
        '<div class="counterFoot">' +
        (source === 'host'
          ? btn('normal', 'Household work')
          : source === 'market'
            ? btn('normal', 'Market')
            : s.botica
              ? ''
              : btn('normal', 'Other business')) +
        btn('journal', 'House book') +
        btn('settings', 'Settings') +
        '<i>' +
        esc(ports[s.port].name) +
        ' · 1679</i></div></section>'
    if (mode === 'talk' && s.port >= 3) {
      const referrals = mentioned(s, id, p.history.at(-1)?.reply)
      const speech = root.querySelector('.lastWord')
      if (speech && referrals.length) {
        const nav = document.createElement('div')
        nav.className = 'referrals'
        for (const actor of referrals) {
          const b = document.createElement('button')
          b.dataset.a =
            'track-' +
            (actor.key.endsWith('-m')
              ? 'stall-' + actor.port
              : actor.key === '1-b'
                ? 'garden'
                : 'door-' + actor.key)
          b.textContent = 'Find ' + actor.name + ' · ' + actor.place
          nav.append(b)
        }
        speech.append(nav)
      }
    }
    root.querySelectorAll('button,textarea,input').forEach((el) => {
      if (el.dataset.p !== 'leave') el.disabled = busy
    })
    if (calico) {
      keyboard()
      // Restore keyboard navigation when replacing a tab or a list of findings.
      if (focused && !busy && !refocus && document.activeElement === document.body) {
        const target = Array.from(root.querySelectorAll('[data-p]')).find((b) => b.dataset.p === focused)
        target?.focus({ preventScroll: true })
      }
    }
    if (mode === 'talk' && s.openVoyage) {
      const text = root.querySelector('.stage .scroll,.counter .scroll')
      text?.insertAdjacentHTML('beforeend', sailorCall(s, id))
    }
    if (refocus && !busy && matchMedia('(pointer:fine)').matches)
      root.querySelector('#words')?.focus({ preventScroll: true })
  }
  function record() {
    return (
      sailorCall(s, id) +
      '<div class="tag">Your dealings with ' +
      a.name +
      '</div>' +
      (p.history.length
        ? p.history
            .slice()
            .reverse()
            .map((e) =>
              e.event
                ? '<p>' + esc(e.event) + '</p>'
                : '<div class="lastWord"><span>Day ' +
                  e.day +
                  ' · ' +
                  esc(e.player) +
                  '</span><p>' +
                  esc(e.reply) +
                  '</p>' +
                  (e.proposed ? '<i>' + esc(e.proposed) + '</i>' : '') +
                  '</div>',
            )
            .join('')
        : '<p class="caption">No dealings recorded yet.</p>') +
      '<div class="tag">Find a contact · leave and follow the route</div>' +
      '<div class="caption">People known to ' +
      a.name +
      '</div>' +
      p.links.map(visit).join('') +
      '<div class="tag">Other people here</div>' +
      Object.keys(actors)
        .filter((k) => actors[k].port === a.port && id !== k && !p.links.includes(k))
        .map(visit)
        .join('') +
      ledger(s)
    )
  }
  async function check() {
    status.file = location.protocol === 'file:'
    status.problem = false
    try {
      if (!status.file) {
        const res = await fetch('/api/parley', { cache: 'no-store', signal: controller.signal })
        if (!res.ok) throw Error()
        Object.assign(status, await res.json())
      }
    } catch {
      status.problem = true
    }
    status.connecting = false
    draw()
  }
  async function submit(e) {
    e.preventDefault()
    if (disposed || busy || !status.enabled || !draft.trim()) return
    code = root.querySelector('#playCode')?.value || code
    const line = draft.trim(),
      context = brief(s, id, focus)
    busy = true
    message = ''
    draw()
    const timeout = new AbortController()
    const abort = () => timeout.abort()
    const timer = setTimeout(abort, 19000)
    controller.signal.addEventListener('abort', abort, { once: true })
    try {
      const res = await fetch('/api/parley', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(code ? { 'x-play-code': code } : {}) },
        body: JSON.stringify({ line, context }),
        signal: timeout.signal,
      })
      const data = await res.json()
      if (disposed) return
      if (!res.ok) {
        if (data.error === 'locked') code = ''
        message = errors[data.error] || errors.provider
        return
      }
      try {
        if (!receive(s, id, focus, line, data.turn)) {
          message = errors.invalid
          return
        }
      } catch (error) {
        console.error('Could not apply the exchange', error)
        message = 'The reply could not be recorded.'
        return
      }
      draft = ''
      g.dialog = {
        market: source === 'market',
        time: 0,
        emotion: data.turn.feeling,
        length: Math.min(14, data.turn.speech.length / 15),
      }
      if (data.turn.appraisal !== 'none') message = 'Finding in Examine. '
      if (data.turn.dispatch) message += 'A note goes to ' + actors[data.turn.dispatch.recipient].name + '.'
      play('paper')
      save()
    } catch {
      message = timeout.signal.aborted ? errors.timeout : errors.network
    } finally {
      clearTimeout(timer)
      controller.signal.removeEventListener('abort', abort)
      busy = false
      draw(true)
    }
  }
  function click(e) {
    const op = e.target.closest('[data-p]')?.dataset.p
    if (!op || disposed) return
    if (op === 'leave') return go('close')
    if (busy) return
    if (op === 'settings') return settings({ mode, focus, draft, message })
    message = ''
    if (op === 'meal' || op === 'sign') {
      const result = op === 'meal' ? share(s, id) : recruit(s, id)
      message = result
        ? op === 'meal'
          ? 'You ate together. Ask about a berth.'
          : a.name + ' signed on.'
        : 'No room or provisions for another hand.'
      save()
      play('paper')
      draw()
      return
    }
    if (op.startsWith('agree-freight-')) {
      message = agree(s, id, op.slice(14)) ? 'Entered in your manifest.' : 'The terms have changed.'
      g.nextPort = s.destination
      save()
      play('paper')
    }
    if (op === 'refuse-freight') {
      p.shipment = null
      save()
    }
    if (op === 'counter') {
      mode = 'talk'
      draw()
      root.querySelector('#words')?.focus()
      return
    }
    if (op === 'normal') return go(source === 'factor' ? 'map' : source)
    if (op === 'journal') return go('journal')
    if (op === 'retry') {
      status.connecting = true
      draw()
      return check()
    }
    if (op !== 'core') blade = false
    if (['talk', 'inspect', 'stock', 'book'].includes(op)) {
      if (calico && mode !== op) play('paper')
      mode = op
    }
    if (op.startsWith('lot-')) focus = op.slice(4)
    if (['case', 'paper', 'core', 'weight'].includes(op)) {
      if (op === 'core' && !blade) {
        blade = true
        message = 'A shaving will expose the inside and lower the price of an intact piece.'
      } else if (inspect(s, id, focus, op)) {
        play('paper')
        save()
      }
    }
    if ((op.startsWith('price-') || op.startsWith('buy-')) && !p.offer?.signed) {
      const q = quote(s, id, op.split('-')[1], op.startsWith('buy-'))
      if (q) p.offer = { ...q, due: w.day, posted: true }
      save()
    }
    if (['settle', 'promise', 'decline'].includes(op)) {
      if (conclude(s, id, op)) {
        message =
          op === 'settle'
            ? 'Exchanged · recorded in your book'
            : op === 'promise'
              ? 'Pledged · check your book for the due date'
              : 'Terms withdrawn'
        if (mode === 'talk' && op === 'settle') mode = 'stock'
        play(op === 'settle' ? 'silver' : 'paper')
        save()
      } else message = 'The terms no longer hold.'
    }
    if (op === 'day') {
      s.ship.day = Math.floor(s.ship.day) + 1
      exchange(s)
      message = 'Day ' + dayOf(s) + ' · ' + a.name + ' now seeks ' + titleOf(p.need) + '.'
      save()
    }
    draw()
  }
  function input(e) {
    if (e.target.id !== 'words') return
    draft = e.target.value
    if (calico) {
      e.target.style.height = 'auto'
      e.target.style.height = e.target.scrollHeight + 2 + 'px'
    }
  }
  function enter(e) {
    if (e.target.id === 'words' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault()
      root.querySelector('form')?.requestSubmit()
    }
  }
  // Mobile browsers can move the visual viewport without resizing the canvas.
  const screen = window.visualViewport
  function keyboard() {
    const writing = root.contains(document.activeElement) && document.activeElement.matches('textarea,input')
    const shown = writing && screen && screen.height < innerHeight * 0.83
    root.classList.toggle('typing', !!shown)
    if (shown) {
      root.style.setProperty('--available', screen.height + 'px')
      root.style.setProperty('--viewportTop', screen.offsetTop + 'px')
    }
  }
  if (calico) {
    screen?.addEventListener('resize', keyboard)
    screen?.addEventListener('scroll', keyboard)
    root.addEventListener('focusin', keyboard)
    root.addEventListener('focusout', keyboard)
  }
  root.addEventListener('click', click)
  root.addEventListener('input', input)
  root.addEventListener('keydown', enter)
  root.addEventListener('submit', submit)
  draw()
  check()
  save()
  return () => {
    disposed = true
    controller.abort()
    if (calico) {
      screen?.removeEventListener('resize', keyboard)
      screen?.removeEventListener('scroll', keyboard)
      root.removeEventListener('focusin', keyboard)
      root.removeEventListener('focusout', keyboard)
      root.classList.remove('typing')
      root.style.removeProperty('--available')
      root.style.removeProperty('--viewportTop')
    }
    root.removeEventListener('click', click)
    root.removeEventListener('input', input)
    root.removeEventListener('keydown', enter)
    root.removeEventListener('submit', submit)
  }
}
