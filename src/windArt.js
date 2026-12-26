// Engraved compass cards. They use the same clockwise angles as the traveler and
// the pilot chart. These are illustrations, not fonts.
const copies = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const art = (name, box, html) =>
  `<svg class="${name}" viewBox="${box}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${html}</svg>`
const turn = (n, f) => copies(n, (i) => `<g transform="rotate(${(360 * i) / n})">${f(i)}</g>`)
const circle = (r, attrs = '') => `<circle r="${r}" ${attrs}/>`
const cardinal = (a, b) =>
  `<path d="M0 -${a} L-${b} 0H${b}Z" fill="currentColor"/><path d="M0 -${a} V0H${b}Z" fill="var(--ws)"/>`
function rose(bold) {
  return `<g stroke-width="1.3">${circle(65)}${circle(61)}${circle(38)}
 ${turn(32, (i) => `<path d="M0 -64v${i % 4 ? 4 : 9}"/>`)}
 ${turn(16, (i) => (i % 2 ? cardinal(51, 6) : ''))}
 <g color="var(--wax)">${turn(8, (i) => (i % 2 ? cardinal(72, 10) : ''))}</g>
 ${turn(4, (i) => cardinal(i ? 84 : 94, 14))}
 ${bold ? turn(8, () => '<path d="M-5-30L0-54 5-30 0-34Z" fill="var(--ws)"/>') : ''}
 ${circle(15, 'fill="var(--ws)"')}${circle(9, 'fill="var(--wax)"')}</g>`
}
export const star = art('roseSign', '-98 -98 196 196', rose(false))
export const face = art(
  'roseFace',
  '-318 -318 636 636',
  `
 ${circle(303, 'fill="var(--ws)" stroke-width="2"')}
 ${[300, 293, 279, 272, 265, 121, 116, 96].map((r) => circle(r)).join('')}
 ${turn(120, (i) => `<path d="M0 -293v${i % 5 ? 6 : 14}" stroke-width="${i % 5 ? 1 : 2.5}"/>`)}
 ${turn(64, (i) => `<path d="M-6-276 0-268 6-276Z" fill="${i % 2 ? 'var(--wax)' : 'currentColor'}" stroke="none"/>`)}
 ${turn(8, () => '<g transform="rotate(22.5)"><path d="M0-121V-265M-5-257 0-242 5-257 0-262Z" fill="currentColor"/><circle cy="-130" r="2" fill="var(--wax)"/></g>')}
 ${turn(72, (i) => `<path d="M0-116v${i % 3 ? 6 : 12}"/>`)}
 ${rose(true)}
 <path class="dialArrow" d="M-10-112 0-149 10-112 0-118Z" stroke="var(--ws)" stroke-width="2" fill="var(--wax)"/>
`,
)
export const eclipse = art(
  'eclipse',
  '-20 -20 40 40',
  `${turn(12, (i) => `<path stroke-width="1.7" d="M0 -12v-${i % 2 ? 3 : 6}"/>`)}${circle(9, 'stroke-width="1.8"')}<path d="M0-9a9 9 0 0 0 0 18Z" fill="currentColor"/>`,
)
export const arrow = art(
  'nib',
  '0 0 42 16',
  '<path d="M1 8h38M30 2l10 6-10 6 3-6Z" fill="currentColor" stroke-width="1.4"/>',
)
export const roseMarks = {
  map: 'M3 7L14 4l10 4 12-4v28l-12 4-10-4-11 4Z M14 4v28m10-24v28M6 27c2-8 5-4 8-10s6-1 10-3 3-5 9-5M9 12l-3 3m0-3 3 3m21 9 4 4m0-4-4 4',
  journal:
    'M10 6Q19 2 31 6v30q-10-4-21 0V6ZM9 6 5 8v29l5-1M6 11h4m-4 18h4m5-15q5-2 11-1m-11 4q5-2 10-1m-10 5q4-2 7-1m3 15v-8h4v10l-2-2-2 1M14 8q5-1 13 0',
  bag: 'M5 16V9q13-7 28 0v7M3 16h34v17H3Zm5-8v7m1 4v14m21-14v14m0-26v9M17 16v6h5v-6m-18 13h32M14 6V4h10v2',
  ship: 'M2 27q15 6 35-1l-8 9H10ZM16 29V3L4 22l12 2m2-17 10 14-10 3Zm10 17v-12l9 10-7 2M6 32q10 3 25-1M16 5l-7 1 4-3h4',
  kit: 'M13 5 4 10l-2 9 5 4 4-6-2 18h22l-2-18 4 6 5-4-2-9-9-5q-5 6-14 0Zm-2 19q9 3 18 0M10 27q11 3 19 0M13 5l6 9 8-9m-1 20-8-12-4-7m10 21 4 6',
  settings:
    'M17 3h6l1 5 4 2 5-2 3 5-4 4v5l4 4-3 5-5-2-4 2-1 5h-6l-1-5-4-2-5 2-3-5 4-4v-5l-4-4 3-5 5 2 4-2ZM12 20a8 8 0 1 0 16 0 8 8 0 1 0-16 0Zm5 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',
  survey: 'M4 28l7-3 16-15 5 3 3 6-21 9-6 6ZM24 13l7 8m-11-4 6 7M11 23l4 6M8 5v12m-5-6h10M31 26v11m-5-5h10',
  'co:offers':
    'M14 19a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM3 34q0-12 11-12t11 12ZM25 8a5.5 5.5 0 1 1 1 11M28 22q9 0 9 12h-6M10 27l4 4 4-4',
  help: 'M7 30l-2-9q-1-4 3-3l5 5V9q2-5 4 0v9-13q2-4 4 0v12-11q3-3 4 1v12-9q3-3 4 1l2 12-4 9v4H13v-3ZM13 26q6-5 12-1M13 32h14',
}
export const sign = (k) => art('woodIcon', '0 0 40 40', `<path d="${roseMarks[k]}" stroke-width="1.85"/>`)
