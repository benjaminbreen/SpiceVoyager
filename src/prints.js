// Small two-colour cuts for Calico. The shapes inherit ink from the page.
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const plate = (box, content, cls = '') =>
  `<svg aria-hidden="true" class="${cls}" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">${content}</svg>`
const marks = {
  talk: 'M4 7q6-5 12-2t4 10q-2 5-10 4l-6 3 1.5-5.8Q1 13 4 7ZM8 10h9M8 13h6',
  inspect: 'M4 10a6.8 6.8 0 1 0 13.6 0 6.8 6.8 0 1 0-13.6 0M15.8 15l5.7 5.9-1.3 1.1-5.6-6M7 10a4 4 0 0 1 4-4',
  stock: 'M12 3v16M8 21q4-3 8 0H8M3 7l9-1 9 1M12 1v2M5 7l-3 8h6L5 7m14 0-3 8h6l-3-8M2 15q3 5 6 0m8 0q3 5 6 0',
  book: 'M3 3l14 1.5v17L3 20ZM6 4v16M18 6l3-1v15l-4 1.5M9 9l5 .6M9 12l5 .6',
  right: 'M2 12h20M15 6l7 6-7 6',
  back: 'M22 12H2m7-6-7 6 7 6',
  leave: 'M14 4h6v16h-6m-4-3-6-5 6-5M4 12h12',
  feather: 'M2 22 16 8M5 19C5 9 12 4 22 2c-1 5-2 8-5 11l-4 1 2 1-3 2-7 2Z',
  chest: 'M3 9V7q0-3 4-3h10q4 0 4 3v2H3Zm0 1v9h18v-9M7 4v15M17 4v15m-7-9v3h4v-3',
  pearl: 'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M8 10q0-2 3-3m-1 9q4 2 6-2',
  house: 'M2 11 12 3l10 8M5 9v11h14V9M9 20v-6q3-4 6 0v6M2 21h20',
  silver: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0m6-3 2.5 3-2.5 3-2.5-3Z',
  leaf: 'M12 21Q11 8 21 4q0 12-9 13M3 6q11 1 9 11Q4 16 3 6Zm9 12-5-8m5 7 5-6',
  close: 'M5 5l14 14M19 5 5 19',
  sail: 'M2 16q11 3 20-1l-4 5H6ZM12 17V2L4 13l8 1m3-9 5 8-5 1Z',
  compass: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0Zm5 5 2-7 6-3-2 7Zm2-7 4 4',
  bellows: 'M5 20V7l14-3v13M5 11l14-3M5 17c-7-1-5 7 0 3m14-6c-7-1-5 7 0 3',
  controls: 'M7 14h6m-3-3v6m6-5v.1m2 3v.1M9 7h6q5-2 6 5l1 6q0 4-6-1H8q-6 5-6 1l1-6q1-7 6-5Z',
  map: 'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2Zm7-2v16m6-14v16',
  port: 'M1 20h22M4 20V9l-2 1L12 3l10 7-2-1v11M9 20v-5a3 3 0 0 1 6 0v5M6 10h12M11 7h2',
  knife: 'M3 20 7 16l2 2-4 4Zm5-4 9-12 5-2-2 5-11 10M6 13l6 6',
  paper: 'M6 2h14v17q0 3-3 3H5q-3 0-3-4h13q0 4 3 4M6 18V2m4 5h6m-6 4h5m-5 3h3',
  case: 'M2 11 12 6l10 5-10 6Zm0 0v4l10 5 10-5v-4m-10 6v3m-3-9 3-1 3 1-3 2Z',
  check: 'M3 13l6 6L21 5',
}
export const cut = (key) =>
  plate('0 0 24 24', `<path stroke-width="1.65" d="${marks[key] || marks.compass}"/>`, 'cut')

function flower(n = 8) {
  return (
    repeat(
      n,
      (i) =>
        `<g transform="rotate(${(360 * i) / n})"><path d="M-1 0Q-6-6-2-9L0-11 2-9Q6-6 1 0Z" fill="currentColor" stroke="none"/><path d="M0-3V-8" stroke="var(--petal)" stroke-width=".75"/></g>`,
    ) + '<circle r="3.6" fill="var(--petal)" stroke-width=".7"/><circle r="1.5" fill="currentColor"/>'
  )
}
export const rosette = plate('-12 -12 24 24', flower(), 'floret')
const leaf = `<path fill="currentColor" stroke="none" d="M0 0Q-8-19 2-39C4-22 14-9 0 0Z"/><path d="M0 1Q4-13 2-32${repeat(6, (i) => ` M2 ${-6 - i * 3.6}l3 -5m-3 4-4-5`)}" stroke="var(--petal)" stroke-width=".67"/>`
const sprig = (x, y, r, scale, c = 'currentColor') =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${scale})" color="${c}">${leaf}</g>`
const bloom = (x, y, r, scale) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${scale})" color="var(--dye)">${flower(9)}</g>`
// A bent flowering stem printed in the outside margin.
export const vine = plate(
  '0 0 240 205',
  `<path stroke-width="2.5" d="M236 199C132 163 231 43 120 48 69 51 49 94 5 54M188 124Q173 85 117 96T56 138M128 49Q117 38 107 22M214 185Q165 161 140 171M174 100Q132 134 126 149M189 139C223 120 192 63 233 42"/>
${[
  [188, 130, -54, 1.33],
  [186, 113, 16, 1.53],
  [183, 91, -54, 1.34],
  [159, 58, 13, 1.25],
  [151, 53, -27, 1.34],
  [115, 48, -53, 1.12],
  [84, 60, -35, 1.17],
  [78, 63, -113, 0.96],
  [62, 68, -66, 0.92],
  [128, 96, -41, 1.14],
  [123, 96, -129, 0.99],
  [98, 100, -73, 1.17],
  [97, 100, -153, 1.3],
  [171, 103, -139, 1.22],
  [151, 121, -118, 0.95],
  [206, 182, -34, 1.55],
  [187, 172, -114, 1],
  [203, 122, 48, 1.23],
  [211, 84, 25, 1.12],
  [211, 74, -20, 1.11],
  [215, 183, 23, 1.52],
  [18, 61, 16, 0.61],
]
  .map((args) => sprig(...args))
  .join('')}
${bloom(54, 138, 10, 2.3)}${bloom(108, 22, -10, 1.24)}${bloom(124, 153, 5, 1.75)}${bloom(20, 50, 30, 1.32)}${bloom(221, 32, -6, 1.86)}
${repeat(7, (i) => `<circle cx="${27 + 13 * i}" cy="${177 + 8 * Math.sin(i * 1.4)}" r="1.5" fill="currentColor"/>`)}`,
  'printVine',
)

export const ship = plate(
  '0 0 210 104',
  `<g stroke-width="1.55">
<path d="M49 68Q93 85 163 66L148 82Q111 92 61 83ZM58 74Q101 86 158 72M60 78Q100 89 153 77M48 67l-9-3 21 9m86-4 3-7h10l3 5"/>
<path d="M92 76V8m42 64V28M50 56l56-44M45 60l64-48M64 49q-6 13-12 15l35 5 14-51Zm-1 3-5 11 28 4 11-43M104 24l22 36-32 11Zm2 9 15 25-24 9M114 49l31-24m-14 13-11 26 38-8-14-26Z"/>
<path d="M92 9Q76 3 65 11q10-2 15 2 6 2 12-1ZM134 28q-6-6-18-2l13 4Z" fill="currentColor"/>
<path d="M40 64 92 16m42 14 33 35M32 26q6-3 11 3 2-6 10-8m114 14q6-1 9 4 5-5 11-5M30 43q5-2 8 1 2-4 6-5"/>
</g>
${repeat(7, (i) => `<path d="M${67 + i * 7} ${77 + (i % 3)}v5M${84 - i * 3} ${65 - i * 0.4}l${11 - i * 0.1} ${-36 + i * 4}M${125 + i * 3} ${62 - i * 0.59}l${10 - i * 0.9} ${-20 + i * 1.5}"/>`)}
${repeat(6, (i) => `<path d="M${8 + Math.abs(i - 2) * 11} ${84 + i * 3.2}${repeat(10 - Math.abs(i - 2), (j) => `q5 ${(i + j) % 2 ? -2 : -3} 9 0t9 0`)}" stroke-width="${i % 2 ? 0.8 : 1.5}"/>`)}
<path d="M12 75h26m-17 4h32m110-2h34m-26-4h16M37 59h-9m143 0h11"/>
`,
  'shipCut',
)

export function jewel(stone) {
  const n = { vine: 12, star: 8, rose: 6, shell: 9 }[stone.style]
  const tint = { silver: '#d5d3c1', copper: '#cf8259', 'gilt brass': '#dba164' }[stone.metal]
  const rays = repeat(
    n,
    (i) =>
      `<g transform="rotate(${(i * 360) / n})"><path d="M0-8C-14-20 -9-31 0-40 9-31 14-20 0-8Z" fill="${tint}"/><path d="M0-12Q-10-22 0-34Q10-22 0-12ZM0-14V-30M0-18l-4-6m4 2 4-5"/><circle cy="-37" r="1.25" fill="currentColor"/></g>`,
  )
  return plate(
    '-57 -63 114 121',
    `<g stroke-width="1.3"><circle cy="3" r="50" fill="currentColor"/><path d="M-6-48v-4a6 6 0 1 1 12 0v4Z" fill="${tint}"/><circle cy="-52" r="3"/><circle r="50" fill="${tint}"/><circle r="47"/><circle r="41" fill="#693831"/>
${repeat(48, (i) => `<circle transform="rotate(${i * 7.5})" cy="-44" r="1.45" fill="#ffe5ab" stroke-width=".7"/>`)}${rays}
<circle r="13" fill="${tint}"/><circle r="10" fill="#892e27"/><circle r="7" fill="#b6412a"/><path d="M-6-2Q-2-9 4-5" stroke="#ffe7b7" stroke-width="2.5"/>
${stone.cut ? '<path d="M-10 7 2-8 1-3 10-6-1 7Z" fill="#f4daab"/>' : ''}</g>`,
    'jewel',
  )
}

// Cargo marks are indexed by the persistent freight IDs in trade.js.
const pearl = (x, y, r) =>
  `<g transform="translate(${x} ${y}) scale(${r})"><circle r="6" fill="#f5ebda"/><path d="M-3 3Q2 7 5 1" stroke="#967169" stroke-width="1.6"/><circle cx="-2" cy="-2" r="1.8" stroke="none" fill="white"/></g>`
const goods = [
  `<path d="M11 33 29 9Q35 5 40 13L55 35Z" fill="#b1947d"/>${[
    [20, 26, 1],
    [31, 20, 0.91],
    [40, 22, 1.2],
    [32, 30, 0.9],
    [19, 34, 1.1],
    [46, 32, 1],
    [27, 36, 1.1],
    [35, 36, 0.9],
    [54, 40, 0.76],
    [11, 44, 0.62],
  ]
    .map((a) => pearl(...a))
    .join(
      '',
    )}<path fill="#e1ac77" d="M7 33Q15 38 17 35T26 37T35 37T43 35T56 33Q47 51 24 47Q13 44 7 33Z"/><path d="M15 37l8 9m1-9 4 10m5-10v10m7-11-3 10m11-10-6 9"/>`,
  `<g fill="none" stroke-width="6">${repeat(4, (i) => `<g transform="translate(31 ${32 - i * 5})"><ellipse rx="21" ry="9"/><ellipse rx="21" ry="9" stroke="#c59251" stroke-width="4"/><ellipse rx="21" ry="9" stroke-width="2" stroke-dasharray="1 4"/></g>`)}</g><path d="M11 28Q5 48 40 43l12-1" stroke-width="5"/><path d="M11 28Q5 48 40 43l12-1" stroke-width="3" stroke="#bd834d"/>`,
  `<path d="M7 23 39 8 59 19V35L27 49 7 39Z" fill="#a33a2c"/><path d="M7 23 27 33 59 19M8 32l19 9 31-14m-31 5v17" stroke="#edc694" stroke-width="2"/>${repeat(3, (i) => repeat(4, (j) => `<path fill="#f4cca0" d="M${16 + i * 6 + j * 6} ${22 + i * 3 - j * 2.65}l-2-2 3-1 2 2Z"/>`))}`,
  [17, 32, 47]
    .map(
      (x, i) =>
        `<g transform="translate(${x} ${i === 1 ? 0 : 4})"><path d="M-4 7H4V19Q10 22 9 27V42Q0 46-9 42V27Q-10 22-4 19Z" fill="${i === 1 ? '#6f3827' : '#426156'}"/><path d="M-5 6H5V10H-5ZM-9 26H9V38H-9Z" fill="#f7e1b6"/><path d="M-5 21q-3 0-2 4m2 15v1" stroke="#f7e1b6"/><path fill="#9f4230" d="M0 28l4 4-4 4-4-4Z"/></g>`,
    )
    .join(''),
  repeat(
    3,
    (i) =>
      `<g transform="translate(${i === 2 ? 19 : 5 + i * 24} ${i === 2 ? 7 : 23})"><path d="M0 8 12 0l17 5v10l-11 9L0 17Z" fill="#474261"/><path d="m0 8 18 6 11-9M18 14v10" stroke="#b8a5be"/></g>`,
  ),
  repeat(
    3,
    (i) =>
      `<g transform="translate(${12 + i * 19} 27) rotate(${i * 12 - 11})"><rect x="-7" y="-21" width="14" height="41" fill="#96522d"/><rect x="-10" y="-14" width="20" height="28" rx="3" fill="#f3deba"/>${repeat(7, (j) => `<path d="M-9 ${j * 3.7 - 11}q10 -3 18 0" opacity=".6"/>`)}</g>`,
  ),
  repeat(
    3,
    (i) => `<g transform="translate(${14 + i * 17} ${26 + (i % 2) * 7}) rotate(${i * 21 - 24})">
    <path d="M-4-10L1-20 5-10Q14-3 5 9L1 18H-2Q0 11-6 7Q-15-5-4-10Z" fill="#fbebc7"/>
    <path d="M-6-8Q0-13 8-7M-3-12Q1-15 4-12M-6-4Q3-7 8-3Q0-1-1 9M-7 0Q-3-3 0 6" stroke="#986451"/></g>`,
  ),
  '<path d="M8 19Q4 50 13 51H49Q57 45 52 19Z" fill="#cb9554"/><ellipse cx="30" cy="19" rx="22" ry="9" fill="#835134"/>' +
    repeat(
      28,
      (i) =>
        `<circle fill="#372727" stroke="#78624a" cx="${13 + (i % 7) * 5.7 + Math.sin(i)}" cy="${10 + Math.floor(i / 7) * 4 + Math.abs((i % 7) - 3) * 1.55}" r="3"/>`,
    ) +
    '<path d="M9 25q20 11 43 0M9 29q20 11 43 0M12 46h38" stroke="#f3d294"/>',
  repeat(
    3,
    (i) =>
      `<g transform="translate(${6 + i * 3} ${35 - i * 13})"><path fill="${['#3e4f62', '#993e2a', '#233b58'][i]}" d="M0 0h44l6 5v9H2L0 10Z"/><path d="M2 4h46M6 10l4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4" stroke="#f5dfb4"/></g>`,
  ),
]

function granules(base, c1, c2) {
  return (
    '<path fill="' +
    base +
    '" d="M7 27Q13 51 32 49T58 27Z"/><ellipse cx="32" cy="26" rx="25" ry="10" fill="#945b39"/>' +
    repeat(
      15,
      (j) =>
        `<path fill="${j % 3 ? c1 : c2}" transform="translate(${12 + (j % 5) * 10} ${11 + Math.floor(j / 5) * 7 + Math.abs((j % 5) - 2) * 3}) rotate(${j * 29})" d="M-4 -2L-2 -6L3 -4L5 1L1 5L-6 3Z"/><path stroke="#fff4cd" d="M${10 + (j % 5) * 10} ${9 + Math.floor(j / 5) * 7 + Math.abs((j % 5) - 2) * 3}l2 -2"/>`,
    ) +
    '<path stroke="#efc89f" d="M11 35Q33 46 54 35M13 39Q33 49 51 39"/>'
  )
}
function canes(c) {
  return (
    repeat(
      5,
      (j) =>
        `<g transform="translate(${6 + (j % 2) * 5} ${23 + 6 * j}) rotate(-21)"><path fill="${c}" d="M0 0H48V6H0Z"/><ellipse cy="3" rx="3" ry="3.2" fill="#f3c488"/><path stroke="#684526" d="M14 1v4m16 -4v4"/></g>`,
    ) +
    '<path stroke="#613d29" stroke-width="5" d="M16 19l11 27m9-33l10 25"/><path stroke="#e6ba7d" stroke-width="3" d="M16 19l11 27m9-33l10 25"/>'
  )
}
function kernels(c) {
  return repeat(
    10,
    (j) =>
      `<g transform="translate(${10 + (j % 4) * 13 + (j > 7 ? 9 : 0)} ${13 + Math.floor(j / 4) * 13 + 2 * Math.sin(j)}) rotate(${j * 67})"><ellipse rx="6.8" ry="8.3" fill="${c}"/><path stroke="#eab783" d="M0 -8C-6 -3 5 2 0 8M-3 -5Q-6 0 -4 3"/></g>`,
  )
}
goods.push(
  repeat(
    2,
    (j) =>
      `<g transform="translate(${3 + j * 13} ${j * 2})"><path fill="#f8ead0" d="M5 14Q11 53 49 41Q21 41 20 8Z"/><ellipse cx="12.5" cy="11" rx="8" ry="4.3" fill="#ad7851" transform="rotate(-21 12 11)"/></g>`,
  ),
  goods[1],
  canes('#804132'),
  granules('#764f34', '#cc7636', '#efa643'),
  kernels('#744925'),
  granules('#8f4523', '#a14628', '#d17c39'),
  granules('#5e756b', '#e8cf96', '#e3b878'),
  kernels('#97381e'),
  goods[8].replaceAll('#233b58', '#d08b47'),
  granules('#77321d', '#822d1f', '#bc5837'),
  goods[2].replaceAll('#a33a2c', '#214c58'),
  goods[8].replace(/#3e4f62|#993e2a|#233b58/g, '#314879').replaceAll('#f5dfb4', '#ebe2c0'),
  goods[7],
  granules('#78754f', '#a77c56', '#caac89'),
  repeat(
    3,
    (j) =>
      `<g transform="translate(${5 + j * 6} ${38 - 12 * j})"><path fill="#9ea9ae" d="M0 3L7 -5H40L46 1V9H3Z"/><path fill="#e3e6d8" d="M1 3L7 -5H40L32 3Z"/><path d="M32 3V9"/></g>`,
  ),
  canes('#d9a551'),
  kernels('#593625'),
  repeat(
    3,
    (j) =>
      `<path fill="${j === 1 ? '#c8a474' : '#e9d59e'}" d="M${3 + j * 18} 43l8 -35h5l8 35q-12 6 -21 0Z"/><path stroke="#8d5e38" d="M${6 + j * 18} 37h15m-13 -6h11"/>`,
  ),
)
export const cargoCut = (key) =>
  plate('0 0 64 56', '<g stroke-width="1.25">' + goods[key] + '</g>', 'cargoCut')
