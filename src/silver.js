// Silver on the page: a small heap that grows with the purse, and the count
// beside it, which rolls to its new figure when a deal is done.
// The coins are cobs, the rough-cut pieces of eight from Mexico and Potosi that
// paid for coffee in Yemen and cloth at Surat: a cross with balls at its ends,
// on a lump of silver clipped to weight.
const { min, max } = Math

const blanks = [
  'M-8-6-2-10 5-9 10-3 9 4 4 9-4 10-9 5-10-1Z',
  'M-9-4-5-9 2-10 8-7 10 0 7 7 0 10-7 8-10 2Z',
  'M-7-8 1-10 9-6 9 2 6 8-2 9-8 7-10 0Z',
  'M-10-3-6-8 0-9 7-8 9-1 8 6 2 10-6 8-9 4Z',
]
const cross = 'M0-6V6M-6 0H6M-2-6H2M-2 6H2M-6-2V2M6-2V2'
const pellets = 'M-3.4-3.4h.1M3.3-3.4h.1M-3.4 3.4h.1M3.3 3.4h.1'
// Where each coin lies, in the order a heap is built.
const lies = [
  [13, 20],
  [30, 20],
  [21, 11],
  [-4, 20],
  [5, 11],
  [13, 2],
  [47, 20],
  [38, 11],
  [30, 2],
  [21, -7],
]
const steps = [1, 15, 40, 80, 140, 220, 350, 550, 900, 1500]
export const heaped = (n) => steps.filter((v) => n >= v).length
export function heap(n) {
  const some = lies.slice(0, max(1, heaped(n))),
    left = min(...some.map((c) => c[0])) - 12,
    top = min(...some.map((c) => c[1])) - 12
  const coin = ([x, y], i) =>
    `<g style="--x:${x + 4}" transform="translate(${x} ${y}) rotate(${(i * 67) % 90})"><path class="rim" d="${blanks[i % 4]}" transform="translate(1.2 2)"/><path class="face" d="${blanks[i % 4]}"/><path class="mark" d="${cross}${pellets}"/></g>`
  // Upper coins lie over lower ones.
  const pile = some.map((c, i) => [c, i]).sort((a, b) => b[0][1] - a[0][1])
  const w = max(...some.map((c) => c[0])) + 13 - left,
    h = 35 - top
  return `<svg class="heap${n > 0 ? '' : ' none'}" aria-hidden="true" viewBox="${left} ${top} ${w} ${h}" style="--w:${w};--h:${h}">${pile.map((p) => coin(...p)).join('')}</svg>`
}
export const purse = (n, whose = '') =>
  `<span class="purse${whose ? ' theirs' : ''}" role="img" aria-label="${whose ? whose + ' ' : ''}${n} silver" data-n="${n}">${heap(n)}<b>${n}</b></span>`

// A price on a button: what pressing it does, and for how much.
export const priceTag = (verb, n) => `<span>${verb}</span> <b class="sum">${n}</b>`

// ── A deal ──
const whose = (el) => el.getAttribute('aria-label').replace(/\d+ silver$/, '')
// Every purse on the page, by its owner.
export const purses = () =>
  new Map([...document.querySelectorAll('.purse')].map((el) => [whose(el), Number(el.dataset.n)]))
// The digits that changed, each with the one it replaces, lined up from the right.
export function rolled(was, n) {
  const from = String(was).padStart(String(n).length),
    old = from.slice(from.length - String(n).length)
  return [...String(n)].map((d, i) => [d, old[i].trim()])
}
// Roll each purse from what it held before. Silver coming in rises into the
// count, silver going out drops away from it.
export function rollPurses(had) {
  for (const el of document.querySelectorAll('.purse')) {
    const was = had.get(whose(el)),
      n = Number(el.dataset.n)
    if (was === undefined || was === n) continue
    const [coins, count] = el.children,
      digits = rolled(was, n)
    count.innerHTML = digits
      .map(([d, old], i) =>
        d === old
          ? `<i>${d}</i>`
          : `<i class="roll" data-was="${old}" style="--i:${digits.length - 1 - i}">${d}</i>`,
      )
      .join('')
    el.dataset.flow = n > was ? 'in' : 'out'
    coins.classList.add('glint')
    if (!el.matches('.theirs'))
      el.insertAdjacentHTML(
        'beforeend',
        `<em aria-hidden="true">${n > was ? '+' : '−'}${Math.abs(n - was)}</em>`,
      )
  }
}
