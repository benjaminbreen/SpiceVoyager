// Small two-colour cuts. The shapes inherit ink from the page.
import { asset } from './assets.js'
import { cargoOf } from './goods.js'
export { pieceCut, pieceView } from './pieceArt.js'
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
  adze: 'M4 21 15.4 8.4M11.6 5.2Q17 1 22 9.4q-3.7-1.7-6 1.2Z',
  gun: 'M2 13 17 6l3 5-15 8ZM7 17a3.4 3.4 0 1 0 6.7-.6M20.5 5l1.8-1.8M22 8h1.6M17.6 3.6 17 1.6',
  compass: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0Zm5 5 2-7 6-3-2 7Zm2-7 4 4',
  bellows: 'M5 20V7l14-3v13M5 11l14-3M5 17c-7-1-5 7 0 3m14-6c-7-1-5 7 0 3',
  controls: 'M7 14h6m-3-3v6m6-5v.1m2 3v.1M9 7h6q5-2 6 5l1 6q0 4-6-1H8q-6 5-6 1l1-6q1-7 6-5Z',
  map: 'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2Zm7-2v16m6-14v16',
  port: 'M1 20h22M4 20V9l-2 1L12 3l10 7-2-1v11M9 20v-5a3 3 0 0 1 6 0v5M6 10h12M11 7h2',
  knife: 'M3 20 7 16l2 2-4 4Zm5-4 9-12 5-2-2 5-11 10M6 13l6 6',
  paper: 'M6 2h14v17q0 3-3 3H5q-3 0-3-4h13q0 4 3 4M6 18V2m4 5h6m-6 4h5m-5 3h3',
  case: 'M2 11 12 6l10 5-10 6Zm0 0v4l10 5 10-5v-4m-10 6v3m-3-9 3-1 3 1-3 2Z',
  check: 'M3 13l6 6L21 5',
  breath: 'M3 8h9a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7',
  bowl: 'M3 11h18a9 8 0 0 1-18 0ZM7 21h10M9 7q2-2 0-4M14 7q2-2 0-4',
  bodkin: 'M3 21 14 10M12 8l4 4M16 8l5-5M5 6q2 2 0 4M9 3q2 2 0 4',
  pin: 'M9.8 5a2.2 2.2 0 1 0 4.4 0 2.2 2.2 0 1 0-4.4 0M12 7.2V22',
  light:
    'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M19.8 4.2l-2.1 2.1M6.3 17.7l-2.1 2.1',
}
export const cut = (key) =>
  plate('0 0 24 24', `<path stroke-width="1.65" d="${marks[key] || marks.compass}"/>`, 'cut')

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
  // 27 Ceylon cinnamon — rolled amber quills
  canes('#a85d2d').replaceAll('#f3c488', '#e6a868'),
  // 28 Betel nut — sliced marbled areca nuts
  kernels('#8c4c2f').replaceAll('#eab783', '#f4d9b5'),
  // 29 Lapis de Goa — gilded apothecary sphere with cross mark
  `<circle cx="32" cy="29" r="19" fill="#d9a841"/><circle cx="26" cy="22" r="7" fill="#f9e39e" stroke="none" opacity=".6"/><path d="M32 18v22M23 29h18" stroke="#6d4614" stroke-width="2.2"/><circle cx="32" cy="29" r="14" stroke="#8a5e18" stroke-dasharray="3 3"/>`,
  // 30 Cardamom — pale green ribbed pods
  kernels('#6b9652').replaceAll('#eab783', '#d4e8b5'),
  // 31 Malabar ginger — knobby ochre rhizome
  `<path fill="#c99552" d="M9 34q4-12 16-9 5-14 14-8 10-8 16 2 3 9-7 13 6 8-4 13-11 2-17-4-11 7-18-7Z"/><path d="M18 33q5-5 12-2m6-8q6 2 10 8m-20 4q7 4 14 2" stroke="#7d5324"/>`,
  // 32 Kashmiri saffron — bowl of crimson threads
  `<path fill="#5d3826" d="M9 30Q14 49 32 49T55 30Z"/><ellipse cx="32" cy="29" rx="23" ry="8" fill="#8b4e33"/>` +
    repeat(
      14,
      (j) =>
        `<path stroke="${j % 3 ? '#c92a2a' : '#e8590c'}" stroke-width="2" d="M${13 + (j % 7) * 6} ${29 - (j % 3) * 3}q${j % 2 ? 4 : -4} -9 ${j % 2 ? 9 : -7} -14"/>`,
    ),
  // 33 Bhang — green herbal paste in mortar bowl
  granules('#4f6d42', '#6fa354', '#97c46b'),
  // 34 Cassia fistula — long black purging pods
  canes('#3d2922').replaceAll('#f3c488', '#8a5d3b'),
  // 35 Ambergris — waxy pale veined sea-lump
  `<path fill="#cfc8b6" d="M10 31q2-17 20-20 19-2 24 14 3 16-14 21-22 4-30-15Z"/><path d="M14 28q13-9 26-2m-22 10q14-6 29 2" stroke="#f5f0e2" stroke-width="2.4"/><path d="M22 18q9 6 16 14" stroke="#6f695e" stroke-width="1.4"/>`,
  // 36 Tamarind — curved brown bean pods
  repeat(
    3,
    (j) =>
      `<path fill="#7a4626" transform="translate(${8 + j * 14} ${14 + j * 4}) rotate(${-15 + j * 18})" d="M0 10q10-12 24-4 8 6 2 13-10 4-18-2-9 2-8-7Z"/>`,
  ),
  // 37 Socotrine aloe — dark glossy resin blocks
  granules('#3e2d24', '#5b3926', '#9b6233'),
  // 38 Red coral — branching crimson coral
  `<path stroke="#c9362b" stroke-width="4.5" d="M32 49V26m0 9L18 22m14 7L47 18M24 27L16 12m16 14L29 9m11 13L48 9"/><path stroke="#f0786c" stroke-width="1.5" d="M32 47V26m-12-4 10 10m14-14-12 10"/>`,
  // 39 Dragon's blood — ruby crimson resin tears
  granules('#521c1c', '#a81e24', '#de3d3d'),
  // 40 Mumia — dark bitumen jar wrapped in linen bands
  `<path fill="#40322c" d="M20 10h24l4 10v24q-16 8-32 0V20Z"/><path d="M17 22h30M16 30h32M17 38h30" stroke="#d9c6a3" stroke-width="3"/><path d="M24 10V6h16v4" fill="#8b6b43"/>`,
  // 41 Quicksilver — tied leather flask with bright silver drop
  `<path fill="#6d4c36" d="M26 8h12l-2 9q13 6 12 22-16 10-32 0-1-16 12-22Z"/><path d="M25 16h14" stroke="#d9b47a" stroke-width="2.5"/><circle cx="32" cy="31" r="8" fill="#c9d6de"/><circle cx="29" cy="28" r="2.6" fill="#ffffff" stroke="none"/>`,
  // 42 Persian rose water — rose-tinted stoppered glass flasks
  goods[3].replaceAll('#6f3827', '#c25b78').replaceAll('#426156', '#d9829b'),
  // 43 Rhubarb root — yellow-marbled dried roots
  canes('#b57c35').replaceAll('#f3c488', '#f2cf66'),
  // 44 Malwa opium — wrapped dark poppy cakes
  repeat(
    3,
    (j) =>
      `<g transform="translate(${18 + j * 14} ${34 - (j === 1 ? 14 : 0)})"><circle r="11" fill="#4f3328"/><path d="M-8-3q8-6 16 0m-14 6q7 4 12 0" stroke="#9e7454"/></g>`,
  ),
  // 45 Cured tobacco — bundled leaf rolls
  canes('#6e4829').replaceAll('#f3c488', '#a87846'),
  // 46 Wootz steel — dark watered steel cakes
  repeat(
    3,
    (j) =>
      `<g transform="translate(${6 + j * 6} ${38 - 12 * j})"><path fill="#525f6b" d="M0 3L7 -5H40L46 1V9H3Z"/><path fill="#95a8b8" d="M1 3L7 -5H40L32 3Z"/><path d="M10 -1q8 2 16-2" stroke="#dce6ef"/></g>`,
  ),
  // 47 Sandalwood — fragrant pale heartwood logs
  canes('#c99d6b').replaceAll('#f3c488', '#f0d6ad'),
  // 48 Bornean camphor — translucent pale crystal chunks
  granules('#466369', '#dceef2', '#ffffff'),
  // 49 Aloeswood — dark marbled agarwood billets
  canes('#40271d').replaceAll('#f3c488', '#8f5f3c'),
  // 50 China root — knotted reddish tubers
  `<path fill="#9c4b35" d="M10 31q6-14 19-8 8-12 18-4 8 6 2 16-8 10-18 5-14 9-21-9Z"/><path d="M18 30q8-5 15 1m3-7q6 3 9 9" stroke="#d99a79"/>`,
  // 51 Chinese porcelain — blue-and-white kraak vase
  `<path fill="#f5f8fa" d="M25 8h14l-3 9q12 6 10 21-3 9-14 10-11-1-14-10-2-15 10-21Z"/><path d="M20 26q12 5 24 0M21 36q11 4 22 0M26 15h12" stroke="#28589c" stroke-width="2.4"/><circle cx="32" cy="31" r="3" fill="#28589c" stroke="none"/>`,
  // 52 Star anise — eight-pointed brown spice stars
  repeat(
    2,
    (j) =>
      `<g transform="translate(${22 + j * 21} ${25 + j * 9})">${repeat(8, (a) => `<path fill="#783f22" transform="rotate(${a * 45})" d="M0 0L-3-13Q0-16 3-13Z"/>`)}<circle r="3" fill="#c98542"/></g>`,
  ),
  // 53 Moluccan cloves — dark aromatic buds
  repeat(
    9,
    (j) =>
      `<g transform="translate(${13 + (j % 3) * 18 + (j > 5 ? 4 : 0)} ${14 + Math.floor(j / 3) * 14}) rotate(${j * 37 - 20})"><path stroke="#4a2818" stroke-width="3" d="M0-2v12"/><circle cy="-4" r="3.4" fill="#7a3e22"/></g>`,
  ),
  // 54 Banda mace — crimson lacy aril strands
  `<circle cx="32" cy="29" r="17" fill="#b53324"/><path d="M18 24q14-12 28 0M17 32q15 11 30 0M24 15q8 14 0 28M40 15q-8 14 0 28" stroke="#f2a057" stroke-width="2.2"/>`,
  // 55 Chinese tea — lead-lined tea caddy with green leaves
  `<path fill="#4f636e" d="M15 15h34v32H15Z"/><path fill="#d4b375" d="M21 21h22v20H21Z"/><path fill="#3d7a49" d="M32 37q-7-6-4-13 8 3 4 13Zm0 0q7-6 4-13-8 3-4 13Z"/><path d="M23 15v-5h18v5" fill="#7d8f99"/>`,
)
export const cargoCut = (key) =>
  plate('0 0 64 56', '<g stroke-width="1.25">' + (goods[key] ?? goods[0]) + '</g>', 'cargoCut')
// Rare goods sold by the measure. Most are drawn as the cargo they also travel as.
const asCargo = { pearl: 0, ...cargoOf }
const muskPod =
  '<path fill="#6b4a33" d="M12 33q1-19 20-20 19 1 20 20-3 13-20 14-17-1-20-14Z"/><path d="M32 13v-5M22 17l-4-5m24 5 4-5M20 27l-6-3m30 3 6-3M26 24l-3-7m15 7 3-7" stroke="#c9a47a"/><path fill="#2e1d15" d="M27 33q5-4 10 0-5 5-10 0Z"/>'
const asIcon = { bark: 'cinchona_bark', bezoar: 'bezoar_stone' }
export const tokenCut = (key) =>
  key in asCargo
    ? cargoCut(asCargo[key])
    : asIcon[key]
      ? `<img class="cargoCut" loading="eager" alt="" src="${asset(asIcon[key] + '_icon.webp')}">`
      : key === 'musk'
        ? plate('0 0 64 56', '<g stroke-width="1.25">' + muskPod + '</g>', 'cargoCut')
        : cut(key === 'silver' ? 'silver' : 'case')
