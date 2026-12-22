// One character per eighth note. A–G are in octave 4, a–g in octave 5.
// A comma drops an octave, ^ raises a semitone, _ lowers one, - holds,
// and . rests. The picking patterns index the six notes of each voicing.
const chords = {
  Am: [45, 52, 57, 60, 64, 69],
  AmG: [43, 52, 57, 60, 64, 69],
  A: [45, 52, 57, 61, 64, 69],
  BbA: [45, 53, 58, 62, 65, 70],
  Bb: [46, 53, 58, 62, 65, 70],
  C: [36, 43, 52, 55, 60, 64],
  CE: [40, 48, 52, 55, 60, 64],
  Cs: [36, 43, 50, 55, 60, 62],
  Dm: [38, 45, 50, 53, 57, 64],
  D: [38, 45, 50, 54, 57, 64],
  DF: [42, 50, 54, 57, 62, 69],
  Em: [40, 47, 52, 55, 59, 64],
  E: [40, 47, 52, 56, 59, 64],
  F: [41, 48, 53, 57, 60, 65],
  F7: [41, 48, 52, 57, 60, 65],
  G: [43, 50, 55, 59, 62, 67],
  Gs: [43, 50, 55, 60, 62, 67],
  Gm: [43, 50, 55, 58, 62, 67],
  Bm: [47, 54, 59, 62, 66, 71],
}

// In the drum part D and d are open and muted frame drums, o and t are
// the low and high darbuka strokes, s is a shaker, and r is a finger roll.
const parts = {
  mannar: {
    title: 'The Pearl Fishers',
    pulse: 0.265,
    lead: 'flute',
    chords: 'Am AmG F7 G Am Em Dm G C G Am F7 Dm Em G Am',
    tune: [
      'E--GAB c-BAG- A--EC- D---.E',
      'EAGE-D E--.GE F-EDC- D---..',
      'c--edc B-G-DG A--cBA G--E-C',
      'D-F-A- G-EDB,- D--E-G A---..',
    ],
    picking: ['024.31', '0.1423', '01.435', '0.3.12'],
    drums: ['D.st.s', 'o.sdt.', 'D.sots', 'd.t.sr'],
  },
  goa: {
    title: 'Bells of Goa',
    pulse: 0.326,
    lead: 'harp',
    chords: 'C Em F7 G Am CE Dm Gs F7 G Em Am Dm Gs C C',
    tune: [
      'G-c-e- d-B-G- A--cBA G--.DE',
      'E--AG- E-DCB,- A,-C-E- D---..',
      'A-ce-- f--ed- e-B-G- c--BAG',
      'F-A-c- B--D-G E--DC- C---..',
    ],
    picking: ['0.324.', '0.4.32', '013243', '0.3.4.'],
    drums: ['d.s.s.', '..s.s.', 'o.s.t.', '..s...'],
  },
  sindh: {
    title: 'The Indigo Road',
    pulse: 0.236,
    lead: 'zither',
    chords: 'A BbA A A Dm Bb Gm A A BbA Dm A Gm Bb BbA A',
    tune: [
      'E-FAE-D ^C-D-_B,-- A,-^CDE-- ..E-F-E',
      'D--AD-E F-ED-_B,- D-GFD-_B, ^C---...',
      'A--_BAG- F-ED-FG A-d-c-A E--^CDFE',
      'G-_B-A-F D-_B,-DF- E-D-_B,DE ^C--A,--.',
    ],
    picking: ['01.42.3', '0.1342.', '013.214', '0.1.3.1'],
    drums: ['D.to.dt', 'D.sotdr', 'Ddto.st', 'D.sot.t'],
  },
  sail: {
    title: 'Beyond the Breakers',
    pulse: 0.245,
    lead: 'flute',
    chords: 'Dm C G Dm F C G Am Dm F G C Bb F Cs Dm',
    tune: [
      'D--A-G E--DC- DGB-d- A---.G',
      'A--cAA G--E-G B--AG- E---..',
      'd--edc A--F-A B-d-e- c--G-E',
      'F-_B-d- c-A-GF E--D-C D---..',
    ],
    picking: ['014324', '013.21', '024531', '0.1421'],
    drums: ['D.sots', 'D.sdst', 'Ddtost', 'D.tdsr'],
  },
  storm: {
    title: 'Black Rain',
    pulse: 0.256,
    lead: 'viola',
    chords: 'Dm Dm Bb Gm Dm Dm Bb A Dm F Gm Bb Gm Dm Bb A',
    tune: [
      'A---..AG F--ED--- D---.FED _B,--A,----',
      'A--d--cA F---D--E F---._BAF E----...',
      'd--A-d-A c--G-c-G _B--G-_B-d F---..FD',
      'G----AFG A--F--ED F--D_B,--D ^C----...',
    ],
    picking: ['02102142', '012.01.2', '01210231', '02.10.12'],
    drums: ['D.sd.sot', 'D.tD.dto', 'D.doD.tt', 'D..d.otD'],
  },
  dive: {
    title: 'Glass Tide',
    pulse: 0.46,
    lead: 'harp',
    chords: 'Am F7 Dm Em AmG F7 Dm Am',
    tune: ['e---.c-A G-----.. A---F--E B----G..', 'c--B-A-E c--G--E- F-.A-d-e A---....'],
    picking: ['0.1.3.4.', '0..2.41.', '0.135..4', '0...31..'],
  },
  cave: {
    title: 'The Outgoing Tide',
    pulse: 0.39,
    lead: 'flute',
    chords: 'Dm BbA F Cs Gm Dm Bb A Dm F7 Gm Am BbA Gm A Dm',
    tune: [
      'A---.F E-D-.. A--cA- G-..E-',
      'D--G-A F-D-.. F--D-C ^C---..',
      'd---A- c-A-.F G--_B-A E--C..',
      'D--F-A G--FD- E-^C-E- D---..',
    ],
    picking: ['0.13.4', '0..2.4', '0.2.31', '0...1.'],
  },
  house: {
    title: 'By Lamplight',
    pulse: 0.385,
    lead: 'zither',
    chords: 'Am F7 C G Am Em F7 G Dm G C CE F Dm E Am',
    tune: [
      'E--C-E A---G- E-.D-C D---..',
      'C-EB,-C B,--G,-. A,-CE-G D---..',
      'A--A-F G-D-GB c--B-G E--.C-',
      'F--C-A, D--A,F- E--^G-B A---..',
    ],
    picking: ['0.134.', '0.4.1.', '0.23.1', '0..3..'],
  },
  wild: {
    title: 'The Inland Path',
    pulse: 0.305,
    lead: 'flute',
    chords: 'D G Bm A D G Em D Bm G A DF G Em A D',
    tune: [
      'D--E^F--A-- B----A-^F-E D--B,-D-^F-A E-----....',
      'A--^FA-B-d- B--A^F--ED- E--G--B--- ^F---D---..',
      'd--^fe--d-B A---.G-B-d e----^fed-A A--^F---.D-',
      'G---B-AG^F- E--B,-E--D- ^C--EA--^GE- D-----....',
    ],
    picking: ['0.1.3.4.21', '0..241..31', '0.23.41.2.', '0.1..3.4..'],
    drums: ['D..s..d.s.', '...s..o.t.', 'd..s..o.st', 'D..s..d...'],
  },
  chase: {
    title: 'Over the Eaves',
    pulse: 0.205,
    lead: 'zither',
    chords: 'Am G F7 E Am G Dm E F G C G Am Dm E Am',
    tune: [
      'A-EA-cBA G-DG-BAG A-EC-AGF E-^G-B-E-',
      'A-EE-AG- B-DD-BAG A-FA-dcA B-^GE-...',
      'c--Ac-A- d--Bd-B- e--cedcG B-GD-GB-',
      'c--Bc-AG A-FD-FED E-^G-B-^G- A----.GE',
    ],
    picking: ['01.21.31', '021.3101', '014.3121', '01.301.2'],
    drums: ['D.toD.st', 'D.sdo.tt', 'D.toD.st', 'DtdoD.tr'],
  },
  ending: {
    title: 'Homeward',
    pulse: 0.355,
    lead: 'flute',
    chords: 'Am F7 C G Dm F7 Gs C F7 G Em Am F Dm G C',
    tune: [
      'A,EABc--B A--G-E-F G---c--e d----..G',
      'A--F-DE- c--A--EG D---E--D C-----..',
      'A---c--e d--B-A-G B---G-ED E--A-c--',
      'A--cAG-F D--FA--G B--G-d-B c-----..',
    ],
    picking: ['0.134.21', '01.32.4.', '01345.31', '0.1..34.'],
    drums: ['D...o.s.', 'D.s.d.ts', 'D.s.o.st', 'D...d...'],
  },
}

function melody(bar) {
  return bar.match(/[_^]?[a-gA-G],?|[.-]/g).map((mark) => {
    if (mark === '-' || mark === '.') return mark
    const letter = mark.match(/[a-gA-G]/)[0]
    return (
      60 +
      'C D EF G A B'.indexOf(letter.toUpperCase()) +
      (letter === letter.toLowerCase() ? 12 : 0) -
      (mark.endsWith(',') ? 12 : 0) +
      (mark.startsWith('^') ? 1 : mark.startsWith('_') ? -1 : 0)
    )
  })
}

for (const part of Object.values(parts)) {
  part.tune = part.tune.join(' ').split(' ').map(melody)
  part.chords = part.chords.split(' ').map((name) => chords[name])
}

export const tracks = { ...parts, original: { title: 'The Western Sea · Original', pulse: 0.41 } }

export function theme(scene, playing, choice) {
  if (Object.hasOwn(tracks, choice)) return choice
  if (scene.menu) return 'original'
  if (scene.ending) return 'ending'
  if (scene.dive) return 'dive'
  if (scene.cave) return scene.dispatch ? 'chase' : 'cave'
  if (scene.inside) return 'house'
  if (scene.chase || scene.roof) return 'chase'
  if (scene.storm > (playing === 'storm' ? 0.34 : 0.61)) return 'storm'
  if (scene.sea) return 'sail'
  if (scene.wild) return 'wild'
  return ['mannar', 'goa', 'sindh'][scene.port]
}
