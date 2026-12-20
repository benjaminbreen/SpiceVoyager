// Engraved compass cards and port vignettes. The compass uses the same clockwise
// angles as the traveler and the pilot chart. These are illustrations, not fonts.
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
export const coins = art(
  'purseCut',
  '0 0 34 28',
  `<path d="M2 16v6c2 6 23 5 25 0v-6M2 19c2 6 23 5 25 0" stroke-width="1.6"/><ellipse cx="14.5" cy="16" rx="12.5" ry="4.5" stroke-width="1.6"/><g transform="translate(22 11)" stroke-width="1.6">${circle(10, 'fill="var(--ws)"')}${circle(7)}<path d="M0-4l3 4-3 4-3-4Z" fill="currentColor"/></g>`,
)
const ink = 'currentColor'
const print = (d, color = ink, stroke = 'none') => `<path d="${d}" fill="${color}" stroke="${stroke}"/>`
const house = (x, y, h, w, tower = false) => `<g transform="translate(${x} ${y})">
${print(`M0 0V-${h}l${w / 2}-${w * 0.34} ${w / 2} ${w * 0.34}V0Z`)}
${tower ? `<path d="M${w * 0.5}-${h}v-${w * 0.93}m-3 4h6" stroke-width="1.75"/>` : ''}
<g stroke="var(--ws)" stroke-width="1">
${copies(Math.max(1, Math.floor(h / 15)), (j) => `<path d="M1 -${h - 1 - j * 15}h${w - 2}m-${w * 0.21} 8v-4m-${w * 0.23} 4v-4m-${w * 0.23} 4v-4"/>`)}
${copies(Math.floor(h / 2.8), (j) => `<path d="M1 -${h - 2 - j * 2.8}l${w * 0.22}-2"/>`)}
</g></g>`
const palm = (x, y, sz) => `<g transform="translate(${x} ${y}) scale(${sz})">
${print('M0 0Q7-39-5-79Q10-39 5 0Z')}
<g transform="translate(-5,-78)">${[-108, -77, -43, -12, 19, 52, 87, 127, 150]
  .map(
    (a, j) => `<g transform="rotate(${a}) scale(${j % 2 ? 0.8 : 1})">
${print('M0 0Q7-19 31-22Q24-16 20-15L22-19 16-13 17-17 12-9 12-14 7-6 7-10Z')}</g>`,
  )
  .join('')}</g></g>`
const boat = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
${print('M-54-19Q-5-5 54-21L34-3H-32ZM-3-91Q-7-26-48-29ZM-1-84L27-33-4-22ZM23-60L48-29 24-26Z')}
<path d="M-7-11V-95m30 79v-51M-52-27 0-95M12-42 37-69M-52-22Q0-10 51-24M-47-18-7-83M47-21 22-60" stroke-width="1.7"/>
<g stroke="var(--ws)"><path d="M-34-13Q0-4 41-15M-29-8l11-1m1 3 31-2"/><path d="M-1-76L23-34l-23 8ZM26-51l18 21-18 2Z"/>
${copies(8, (i) => `<path d="M${2 + i * 2.55} ${-31 - i * 0.45}l-${i * 0.75 + 2} -${33 - i * 4.65}"/>`)}</g>
${print('M-6-95C-20-103-25-89-40-94L-29-90-33-87C-19-84-17-95-6-92Z', 'var(--wax)')}</g>`
function portArt(i) {
  const city =
    i === 1
      ? house(94, 161, 56, 18, true) +
        house(142, 161, 56, 18, true) +
        house(111, 161, 42, 32, true) +
        '<path d="M116 115Q127 89 139 115Z" fill="currentColor"/>' +
        house(187, 161, 32, 46) +
        house(181, 161, 48, 14, true)
      : i === 2
        ? house(95, 161, 35, 59) +
          house(82, 161, 51, 16) +
          house(140, 161, 51, 16) +
          print('M162 137Q145 99 182 92Q218 101 204 137Z') +
          house(153, 161, 26, 55)
        : house(95, 161, 22, 42) +
          house(74, 161, 31, 25) +
          palm(142, 161, 0.91) +
          palm(164, 164, 0.7) +
          house(143, 162, 12, 51)
  return art(
    'horizonCut',
    '0 0 600 218',
    `
 <g transform="translate(356 101)" stroke="var(--wax)">
 ${copies(68, (k) => `<path d="M0-65v-${k % 2 ? 11 : 24}" transform="rotate(${k * 4 - 134})"/>`)}
 ${circle(56, 'fill="var(--wax)"')}
 <g stroke="var(--ws)" stroke-width="2.3">${copies(18, (k) => `<path d="M-57 ${k * 3 + 2}h114"/>`)}</g>
 </g>
 <path d="M66 140Q135 94 262 131T447 122Q502 83 564 149L555 166H31Z" fill="currentColor" opacity=".12" stroke="none"/>
 <g stroke-width="1.1">${copies(23, (k) => `<path d="M${45 + Math.cos(k) * 27} ${155 + k * 0.64} l${464 + Math.sin(k * 8) * 42} 0"/>`)}</g>
 ${i === 3 ? '' : city}
 ${copies(10, (k) => house(38 + k * 23, 164, 10 + ((k * 11) % 17), 21))}
 ${palm(74, 164, 0.73)}${palm(42, 162, 1.07)}${palm(223, 160, 0.67)}
 ${boat(427, 162, 0.6)}${boat(309, 181, 1.17)}${boat(533, 170, 0.43)}
 <path stroke-width="2" d="M184 56q8-4 12 3 2-7 12-9m-42 17q4-3 10 0 3-6 8-6m297 25q6-5 12 0 3-6 11-8m-40-9q10-1 12 4 3-6 10-8"/>
 ${copies(11, (k) => `<path stroke-width="${k % 3 ? 1.1 : 2}" d="M${9 + k * 18 + Math.cos(k * 3) * 8} ${171 + k * 3.8}${copies(23 - k * 2, (j) => `q6 ${(j + k) % 2 ? -2.5 : -4} 12 0t12 0`)}"/>`)}
 `,
  )
}
export const horizon = [0, 1, 2, 3].map(portArt)
export const divider = art(
  'windDivider',
  '0 0 200 22',
  '<path d="M0 11H78L87 8 80 11 87 14 78 11M200 11H122L113 8 120 11 113 14 122 11"/><path fill="currentColor" d="M100 1 102 9 111 11 102 13 100 21 98 13 89 11 98 9Z"/>',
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
  orders:
    'M2 27q15 6 35-1l-8 9H10ZM16 29V3L4 22l12 2m2-17 10 14-10 3Zm10 17v-12l9 10-7 2M6 32q10 3 25-1M16 5l-7 1 4-3h4',
  kit: 'M13 5 4 10l-2 9 5 4 4-6-2 18h22l-2-18 4 6 5-4-2-9-9-5q-5 6-14 0Zm-2 19q9 3 18 0M10 27q11 3 19 0M13 5l6 9 8-9m-1 20-8-12-4-7m10 21 4 6',
  settings:
    'M17 3h6l1 5 4 2 5-2 3 5-4 4v5l4 4-3 5-5-2-4 2-1 5h-6l-1-5-4-2-5 2-3-5 4-4v-5l-4-4 3-5 5 2 4-2ZM12 20a8 8 0 1 0 16 0 8 8 0 1 0-16 0Zm5 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',
  survey: 'M4 28l7-3 16-15 5 3 3 6-21 9-6 6ZM24 13l7 8m-11-4 6 7M11 23l4 6M8 5v12m-5-6h10M31 26v11m-5-5h10',
  help: 'M7 30l-2-9q-1-4 3-3l5 5V9q2-5 4 0v9-13q2-4 4 0v12-11q3-3 4 1v12-9q3-3 4 1l2 12-4 9v4H13v-3ZM13 26q6-5 12-1M13 32h14',
}
export const sign = (k) => art('woodIcon', '0 0 40 40', `<path d="${roseMarks[k]}" stroke-width="1.85"/>`)
